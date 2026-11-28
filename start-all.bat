@echo off
title Total Office Center (TOC) - Service Launcher
cd /D "%~dp0"

echo ========================================================
echo   TOTAL OFFICE CENTER (TOC) COMMERCIAL ERP
echo   Bangladeshi Commercial Complex & Mall Management System
echo ========================================================
echo.

:: 1. Add XAMPP PHP and MySQL to session PATH (Auto-detect C:\xampp or D:\Xampp)
if exist "C:\xampp\php\php.exe" (
    set PATH=C:\xampp\php;C:\xampp\mysql\bin;%PATH%
    echo [*] Detected XAMPP at C:\xampp
) else if exist "D:\Xampp\php\php.exe" (
    set PATH=D:\Xampp\php;D:\Xampp\mysql\bin;%PATH%
    echo [*] Detected XAMPP at D:\Xampp
) else (
    echo [!] Warning: Could not find XAMPP directory. Using system PATH.
)

:: 2. Check and install frontend packages if missing
if not exist "%~dp0frontend\node_modules\" (
    echo [1/3] Installing frontend dependencies (npm install)...
    pushd "%~dp0frontend"
    call npm install
    popd
    echo Frontend dependencies installed.
    echo.
) else (
    echo [1/3] Frontend dependencies verified.
)

:: 3. Start PHP Backend API Server in a separate window
echo [2/3] Starting PHP API Backend on http://127.0.0.1:8000 ...
pushd "%~dp0backend"
start "TOC ERP - PHP Backend (Port 8000)" cmd /k "php -S 127.0.0.1:8000 server.php"
popd

:: 4. Start React Frontend in a separate window
echo [3/3] Starting React + Vite Frontend on http://localhost:5173 ...
pushd "%~dp0frontend"
start "TOC ERP - React Frontend (Port 5173)" cmd /k "npm run dev"
popd

:: 5. Wait 3 seconds and open in default browser
timeout /t 3 /nobreak >nul
start http://localhost:5173

echo.
echo ========================================================
echo   ALL SERVICES STARTED SUCCESSFULLY!
echo   - ERP Backend:  http://127.0.0.1:8000
echo   - React UI:     http://localhost:5173
echo.
echo   Super Admin:    admin@totalofficecenter.com
echo   Password:       Admin@1234
echo ========================================================
pause
