from math import sin
from time import time

def measure(ctx):
    value = sin(time() / 6) * 10
    ctx.sample("signal", value)
    ctx.set("plot", "points", ctx.history("signal", 240), persist=True)