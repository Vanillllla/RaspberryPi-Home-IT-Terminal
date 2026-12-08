# Roadmap

## Delivered

v0.4.0 established desktops, placement, touch navigation and cross-browser synchronization. The previous widgets and designer sources are preserved under archive/.

v0.5.0 adds file-based projects, independent element modules, one three-view renderer and a Python API. The designer edits, previews and publishes a revision. The server owns instance settings, temporary and durable properties, background scheduling, client visibility and sample history. Four demonstration projects ship in the library.

v0.5.5 adds Clock and date to the library with localized dates and per-instance settings for the time zone and seconds.

v0.6.0 adds persistent instance memory, element access to declared datasets, and a resource monitor for local and remote Linux hosts. The widget aggregates and prunes its own 30-day history. [Monitor setup](../../widgets/resource-monitor/README.md#english)

## Next stage

Measure memory and CPU on a physical Raspberry Pi 5, verify a 7–10 inch touchscreen and test recovery after reboot. Use the measurements to scope systemd startup and Chromium kiosk operation. Select real integrations in separate iterations. Network package installation and permissions are future work.

[Vision](PROJECT_VISION.md) · [Run and verify](../../README.md) · [Authoring](WIDGET_AUTHORING.md)
