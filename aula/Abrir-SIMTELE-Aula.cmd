@echo off
setlocal
title SIMTELE Aula - piloto local
chcp 65001 >nul
set "SIMTELE_NODE="
if exist "%~dp0node.exe" set "SIMTELE_NODE=%~dp0node.exe"
if not defined SIMTELE_NODE if exist "%ProgramFiles%\nodejs\node.exe" set "SIMTELE_NODE=%ProgramFiles%\nodejs\node.exe"
if not defined SIMTELE_NODE if exist "%ProgramW6432%\nodejs\node.exe" set "SIMTELE_NODE=%ProgramW6432%\nodejs\node.exe"
if not defined SIMTELE_NODE if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "SIMTELE_NODE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
if not defined SIMTELE_NODE for /f "delims=" %%N in ('where node.exe 2^>nul') do if not defined SIMTELE_NODE set "SIMTELE_NODE=%%N"
if not defined SIMTELE_NODE (
  echo No se ha encontrado node.exe en el PATH ni en las carpetas habituales.
  echo Si Node.js se instalo en una ubicacion personalizada, vuelve a iniciar sesion en Windows.
  echo Si el problema sigue, comunica este mensaje al responsable informatico.
  pause
  exit /b 1
)
"%SIMTELE_NODE%" "%~dp0inicio-local.cjs"
if errorlevel 1 pause
