def signal(ctx):
    value = ctx.get("circularGauge1", "value")
    ctx.sample("signal", value)
    ctx.set("lineChart1", "points", ctx.history("signal", 60), persist=True)
    ctx.set("lineChart1", "color", "#f23030" if value > 67 else ( "#e2f230" if value > 32 else "#33d468"))

# lineChart1

def toCircul(ctx, val):
    try:
        val = int(val)
    except: 
        return
    if not val in range(0, 101):
        return "Error"
    if val > 32  and val < 67: 
        color = "#e2f230"
    elif val > 66 :
        color = "#f23030"
    else :
        color = "#33d468"
    ctx.set("circularGauge1", "color", color)
    ctx.set("circularGauge1", "value", val) 

# f23030
# e2f230
# 33d468

def setCount(ctx):
    val = ctx.get("input1", "value")
    ctx.set("input1", "value", "")
    toCircul(ctx, val)


def downCount(ctx):
    val = ctx.get("circularGauge1", "value")
    toCircul(ctx, int(val) - 1) 


def upCount(ctx):
    val = ctx.get("circularGauge1", "value")
    toCircul(ctx, int(val) + 1) 



# circularGauge1 
# input1

