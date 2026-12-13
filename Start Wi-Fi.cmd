@echo off
cd /d "%~dp0"
title Cozyplay - Same Wi-Fi
echo Keep this window open. Press Ctrl+C to stop sharing.
node server.mjs --open
if errorlevel 1 pause
