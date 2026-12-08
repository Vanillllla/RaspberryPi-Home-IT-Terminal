"""Pass saved instance settings to the clock face."""


def update_display(ctx):
    ctx.set("clock", "timeZone", ctx.setting("timeZone"), persist=True)
    ctx.set("clock", "showSeconds", ctx.setting("showSeconds"), persist=True)
