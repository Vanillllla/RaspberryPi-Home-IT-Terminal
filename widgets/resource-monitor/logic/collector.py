"""Read-only Linux metrics. Copy this file to a remote host to run the HTTP collector."""
import argparse
import csv
import json
import math
import shutil
import socket
import subprocess
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


def read_text(path):
    try:
        return path.read_text().strip()
    except OSError:
        return ""


def cpu_times(proc):
    try:
        with (proc / "stat").open() as counters:
            name, *fields = counters.readline().split()
        ticks = [int(field) for field in fields[:8]]  # Guest time is already counted in user/nice.
        if name == "cpu" and len(ticks) >= 4:
            return sum(ticks), sum(ticks[3:5])
    except (OSError, ValueError):
        pass
    return None


def cpu_percent(first, second):
    if first and second:
        elapsed, idle = second[0] - first[0], second[1] - first[1]
        if elapsed > 0 and 0 <= idle <= elapsed:
            return round(100 * (elapsed - idle) / elapsed, 1)
    return None


def ram_percent(proc):
    fields = {}
    for line in read_text(proc / "meminfo").splitlines():
        key, _, value = line.partition(":")
        if value.split() and value.split()[0].isdigit():
            fields[key] = int(value.split()[0])
    total = fields.get("MemTotal", 0)
    available = fields.get("MemAvailable")
    if available is None and "MemFree" in fields:  # Older kernels lack MemAvailable.
        available = sum(fields.get(k, 0) for k in ("MemFree", "Buffers", "Cached", "SReclaimable")) - fields.get("Shmem", 0)
    if total > 0 and available is not None:
        return round(100 * (1 - min(total, max(0, available)) / total), 1)
    return None


def degrees(raw, scale=1):
    try:
        value = float(raw) / scale
        if math.isfinite(value) and -80 <= value <= 200:
            return round(value, 1)
    except (TypeError, ValueError):
        pass
    return None


def cpu_temperature(sys_class):
    candidates = []
    for chip in (sys_class / "hwmon").glob("hwmon*"):
        driver = read_text(chip / "name").lower()
        for sensor in chip.glob("temp*_input"):
            label = read_text(sensor.with_name(sensor.name.replace("_input", "_label"))).lower()
            if "package id" in label or label == "tdie":
                rank = 3
            elif "cpu" in label or label == "tctl":
                rank = 2
            elif driver in {"coretemp", "k10temp", "zenpower", "cpu_thermal", "cpu_thermal_zone"}:
                rank = 1
            else:
                continue
            value = degrees(read_text(sensor), 1000)
            if value is not None:
                candidates.append((rank, value))
    for zone in (sys_class / "thermal").glob("thermal_zone*"):
        kind = read_text(zone / "type").lower()
        if "cpu" in kind or kind in {"x86_pkg_temp", "soc_thermal", "soc-thermal"}:
            value = degrees(read_text(zone / "temp"), 1000)
            if value is not None:
                candidates.append((2 if "cpu" in kind or kind == "x86_pkg_temp" else 0, value))
    return max(candidates)[1] if candidates else None


def gpu_temperatures():
    program = shutil.which("nvidia-smi")
    if not program and Path("/usr/lib/wsl/lib/nvidia-smi").is_file():
        program = "/usr/lib/wsl/lib/nvidia-smi"
    if not program:
        return []
    try:
        result = subprocess.run([program, "--query-gpu=index,name,temperature.gpu", "--format=csv,noheader,nounits"],
                                stdin=subprocess.DEVNULL, capture_output=True, text=True, errors="replace",
                                timeout=2, check=True)
    except (OSError, subprocess.SubprocessError):
        return []
    cards = []
    for row in csv.reader(result.stdout.splitlines(), skipinitialspace=True):
        if len(row) == 3 and row[0].strip().isdigit():
            cards.append({"index": int(row[0]), "name": row[1].strip(), "temperature": degrees(row[2])})
    return cards


def collect(gpu=False, *, proc=Path("/proc"), sys_class=Path("/sys/class")):
    first = cpu_times(proc)
    time.sleep(0.2)
    return {"version": 1, "host": socket.gethostname(), "cpu": cpu_percent(first, cpu_times(proc)),
            "ram": ram_percent(proc), "temperature": cpu_temperature(sys_class),
            "gpus": gpu_temperatures() if gpu else []}


class MetricsHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        target = urlsplit(self.path)
        if target.path != "/metrics" or target.query not in ("", "gpu=1"):
            self.send_error(404)
            return
        body = json.dumps(collect(gpu=target.query == "gpu=1"), allow_nan=False).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--listen", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=9765)
    options = parser.parse_args()
    with ThreadingHTTPServer((options.listen, options.port), MetricsHandler) as server:
        server.serve_forever()
