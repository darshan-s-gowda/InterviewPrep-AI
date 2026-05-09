# ============================================================
# InterviewPrep AI Agent - Windows 11 Setup Script
# Run in PowerShell as Administrator if needed
# ============================================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host " InterviewPrep AI Agent - Setup Script  " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# Check Python is installed
Write-Host "`n[1/5] Checking Python installation..." -ForegroundColor Yellow
$pythonVersion = python --version 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Python not found. Install from https://python.org/downloads" -ForegroundColor Red
    exit 1
}
Write-Host "OK: $pythonVersion" -ForegroundColor Green

# Check Node.js is installed
Write-Host "`n[2/5] Checking Node.js installation..." -ForegroundColor Yellow
$nodeVersion = node --version 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Node.js not found. Install from https://nodejs.org" -ForegroundColor Red
    exit 1
}
Write-Host "OK: Node.js $nodeVersion" -ForegroundColor Green

# Backend setup
Write-Host "`n[3/5] Setting up Backend..." -ForegroundColor Yellow
Set-Location backend

# Create virtual environment
python -m venv venv
Write-Host "Virtual environment created" -ForegroundColor Green

# Activate and install packages
& .\venv\Scripts\Activate.ps1
pip install -r requirements.txt --quiet
Write-Host "Python packages installed" -ForegroundColor Green

# Create .env if it doesn't exist
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created backend/.env from example - EDIT IT WITH YOUR GEMINI API KEY!" -ForegroundColor Yellow
}

Set-Location ..

# Frontend setup
Write-Host "`n[4/5] Setting up Frontend..." -ForegroundColor Yellow
Set-Location frontend
npm install --silent
Write-Host "Node packages installed" -ForegroundColor Green

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created frontend/.env from example" -ForegroundColor Yellow
}

Set-Location ..

Write-Host "`n[5/5] Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "NEXT STEPS:" -ForegroundColor Yellow
Write-Host "1. Edit backend\.env and add your GEMINI_API_KEY" -ForegroundColor White
Write-Host "   Get one from: https://makersuite.google.com/app/apikey" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Start BACKEND (PowerShell window 1):" -ForegroundColor White
Write-Host "   cd backend" -ForegroundColor Gray
Write-Host "   venv\Scripts\activate" -ForegroundColor Gray
Write-Host "   python app.py" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Start FRONTEND (PowerShell window 2):" -ForegroundColor White
Write-Host "   cd frontend" -ForegroundColor Gray
Write-Host "   npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Open http://localhost:5173 in your browser" -ForegroundColor White
Write-Host "========================================" -ForegroundColor Cyan
