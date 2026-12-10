@echo off
setlocal
title SIMTELE Aula - piloto local
chcp 65001 >nul
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Primero hay que instalar Node.js en este PC.
  echo Descarga oficial: https://nodejs.org/
  pause
  exit /b 1
)
node.exe "%~dp0inicio-local.cjs"
if errorlevel 1 pause
