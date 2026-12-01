@echo off
title Sonicake Matribox II - Emulador Nativo C++ x64
cd /d "F:\a-projetos\matribox 2 custom\emulator"

:: Verifica se o motor nativo ja esta rodando na porta 3456
powershell -NoProfile -Command "try { (New-Object Net.Sockets.TcpClient('127.0.0.1',3456)).Close(); exit 0 } catch { exit 1 }"
if %errorlevel% neq 0 (
  start /min "Matribox II Native ARM x64 Engine" "C:\Users\kalle\AppData\Local\Programs\Python\Python312\python.exe" native_server.py
  timeout /t 2 /nobreak >nul
)

:: Abre como JANELA DE APLICATIVO NATIVO (proporcao exata, sem abas!)
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
  start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app=http://127.0.0.1:3456 --window-size=1280,800
) else if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
  start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app=http://127.0.0.1:3456 --window-size=1280,800
) else (
  start "" http://127.0.0.1:3456
)
