System Architecture — Scan-to-Visit SystemThis document describes the technical architecture, technology stack, client-side data model, and real-time synchronization workflows of the Scan-to-Visit System, derived directly from the repository codebase.1. Architectural OverviewThe Scan-to-Visit System is a zero-backend, single-origin, client-side web application built with Vanilla JavaScript. It decouples the user experience into two distinct browser views sharing a unified core module (js/app.js):Visitor Check-in Portal (index.html + js/visitor.js): Handles visitor form input, client-side validation, HTML5 <canvas> image downscaling, local persistence, and scannable QR code generation.Lobby TV Display & Management Console (display.html + js/display.js): Renders a full-bleed widescreen slideshow with a priority interrupt queue, live clock, and an administrative visitor status table with instant deletion controls.2. Technology StackLayerTechnology / APIPurpose & Implementation DetailsMarkupHTML5Semantic multi-page layout (index.html, display.html), hidden file inputs (capture="environment"), and accessible forms.StylingCSS3 (Custom Properties, Grid, Flexbox)Responsive 2-column to 1-column layouts (css/style.css), glassmorphic sticky header, TV bezel simulation, and @media (prefers-reduced-motion).TypographyGoogle Fonts (Bricolage Grotesque, DM Sans)External font pairing with system-UI fallbacks (Segoe UI, system-ui, sans-serif).Core LogicVanilla JavaScript (ES6+)Modular architecture split across app.js (shared core), visitor.js (check-in controller), and display.js (TV & table controller).PersistenceWeb Storage API (localStorage)Stores visitor records, compressed base64 images, session identity, and custom QR target URLs.Cross-Tab SyncBroadcastChannel API & storage EventReal-time, zero-latency pub/sub messaging (BroadcastChannel('vps')) between the check-in tab and Lobby TV tab.Media ProcessingHTML5 <canvas> & URL.createObjectURLResizes uploaded photos (maxDim: 600px) and compresses them to image/jpeg (0.7 quality) before storage.QR Generationqrcode.js (Kazuhiko Arase, MIT)Local offline vendor library (js/vendor/qrcode.js) generating scalable inline <svg> QR codes.3. System Architecture Diagramflowchart TB
    subgraph Client_Browser["Client Browser (Same-Origin Context)"]
        direction TB

        subgraph Checkin_View["Visitor Check-in View (index.html)"]
            UI_Form["Check-in Form & Photo Picker<br/>(visitor.js)"]
            UI_QR_Card["QR Code Card & Link Override<br/>(visitor.js)"]
        end

        subgraph Shared_Core["Shared Core Engine (js/app.js)"]
            Validator["Validation & Sanitization<br/>validate(), esc(), maskMobile()"]
            Canvas_Engine["Canvas Image Resizer<br/>shrinkImage() -> 600px JPEG 0.7"]
            Upload_Queue["Serialized Promise Queue<br/>addPhotos() / processUpload()"]
            QR_Engine["QR SVG & URL Validator<br/>qrSVG(), qrWorks(), checkinURL()"]
            Storage_DAO["Storage Data Access Layer<br/>load() / save()"]
        end

        subgraph Storage_Layer["Browser Persistence (localStorage)"]
            DB_Data[("vps_data<br/>(Visitors & Base64 Photos)")]
            DB_Me[("vps_me<br/>(Last Visitor ID)")]
            DB_Link[("vps_checkin_url<br/>(Custom QR Target URL)")]
        end

        subgraph Sync_Bus["Inter-Tab Event Bus"]
            BC(("BroadcastChannel('vps')<br/>+ window 'storage' event"))
        end

        subgraph TV_View["Lobby TV & Admin View (display.html)"]
            Slideshow["Priority Slideshow Engine<br/>priorityQueue + loopIndex<br/>(display.js)"]
            Status_Table["Visitor Status Table & Delete<br/>renderStatus() (display.js)"]
            TV_Controls["Fullscreen & Live Clock<br/>(display.js)"]
        end
    end

    Phone(("Visitor Smartphone<br/>Camera")) -. "Scans QR SVG" .-> UI_QR_Card
    Phone -. "Scans Corner Badge" .-> Slideshow

    UI_Form --> Validator
    Validator --> Upload_Queue
    Upload_Queue --> Canvas_Engine
    Canvas_Engine --> Storage_DAO
    Storage_DAO <--> DB_Data
    Storage_DAO <--> DB_Me
    QR_Engine <--> DB_Link
    QR_Engine --> UI_QR_Card
    QR_Engine --> Slideshow

    Upload_Queue -- "notify({ type: 'new' })" --> BC
    Status_Table -- "deleteVisitor() / deleteAll()<br/>notify({ type: 'change' })" --> BC
    BC -- "onNewUpload() / onDataChanged()" --> Slideshow
    BC -- "renderStatus()" --> Status_Table
    Storage_DAO <--> Status_Table
    Storage_DAO --> Slideshow
4. Data Model (localStorage)The application uses three distinct localStorage keys to manage state without a backend database:4.1 Primary Database (vps_data)Stored as a serialized JSON string under STORAGE_KEY = 'vps_data'.{
  "visitors": [
    {
      "id": "m8x9k2a1b4c",
      "name": "Aarav Sharma",
      "mobile": "9876543210",
      "consent": true,
      "visits": 2,
      "first": 1735641000000,
      "last": 1735727400000,
      "photos": [
        {
          "id": "m8x9k2f9e1d",
          "src": "data:image/jpeg;base64,/9j/4AAQSkZJRg...",
          "at": 1735641000000
        }
      ]
    }
  ]
}
Entity-Relationship SchemaerDiagram
    VPS_DATA ||--o{ VISITOR : contains
    VISITOR ||--|{ PHOTO : owns

    VPS_DATA {
        string storageKey "vps_data"
    }

    VISITOR {
        string id PK "Base36 timestamp + random suffix"
        string name "Trimmed string (max 40 chars)"
        string mobile UK "10-digit numeric string (/^\\d{10}$/)"
        boolean consent "Explicit opt-in flag"
        number visits "Incremented on repeat mobile check-in"
        number first "Epoch ms of initial visit"
        number last "Epoch ms of most recent visit"
    }

    PHOTO {
        string id PK "Base36 timestamp + random suffix"
        string src "Resized Base64 JPEG Data URL (<=600px, q=0.7)"
        number at "Epoch ms of upload"
    }
    
4.2 Auxiliary State KeysKey ConstantlocalStorage KeyData TypeDescriptionME_KEYvps_mestring (Visitor id)Tracks the last checked-in visitor on the current browser to pre-fill #mobile and #name on index.html.LINK_KEYvps_checkin_urlstring (URL)Optional admin-configured LAN/public URL overriding location.href when encoding QR codes.5. Core Runtime Workflows5.1 Check-in & Instant TV Interrupt FlowsequenceDiagram
    actor Visitor
    participant VJS as visitor.js (index.html)
    participant AJS as app.js (Core)
    participant LS as localStorage
    participant BC as BroadcastChannel('vps')
    participant DJS as display.js (display.html)

    Visitor->>VJS: Enter mobile, name, select <=3 photos, check consent
    VJS->>AJS: addPhotos(name, mobile, consent, files)
    AJS->>AJS: validate() inputs & file constraints
    loop For each selected file
        AJS->>AJS: shrinkImage() via HTML5 Canvas (600px, JPEG 0.7)
    end
    AJS->>LS: load('vps_data') & upsert Visitor by mobile
    AJS->>LS: save('vps_data') & setItem('vps_me', visitor.id)
    AJS->>BC: postMessage({ type: 'new', newIds, prevIds, returning })
    BC-->>DJS: channel.onmessage
    DJS->>DJS: onNewUpload() -> populate priorityQueue
    DJS->>DJS: playNext() -> immediately render new photo on TV
    DJS->>DJS: renderStatus() -> update Visitor Status table

5.2 Slideshow Scheduling & Deletion SafetyPriority Queue (priorityQueue): When a new upload message arrives, newly uploaded photo.id entries are queued first with a "New visitor" or "Welcome back" tag, followed by the returning visitor's prevIds tagged "Earlier photo". Each slide displays for CFG.slideSec (10 seconds).Round-Robin Loop (loopIndex): Once priorityQueue drains, nextSlide() flattens all visitors[].photos[] and cycles sequentially via loopIndex++ % all.length.Deletion Integrity: Every slide lookup executes findPhoto(photoId) against live localStorage data. If a visitor is deleted via deleteVisitor(id) or deleteAll(), onDataChanged() immediately triggers renderStatus() and playNext(), skipping any orphaned IDs in priorityQueue.