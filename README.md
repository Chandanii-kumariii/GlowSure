# GlowSure — Skincare & Cosmetics Authentication Trust Layer (India)

**GlowSure** ("Scan karo, asli pehchano") is a fullstack product authentication and trust-layer MVP for skincare and cosmetics in India. Brands generate cryptographically random unit-level QR codes per batch, and consumers scan to verify authenticity, manufacturing date, expiry date, lab COA, and scan history—regardless of which marketplace or offline store they bought from.

## Project Structure

```text
GlowSure/
├── prisma/
│   ├── schema.prisma          # PostgreSQL models: User, Brand, Product, Batch, Code, Scan, FakeReport, AuditLog, DemoRequest
│   └── seed.ts                # Demo brands, products, batches, 100 sample codes, scans, reports, audit logs
├── src/
│   ├── app/
│   │   ├── page.tsx           # Public landing page ("Scan karo, asli pehchano", 4 steps, stats, FAQ, Demo CTA)
│   │   ├── v/[code]/page.tsx  # Direct QR landing page (GENUINE / SUSPICIOUS / INVALID + EXPIRED warning)
│   │   ├── verify/page.tsx    # Manual serial verification for damaged QR stickers
│   │   ├── brands/page.tsx    # Verified brands & active batch recall registry
│   │   ├── report/page.tsx    # Counterfeit reporting form with evidence photo upload
│   │   ├── dashboard/page.tsx # Brand Dashboard (Auth, Products CRUD, Batches, CSV/PDF export, Recharts analytics, Alerts)
│   │   ├── admin/page.tsx     # Admin Panel (Approve/Reject brands, Review reports + Notify Brand, Audit Log, Demo requests)
│   │   └── api/
│   │       ├── auth/[...nextauth]/ & auth/signup/
│   │       ├── verify/[serial]/ & verify/ & verify/claim/
│   │       ├── brand/ (profile, products, batches, csv export, pdf export, reports)
│   │       ├── admin/ (overview, brands, reports, notify)
│   │       ├── upload/ (Cloudinary / S3 / local fallback)
│   │       └── qr/, brands/, reports/, demo-requests/, stats/, health/
│   ├── components/            # Navbar (EN/हिंदी toggle), VerificationWidget, ResultCard, QrScannerModal, shadcn/ui
│   └── lib/                   # crypto.ts (Base32+checksum, bcrypt, HMAC, IP hash), rate-limit.ts, verification-logic.ts, pdf-export.ts, storage.ts
├── tests/glowsure.test.ts     # Automated tests (crypto, Base32 checksum, rate limiting, city anomaly, freshness, PDF export)
├── Dockerfile & docker-compose.yml
└── .env.example
```

## Core Security & Verification Rules

- **Verification Endpoint (`GET /api/verify/[serial]` & `POST /api/verify`)**:
  - Not found → `INVALID`
  - Found, `scanCount == 0` → `GENUINE`, activates `Code`, records `Scan`
  - Found, `scanCount` 1–3 → `GENUINE` with `"Scanned N times before"`
  - `scanCount > 3` or scans from distinct cities within 4 hours → `SUSPICIOUS`, sets `Code.status = FLAGGED`, alerts brand
  - Past expiry date → adds `EXPIRED` warning alongside status
- **Per-IP Rate Limiting**: 30 requests/minute sliding window on verification routes (`429 Too Many Requests`).
- **Privacy & Hardening**: IP addresses hashed with HMAC-SHA256 before storing (`Scan.ipHash`), passwords hashed with `bcryptjs`, Zod validation on all routes, role-based `BRAND`/`ADMIN` checks, and `AuditLog` tracking for all Admin actions.

## Running with Docker Compose (Local PostgreSQL)

```bash
cp .env.example .env
docker compose up --build
```

Open `http://localhost:3000`.

## Local Setup (Vercel + Neon/Supabase PostgreSQL)

```bash
npm install --legacy-peer-deps
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

### Demo Credentials (Seed Password: `GlowSureDemo!2026`)

- **Brand User (VedaBotanics Lab)**: `compliance@vedabotanics.in` (`BRAND`)
- **Brand User (Solis Derma India)**: `qa@solisderma.in` (`BRAND`)
- **Trust Admin**: `admin@glowsure.in` (`ADMIN`)

## Verification Commands

```bash
npm test
npm run typecheck
npm run lint
npm run build
```
