# ============================================================
# InterviewPrep AI Agent - GitHub Push Script (Windows)
# ============================================================

param(
    [string]$message = "Update InterviewPrep AI Agent"
)

Write-Host "Pushing to GitHub..." -ForegroundColor Cyan

# Initialize git if not already done
if (-not (Test-Path ".git")) {
    git init
    Write-Host "Git initialized" -ForegroundColor Green
}

# Add all files
git add .

# Commit
git commit -m $message

# Set main as default branch
git branch -M main

# Push (you need to set remote first)
Write-Host ""
Write-Host "If this is your first push, run:" -ForegroundColor Yellow
Write-Host "git remote add origin https://github.com/YOUR_USERNAME/interviewprep-ai.git" -ForegroundColor White
Write-Host "git push -u origin main" -ForegroundColor White
Write-Host ""
Write-Host "For subsequent pushes:" -ForegroundColor Yellow
Write-Host "git push origin main" -ForegroundColor White
