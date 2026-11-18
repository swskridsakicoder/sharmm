@echo off
rem Opens tishe.fly.dev without touching the system hosts file.
rem Chrome resolves the name to the reachable shared IPv4 instead of the
rem poisoned/blocked anycast address. A dedicated profile keeps the flags
rem effective even when Chrome is already running.
setlocal
set "BROWSER=C:\Program Files\Google\Chrome\Application\chrome.exe"
if not exist "%BROWSER%" set "BROWSER=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not exist "%BROWSER%" (
  echo Chrome or Edge not found.
  pause
  exit /b 1
)
start "" "%BROWSER%" --host-resolver-rules="MAP tishe.fly.dev 66.241.125.220" --user-data-dir="%LOCALAPPDATA%\tishe-browser" --no-first-run https://tishe.fly.dev/
