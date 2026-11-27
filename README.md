# PII Shield — Smart Data Sanitizer (100% Client-Side)

**PII Shield** is a privacy-first, zero-server web application built with **React (Vite), Tailwind CSS, `@fontsource/poppins`, and `lucide-react`** that detects, classifies, audits, and sanitizes Personally Identifiable Information (PII) entirely inside local browser memory.

---

## Zero-Server Privacy Guarantee

- **100% Local Execution:** File ingestion (`FileReader`), regex scanning, Luhn checksum verification, consistent pseudonymization, diff rendering, and sanitized file export (`Blob` + `URL.createObjectURL`) all execute exclusively in browser RAM.
- **Zero Outbound Requests:** There is no backend server, no telemetry, no analytics SDK, no `fetch`/`axios` calls, and no external CDN or remote font links (Poppins font files are bundled locally via `@fontsource/poppins`).
- **Live Network Audit Indicator:** The navigation bar and security section run a live `PerformanceResourceTiming` + `PerformanceObserver` audit confirming **`0 Bytes Transmitted (100% Local)`**.

---

## Architecture

```
src/
├── utils/
│   ├── luhn.js                        # Pure ISO/IEC 7812 Mod-10 Luhn validation & card brand detection
│   ├── piiEngine.js                   # Deterministic, overlap-safe detection (7 categories) + 3 redaction modes
│   ├── csvHelper.js                   # RFC 4180 CSV parser/serializer preserving structure & offsets
│   ├── sampleData.js                  # Multi-scenario noisy log/ticket/KYC sample + CSV sample
│   └── piiEngine.test.js              # Automated Vitest suite (12 tests)
└── components/
    ├── Navbar.jsx                     # PII SHIELD logo, scroll-spy nav links & Privacy Protected badge
    ├── HeroSection.jsx                # Hero headline, CTAs, live metrics & 3D layered shield visual
    ├── WorkspaceSection.jsx           # Input workspace, 4x2 Detection Results, Before/After diff & Mapping Audit
    ├── ScanHistorySection.jsx         # Volatile session scan history with 1-click snapshot restore
    ├── PrivacyAndAboutSection.jsx     # Client-side processing pillars & architecture overview
    └── Footer.jsx                     # PII Shield footer & tagline
```

---

## Detection Rules & False-Positive Prevention

| Category | Pattern & Validation | False-Positive Safeguards |
| --- | --- | --- |
| **Credit Card Numbers** | 13–19 digits (continuous or space/hyphen grouped) | Mandatory **Luhn Mod-10 checksum** (`isValidCardNumber`); rejects Luhn-invalid 16-digit order/tracking IDs and all-zero strings. |
| **Email Addresses** | RFC-style case-insensitive local + domain | Excludes key=value prefixes (`actor=...`), rejects consecutive dots (`..`), and takes priority over embedded digits. |
| **Phone Numbers** | Indian (`+91`, `0` prefix, 10-digit `[6-9]`) & international (`+1`, `+44`, etc.) | Enforces 10–15 digits and rejects ISO dates (`2026-11-27`), timestamps (`14:32:05`), and Unix epochs (`1732705667`). |
| **Names** | Context-anchored person names (`Reporter:`, `Employee Name:`, `Dr.`, etc.) | Stoplist filters out generic labels (`Customer Support`, `Email`, `Unknown`) to prevent false positives on headings. |
| **IP Addresses** | IPv4 (`0–255` octets) & RFC 4291 IPv6 | Rejects octets > 255, leading zeros, version tags (`v2.4.18`), timestamps (`14:30:05`), and C++ namespaces (`std::vector`). |
| **Indian PAN** | Exact `[A-Z]{5}[0-9]{4}[A-Z]` with word boundaries | Strictly enforces 5 uppercase letters + 4 digits + 1 uppercase letter. |
| **Indian Aadhaar** | 12 digits starting `2–9` (`XXXX XXXX XXXX`, `XXXX-XXXX-XXXX`, or continuous) | Negative lookaround + sequence guards prevent slicing 16-digit cards/tracking IDs or `+91...` phone numbers. |

---

## Luhn Validation Logic (`src/utils/luhn.js`)

1. Strips spaces and hyphens (`[\s-]`).
2. Verifies length is between **13 and 19 digits** and rejects degenerate all-zero sequences.
3. Walks right-to-left, doubling every second digit (subtracting `9` when doubled value `> 9`), and verifies `sum % 10 === 0`.
4. Any 16-digit sequence failing Luhn is **excluded from redaction**, counted in **Non-Card IDs Rejected**, and annotated in the `Original Text` hover tooltip as `Luhn Check: FAILED`.

---

## Three Redaction Modes

1. **Full Mask:** `[REDACTED_EMAIL]`, `[REDACTED_PHONE]`, `[REDACTED_NAME]`, `[REDACTED_IP]`, `[REDACTED_PAN]`, `[REDACTED_AADHAAR]`, `[REDACTED_CARD]`
2. **Partial Mask:** `j***@domain.com`, `+91-XXXXXX1234`, `P**** S*****`, `192.168.***.***`, `ABCDE****F`, `XXXX-XXXX-1234`, `****-****-****-0366`
3. **Consistent Pseudonymization:** Deterministic per-document dictionary (`USER_01`, `PHONE_01`, `NAME_01`, `IP_01`, `PAN_01`, `AADHAAR_01`, `CARD_01`) with an expandable **Session Mapping Audit** drawer.

---

## Local Setup & Verification

```bash
# Install dependencies
npm install

# Run unit tests (Luhn, PII regexes, overlap prevention, CSV, Names)
npm test

# Start local dev server
npm run dev

# Production build check
npm run build
```
