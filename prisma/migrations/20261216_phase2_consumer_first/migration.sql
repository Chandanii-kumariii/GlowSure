-- CreateEnum
CREATE TYPE "BatchDecodeStrategy" AS ENUM ('PREFIX2_YYMM', 'PREFIX2_MMYY', 'PREFIX2_YYMMDD', 'YYYYMMDD_PREFIX', 'LOREAL_GROUP_6', 'YEAR_MONTH_LETTER', 'PREFIX2_YY_MONTHLETTER');

-- AlterTable
ALTER TABLE "fake_reports" ADD COLUMN     "brand_name" TEXT,
ADD COLUMN     "issue_tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "photo_urls" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "reporter_ip_hash" TEXT,
ADD COLUMN     "seller_id" TEXT,
ALTER COLUMN "city" SET DEFAULT '',
ALTER COLUMN "pincode" SET DEFAULT '';

-- CreateTable
CREATE TABLE "brand_batch_rules" (
    "id" TEXT NOT NULL,
    "brand_slug" TEXT NOT NULL,
    "brand_name" TEXT NOT NULL,
    "brand_id" TEXT,
    "pattern_regex" TEXT NOT NULL,
    "decode_strategy" "BatchDecodeStrategy" NOT NULL,
    "format_example" TEXT NOT NULL,
    "decode_notes" TEXT NOT NULL,
    "shelf_life_months" INTEGER NOT NULL DEFAULT 24,
    "pao_months" INTEGER NOT NULL DEFAULT 6,
    "is_sample_data" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brand_batch_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "batch_check_logs" (
    "id" TEXT NOT NULL,
    "brand_slug" TEXT NOT NULL,
    "batch_code" TEXT NOT NULL,
    "result_status" TEXT NOT NULL,
    "ip_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "batch_check_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sellers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sellers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seller_reviews" (
    "id" TEXT NOT NULL,
    "seller_id" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "is_positive" BOOLEAN NOT NULL DEFAULT true,
    "comment" TEXT NOT NULL,
    "ip_hash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "seller_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "brand_batch_rules_brand_slug_key" ON "brand_batch_rules"("brand_slug");

-- CreateIndex
CREATE INDEX "brand_batch_rules_is_active_idx" ON "brand_batch_rules"("is_active");

-- CreateIndex
CREATE INDEX "batch_check_logs_brand_slug_idx" ON "batch_check_logs"("brand_slug");

-- CreateIndex
CREATE INDEX "batch_check_logs_created_at_idx" ON "batch_check_logs"("created_at");

-- CreateIndex
CREATE INDEX "sellers_platform_idx" ON "sellers"("platform");

-- CreateIndex
CREATE INDEX "sellers_normalized_name_idx" ON "sellers"("normalized_name");

-- CreateIndex
CREATE UNIQUE INDEX "sellers_normalized_name_platform_key" ON "sellers"("normalized_name", "platform");

-- CreateIndex
CREATE INDEX "seller_reviews_seller_id_idx" ON "seller_reviews"("seller_id");

-- CreateIndex
CREATE INDEX "seller_reviews_ip_hash_seller_id_created_at_idx" ON "seller_reviews"("ip_hash", "seller_id", "created_at");

-- CreateIndex
CREATE INDEX "fake_reports_seller_id_idx" ON "fake_reports"("seller_id");

-- CreateIndex
CREATE INDEX "fake_reports_reporter_ip_hash_created_at_idx" ON "fake_reports"("reporter_ip_hash", "created_at");

-- AddForeignKey
ALTER TABLE "fake_reports" ADD CONSTRAINT "fake_reports_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "sellers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brand_batch_rules" ADD CONSTRAINT "brand_batch_rules_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seller_reviews" ADD CONSTRAINT "seller_reviews_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "sellers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

