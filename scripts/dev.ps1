# ASRT Platform — Windows Local Development Helper
# Launches FastAPI backend (port 8000) and Next.js frontend (port 3000) in separate windows.

$Root = Split-Path -Parent $PSScriptRoot
Write-Host "Starting ASRT Platform from $Root..." -ForegroundColor Cyan

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\apps\api'; .\.venv\Scripts\Activate.ps1; uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$Root\apps\web'; npm run dev"

Write-Host "API Docs: http://127.0.0.1:8000/api/docs" -ForegroundColor Green
Write-Host "Website:  http://127.0.0.1:3000" -ForegroundColor Green
