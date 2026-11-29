AI Development & Interaction Log

This document records the structured AI-assisted development workflow used to design, build, debug, and refine the Scan-to-Visit System. It includes 8 chronological prompt-and-response interaction templates mapped directly to the codebase modules, followed by 2 critical implementation issues identified and resolved during development.

📋 Interaction Templates (Development Phases)

1. System Architecture & State Design

Module: js/app.js (Sections 1–4)

Prompt Used:

"Design a zero-backend, client-side architecture for a Scan-to-Visit Lobby Check-in system using Vanilla JavaScript. It needs two views: a visitor check-in page (index.html) and a live lobby TV screen (display.html). Use localStorage for persistence and BroadcastChannel for instant cross-tab updates without polling."

AI Output / Implementation Summary:

Defined the centralized configuration object CFG (maxFiles: 3, maxMB: 5, slideSec: 10, maxDim: 600).

Structured the JSON schema under STORAGE_KEY = 'vps_data' ({ visitors: [ { id, name, mobile, consent, visits, first, last, photos: [...] } ] }).

Implemented BroadcastChannel('vps') with helper notify(msg) to push new and change events immediately from the check-in tab to the TV tab.

Verification: Verified that opening both HTML files in separate tabs under the same origin triggers instant updates upon storage mutation.

2. Input Validation & Security Sanitization

Module: js/app.js (Sections 2 & 5)

Prompt Used:

"Write a strict client-side validation function for visitor check-in accepting name, mobile, consent, and files. Enforce a 10-digit numeric mobile number, max 40-char name, mandatory consent checkbox, and up to 3 image files (JPG, PNG, WebP) under 5 MB each. Also add HTML escaping and mobile masking utilities."

AI Output / Implementation Summary:

Created validate() returning an array of human-readable error strings checked via /^\d{10}$/, MIME type whitelisting (CFG.types), and byte-size checks.

Added esc() to sanitize user-input strings (&, <, >, ", ') before innerHTML rendering to prevent XSS.

Added maskMobile() to display privacy-safe numbers (******1234) on the public status table.

Verification: Tested invalid inputs (9-digit numbers, empty names, unchecked consent, .gif/.pdf files, >5 MB files) and confirmed descriptive error rendering in #msg.

3. Client-Side Canvas Image Compression & Upload Queue

Module: js/app.js (Sections 6 & 7)

Prompt Used:

"Smartphone photos will quickly hit the 5 MB localStorage quota. Write an HTML5 <canvas> image resizer that scales images down to a max dimension of 600px and exports them as 0.7 quality JPEGs. Wrap the upload flow in a promise queue so rapid submissions never overwrite each other."

AI Output / Implementation Summary:

Implemented shrinkImage(file) using URL.createObjectURL(), aspect-ratio-preserving scaling (Math.min(1, CFG.maxDim / Math.max(img.width, img.height))), and canvas.toDataURL('image/jpeg', 0.7).

Built a sequential promise chain (let queue = Promise.resolve()) in addPhotos() to serialize read-modify-write operations on localStorage.

Added returning-visitor detection (data.visitors.find(v => v.mobile === mobile)) to increment visits and append new photos to existing profiles.

Verification: Uploaded 3 high-res (4 MB+) images; confirmed base64 output size dropped to ~45 KB per image and QuotaExceededError is gracefully caught.

4. Offline QR Code Generation & URL Validation

Module: js/app.js (Section 9) & js/vendor/qrcode.js

Prompt Used:

"Integrate a lightweight, offline-capable QR code generator that renders an SVG pointing to the check-in page. Include a warning check if the current URL uses file:// or localhost (since phones can't scan local links) and allow saving a custom LAN/public URL in localStorage."

AI Output / Implementation Summary:

Integrated qrcode.js (MIT) and wrote qrSVG() using qrcode(0, 'M') and createSvgTag({ scalable: true, margin: 2 }).

Built checkinURL() and saveCheckinURL() backed by LINK_KEY = 'vps_checkin_url'.

Implemented qrWorks() regex check (!/^file:|\/\/(localhost|127\.0\.0\.1)/) to display actionable helper hints via qrHint().

Verification: Tested rendering on file:// vs custom http://192.168.1.5:8000/index.html; confirmed dynamic SVG updates and warning color shifts.

5. Visitor Check-in UI & Thumbnail Preview Workflow

Module: index.html & js/visitor.js

Prompt Used:

"Build the mobile-first visitor check-in interface (index.html and visitor.js). Support separate Camera (capture='environment') and Gallery triggers, interactive thumbnail previews where clicking removes a photo, and automatic form pre-filling for returning visitors on the same browser."

AI Output / Implementation Summary:

Created dual hidden <input type="file"> triggers (#cam and #gal) linked to custom SVG-icon buttons (#camBtn, #galBtn).

Built renderPreview() to generate object URLs for selected images in .thumbs with click-to-splice removal.

Added returning visitor lookup via ME_KEY = 'vps_me' to pre-fill #mobile and #name and display a personalized welcome-back subtitle.

Verification: Verified selecting 2 photos from gallery + 1 from camera caps properly at CFG.maxFiles = 3, and clicking any thumbnail removes it cleanly.

6. Lobby TV Priority Slideshow & Idle State

Module: display.html & js/display.js

Prompt Used:

"Develop the Lobby TV screen (display.html and display.js) with a live en-IN clock, fullscreen toggle, and a smart slideshow engine. When a visitor checks in, interrupt the normal loop to play their new photos immediately with a 'New visitor' or 'Welcome back' badge, followed by their earlier photos."

AI Output / Implementation Summary:

Implemented priorityQueue alongside loopIndex in nextSlide() so newly uploaded IDs play first (tag: 'New visitor' | 'Welcome back'), followed by prevIds (tag: 'Earlier photo'), before returning to round-robin rotation.

Added findPhoto(photoId) inside nextSlide() to automatically skip photos that were deleted while queued.

Styled dual-layered photo rendering (img.bg blurred backdrop + img.main contained foreground) plus an idleScreen() fallback when no photos exist.

Verification: Simulated a new check-in while an existing loop was running; verified immediate slideshow interruption and badge transitions every 10 seconds.

7. Visitor Status Management & Privacy Controls

Module: display.html & js/display.js

Prompt Used:

"Add a real-time Visitor Status table below the Lobby TV showing name, masked mobile, visitor type tag (New/Returning), photo count, visit count, consent status, last visit timestamp, and individual/bulk Delete buttons that immediately remove photos from the active slideshow."

AI Output / Implementation Summary:

Implemented renderStatus() populating #rows with semantic status pills (.tag.ret, .tag.yes, .tag.no).

Wired event delegation on #rows for deleteVisitor(id) and #clearAll for deleteAll(), triggering onDataChanged() to immediately refresh both the table and active TV slide.

Verification: Deleted an active visitor whose photo was currently on the TV screen; confirmed immediate removal from the DOM table and instant skip to the next slide.

8. Responsive Design System & Accessibility Polish

Module: css/style.css

Prompt Used:

"Create a cohesive CSS design system using custom properties (--brand: #2b4cff, --navy: #0a1230), Bricolage Grotesque + DM Sans typography, responsive grid layouts for desktop/tablet/mobile (860px and 520px breakpoints), and prefers-reduced-motion support."

AI Output / Implementation Summary:

Engineered CSS variables in :root, glassmorphic sticky navigation (.top), realistic TV bezel and stand styling (.tv, .stand), and smooth fade transitions (@keyframes fade).

Added responsive media queries collapsing .checkin from a 2-column grid to a single column on mobile screens and honoring @media (prefers-reduced-motion: reduce).

Verification: Tested across 1440px desktop, 768px tablet, and 375px mobile viewports with zero horizontal overflow.

🐛 Identified Implementation Issues & Resolutions

Issue 1: Race Condition & Storage Quota Exhaustion During Multi-Photo Uploads

Symptom / Root Cause:
During initial testing, uploading 3 high-resolution smartphone photos (3–5 MB each) simultaneously caused two critical failures:

Raw base64 strings exceeded the browser's ~5 MB localStorage limit on the very first visitor, throwing an uncaught DOMException: QuotaExceededError.

Parallel FileReader callbacks read stale localStorage snapshots before earlier promises finished saving, causing the last photo to overwrite earlier photos in the same batch.

Resolution Applied (js/app.js):

Introduced client-side downscaling in shrinkImage(file) (CFG.maxDim = 600, JPEG quality 0.7), reducing payload size by ~95%.

Wrapped processUpload() inside a serialized promise chain (let queue = Promise.resolve()) and added a try { save(data); } catch { ... } block returning a clean user-facing error ("Storage is full. Please delete some photos first.").

Issue 2: Unscannable file:// / localhost QR Codes & Stale Deleted-Photo References

Symptom / Root Cause:

When testing locally via file:///.../index.html or http://localhost:8000, the generated QR code encoded a local computer path that failed to load when scanned with a smartphone camera.

If an admin deleted a visitor from the status table while their photo IDs were still sitting in priorityQueue, playNext() attempted to render undefined image sources, breaking the TV display.

Resolution Applied (js/app.js & js/display.js):

Added qrWorks() validation and an inline URL override field (#linkInput + #linkSave) on both index.html and display.html so administrators can save a LAN IP (e.g., http://192.168.1.5:8000/index.html) or hosted URL.

Updated nextSlide() in js/display.js to validate every queued item via findPhoto(item.id) inside a while loop, automatically skipping deleted photos and calling onDataChanged() immediately upon deletion.