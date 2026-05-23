#!/bin/zsh

APP_PATH="/Users/nikita/Documents/SmartScechule/index.html"

if [[ ! -f "$APP_PATH" ]]; then
  osascript -e 'display alert "Smart Schedule не найден" message "Файл index.html не найден в /Users/nikita/Documents/SmartScechule."'
  exit 1
fi

open "$APP_PATH"
