# 🚚 НТЦ Зарница

Система управления логистикой и автопарком. Платформа для диспетчеризации заказов, управления водителями, маршрутами и складом.

## Быстрый старт

Для запуска проекта выполните следующие команды в корневой директории:

```bash
git clone https://github.com/gameruser72/zarnica.git
cd zarnica
npm i
npm start
```

### Данные для входа

| Роль | Логин (Email) | Пароль |
| :--- | :--- | :--- |
| **Администратор** | `admin@zarnica.ru` | `admin` |
| **Диспетчер** | `petrov@zarnica.ru` | `admin` |
| **Водитель** | `ivanov@zarnica.ru` | `admin` |

---

## Структура проекта

```text
zarnica/
│
├── public/                    # Статические файлы
│   ├── icons/                 # Иконки для PWA
│   ├── manifest.json
│   └── sw.js
│
├── server/                    # Бэкенд (Express + TypeScript)
│   ├── data/                  # База данных SQLite
│   │   └── zarnica.db
│   ├── src/                   # Исходный код сервера
│   │   ├── config/
│   │   ├── database/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── websocket/
│   ├── package.json
│   └── tsconfig.json
│
├── src/                       # Фронтенд (React + TypeScript)
│   ├── components/
│   │   ├── ui/                # UI компоненты (shadcn/ui)
│   │   ├── layout/            # Компоненты layout
│   │   └── pages/             # Страницы приложения
│   ├── hooks/                 # React хуки
│   ├── lib/                   # Утилиты
│   ├── services/              # API сервисы
│   ├── store/                 # Zustand стор
│   ├── types/                 # TypeScript типы
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── package.json               # Зависимости проекта
├── bun.lockb                  # Bun lock файл
├── package-lock.json          # NPM lock файл
├── tsconfig.json              # TypeScript конфиг
├── tsconfig.app.json          # TS конфиг приложения
├── tsconfig.node.json         # TS конфиг Node
├── vite.config.ts             # Vite конфиг
├── vitest.config.ts           # Vitest конфиг (тесты)
├── tailwind.config.ts         # Tailwind CSS конфиг
├── postcss.config.js          # PostCSS конфиг
├── eslint.config.js           # ESLint конфиг
├── components.json            # shadcn/ui конфиг
├── ecosystem.config.cjs       # PM2 конфиг
├── index.html                 # HTML точка входа
└── .gitignore                 # Git ignore
```

## Технологический стек

### Frontend
*   **React** + **TypeScript**
*   **Vite** (Сборщик)
*   **Tailwind CSS** (Стилизация)
*   **shadcn/ui** (UI библиотека)
*   **Zustand** (Управление состоянием)
*   **PWA** (Service Worker + Manifest для установки как приложение)

### Backend
*   **Node.js**
*   **Express** + **TypeScript**
*   **better-sqlite3** (База данных)
*   **WebSocket** (Real-time коммуникация)

### Database
*   **SQLite** (`server/data/zarnica.db`)

### DevOps & Tools
*   **PM2** (Процесс-менеджер, см. `ecosystem.config.cjs`)
*   **Vitest** (Тестирование)
*   **ESLint** (Линтинг)

---

## Основной функционал

Система предназначена для автоматизации следующих процессов:
*   **Управление водителями**: профили, статусы, история рейсов.
*   **Заказы**: создание, распределение, отслеживание статуса.
*   **Маршруты**: построение и оптимизация путей доставки.
*   **Склад**: учет товаров и материалов.
*   **Real-time обновления**: мгновенное получение данных через WebSocket.
