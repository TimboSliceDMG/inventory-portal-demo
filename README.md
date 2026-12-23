# CoreSync Logistics - Inventory & Client Portal (Interactive Demo)

Sanitized public portfolio showcase of a full-stack B2B warehouse inventory and client portal built with React 19, TypeScript, Vite, Tailwind CSS v4, GSAP, SheetJS (`xlsx`), and `html5-qrcode`.

- **Live Interactive Demo (No Login Required):** [https://timboslicedmg.github.io/inventory-portal-demo/](https://timboslicedmg.github.io/inventory-portal-demo/)

> **Note on Data & Auth:** The production version of this application runs on Supabase Postgres (with Row-Level Security and Email/Password Auth) plus Netlify Functions for live FedEx Track API v1 OAuth2 sync and scheduled cron jobs. This public showcase uses a 100% fictional dataset (**CoreSync Logistics** + **NovaMed Devices**) stored in `localStorage` with an instant **Admin / Client Portal** role switcher in the sidebar so reviewers can test every workflow without credentials.

## Tech Stack
- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, GSAP (`useGSAP()`), Lucide Icons
- **Reporting & Scanning:** Lazy-loaded SheetJS (`xlsx`) for 6-tab formatted Excel workbooks, printable executive PDF reports, and lazy-loaded `html5-qrcode` barcode/QR scanning
- **Production Backend Architecture:** Supabase Postgres (RLS + Auth) + Netlify Functions (FedEx Track API v1 OAuth2, durable CDN caching, twice-daily cron sync)

## Key Technical Highlights
- **Instant Role-Based UX Preview:** Toggle between **CoreSync Admin** (full CRUD, check-in/out, restock adjustments, team access) and **NovaMed Client View** (read-only client visibility, status tracking, and inquiry workflows).
- **Check-In / Check-Out & Loan Ledger:** Checking out a Thoracic Simulator, Wet Lab Kit, or serialized Asset logs a shipment record and updates availability, loanee, and FedEx tracking timeline state automatically.
- **Bundle-Split Reporting & QR Scanner:** Dynamically imports `xlsx` and `html5-qrcode` on demand to keep initial load lean (~227 kB gzipped).
- **Light / Dark Theme & Keyboard Polish:** Persistent theme toggle and `Escape` key dismissal across all modals and mobile navigation drawers.

## Local Setup
```bash
npm install
npm run dev
```

Verify TypeScript and production bundle:
```bash
npx tsc --noEmit && npm run build
```
