@echo off
rem Cadastra as pessoas do piloto com a mesma senha inicial (pergunta a senha).
chcp 65001 >nul
cd /d "%~dp0\.."
where py >nul 2>nul
if %errorlevel%==0 (set PY=py) else (set PY=python)
%PY% servidor\servidor.py piloto "Arthur" "André" "Marcos" "Gustavo" "Murilo"
%PY% servidor\servidor.py usuarios
pause
