@echo off
title Delni - platform and app
rem Starts the Delni platform (Laravel API + website) and the mobile app (web build), then opens them.
rem If an Android phone is connected by USB with USB debugging on, the app is also opened on the phone.
rem (English only on purpose: Arabic text inside a .bat file breaks the Windows command window.)

set "ROOT=%~dp0"
set "BACKEND=%ROOT%Delni Platform\delni-backend"
set "WEBSITE=%ROOT%Delni Platform"
set "APPWEB=%ROOT%App Delni\build\web"
set "ADB=%USERPROFILE%\platform-tools\adb.exe"

echo.
echo  ==========================================================
echo     Delni: starting the platform and the app
echo  ==========================================================
echo.

echo  [1/4] Server (Laravel) on port 8000 ...
curl -s -m 3 -o nul http://127.0.0.1:8000/api/health
if errorlevel 1 (
    start "Delni API - 8000 - keep open" /d "%BACKEND%" cmd /k php artisan serve --host=0.0.0.0 --port=8000
) else (
    echo        already running
)

echo  [2/4] AI assistant server (Laravel) on port 8001 ...
rem Its own server: PHP on Windows answers one request at a time, and an AI answer can take up to 28 seconds.
rem On port 8000 every other page would wait behind it and show empty data.
curl -s -m 3 -o nul http://127.0.0.1:8001/api/health
if errorlevel 1 (
    start "Delni AI - 8001 - keep open" /d "%BACKEND%" cmd /k php artisan serve --host=0.0.0.0 --port=8001
) else (
    echo        already running
)

echo  [3/4] Website on port 8080 ...
rem The built website (about 10 seconds to build) instead of "vite dev": pages load in a few seconds instead of half a minute.
rem After changing the website code, close its window and run this file again. "npm run dev" is still there for live editing.
curl -s -m 3 -o nul http://127.0.0.1:8080/
if errorlevel 1 (
    start "Delni Website - 8080 - keep open" /d "%WEBSITE%" cmd /k "npm run build:local && npm run start:local"
) else (
    echo        already running
)

echo  [4/4] App on port 5050 ...
curl -s -m 3 -o nul http://127.0.0.1:5050/
if errorlevel 1 (
    start "Delni App - 5050 - keep open" /d "%APPWEB%" cmd /k python -m http.server 5050 --bind 0.0.0.0
) else (
    echo        already running
)

echo  [+] Scheduler (daily data cleanup, contract alerts, guide reply timeout) ...
rem Runs the server's scheduled tasks (php artisan schedule:work), e.g. the data retention cleanup at 03:00.
tasklist /v /fo csv | findstr /c:"Delni Scheduler" > nul
if errorlevel 1 (
    start "Delni Scheduler - keep open" /min /d "%BACKEND%" cmd /k php artisan schedule:work
) else (
    echo        already running
)

echo.
echo  Waiting for the servers to be ready ...
timeout /t 12 > nul

start "" http://localhost:8080
start "" msedge.exe --app=http://127.0.0.1:5050/ --window-size=420,880 --user-data-dir="%TEMP%\delni-app-preview"

if exist "%ADB%" (
    "%ADB%" get-state > nul 2>&1
    if not errorlevel 1 (
        echo  Phone found on USB: opening the app on it ...
        "%ADB%" reverse tcp:5050 tcp:5050 > nul
        "%ADB%" reverse tcp:8000 tcp:8000 > nul
        "%ADB%" reverse tcp:8001 tcp:8001 > nul
        "%ADB%" reverse tcp:8080 tcp:8080 > nul
        "%ADB%" shell monkey -p ly.delni.delni_app -c android.intent.category.LAUNCHER 1 > nul 2>&1
    )
)

echo.
echo  ==========================================================
echo   Done:
echo    - Platform (website):   http://localhost:8080
echo    - App:                  http://127.0.0.1:5050
echo    - App on the phone:     open the Delni app (run Connect_Phone.bat if it does not load)
echo.
echo   Keep the black windows open while you use Delni.
echo  ==========================================================
pause
