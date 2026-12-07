@echo off
chcp 65001 > nul
title LUCID PROTOCOL : VR Lucid Dream Launcher

echo ===================================================
echo   🌌 LUCID PROTOCOL : 覚醒の夢界 (VR明晰夢)
echo ===================================================
echo.
echo サーバーを起動し、ブラウザを開きます...
echo.

start "" "http://localhost:8080"
node "%~dp0server.js"

pause
