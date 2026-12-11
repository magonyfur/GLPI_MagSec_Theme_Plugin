@echo off
rem Runs tools\release.ps1 without changing PowerShell's execution policy.
rem Examples:
rem   tools\release.cmd -Version 1.0.0 -BuildOnly
rem   tools\release.cmd -Version 1.0.0
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0release.ps1" %*
exit /b %ERRORLEVEL%
