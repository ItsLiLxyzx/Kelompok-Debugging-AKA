@echo off
setlocal
cd /d "%~dp0backend"
if not exist "amazon-search.exe" (
    echo Executable belum ditemukan, membangun backend...
    go build -o amazon-search.exe .
    if errorlevel 1 exit /b 1
)
cd /d "%~dp0frontend"
echo Mem-build frontend dengan konfigurasi lokal...
call npm.cmd run build
if errorlevel 1 exit /b 1
cd /d "%~dp0backend"
echo Menjalankan server di http://localhost:8080 ...
start "" "http://localhost:8080"
amazon-search.exe
