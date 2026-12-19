@echo off
setlocal
echo =========================================================
echo   Build Amazon Product Binary Search (Golang + React.js)
echo =========================================================

echo.
echo [1/3] Menginstal dependency Frontend (jika belum ada)...
cd /d "%~dp0frontend"
if not exist "node_modules" (
    call npm.cmd install
    if errorlevel 1 goto :error
)

echo.
echo [2/3] Mem-build Frontend React.js (Vite)...
call npm.cmd run build
if errorlevel 1 goto :error

echo.
echo [3/3] Mem-build Backend Golang (amazon-search.exe)...
cd /d "%~dp0backend"
go build -o amazon-search.exe .
if errorlevel 1 goto :error

echo.
echo =========================================================
echo   BUILD BERHASIL!
echo   Jalankan run.bat untuk membuka aplikasi di:
echo   http://localhost:8080
echo =========================================================
exit /b 0

:error
echo.
echo [ERROR] Build gagal! Periksa pesan error di atas.
exit /b 1
