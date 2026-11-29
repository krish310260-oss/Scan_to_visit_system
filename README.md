Scan-to-Visit System

A lightweight, client-side Scan-to-Visit System designed to streamline visitor check-ins and real-time queue/display management using QR code technology. Visitors can scan a generated QR code to register their visit, while a dedicated display screen dynamically updates and tracks visitor entries.

📋 Table of Contents

Project Overview

Key Features

Tech Stack

Project Structure

Setup & Installation

Usage Guide

🎯 Project Overview

The Scan-to-Visit System eliminates manual paper logbooks by offering a seamless, contactless visitor management workflow. Built with pure HTML, CSS, and Vanilla JavaScript, the system operates without heavy backend dependencies, making it fast, portable, and easy to deploy on any local network or static web host.

The application consists of two primary interfaces:

Main Portal (index.html): Used for generating dynamic QR codes, handling visitor registration forms, and managing visit logs.

Live Display Board (display.html): A dedicated screen interface that displays real-time visitor check-ins, active queue status, and scannable QR codes for incoming guests.

✨ Key Features

Instant QR Code Generation: Powered by qrcode.js to dynamically generate scannable QR codes for quick mobile check-ins.

Contactless Visitor Registration: Dedicated visitor workflow (visitor.js) allowing guests to input their details smoothly via mobile devices.

Real-Time Display Dashboard: Live status screen (display.html & display.js) that reflects visitor entries and updates automatically.

Responsive & Clean UI: Custom styling (style.css) optimized for both desktop reception monitors and mobile visitor screens.

Zero-Build Architecture: Runs directly in modern web browsers without requiring Node.js, bundlers, or complex server configurations.

🛠️ Tech Stack

Frontend Markup: HTML5 (index.html, display.html)

Styling: CSS3 (css/style.css)

Logic & State Management: Vanilla JavaScript (ES6+) (app.js, display.js, visitor.js)

Libraries: qrcode.js (Local vendor script for offline-capable QR generation)

Version Control: Git

📂 Project Structure

Scan_to_visit_system/
├── css/
│   └── style.css          # Core styling, responsive layouts, and display board themes
├── js/
│   ├── vendor/
│   │   └── qrcode.js      # Third-party library for generating QR codes
│   ├── app.js             # Main application logic, state handling, and event listeners
│   ├── display.js         # Logic for real-time updates on the display screen
│   └── visitor.js         # Visitor form validation, submission, and QR scan handling
├── display.html           # Reception/Lobby live display interface
├── index.html             # Main entry point / Visitor check-in & management portal
└── README.md              # Project documentation


🚀 Setup & Installation

Because this project is built using pure client-side web technologies, setting it up takes less than a minute:

1. Clone or Extract the Repository

If cloning via Git:

git clone <repository-url>
cd Scan_to_visit_system


Or simply extract the Scan_to_visit_system.zip archive to your desired folder.

2. Run Locally

You can run the project using any local development server (recommended so browser storage/cross-tab sync and camera permissions work smoothly):

Using VS Code Live Server:

Open the Scan_to_visit_system folder in VS Code.

Right-click index.html and select "Open with Live Server".

Using Python:

python -m http.server 8000


Then open http://localhost:8000 in your browser.

📖 Usage Guide

Launch the Display Screen: Open display.html on a reception monitor or tablet. It will render the active QR code and live visitor feed.

Scan & Check-In: Have a visitor scan the QR code using their smartphone camera, or open index.html directly on a kiosk device.

Submit Visitor Details: Fill in the required visitor information and submit.

Live Sync: The entry is immediately processed by app.js / visitor.js and reflected on display.html via display.js.