# Quick Setup Guide

## Step 1: Install Python

If Python is not installed:

1. Download Python from: https://www.python.org/downloads/
2. **IMPORTANT**: During installation, check the box "Add Python to PATH"
3. Click "Install Now"
4. Wait for installation to complete

## Step 2: Run the Application

### Option A: Using the batch file (Windows)
Double-click `run.bat` or run it from command prompt:
```bash
run.bat
```

### Option B: Manual setup
Open PowerShell or Command Prompt in this folder and run:

```bash
# Install dependencies
pip install Flask Werkzeug

# Run the application
python app.py
```

## Step 3: Open the Website

Once the server starts, you'll see:
```
 * Running on http://127.0.0.1:5000
```

Open your web browser and go to:
```
http://localhost:5000
```

## Troubleshooting

**If you see "Python was not found":**
- Python is not installed or not in PATH
- Reinstall Python and make sure to check "Add Python to PATH"
- Or manually add Python to your system PATH

**If you see "pip is not recognized":**
- Try: `python -m pip install Flask Werkzeug`

**If port 5000 is already in use:**
- Change the port in `app.py` (line 160): `app.run(debug=True, host='0.0.0.0', port=5001)`

## Need Help?

Make sure:
1. Python is installed (check with: `python --version`)
2. Dependencies are installed (Flask and Werkzeug)
3. You're in the correct directory
4. No firewall is blocking port 5000

