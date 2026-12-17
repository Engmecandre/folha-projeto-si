@echo off
rem Liga o servidor do piloto neste computador (Windows).
rem Deixe a janela aberta enquanto a equipe usa o sistema.
chcp 65001 >nul
cd /d "%~dp0\.."
where py >nul 2>nul
if %errorlevel%==0 (
  py servidor\servidor.py servir --porta 8080
) else (
  python servidor\servidor.py servir --porta 8080
)
pause
