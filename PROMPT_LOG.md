# Engineering Prompt & Design Log (`PROMPT_LOG.md`)

This document captures the architectural prompts, regex & Luhn design decisions, collision edge-case resolutions, and verification criteria used to build **VaultMask** (`client-side-pii-sanitizer`).

---

## 1. Core Architecture Prompt & Zero-Network Constraints

**Objective:** Build a 100% browser-local PII Data Sanitization & Privacy Audit tool in React (Vite), Tailwind CSS, and `lucide-react` with zero outbound requests.

**Design Decisions:**
- **Pure Engine Separation:** Isolated all detection, checksum validation, and redaction logic into pure ES modules (`src/utils/luhn.js`, `src/utils/piiEngine.js`, `src/utils/csvHelper.js`) with zero DOM or React dependencies so every edge case can be tested directly in Vitest.
- **No External Assets:** Removed Google Fonts/CDN imports in `index.html` and CSS, relying strictly on local system UI and monospace font stacks so zero metadata or IP addresses ever leak to third-party servers.
- **Live Network Audit:** Instrumented `Header.jsx` and `App.jsx` with `window.performance.getEntriesByType('resource')` + `PerformanceObserver` to audit resource origins in real time and render `Network Audit: 0 Bytes Transmitted (100% Local)`.
- **Local File I/O:** Used native `FileReader.readAsText()` for `.txt`/`.csv` drag-and-drop and file picker ingestion, and `new Blob([...])` + `URL.createObjectURL()` (followed by `URL.revokeObjectURL()`) for sanitized downloads preserving the source extension.

---

## 2. Regex & Luhn Engineering Decisions

### 2.1 Credit Card Detection & Mandatory Luhn Validation (`src/utils/luhn.js`)
- **Challenge:** Naive `\d{16}` patterns falsely redact 16-digit shipment tracking IDs, order references, and warehouse batch numbers (`9988-7766-5544-3321`, `2345-6789-0123-4567`, `1234567890123456`), and overly broad `(?:\d[ -]?){12,18}\d` regexes can accidentally span across dates followed by numeric IDs (`2026-11-27 123456`).
- **Solution:**
  1. Constrained candidate card shapes to realistic payment card groupings: 4-4-4-4 / 4-4-4-4-3 (`\d{4}(?:[ -]\d{4}){2,3}(?:[ -]\d{1,3})?`), Amex/Diners 4-6-4/5 (`\d{4}[ -]\d{6}[ -]\d{4,5}`), or continuous 13–19 digits (`\d{13,19}`).
  2. Stripped spaces/hyphens (`normalizeCardDigits`) and executed `isValidCardNumber()` enforcing 13–19 digit length, rejecting all-zero degenerate strings (`/^0+$/`), and verifying ISO/IEC 7812 Mod-10 (`isValidLuhn`).
  3. Recorded Luhn-failing candidates in `luhnRejected` so the UI displays them with a dashed neutral indicator and tooltip (`Luhn Check: FAILED — Excluded from redaction`) without altering them in the sanitized output.

### 2.2 Overlap Prevention & Collision Edge Cases (`src/utils/piiEngine.js`)
- **Edge Case 1 — Aadhaar vs. 16-Digit Card/Tracking IDs:**
  - *Problem:* Standard `\b` word boundaries trigger at `-` and space boundaries, meaning `\b[2-9]\d{3}-\d{4}-\d{4}\b` would match the first 12 digits of `2345-6789-0123-4567`.
  - *Fix:* Added negative lookarounds (`(?<![\d\-+])` / `(?![\d-])`) plus `isEmbeddedInLongerNumericSequence()` checking for adjacent `\d{2,}[ -]` or `[ -]\d{2,}`, ensuring 12-digit slices inside 16-digit tracking or card numbers are never misclassified as Aadhaar.
- **Edge Case 2 — Aadhaar vs. `+91` Continuous Mobile Numbers:**
  - *Problem:* In `+919876543210`, `+` is a non-word character, so `\b` matches between `+` and `91`, making `919876543210` look like a 12-digit Aadhaar starting with `9`.
  - *Fix:* Excluded leading `+` via `(?<![\d\-+])` in the Aadhaar regex and assigned higher priority/longer-span matching to `+91` phones.
- **Edge Case 3 — Timestamps, Versions & C++ Namespaces vs. IP/Phone:**
  - *Problem:* `14:30:05` resembles colon-separated hex groups; `std::vector` has `::`; `1732705667` is a 10-digit Unix epoch; `2026-11-27` is a date; `v2.4.18` is a version tag.
  - *Fix:*
    - `isValidIPv6()` requires either 8 full hex groups or a single `::` with `< 8` valid 1–4 hex digit groups and at least one hex character (rejecting `14:30:05` and `std::vector`).
    - `isValidIPv4()` enforces `0–255` per octet with no leading zeros (`v2.4.18` fails `\b` at `v` and only has 3 octets).
    - Phone rules enforce Indian 10-digit mobiles starting `[6-9]` (naturally excluding `17...` Unix epochs) and 10–15 digit bounds for E.164 international numbers.
- **Edge Case 4 — Priority-Based Interval Resolution (`resolveOverlaps`):**
  - Priority order: `card (1) > email (2) > ip (3) > pan (4) > aadhaar (5) > phone (6)`, tie-breaking by longest span then earliest offset. This guarantees emails containing digits or PAN-like local parts (`9876543210@company.com`) are redacted intact as a single `email`.

---

## 3. Consistent Pseudonymization & CSV Preservation

- **Case- & Format-Normalized Canonical Keys:** `createPseudonymizer()` maps `email` via lowercase (`priya.sharma@finvault.in` and `PRIYA.SHARMA@finvault.in` both resolve to `USER_01`), `card` and `aadhaar` via digit-only canonical keys, and tracks `variants` + `occurrences` for the **Session Mapping Audit** drawer.
- **RFC 4180 CSV Preservation (`src/utils/csvHelper.js`):** Rather than running flat regexes across raw CSV text, `sanitizeCSV()` parses each cell with an `indexMap` tracking original character offsets, sanitizes cell contents using a single shared `pseudonymizer` across the entire CSV document, re-serializes RFC 4180 quotes/commas/line endings intact, and projects match offsets back onto the raw CSV string for accurate Left Pane highlighting.


---

## 4. UI Refinement Prompt — Apple Light Minimalist & Pinterest Modular Cards

**Prompt Summary:** Update only the visual theme and layout styling of VaultMask to an Apple-inspired light minimalist aesthetic combined with Pinterest-style modular cards, preserving 100% of existing PII detection, Luhn validation, redaction modes, file upload/download, and zero-network logic.

**Design Tokens & Styling Updates:**
- **Light Palette & Typography (`index.html`, `src/index.css`, `src/App.jsx`):**
  - Surface canvas `#F5F5F7` (Apple off-white), elevated pure white `#FFFFFF` cards with `1px solid #E5E5EA` borders, primary text `#1D1D1F`, secondary text `#6E6E73`, and Apple blue `#0071E3` for primary CTAs, active redaction mode pills, and focus rings.
  - System font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif`) with zero external font imports to maintain the strict zero-network guarantee.
- **Frosted-Glass Sticky Header (`src/components/Header.jsx`):**
  - Sticky `backdrop-blur-md bg-white/80` header with crisp `border-[#E5E5EA]` hairline and high-contrast green `Network Audit: 0 Bytes Transmitted (100% Local)` pill badge.
- **Pinterest-Style Modular Cards (`ControlBar.jsx`, `AuditMetricsBar.jsx`, `DiffWorkspace.jsx`, `MappingDrawer.jsx`):**
  - Generous `rounded-3xl`, `p-5`/`p-6` padding, and `shadow-sm hover:shadow-md transition-shadow` elevation across controls, KPI stat tiles, dropzone/editor, side-by-side diff panes, and the Session Mapping Audit drawer.
- **Pastel Light-Mode PII Highlights (`src/utils/piiEngine.js`):**
  - High-contrast pastel pill badges and inline highlights: soft blue (Email), amber (Phone), indigo (IP), rose (PAN), orange (Aadhaar), and emerald (Credit Card), paired with crisp white floating hover tooltips.


---

## 5. PRIVASEC Cybersecurity SaaS Redesign

**Prompt Summary:** Transform the application into **PRIVASEC — Intelligent PII Protection**, a futuristic dark-mode cybersecurity SaaS product inspired by modern geometric cyber branding, preserving 100% of local detection, Luhn validation, CSV handling, and zero-network guarantees.

**Design & Engineering Updates:**
- **Cybersecurity Color System & Local Poppins Typography (`index.html`, `src/index.css`):**
  - Palette: Deep Navy (`#010216`), Dark Blue (`#030463`), Electric Blue (`#0D26D2`), Neon Cyan (`#15BEE8`), White (`#FFFFFF`), Light Grey (`#DCDCE3`).
  - Bundled `@fontsource/poppins` (weights 400–700) locally via Vite so crisp Poppins typography renders offline with **0 external network requests**.
  - Added `.bg-cyber-grid` subtle dot-grid + radial geometric glow layers and `.glass-card` glassmorphism surfaces.
- **SaaS Navigation & Views (`Sidebar.jsx`, `HeroSection.jsx`, `StatsDashboard.jsx`, `WorkspaceSection.jsx`, `ScanHistoryView.jsx`, `SettingsView.jsx`, `PrivacyBanner.jsx`):**
  - **Sidebar:** Custom geometric PRIVASEC SVG shield emblem, navigation links (`Dashboard`, `Data Sanitizer`, `File Upload`, `Scan History`, `Settings`), and live local network audit card.
  - **Hero & Stats:** Hero banner (`Your Data. Your Privacy. Our Priority.`) with `Start Sanitizing` / `Upload File` CTAs, plus 4 live KPI cards (`Total Scans`, `PII Detected`, `Data Sanitized`, `Files Processed`).
  - **Contextual Person Name Detection (`src/utils/piiEngine.js`):** Added labeled/salutation-anchored `Person Names` detection (`[REDACTED_NAME]`, `P**** S*****`, `NAME_01`) alongside Email Addresses, Phone Numbers, IP Addresses, Credit Card Numbers (Luhn-validated), Indian PAN, and Indian Aadhaar.


---

## 6. FYNSEC-Inspired Cybersecurity SaaS Redesign (`PRIVACY GUARD`)

**Prompt Summary:** Redesign the UI/UX into **PRIVACY GUARD**, a dark black & charcoal cybersecurity SaaS web application inspired by the FYNSEC web design aesthetic, with electric lime green accents (`#B4FF39`), abstract 3D geometric cyber visual, smooth animations, and full preservation of client-side PII detection, Luhn validation, CSV handling, and zero-network guarantees.

**Design & Engineering Updates:**
- **FYNSEC Aesthetic & Animations (`index.html`, `src/index.css`):**
  - Dark black & charcoal canvas (`#090A0D`) with subtle grid lines, soft charcoal card surfaces (`#15171D` / `#101216`), and electric lime green (`#B4FF39`) accents and subtle glowing halos.
  - Added smooth scroll behavior, `fadeSlideUp` card entrance animations, `floatSlow` 3D cyber visual animation, `pulseRing`, and `scanShimmer` loading progress bar on `Detect PII` / `Redact All`.
- **Navbar, Hero & Abstract 3D Cyber Visual (`Navbar.jsx`, `HeroSection.jsx`):**
  - Top navigation bar featuring the **PRIVACY GUARD** shield logo, **Dashboard**, **Sanitizer**, **History**, **About**, and live **Privacy Status** pill (`0B Sent`).
  - Hero section with *"Your Data. Your Privacy. Our Priority."* headline, **Start Sanitizing** & **Explore Features** buttons, live metric tiles, and an isometric obsidian + electric lime 3D wireframe cube visual.
- **Workspace, Detection Cards & Before/After Diff (`WorkspaceSection.jsx`):**
  - Interactive workspace with **Paste Text**, **Upload TXT/CSV**, **Detect PII**, **Redact All**, **Clear**, Sample loaders, Redaction Mode pills, and drag-and-drop.
  - Classification cards for **Email Address**, **Phone Number**, **Person Name**, **IP Address**, **Credit Card Number**, **Aadhaar Number**, and **Other Sensitive Information (PAN)** plus Luhn-invalid false-positive rejection count.
  - Side-by-side **Original Text** & **Sanitized Text** comparison with hover tooltips, Copy, `.txt`/`.csv` Download, and Session Mapping Audit drawer.
- **History, Privacy Section & Footer (`ScanHistorySection.jsx`, `PrivacyAndAboutSection.jsx`, `Footer.jsx`):**
  - Volatile session **Scan History**, *"Your data never leaves your browser."* privacy section with live network audit, and footer with **Privacy Guard**, **About Project**, **Features**, interactive **Privacy Policy** modal, and **© 2026 Privacy Guard**.


---

## 7. PII Shield — Deep Navy & Electric Cyan SaaS Redesign & UI Fixes

**Prompt Summary:** Redesign the frontend UI into **PII SHIELD — Smart Data Sanitizer**, featuring a deep navy (`#07111F`) and dark blue (`#101E30`) glassmorphic palette with refined electric cyan (`#35D6F2`) accents, soft white (`#F5F8FC`) typography, an abstract 3D layered shield visual with floating particles, and full preservation of all local PII detection, Luhn validation, CSV structure handling, and zero-network guarantees.

**Components, Visual System & UI Fixes:**
- **Navigation Bar (`Navbar.jsx`):** `PII SHIELD` emblem, `Dashboard`, `Sanitizer`, `Security`, `About` links with `IntersectionObserver` scroll-spy active highlights, and a live `Privacy Protected` network audit badge.
- **Hero Section (`HeroSection.jsx`):** Headline *"Your Data. Your Privacy. Our Priority."*, subtitle *"Detect, classify and securely redact sensitive information without sending your data to external servers."*, `Start Sanitizing` & `Explore Features` actions, and an abstract 3D layered shield visual with soft blue gradients, floating particles, and non-overlapping responsive telemetry cards.
- **Main Sanitizer, Detection Results & Redaction (`WorkspaceSection.jsx`):** `Paste Your Text` workspace with `Paste Text`, `Upload TXT / CSV`, `Detect PII`, `Clear`, `Redact All`, `Copy Sanitized Text`, and `Download Sanitized File` buttons; symmetric 4x2 classification bento grid for `Email Addresses`, `Phone Numbers`, `Names`, `IP Addresses`, `Credit Card Numbers`, `Indian PAN`, `Indian Aadhaar`, and `Luhn Guard` rejection counter; side-by-side Before/After comparison with unclipped `getBoundingClientRect()` fixed-position hover tooltips and Session Mapping Audit drawer.
- **Privacy Section & Footer (`PrivacyAndAboutSection.jsx`, `Footer.jsx`):** Dedicated pillars for `100% Client-Side Processing`, `No External Server Upload`, and `Private Data Processing`, closing with `PII Shield — "Your privacy is not an option. It's our priority."`.
