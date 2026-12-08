import hashlib
import http.client
import json
import math
import time
from urllib.parse import urlsplit, urlunsplit
from urllib.request import ProxyHandler, build_opener

from collector import collect
from resource_history import record


def endpoint(address):
    parts = urlsplit(address.strip())
    if (parts.scheme not in ("http", "https") or not parts.hostname or parts.username is not None
            or parts.query or parts.fragment or parts.path.rstrip("/") not in ("", "/metrics")):
        raise ValueError("Invalid collector URL")
    host = parts.hostname.lower()
    authority = "[" + host + "]" if ":" in host else host
    if parts.port is not None and parts.port != (443 if parts.scheme == "https" else 80):
        authority += ":" + str(parts.port)
    return urlunsplit((parts.scheme, authority, "/metrics", "", ""))


def read_remote(url, gpu):
    opener = build_opener(ProxyHandler({}))
    with opener.open(url + ("?gpu=1" if gpu else ""), timeout=3.5) as response:
        body = response.read(65537)
    if len(body) > 65536:
        raise ValueError("Invalid collector response")
    data = json.loads(body)
    if (not isinstance(data, dict) or data.get("version") != 1
            or not isinstance(data.get("host"), str) or not {"cpu", "ram", "temperature"} <= data.keys()):
        raise ValueError("Invalid collector response")
    return data


def metric(value, low, high):
    if type(value) in (float, int) and low <= value <= high and math.isfinite(value):
        return round(value, 1)
    return None


def read(ctx, save):
    address = ctx.setting("collectorUrl").strip()
    gpu = ctx.setting("showGpu")
    partition, host, status, data = "local", "", "online", {}
    if address:
        partition = "invalid"
        try:
            url = endpoint(address)
        except ValueError:
            status = "invalid"
        else:
            partition = hashlib.sha256(url.encode()).hexdigest()
            host = urlsplit(url).hostname
            try:
                data = read_remote(url, gpu)
            except (OSError, ValueError, http.client.HTTPException):
                status = "offline"
    else:
        data = collect(gpu)
    host = data.get("host", "")[:120] or host
    cpu = metric(data.get("cpu"), 0, 100)
    ram = metric(data.get("ram"), 0, 100)
    temperature = metric(data.get("temperature"), -80, 200)
    cards = []
    if gpu and isinstance(data.get("gpus"), list):
        for card in data["gpus"]:
            if isinstance(card, dict) and type(card.get("index")) is int:
                cards.append({"index": card["index"], "name": str(card.get("name", ""))[:100],
                              "temperature": metric(card.get("temperature"), -80, 200)})

    now = time.time()
    if save:
        record(ctx, partition, int(now), cpu, ram)
    if ctx.get("history", "partition") != partition:
        ctx.set("history", "partition", partition, persist=True)
    ctx.set("history", "updatedAt", now)
    for node, value in (("cpu", cpu), ("ram", ram), ("temperature", temperature)):
        ctx.set(node, "available", value is not None)
        if value is not None:
            ctx.set(node, "value", value)
    ctx.set("host", "host", host)
    ctx.set("host", "status", status)
    for node in ("footer", "detailSensors"):
        ctx.set(node, "status", status)
        ctx.set(node, "updatedAt", now)
        ctx.set(node, "showGpu", gpu)
        ctx.set(node, "cards", cards)
    if not save or ctx.get("gpuSwitch", "value") != gpu:
        ctx.set("gpuSwitch", "value", gpu, persist=True)


def poll(ctx):
    read(ctx, save=True)


def settings_changed(ctx):
    read(ctx, save=False)


def toggle_gpu(ctx):
    ctx.set_setting("showGpu", ctx.get("gpuSwitch", "value"))
    settings_changed(ctx)
