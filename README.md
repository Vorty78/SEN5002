# Energy Usage Tracker for Student Accommodations

A demo app for tracking energy consumption in shared student housing.

## Features

- Client dashboard showing energy trends, contributions, and savings suggestions
- Server API collects usage records from manual input or simulated IoT data
- Analytics endpoint computes totals, highest and lowest contributors, and average per person
- Responsive visualization using Chart.js

## Run locally

1. Open a terminal in `energy-tracker`
2. Install dependencies:
   ```bash
   npm install
   ```
   If PowerShell blocks scripts, use:
   ```powershell
   & "C:\Program Files\nodejs\npm.cmd" install
   ```
3. Start the server:
   ```bash
   npm start
   ```
   Or use:
   ```powershell
   & "C:\Program Files\nodejs\npm.cmd" start
   ```
4. Open `http://localhost:3000`

## Login credentials

Use any of these student accounts with password `12345`:

- `st48392017@outlook.cardiffmet.ac.uk`
- `st15739204@outlook.cardiffmet.ac.uk`
- `st90283471@outlook.cardiffmet.ac.uk`
- `st31028567@outlook.cardiffmet.ac.uk`

## Project structure

- `server.js` — Express backend and analytics logic
- `public/index.html` — Client dashboard UI
- `public/styles.css` — Visual styling
- `public/app.js` — Client data loading and chart rendering

## Learning outcomes

- IoT-style data ingestion and server-side analytics
- Data visualization with Chart.js
- Real-time UI refresh after manual input
- Understanding batch history vs. live consumption patterns
