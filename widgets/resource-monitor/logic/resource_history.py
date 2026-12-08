"""Retention belongs to this project. Each observation contributes to all four resolutions."""
PERIODS = {
    "hour": (3600, 10),
    "day": (86400, 300),
    "week": (7 * 86400, 3600),
    "month": (30 * 86400, 6 * 3600),
}


def record(ctx, partition, now, cpu, ram):
    for period, (window, step) in PERIODS.items():
        # Keep the bucket straddling the left edge, including for previously monitored hosts.
        cutoff = max(0, (now - window) // step * step)
        ctx.forget_before(period, cutoff)
        if cpu is None and ram is None:
            continue
        at = now // step * step
        bucket = ctx.recall(period, None, at=at, partition=partition)
        if bucket is None:
            bucket = {"first": now, "last": now, "step": step, "cpu": [0, 0], "ram": [0, 0]}
        bucket["first"] = min(bucket["first"], now)
        bucket["last"] = max(bucket["last"], now)
        for name, value in (("cpu", cpu), ("ram", ram)):
            if value is not None:
                bucket[name][0] += value
                bucket[name][1] += 1
        ctx.remember(period, bucket, at=at, partition=partition)
