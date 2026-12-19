@echo off
setlocal
cd /d "%~dp0backend"
if not exist "amazon-search.exe" (
    echo Executable belum ditemukan, menjalankan build.bat terlebih dahulu...
    call "%~dp0build.bat"
    if errorlevel 1 exit /b 1
)
echo Menjalankan server di http://localhost:8080 ...
start "" "http://localhost:8080"
amazon-search.exe
