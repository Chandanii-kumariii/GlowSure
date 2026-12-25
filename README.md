# GlowSure — Consumer-First Skincare Check & Trust Layer (India)

**GlowSure** helps Indian skincare shoppers check products **before or after buying**, without needing brands to join first:
*"Skincare kharidne se pehle ya baad mein, 10 second mein check karo."*

> **Important Note:** All batch code decoding, link inspections, delivery checklists, and community seller scores on GlowSure are **informational guidance only — not proof of physical authenticity** or a legal verdict.

---

## Core Consumer Features (No Login Required)

1. **Product Link & Seller Check (`/check-link`)**
   - Paste any marketplace product URL (`Amazon`, `Nykaa`, `Flipkart`, `Meesho`, etc.) along with the listed seller and brand name.
   - Strictly validates URL structure (no third-party scraping) and looks up seller risk scores & confirmed counterfeit reports in GlowSure's database.
2. **Post-Delivery Inspection Checklist (`/delivery-check`)**
   - Interactive 5-point post-delivery inspection (shrink wrap/seal, print & spelling, direct batch/expiry stamp vs over-sticker, formula appearance/smell, invoice match).
   - Generates a live summary with copyable text, Web Share support, PNG summary card download, and deep links to `/check` & `/report`.
3. **Batch Code & Expiry Checker (`/check`)**
   - Searchable brand selector + batch code decoder against `BrandBatchRule` (seeded with 8 sample brand rules clearly marked *"sample data, verify before launch"*).
   - Optional printed manufacturing/expiry cross-check and camera pack photo upload.
   - Includes a fallback **Expiry Calculator** (manufacturing date + shelf life + optional PAO).
4. **Seller Trust Scores (`/sellers` & `/sellers/[id]`)**
   - Look up sellers by name/platform or track unlisted sellers and submit reviews.
   - `0–100` score weighted by recency, dismissed reports, and **only moderator-confirmed** (`CONFIRMED_FAKE`) reports.
   - Shows **"Not enough data"** below minimum signals and protects against single-reporter score manipulation.
5. **Community Counterfeit Reports (`/report`)**
   - Multi-tag issue checkboxes (`packaging`, `smell`, `texture`, `seal_broken`, `expired`, `other`), up to 3 evidence photos (camera-ready), and private optional contact.
   - Protected by per-IP rate limiting, HMAC IP hashing, and 24-hour duplicate detection; shown publicly as *"reported by community"*.
6. **Bilingual English + हिंदी UI & Mobile-First Design**
   - Top-bar `EN | हिंदी` switch across consumer pages and optimized `360px+` mobile layout.
7. **Trust, Privacy & Info Pages**
   - `/about`, `/privacy`, `/terms`, `/contact` (Indian consumer/DPDP context covering photo & report data handling).

## Secondary Module: Partner Brand QR Seals & Admin Moderation

- **Brand QR Verification (`/verify` & `/v/[code]`)**: Partner brands can issue unit-level Base32 + checksum + HMAC QR codes; consumers can scan or enter codes to check brand records, scan trail, and safety recalls.
- **Brand Portal (`/dashboard`)**: Partner brand signup/login (`BRAND` role), product catalog CRUD, batch minting, CSV & print-ready A4 PDF QR export, Recharts analytics, duplicate-scan alerts.
- **Admin Moderation (`/admin` & `/admin/reports`)**: Review community reports (`NEW`, `INVESTIGATING`, `CONFIRMED_FAKE`, `DISMISSED`), add moderator notes, edit `BrandBatchRule` patterns, approve/reject brands, inspect audit logs.

---

## Project Structure

```text
GlowSure/
├── prisma/
│   ├── schema.prisma          # PostgreSQL models (Consumer Phase 2 + Brand QR Phase 1)
│   ├── migrations/            # Prisma Migrate history
│   └── seed.ts                # Reads SEED_ADMIN_PASSWORD from env; seeds 8 sample batch rules, 5 sellers & demo data
├── src/
│   ├── app/
│   │   ├── page.tsx           # Consumer-first home hero & stats
│   │   ├── check-link/        # Strict product URL + seller risk check (no scraping)
│   │   ├── delivery-check/    # Interactive post-delivery checklist + PNG/text summary
│   │   ├── check/             # Batch code decoder + fallback Expiry Calculator
│   │   ├── sellers/           # Seller search + /sellers/[id] detail & reviews
│   │   ├── report/            # Community fake/tampering report form (up to 3 photos)
│   │   ├── about/ privacy/ terms/ contact/
│   │   ├── admin/ & admin/reports/
│   │   ├── verify/, v/[code]/, brands/, dashboard/  # Secondary partner brand QR module
│   │   └── api/               # Zod-validated & rate-limited App Router API routes
│   ├── components/            # Navbar, Footer, LandingClient, QrScannerModal, shadcn/ui
│   └── lib/                   # batch-decoder.ts, seller-score.ts, link-check.ts, verification-logic.ts, crypto.ts, rate-limit.ts
├── tests/                     # Automated unit tests (Phase 1 & Phase 2)
├── Dockerfile & docker-compose.yml
└── .env.example
```

---

## Local Setup

```bash
cp .env.example .env
# Edit .env with your Neon/PostgreSQL URLs, secrets, and SEED_ADMIN_PASSWORD
npm install --legacy-peer-deps
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Or run with Docker Compose:

```bash
cp .env.example .env
docker compose up --build
```

## Verification Commands

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

---

## Deploying to Vercel + Neon PostgreSQL

1. Push the repository (`main` branch) to GitHub.
2. Create a new Vercel project from the GitHub repo (Framework Preset: **Next.js**).
3. Configure these Environment Variables in **Vercel → Project Settings → Environment Variables**:
   - `DATABASE_URL` (Neon pooled connection string)
   - `DATABASE_URL_UNPOOLED` (Neon direct connection string for migrations)
   - `NEXTAUTH_URL` (your production `https://<your-domain>.vercel.app`)
   - `NEXT_PUBLIC_APP_URL` (your production `https://<your-domain>.vercel.app`)
   - `NEXTAUTH_SECRET` (32+ byte random string)
   - `GLOWSURE_HMAC_SECRET` (32+ byte random string)
   - `SEED_ADMIN_PASSWORD` (for non-production `npm run db:seed` only; demo user seeding is skipped when `NODE_ENV=production`)
   - **Image Uploads (required on Vercel serverless filesystem):** set either `CLOUDINARY_CLOUD_NAME` + `CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET` (or `CLOUDINARY_UPLOAD_PRESET`), **or** `S3_BUCKET` + `S3_REGION` + `S3_ACCESS_KEY_ID` + `S3_SECRET_ACCESS_KEY` (+ optional `S3_ENDPOINT`, `S3_PUBLIC_URL`).
   - *(Optional)* `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SEED_DEMO_BRAND_PASSWORD`.
4. Deploy. Vercel runs `npm install` (`postinstall` runs `prisma generate`) and `npm run build` (`prisma generate && next build`).
5. Run migrations once against your production Neon database from your terminal with production `.env`:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
