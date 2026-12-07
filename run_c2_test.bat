@echo off
chcp 65001 > nul
title LUCID PROTOCOL : C2 Test Suite Runner

echo ===================================================
echo   🧪 LUCID PROTOCOL : C2 条件網羅テスト実行
echo ===================================================
echo.
echo [1] Node.js 単体テスト (C2 Condition Coverage) を実行中...
echo.
node --test test/c2_coverage.test.mjs

echo.
echo ===================================================
echo [2] ブラウザで C2（覚醒状態）即時テストモードを起動します...
echo     URL: http://localhost:8080/?c2=1
echo ===================================================
echo.

start "" "http://localhost:8080/?c2=1"
node server.js

pause
