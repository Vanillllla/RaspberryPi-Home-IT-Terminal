# Монитор ресурсов Linux / Linux resource monitor

## Русский

Добавьте «Монитор ресурсов Linux» через «+ Виджет». По умолчанию он раз в 10 секунд опрашивает Linux-компьютер, на котором запущен backend. Слева показана температура CPU, справа — загрузка CPU и RAM. Кнопка «Графики» открывает историю. Там же и в настройках экземпляра есть переключатель «Показывать GPU (nvidia-smi)». В нижней строке появляются температуры обнаруженных видеокарт NVIDIA. Длинный список прокручивается по горизонтали.

### Другой компьютер

Скопируйте файл `logic/collector.py` на нужный Linux-компьютер с Python 3. На нём запустите команду, подставив его собственный адрес в доверенной сети.

```bash
python3 collector.py --listen 10.77.77.15 --port 9765
```

Включите «Управление виджетами», откройте «⋯» → «Настройки» и укажите `http://10.77.77.15:9765/metrics` в поле «Адрес сборщика Linux». Сохраните изменения. Пустое поле возвращает локальный сбор. Сборщик отдаёт только метрики, работает с правами обычного пользователя и должен быть запущен, пока ведётся наблюдение. Для запросов с GPU на наблюдаемой машине нужна утилита `nvidia-smi` и работающий драйвер NVIDIA.

Загрузка CPU считается по изменению счётчиков за 0,2 секунды, RAM — по доле памяти вне `MemAvailable`. На старых ядрах используется оценка по свободной памяти и кешу. Монитор читает температуру CPU из `hwmon` и тепловых зон ядра. При нескольких равнозначных датчиках выбирается наиболее горячий. В виртуальной машине и WSL температура процессора часто недоступна. Прочерк означает отсутствие показания. Если сборщик недоступен, карточка показывает состояние связи, а в истории остаётся разрыв. [Счётчики Linux](https://docs.kernel.org/filesystems/proc.html) · [Датчики hwmon](https://docs.kernel.org/hwmon/sysfs-interface.html) · [NVIDIA SMI](https://docs.nvidia.com/deploy/nvidia-smi/)

### Хранение истории

| Период | Шаг усреднения | Максимум точек на график и адрес |
| --- | --- | --- |
| Час | 10 секунд | 361 |
| День | 5 минут | 289 |
| Неделя | 1 час | 169 |
| Месяц (30 суток) | 6 часов | 121 |

Каждый фоновый замер обновляет все четыре периода в SQLite на сервере панели. Проект хранит суммы и количество действительных показаний CPU и RAM отдельно, включая незаконченный интервал. Среднее учитывает каждое доступное измерение. Интервалы выровнены по Unix-времени. При каждом опросе сам виджет удаляет устаревшие точки всех адресов, в том числе после простоя или ошибки связи. Пограничный интервал хранится, пока хотя бы часть его попадает в выбранное окно.

Переключение периода только читает данные. Браузер запоминает выбранный период, а история переживает перезагрузку страницы и сервера. Каждый экземпляр и каждый адрес сборщика имеют отдельную историю. При возврате к адресу его точки доступны в пределах срока хранения. При выключенной панели замеры приостанавливаются. [API памяти виджета](../../docs/ru/PYTHON_API.md#память-экземпляра)

## English

Add **Linux resource monitor** from **+ Widget**. By default the backend samples its own Linux host every 10 seconds. The dial shows CPU temperature and the two meters show CPU and RAM usage. **Charts** opens the history window. Enable **Show GPUs (nvidia-smi)** there or in the instance settings to see each NVIDIA GPU temperature. Scroll the sensor strip horizontally to see additional cards.

### Remote host

Copy `logic/collector.py` to the Linux machine with Python 3. Start it with that machine’s own trusted-network address.

```bash
python3 collector.py --listen 10.77.77.15 --port 9765
```

Choose **Manage widgets → ⋯ → Settings**. Set **Linux collector URL** to `http://10.77.77.15:9765/metrics` and save. Clear the field to monitor the dashboard host again. The read-only collector runs as a regular user and must stay running while collecting. GPU queries require a working NVIDIA driver and `nvidia-smi` on the monitored host.

CPU usage is measured from counters across a 0.2-second interval. RAM usage is the share outside `MemAvailable`, with a free-memory and cache estimate on older kernels. The hottest equally ranked CPU sensor from hwmon or thermal zones supplies the dial. Guests and WSL may lack CPU temperature sensors. A dash means no reading. An unreachable machine shows an offline status and leaves a gap in its history. [Linux counters](https://docs.kernel.org/filesystems/proc.html) · [hwmon sensors](https://docs.kernel.org/hwmon/sysfs-interface.html) · [NVIDIA SMI](https://docs.nvidia.com/deploy/nvidia-smi/)

### History retention

| Window | Averaging interval | Maximum points per chart and address |
| --- | --- | --- |
| Hour | 10 seconds | 361 |
| Day | 5 minutes | 289 |
| Week | 1 hour | 169 |
| Month (30 days) | 6 hours | 121 |

Every background poll updates all four UTC-aligned resolutions in the dashboard’s SQLite database. Each bucket holds separate sums and valid observation counts for CPU and RAM, including the current partial bucket. On each poll the widget prunes expired buckets across all its sources, including after downtime or collection failures. The oldest intersecting bucket is retained.

Choosing a period reads its data. Each browser remembers the period while the server keeps history across page reloads and restarts. Each widget instance and collector address has a separate history. Returning to a previous address restores its retained readings. Sampling pauses while the dashboard is stopped. [Widget memory API](../../docs/eng/PYTHON_API.md#instance-memory)
