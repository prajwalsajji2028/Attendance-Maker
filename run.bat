@echo off
title Chronos Timetable Planner
echo ========================================================
echo          LAUNCHING CHRONOS TIMETABLE PLANNER            
echo ========================================================
echo.

:: Ensure the command line context operates in the script directory
cd /d "%~dp0"

:: Check if node_modules exist, and install if missing
if not exist node_modules (
    echo Local node_modules folder is missing.
    echo Running offline installation from npm cache...
    call npm install --offline
    if %errorlevel% neq 0 (
        echo Offline installation failed. Attempting standard installation...
        call npm install
    )
)

echo.
echo Starting backend API server (port 5000) and Vite compiler (port 5173)...
echo Chronos will launch in your default web browser shortly.
echo.
echo [NOTE] Keep this command prompt window open while using the app.
echo        Press Ctrl+C inside this window to stop the servers.
echo ========================================================
echo.

:: Brief pause to let Vite spin up, then open browser
timeout /t 2 /nobreak >nul
start http://localhost:5173/

:: Start both servers concurrently
call npm start
