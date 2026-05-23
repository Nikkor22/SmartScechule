#!/bin/bash
# Smart Schedule — скрипт запуска в режиме разработки

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -d "node_modules" ]; then
  echo "Установка зависимостей..."
  npm install
fi

echo "Запуск Smart Schedule..."
npm run dev
