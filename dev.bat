@echo off
setlocal
echo Menjalankan mode development (Backend Go :8080 + Frontend Vite :5173)...
start "Go Backend (:8080)" cmd /k "cd /d "%~dp0backend" && go run ."
start "React Frontend (:5173)" cmd /k "cd /d "%~dp0frontend" && npm.cmd run dev"
timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"
