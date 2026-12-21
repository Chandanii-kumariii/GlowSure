-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('BRAND', 'ADMIN');

-- CreateEnum
CREATE TYPE "BrandStatus" AS ENUM ('VERIFIED', 'PENDING', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('ACTIVE', 'RECALLED', 'QUARANTINED');

-- CreateEnum
CREATE TYPE "CodeStatus" AS ENUM ('UNUSED', 'ACTIVATED', 'FLAGGED');

-- CreateEnum
CREATE TYPE "ScanResult" AS ENUM ('GENUINE', 'SUSPICIOUS', 'INVALID', 'RECALLED');

-- CreateEnum
CREATE TYPE "ReportIssueType" AS ENUM ('fake_qr', 'broken_seal', 'texture_odor_mismatch', 'expired_relabelled', 'suspicious_price', 'other');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('NEW', 'INVESTIGATING', 'CONFIRMED_FAKE', 'DISMISSED');

-- CreateTable
CREATE TABLE "brands" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "headquarters" TEXT NOT NULL,
    "cdsco_license" TEXT NOT NULL,
    "bis_certified" BOOLEAN NOT NULL DEFAULT true,
    "website" TEXT NOT NULL,
    "support_email" TEXT NOT NULL,
    "authorized_channels" TEXT[],
    "verified_status" "BrandStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'BRAND',
    "brand_id" TEXT,
    "image" TEXT,
    "email_verified" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_account_id" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "session_token" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_tokens" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "brand_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "volume_ml" TEXT NOT NULL,
    "mrp_inr" INTEGER NOT NULL,
    "country_of_origin" TEXT NOT NULL,
    "cdsco_reg_no" TEXT NOT NULL,
    "key_ingredients" TEXT[],
    "skin_types" TEXT NOT NULL,
    "shelf_life_months" INTEGER NOT NULL,
    "image_url" TEXT,
    "image_accent" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "batches" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "brand_id" TEXT NOT NULL,
    "batch_code" TEXT NOT NULL,
    "mfg_date" TEXT NOT NULL,
    "expiry_date" TEXT NOT NULL,
    "mrp_inr" INTEGER NOT NULL,
    "manufacturing_facility" TEXT NOT NULL,
    "coa_lab_name" TEXT NOT NULL,
    "coa_status" TEXT NOT NULL DEFAULT 'passed',
    "coa_summary" TEXT NOT NULL,
    "status" "BatchStatus" NOT NULL DEFAULT 'ACTIVE',
    "recall_reason" TEXT,
    "total_units" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "codes" (
    "id" TEXT NOT NULL,
    "serial" TEXT NOT NULL,
    "batch_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "brand_id" TEXT NOT NULL,
    "hmac_sig" TEXT NOT NULL,
    "tamper_pin" TEXT NOT NULL,
    "channel_allocation" TEXT NOT NULL,
    "status" "CodeStatus" NOT NULL DEFAULT 'UNUSED',
    "scan_count" INTEGER NOT NULL DEFAULT 0,
    "first_scanned_at" TIMESTAMP(3),
    "last_scanned_at" TIMESTAMP(3),
    "claimed_by_label" TEXT,
    "claimed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scans" (
    "id" TEXT NOT NULL,
    "code_id" TEXT,
    "scanned_serial" TEXT NOT NULL,
    "scanned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip_hash" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'India',
    "user_agent" TEXT NOT NULL,
    "result" "ScanResult" NOT NULL,

    CONSTRAINT "scans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fake_reports" (
    "id" TEXT NOT NULL,
    "case_number" TEXT NOT NULL,
    "brand_id" TEXT,
    "code_id" TEXT,
    "reported_serial" TEXT,
    "batch_code" TEXT,
    "product_name" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "seller_name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "pincode" TEXT NOT NULL,
    "issue_type" "ReportIssueType" NOT NULL,
    "description" TEXT NOT NULL,
    "photo_url" TEXT,
    "reporter_contact" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'NEW',
    "admin_notes" TEXT,
    "brand_notified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fake_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_user_id" TEXT NOT NULL,
    "actor_email" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "details" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demo_requests" (
    "id" TEXT NOT NULL,
    "brand_name" TEXT NOT NULL,
    "contact_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "monthly_units" TEXT NOT NULL,
    "message" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "demo_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "brands_slug_key" ON "brands"("slug");

-- CreateIndex
CREATE INDEX "brands_verified_status_idx" ON "brands"("verified_status");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_brand_id_idx" ON "users"("brand_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_provider_account_id_key" ON "accounts"("provider", "provider_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_session_token_key" ON "sessions"("session_token");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_token_key" ON "verification_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_identifier_token_key" ON "verification_tokens"("identifier", "token");

-- CreateIndex
CREATE UNIQUE INDEX "products_sku_key" ON "products"("sku");

-- CreateIndex
CREATE INDEX "products_brand_id_idx" ON "products"("brand_id");

-- CreateIndex
CREATE UNIQUE INDEX "batches_batch_code_key" ON "batches"("batch_code");

-- CreateIndex
CREATE INDEX "batches_batch_code_idx" ON "batches"("batch_code");

-- CreateIndex
CREATE INDEX "batches_brand_id_idx" ON "batches"("brand_id");

-- CreateIndex
CREATE INDEX "batches_product_id_idx" ON "batches"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "codes_serial_key" ON "codes"("serial");

-- CreateIndex
CREATE INDEX "codes_serial_idx" ON "codes"("serial");

-- CreateIndex
CREATE INDEX "codes_batch_id_idx" ON "codes"("batch_id");

-- CreateIndex
CREATE INDEX "codes_brand_id_idx" ON "codes"("brand_id");

-- CreateIndex
CREATE INDEX "codes_status_idx" ON "codes"("status");

-- CreateIndex
CREATE INDEX "scans_code_id_idx" ON "scans"("code_id");

-- CreateIndex
CREATE INDEX "scans_scanned_serial_idx" ON "scans"("scanned_serial");

-- CreateIndex
CREATE INDEX "scans_ip_hash_scanned_at_idx" ON "scans"("ip_hash", "scanned_at");

-- CreateIndex
CREATE UNIQUE INDEX "fake_reports_case_number_key" ON "fake_reports"("case_number");

-- CreateIndex
CREATE INDEX "fake_reports_brand_id_idx" ON "fake_reports"("brand_id");

-- CreateIndex
CREATE INDEX "fake_reports_code_id_idx" ON "fake_reports"("code_id");

-- CreateIndex
CREATE INDEX "fake_reports_status_idx" ON "fake_reports"("status");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_idx" ON "audit_logs"("actor_user_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batches" ADD CONSTRAINT "batches_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "batches" ADD CONSTRAINT "batches_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "codes" ADD CONSTRAINT "codes_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "codes" ADD CONSTRAINT "codes_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "codes" ADD CONSTRAINT "codes_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scans" ADD CONSTRAINT "scans_code_id_fkey" FOREIGN KEY ("code_id") REFERENCES "codes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fake_reports" ADD CONSTRAINT "fake_reports_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fake_reports" ADD CONSTRAINT "fake_reports_code_id_fkey" FOREIGN KEY ("code_id") REFERENCES "codes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

