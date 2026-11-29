Manual Test Suite & Execution Results — Scan-to-Visit System

This document contains 20 comprehensive manual test cases designed to verify every functional, validation, real-time synchronization, privacy, and UI requirement of the Scan-to-Visit System (index.html, display.html, js/app.js, js/visitor.js, js/display.js, and css/style.css).

📊 Test Execution Summary

Total Test Cases: 20

Passed: 20

Failed: 0

Environment: Local HTTP Server (http://127.0.0.1:8000), Modern Chromium/Firefox Browser (Desktop & Mobile Emulation)

🧪 Functional & Validation Test Cases (Visitor Check-in — index.html)

TC-01: Valid New Visitor Check-in (Single Photo)

Module: js/visitor.js, js/app.js (validate, processUpload)

Preconditions: localStorage (vps_data) is empty.

Test Steps:

Open index.html.

Enter a valid 10-digit mobile number (e.g., 9876543210).

Enter a valid name (e.g., Rohan Patel).

Click Gallery / Drive and select 1 valid JPEG image under 5 MB.

Tick the consent checkbox.

Click Check in.

Expected Result:

Form submits without validation errors.

Green confirmation message displays: "Thanks, Rohan Patel! Your photo is now playing on the lobby TV."

Thumbnail preview box resets to "No photos selected yet".

vps_data stores 1 visitor (visits: 1) with 1 compressed base64 JPEG photo, and vps_me stores the visitor's id.

Status: ✅ Pass

TC-02: Multiple Photo Upload & Maximum 3-Photo Limit

Module: js/visitor.js (addFiles), js/app.js (CFG.maxFiles)

Preconditions: On index.html with no photos selected.

Test Steps:

Select 2 images via Gallery / Drive.

Select 2 more images via Gallery / Drive (total 4 selected).

Expected Result:

addFiles() slices the array to CFG.maxFiles (3), displaying exactly 3 square thumbnails inside #drop.

The 4th file is ignored without crashing the UI.

Status: ✅ Pass

TC-03: Interactive Thumbnail Removal Before Upload

Module: js/visitor.js (renderPreview)

Preconditions: 3 photo thumbnails are displayed in #drop.

Test Steps:

Click on the middle thumbnail image in the preview grid.

Click on the remaining thumbnails one by one.

Expected Result:

Clicking a thumbnail immediately removes it from the picked array and re-renders the grid.

Once all thumbnails are removed, #drop displays "No photos selected yet".

Status: ✅ Pass

TC-04: Mobile Number Validation (Non-10-Digit / Non-Numeric Input)

Module: js/app.js (validate)

Preconditions: Name entered, 1 valid photo selected, consent checked.

Test Steps:

Enter 98765 (5 digits) in #mobile and click Check in.

Enter 98765abcde (alphanumeric) in #mobile and click Check in.

Expected Result:

Submission is blocked.

Red error banner (#msg.err) displays: "Mobile number must be 10 digits."

Status: ✅ Pass

TC-05: Name Validation (Empty, Whitespace-Only & Over 40 Characters)

Module: js/app.js (validate)

Preconditions: Valid 10-digit mobile entered, 1 photo selected, consent checked.

Test Steps:

Leave #name blank or enter "    " (spaces only) and click Check in.

Enter a 45-character string in #name and click Check in.

Expected Result:

For blank/spaces: Error displays "Please enter your name."

For >40 chars (if bypassed via DOM): Error displays "Name must be 40 characters or fewer."

Status: ✅ Pass

TC-06: Mandatory Consent Checkbox Enforcement

Module: js/app.js (validate)

Preconditions: Valid mobile, name, and 1 photo selected; #consent is unchecked.

Test Steps:

Click Check in without ticking the consent checkbox.

Expected Result:

Upload does not proceed; no data is saved to localStorage.

Error message displays: "Please tick the consent box."

Status: ✅ Pass

TC-07: Missing Photo Validation

Module: js/app.js (validate)

Preconditions: Valid mobile, name, and consent checked; 0 photos selected.

Test Steps:

Click Check in with "No photos selected yet".

Expected Result:

Upload is rejected with error message: "Please choose at least 1 photo."

Status: ✅ Pass

TC-08: Unsupported File Type & Oversized File (>5 MB) Validation

Module: js/app.js (validate, CFG.types, CFG.maxMB)

Preconditions: Valid mobile, name, and consent checked.

Test Steps:

Attempt to upload a .gif or .pdf file.

Attempt to upload a valid .jpg file larger than 5 MB.

Expected Result:

Unsupported MIME type triggers: "<filename>: only JPG, PNG or WebP files are allowed."

Oversized file triggers: "<filename>: larger than 5 MB."

Status: ✅ Pass

TC-09: Client-Side Canvas Image Downscaling & Compression

Module: js/app.js (shrinkImage)

Preconditions: Browser DevTools Application/Storage tab open.

Test Steps:

Upload a high-resolution image (e.g., 4000x3000 px, ~3.5 MB).

Inspect the saved src Data URL inside localStorage['vps_data'].

Expected Result:

Image dimensions are proportionally scaled so the longest edge is 600px (CFG.maxDim = 600).

Output Data URL starts with data:image/jpeg;base64, and occupies <100 KB in localStorage.

Status: ✅ Pass

TC-10: Returning Visitor Detection & Form Pre-fill

Module: js/visitor.js, js/app.js (processUpload)

Preconditions: Visitor "Rohan Patel" (9876543210) has already checked in once with 1 photo.

Test Steps:

Reload index.html.

Observe the form fields and subtitle (#sub).

Select 1 new photo, check consent, and click Check in.

Expected Result:

On reload, #mobile and #name auto-fill with 9876543210 and Rohan Patel.

Subtitle displays: "Welcome back, Rohan Patel! Your 1 earlier photo(s) will play too."

After check-in, confirmation reads: "Welcome back, Rohan Patel! Your photo is now playing on the lobby TV."

Visitor's visits count increments to 2 and total photos array length becomes 2.

Status: ✅ Pass

📺 Lobby TV Slideshow, Real-Time Sync & Admin Test Cases (display.html)

TC-11: Lobby TV Idle Screen State

Module: js/display.js (idleScreen, playNext)

Preconditions: vps_data has 0 visitors/photos.

Test Steps:

Open display.html.

Expected Result:

TV screen renders the gradient idle screen displaying "Welcome" and "Please have a seat, we'll be right with you."

Bottom-right corner shows the scannable QR badge ("Scan to check-in").

Status table displays "No visitors yet."

Status: ✅ Pass

TC-12: Real-Time Cross-Tab Check-in Interrupt (BroadcastChannel)

Module: js/app.js (notify), js/display.js (onNewUpload, priorityQueue)

Preconditions: display.html is open in Tab 1 (playing idle or existing loop); index.html is open in Tab 2.

Test Steps:

Complete a new visitor check-in in Tab 2.

Immediately observe Tab 1 (display.html) without refreshing.

Expected Result:

Within <1 second, Tab 1 interrupts its current timer and immediately displays the new visitor's photo with a "New visitor" caption pill.

The Visitor Status table below the TV automatically adds the new visitor row.

Status: ✅ Pass

TC-13: Returning Visitor Priority Queue Ordering

Module: js/display.js (onNewUpload, nextSlide)

Preconditions: Visitor has 1 existing photo (P1) and checks in again with 1 new photo (P2).

Test Steps:

Submit check-in for the returning visitor on index.html.

Watch the Lobby TV screen (display.html) for 25 seconds (CFG.slideSec = 10 seconds per slide).

Expected Result:

Slide 1 (0–10s): Plays new photo P2 with caption tag "Welcome back".

Slide 2 (10–20s): Plays previous photo P1 with caption tag "Earlier photo".

Slide 3 (20s+): Resumes normal round-robin slideshow without tags.

Status: ✅ Pass

TC-14: Individual Visitor Deletion & Immediate Slideshow Skip

Module: js/app.js (deleteVisitor), js/display.js (onDataChanged, nextSlide)

Preconditions: Visitor A's photo is currently playing on display.html.

Test Steps:

Click the red Delete button in Visitor A's row in the Visitor Status table.

Click OK on the confirmation prompt ("Delete all photos of this visitor?").

Expected Result:

Visitor A is removed from localStorage['vps_data'] and disappears from the status table.

The TV screen immediately stops displaying Visitor A's photo and advances to the next available slide (or idle screen if none remain).

Status: ✅ Pass

TC-15: Bulk Reset ("Delete all") Functionality

Module: js/app.js (deleteAll), js/display.js

Preconditions: Multiple visitors exist in the Visitor Status table.

Test Steps:

Click Delete all above the status table.

Confirm the dialog ("Delete all visitors and photos?").

Expected Result:

All visitor records and photos are wiped ({ visitors: [] }), vps_me is cleared, the table shows "No visitors yet.", and the TV reverts to the idle "Welcome" screen.

Status: ✅ Pass

TC-16: Privacy Masking & XSS Escaping in Status Table

Module: js/app.js (maskMobile, esc), js/display.js (renderStatus)

Preconditions: Check in with name <script>alert('xss')</script> (or <b>Test</b>) and mobile 9876543210.

Test Steps:

View the visitor's caption on the TV and row in the status table on display.html.

Expected Result:

Mobile number renders masked as ******3210.

HTML tags in the name are rendered as literal escaped text (<b>Test</b>) with zero script execution.

Status: ✅ Pass

🔗 QR Code, Controls & Responsive Layout Test Cases

TC-17: Localhost / file:// QR Warning Detection

Module: js/app.js (qrWorks, qrHint)

Preconditions: App opened via http://localhost:8000/index.html or file:// with no saved custom URL.

Test Steps:

Inspect #qrHint on index.html and display.html.

Expected Result:

A scannable QR SVG is still rendered, and #qrHint displays in red (#c0392b): "This link only opens on this computer. Host the site on a server, or enter your own link below so phones can open it."

Status: ✅ Pass

TC-18: Custom Network QR Link Persistence

Module: js/app.js (saveCheckinURL, checkinURL, qrSVG)

Preconditions: App running locally.

Test Steps:

Enter http://192.168.1.25:8000/index.html into #linkInput on display.html and click Save QR link.

Reload display.html and open index.html.

Expected Result:

vps_checkin_url is saved in localStorage.

Warning text clears and #qrHint displays http://192.168.1.25:8000/index.html in neutral muted text.

Both the TV corner badge QR and index.html QR card encode the updated LAN URL.

Status: ✅ Pass

TC-19: Lobby TV Live Clock & Fullscreen Toggle

Module: js/display.js (updateClock, #fs)

Preconditions: display.html open on a desktop browser.

Test Steps:

Observe #clock in the top-right bar of the TV frame for 5 seconds.

Click the Fullscreen button (#fs).

Expected Result:

#clock updates every second in en-IN locale time format.

Clicking Fullscreen expands the .tv container to fill the monitor screen cleanly.

Status: ✅ Pass

TC-20: Responsive Mobile & Tablet Viewport Adaptation

Module: css/style.css (@media (max-width: 860px), @media (max-width: 520px))

Preconditions: Open index.html and display.html in browser responsive design mode.

Test Steps:

Resize viewport to 768px (Tablet) and 375px (Mobile).

Check layout alignment, button tap targets, and table scrolling.

Expected Result:

At <=860px, .checkin collapses from 2 columns to a single vertical stack (intro -> form -> qr).

At <=520px, .qr-card stacks vertically, .brand span hides to keep the top nav compact, and .table-scroll enables smooth horizontal scrolling on display.html without page overflow.

Status: ✅ Pass