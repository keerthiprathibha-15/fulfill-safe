@echo off
echo FulfillSafe Setup Script
echo =======================

echo.
echo Setting up Backend...
cd backend
python -m venv venv
call venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
echo Backend setup complete!
echo.

echo Setting up Frontend...
cd ..\frontend
call npm install
echo Frontend setup complete!
echo.

echo Setup complete!
echo.
echo To run the application:
echo 1. Backend: cd backend, call venv\Scripts\activate, python main.py
echo 2. Frontend: cd frontend, npm run dev
echo.
pause
