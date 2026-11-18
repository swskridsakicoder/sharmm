@echo off
rem Right-click -> "Run as administrator".
rem Points tishe.fly.dev at the shared Fly IPv4 that is reachable from Russia.
setlocal
set "HOSTS=%SystemRoot%\System32\drivers\etc\hosts"
set "TMPFILE=%TEMP%\tishe-hosts.new"

if not exist "%HOSTS%" (
  echo Cannot find %HOSTS%
  pause
  exit /b 1
)

if not exist "%HOSTS%.bak-tishe" copy /y "%HOSTS%" "%HOSTS%.bak-tishe" >nul

findstr /v /i "tishe.fly.dev" "%HOSTS%" > "%TMPFILE%"
echo.>>"%TMPFILE%"
echo # tishe - local DNS override for the Fly shared IPv4>>"%TMPFILE%"
echo 66.241.125.220 tishe.fly.dev>>"%TMPFILE%"

copy /y "%TMPFILE%" "%HOSTS%" >nul
del "%TMPFILE%" >nul 2>&1
ipconfig /flushdns >nul

echo.
echo Done. Current entry:
findstr /i "tishe.fly.dev" "%HOSTS%"
echo.
echo Open https://tishe.fly.dev/ in any browser.
echo To undo: copy "%HOSTS%.bak-tishe" over "%HOSTS%".
echo.
pause
