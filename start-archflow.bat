@echo off
title ArchFlow Studio
cd /d "%~dp0"
if not exist "server\node_modules" (
  echo First run: installing dependencies...
  call npm run install:all || goto :error
)
if not exist "server\.env" (
  copy "server\.env.example" "server\.env" >nul
  echo Created server\.env - edit it to set JWT_SECRET and the AI provider.
)
call npm run db:setup || goto :error
start "" http://localhost:5173
call npm run dev
goto :eof
:error
echo.
echo Something went wrong - see the messages above.
pause
