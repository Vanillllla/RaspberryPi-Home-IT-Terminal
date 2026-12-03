# ChatGPT — установка / Installation

Скопируйте обе папки из архива в корень RaspberryPi-Home-IT-Terminal, сохраняя пути:

- `widgets/chatgpt/` → `<корень проекта>/widgets/chatgpt/`
- `elements/chatgpt-launcher/` → `<корень проекта>/elements/chatgpt-launcher/`

Остановите backend и Vite, затем запустите из корня проекта обычным способом:

```bash
.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

В другом терминале:

```bash
npm --prefix frontend run dev
```

Для production-сборки вместо dev используйте `npm --prefix frontend run build` и штатный способ запуска собранного интерфейса. Обновите страницу, нажмите «+ Виджет» → ChatGPT, затем «Открыть чаты». При необходимости войдите в свой аккаунт на chatgpt.com. Сайт откроется в новой вкладке/окне по правилам браузера; история и авторизация принадлежат самому ChatGPT. Для возвращения на панель переключитесь на исходную вкладку.

Это launcher, а не встроенный клиент. Чаты не отображаются внутри карточки: штатный браузерный iframe не позволяет встроить chatgpt.com на стороннем домене. Внешний сайт не модифицируется. Нет API-ключей, Codex, MCP, системных команд, фонового Python или передачи данных через backend. Виджет использует обычный браузерный переход; тарифные ограничения относятся к выбранному режиму официального ChatGPT.

Установка не требует новых npm/pip-зависимостей. Для удаления сначала удалите экземпляр с рабочего стола, затем обе папки, перезапустите backend и Vite или пересоберите frontend.

## English

Copy the two folders to the matching `widgets/` and `elements/` directories at the repository root. Restart the backend and Vite (or rebuild the production frontend), reload the dashboard, then select + Widget → ChatGPT → Open chats. Sign in on the official website if prompted. The official site opens in a separate tab/window; this is not an embedded chat client. No API keys, Codex, MCP, Python handlers, or host integrations are used.

## Compatibility

Based on the current v1 contracts in the repository's `docs/ru/WIDGET_AUTHORING.md`, `docs/ru/ELEMENTS.md`, `frontend/src/engine/element.ts`, and the `gauge-lab` / `circular-gauge` examples. Package JSON and local static checks were performed; full project build and Raspberry Pi browser testing were not performed.
