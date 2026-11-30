@echo off
echo ========================================================
echo     MediSure AI - MERN Stack Setup & Quick Start
echo ========================================================
echo.

cd /d "%~dp0"

echo 1. Checking MongoDB service...
sc query MongoDB | find "RUNNING" >nul
if %errorlevel% equ 0 (
    echo [OK] MongoDB is running.
) else (
    echo [NOTE] Please ensure MongoDB is started on localhost:27017
)
echo.

echo 2. Installing Server dependencies...
cd server
call npm install
echo.

echo 3. Seeding Database with demo users and policy vectors...
call npm run seed
echo.

echo 4. Installing Client dependencies...
cd ..\client
call npm install
echo.

echo ========================================================
echo   Setup Complete!
echo
echo   To launch MediSure AI:
echo   - Terminal 1: cd server ^&^& npm run dev
echo   - Terminal 2: cd client ^&^& npm run dev
echo
echo   Demo Accounts:
echo   - Doctor:  doctor_demo  / password123
echo   - Patient: patient_demo / password123
echo   - Admin:   admin_demo   / password123
echo ========================================================
pause
