@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

set "NODE_EXE="
where node >nul 2>nul
if not errorlevel 1 set "NODE_EXE=node"
if not defined NODE_EXE if exist "%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" set "NODE_EXE=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
if not defined NODE_EXE (
  echo Node.js not found. Install Node.js 18+ or run this from DSH with its bundled runtime.
  pause
  exit /b 1
)

if "%~1"=="" (
  "%NODE_EXE%" render\render.mjs --all --pack
) else (
  "%NODE_EXE%" render\render.mjs --pack %*
)
set "CODE=%ERRORLEVEL%"

echo.
echo Press any key to close...
pause >nul
exit /b %CODE%
