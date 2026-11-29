System Assumptions & Limitations

This document outlines the 16 core architectural, technical, and operational assumptions underlying the Scan-to-Visit System, derived directly from the codebase (index.html, display.html, js/app.js, js/visitor.js, js/display.js, and css/style.css). Each assumption includes the rationale behind the design choice and its corresponding system limitations.

1. Client-Side Storage as Primary Database (localStorage)

Assumption: All visitor records, visit counts, timestamps, and base64-encoded images can be reliably stored in the browser's localStorage under the key vps_data.

Reason: Eliminates the need for backend servers, databases, or API infrastructure, enabling a zero-build, instant-setup static web application.

Limitation: Browser localStorage is strictly capped (typically 5 MB to 10 MB per origin). High visitor traffic or large photo uploads will trigger a QuotaExceededError, preventing further check-ins until records are manually deleted.

2. Same-Browser / Same-Origin Architecture (BroadcastChannel)

Assumption: The Visitor Check-in portal (index.html) and the Lobby TV display (display.html) run within the same browser instance and origin (e.g., two tabs/windows on a reception kiosk or screen-mirrored setup).

Reason: Uses the browser's native BroadcastChannel('vps') API and window storage events for zero-latency, real-time slideshow updates without polling or WebSockets.

Limitation: If a visitor scans the QR code on their personal mobile phone, their phone maintains its own isolated localStorage. Without a centralized backend server, check-ins submitted on an external smartphone will not appear on the reception Lobby TV.

3. Network Hosting for QR Code Accessibility

Assumption: The application will be hosted on an accessible HTTP/HTTPS network URL (e.g., a local LAN IP like http://192.168.1.5:8000 or a public domain) or configured manually via the vps_checkin_url input.

Reason: The qrWorks() check explicitly flags file://, localhost, and 127.0.0.1 URLs because external mobile devices cannot resolve local loopback or file-system paths.

Limitation: Opening index.html directly from the file system (file://) renders a scannable QR code that fails to open on mobile devices unless a custom network URL is saved.

4. 10-Digit Numeric Mobile Number Standard

Assumption: Every visitor possesses and provides a valid 10-digit numeric mobile number (/^\d{10}$/), formatted primarily for regional standards (e.g., Indian mobile numbers, matching the en-IN clock locale in display.js).

Reason: Provides a simple, consistent primary key (visitor.mobile) to uniquely identify returning visitors without requiring passwords or OTP verification.

Limitation: International phone numbers with country codes (+91, +1), spaces, hyphens, or lengths other than 10 digits are rejected by the validation layer.

5. Mobile Number as Unique Identity (No Authentication)

Assumption: Entering an existing 10-digit mobile number accurately identifies a returning visitor (returning = !!visitor), incrementing their visit counter and appending new photos to their profile.

Reason: Keeps the check-in flow frictionless and fast (under 15 seconds) without requiring SMS OTPs, email verification, or login credentials.

Limitation: Anyone who knows or guesses another visitor's 10-digit mobile number can impersonate them, overwrite their display name (visitor.name = name.trim()), and append unauthorized photos to their profile.

6. Client-Side Image Downscaling & Compression

Assumption: Resizing uploaded images to a maximum dimension of 600px (CFG.maxDim = 600) and converting them to JPEG at 70% quality (0.7) preserves sufficient visual clarity for a lobby TV while keeping storage footprints small.

Reason: Raw smartphone photos (3 MB – 10 MB each) would exhaust localStorage after just one or two visitors. Canvas-based resizing shrinks images to ~30 KB – 80 KB each.

Limitation: High-resolution details are lost, and transparent PNG/WebP images lose their alpha transparency when re-encoded to image/jpeg.

7. Strict Upload Constraints (Max 3 Photos, 5 MB Each)

Assumption: Visitors will upload between 1 and 3 photos per check-in (CFG.maxFiles = 3), each under 5 MB (CFG.maxMB = 5), in JPEG, PNG, or WebP formats (CFG.types).

Reason: Prevents browser memory spikes during HTML5 <canvas> rendering and stops a single visitor from monopolizing the lobby slideshow queue.

Limitation: Modern smartphones shooting in HEIC/HEIF (default on iOS) or RAW formats, or burst photos exceeding 5 MB, will fail validation unless converted beforehand.

8. Sequential Promise Queue for Concurrent Uploads

Assumption: Wrapping processUpload in a chained promise (let queue = Promise.resolve()) prevents race conditions when multiple files or rapid submissions occur within the same tab.

Reason: Ensures read-modify-write cycles on localStorage happen sequentially rather than overwriting concurrent state changes.

Limitation: This queue only protects concurrency within a single browser tab; simultaneous writes from multiple open tabs could still cause minor state collisions in localStorage.

9. Priority Queue Slideshow Logic on Lobby TV

Assumption: Newly checked-in visitors expect immediate visual feedback on the lobby screen, followed by their earlier photos, before resuming the general rotation.

Reason: onNewUpload() pushes new photo IDs to the front of priorityQueue with a "New visitor" or "Welcome back" badge, followed by "Earlier photo" slides, playing each for 10 seconds (CFG.slideSec = 10).

Limitation: If several visitors check in back-to-back, priorityQueue is overwritten (priorityQueue = msg.newIds.map(...)) rather than appended, meaning the earlier new visitor's immediate spotlight is interrupted by the latest arrival.

10. Public Display Privacy & Explicit Consent

Assumption: Visitors understand and explicitly consent (#consent checkbox) to having their photos displayed publicly on a shared reception TV screen.

Reason: Satisfies basic privacy transparency by requiring opt-in consent before any image is processed or broadcast.

Limitation: Consent is self-declared via a UI checkbox; there is no automated content moderation (NSFW/offensive image filtering) before photos appear publicly on the TV.

11. Physical/Staff Access to the Management Table

Assumption: Either reception staff or the visitor themselves can access display.html to delete individual visitor records (Delete) or wipe all data (Delete all).

Reason: The consent notice states: "I can delete them at any time from the status table on the TV page."

Limitation: Because display.html has no admin login or PIN lock, any user who navigates to the Lobby TV tab can view partially masked mobile numbers (******1234) and delete other visitors' records or wipe the entire database.

12. Kiosk Browser Pre-Fill Behavior (vps_me)

Assumption: Storing the last checked-in visitor's ID in localStorage (ME_KEY = 'vps_me') improves user experience for returning visitors.

Reason: Automatically pre-fills the mobile number and name fields on index.html and displays a personalized "Welcome back" greeting.

Limitation: If index.html is used on a shared lobby kiosk tablet, the next visitor in line will see the previous visitor's name and phone number pre-filled in the form unless cleared.

13. Offline-First QR Code Generation

Assumption: Embedding a local copy of qrcode.js (js/vendor/qrcode.js) guarantees QR rendering even without an active internet connection.

Reason: Reception areas or local intranet setups may have restricted internet access, where external CDN scripts would fail.

Limitation: While QR generation works offline, the UI typography relies on Google Fonts (Bricolage Grotesque and DM Sans) loaded via external <link> tags, which will fall back to system fonts when offline.

14. Landscape Widescreen Aspect Ratio for Lobby TV

Assumption: The reception display screen is a landscape monitor or TV capable of rendering a 1.9 aspect ratio container (aspect-ratio: 1.9 in .tv-body) and supporting the Fullscreen API (requestFullscreen()).

Reason: Optimized for standard 16:9 / 16:10 reception televisions with blurred background fill (img.bg) so portrait smartphone selfies look clean without harsh black bars.

Limitation: Vertical/portrait digital signage displays may experience cramped caption placement or reduced image scaling.

15. Uninterrupted Kiosk Session (No Screen Sleep)

Assumption: The device running display.html is configured at the OS level to stay awake and not enter sleep mode or screen saver during business hours.

Reason: The application uses standard setTimeout and setInterval timers without implementing the browser Screen Wake Lock API (navigator.wakeLock).

Limitation: Standard tablets or laptops left unattended may dim or lock their screens, hiding the Lobby TV display.

16. Basic XSS Prevention via HTML Escaping

Assumption: Escaping user-supplied strings via esc() (&, <, >, ", ') before injecting them into innerHTML is sufficient to prevent Cross-Site Scripting (XSS) attacks.

Reason: Visitor names are rendered dynamically inside table cells (display.js) and TV captions without a frontend framework like React or Vue.

Limitation: Any future developer modifications that render user input without wrapping it in esc() could introduce DOM-based XSS vulnerabilities.