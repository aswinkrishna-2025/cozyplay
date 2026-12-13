@echo off
cd /d "%~dp0"
title Cozyplay - Online
set "PATH=%PATH%;%ProgramFiles%\Tailscale"
where tailscale >nul 2>&1
if errorlevel 1 (
 echo First time setup: install Tailscale for Windows and sign in.
 echo https://tailscale.com/download/windows
 echo Then run Start Online again.
 pause
 exit /b 1
)
echo Allow Funnel in the setup link below if prompted.
echo Keep this window open. Press Ctrl+C to stop sharing.
node server.mjs --online --open
if errorlevel 1 pause
