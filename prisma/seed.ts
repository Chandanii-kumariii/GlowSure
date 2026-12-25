import { PrismaClient } from "@prisma/client";
import {
  generateBase32SerialCode,
  generateTamperPin,
  hashIpAddress,
  hashPassword,
  signSerialCode,
} from "../src/lib/crypto";

const prisma = new PrismaClient();

async function main() {
  const existingBrands = await prisma.brand.count();
  if (existingBrands > 0) {
    console.log("Phase 1 core data already seeded. Checking Phase 2 consumer data...");
  } else {

  await prisma.brand.createMany({
    data: [
      {
        id: "brand_vedabotanics",
        slug: "vedabotanics",
        name: "VedaBotanics Lab",
        tagline: "Clinical Ayurvedic actives standardized for Indian skin & humidity.",
        headquarters: "Bengaluru, Karnataka",
        cdscoLicense: "COS-MFG/KA/2024/00814",
        bisCertified: true,
        website: "https://vedabotanics.in",
        supportEmail: "trust@vedabotanics.in",
        authorizedChannels: ["Nykaa", "Tira", "Amazon Official Store", "VedaBotanics D2C", "Sephora India"],
        verifiedStatus: "VERIFIED",
      },
      {
        id: "brand_solisderma",
        slug: "solisderma",
        name: "Solis Derma India",
        tagline: "Dermatologist-formulated photoprotection & barrier repair.",
        headquarters: "Mumbai, Maharashtra",
        cdscoLicense: "COS-IMP/MH/2025/04192",
        bisCertified: true,
        website: "https://solisderma.in",
        supportEmail: "care@solisderma.in",
        authorizedChannels: ["Nykaa", "Tira", "Purplle", "Solis Derma Official", "Tata 1mg"],
        verifiedStatus: "VERIFIED",
      },
      {
        id: "brand_noorneem",
        slug: "noor-and-neem",
        name: "Noor & Neem Apothecary",
        tagline: "Cold-pressed botanicals with batch-tested purity from Rajasthan.",
        headquarters: "Jaipur, Rajasthan",
        cdscoLicense: "COS-MFG/RJ/2023/00521",
        bisCertified: true,
        website: "https://noorandneem.in",
        supportEmail: "authenticity@noorandneem.in",
        authorizedChannels: ["Nykaa", "Noor & Neem D2C", "Amazon Official Store", "Blinkit Official"],
        verifiedStatus: "VERIFIED",
      },
    ],
  });

  if (process.env.NODE_ENV === "production") {
    console.log(
      "Skipping demo admin and brand account creation in production (NODE_ENV=production)."
    );
  } else {
    const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
    if (!adminPassword) {
      throw new Error(
        "SEED_ADMIN_PASSWORD environment variable is required to seed demo accounts (set it in .env)."
      );
    }
    const adminHash = hashPassword(adminPassword);
    const demoBrandPassword =
      process.env.SEED_DEMO_BRAND_PASSWORD?.trim() || adminPassword;
    const demoBrandHash = hashPassword(demoBrandPassword);

    await prisma.user.createMany({
      data: [
        {
          id: "user_veda_admin",
          email: "compliance@vedabotanics.in",
          name: "Ananya Iyer (QA & Compliance)",
          role: "BRAND",
          brandId: "brand_vedabotanics",
          passwordHash: demoBrandHash,
        },
        {
          id: "user_solis_admin",
          email: "qa@solisderma.in",
          name: "Rohan Deshmukh (Head of Operations)",
          role: "BRAND",
          brandId: "brand_solisderma",
          passwordHash: demoBrandHash,
        },
        {
          id: "user_glowsure_admin",
          email: "admin@glowsure.in",
          name: "Kavya Menon (GlowSure Trust Admin)",
          role: "ADMIN",
          brandId: null,
          passwordHash: adminHash,
        },
      ],
    });
  }

  await prisma.product.createMany({
    data: [
      {
        id: "prod_veda_vitc",
        brandId: "brand_vedabotanics",
        name: "Kumkumadi Radiance 10% Vitamin C Serum",
        sku: "VB-SER-VITC-30",
        category: "Serum",
        volumeMl: "30 ml",
        mrpInr: 799,
        countryOfOrigin: "India (Bengaluru)",
        cdscoRegNo: "COS-KA-24-1102",
        keyIngredients: ["10% Ethyl Ascorbic Acid", "Kashmiri Saffron Extract", "0.5% Ferulic Acid", "Centella Asiatica"],
        skinTypes: "All skin types, dull & uneven tone",
        shelfLifeMonths: 24,
        imageAccent: "from-amber-100 via-orange-50 to-emerald-50",
      },
      {
        id: "prod_veda_ceramide",
        brandId: "brand_vedabotanics",
        name: "Barrier+ Ceramide & Niacinamide Gel Cream",
        sku: "VB-MOI-CER-50",
        category: "Moisturizer",
        volumeMl: "50 g",
        mrpInr: 649,
        countryOfOrigin: "India (Bengaluru)",
        cdscoRegNo: "COS-KA-24-1189",
        keyIngredients: ["5% Niacinamide", "Ceramide NP/AP/EOP", "Panthenol B5", "Squalane"],
        skinTypes: "Sensitive, combination & acne-prone",
        shelfLifeMonths: 24,
        imageAccent: "from-emerald-100 via-teal-50 to-stone-50",
      },
      {
        id: "prod_solis_spf",
        brandId: "brand_solisderma",
        name: "Ultra-Light Zinc + Centella Fluid SPF 50+ PA++++",
        sku: "SD-SUN-SPF50-50",
        category: "Sunscreen",
        volumeMl: "50 ml",
        mrpInr: 699,
        countryOfOrigin: "India (Baddi, HP)",
        cdscoRegNo: "COS-MH-25-0341",
        keyIngredients: ["Tinosorb S", "Uvinul A Plus", "Micro-Zinc Oxide", "Madecassoside"],
        skinTypes: "Oily, acne-prone & humid climates",
        shelfLifeMonths: 24,
        imageAccent: "from-sky-100 via-cyan-50 to-amber-50",
      },
      {
        id: "prod_solis_bha",
        brandId: "brand_solisderma",
        name: "2% Salicylic + BHA Clarifying Exfoliant",
        sku: "SD-EXF-BHA-100",
        category: "Exfoliant",
        volumeMl: "100 ml",
        mrpInr: 549,
        countryOfOrigin: "India (Baddi, HP)",
        cdscoRegNo: "COS-MH-25-0398",
        keyIngredients: ["2% Encapsulated Salicylic Acid", "Green Tea Polyphenols", "Allantoin"],
        skinTypes: "Oily, congested & blemish-prone",
        shelfLifeMonths: 24,
        imageAccent: "from-slate-100 via-emerald-50 to-teal-50",
      },
      {
        id: "prod_noor_elixir",
        brandId: "brand_noorneem",
        name: "Saffron & Rosewater Bakuchiol Night Elixir",
        sku: "NN-ELX-BAK-30",
        category: "Facial Oil",
        volumeMl: "30 ml",
        mrpInr: 1299,
        countryOfOrigin: "India (Jaipur)",
        cdscoRegNo: "COS-RJ-23-0711",
        keyIngredients: ["1% Bakuchiol", "Kannauj Rose Otto", "Cold-Pressed Rosehip", "Vetiver Root"],
        skinTypes: "Dry, mature & barrier-compromised",
        shelfLifeMonths: 24,
        imageAccent: "from-rose-100 via-amber-50 to-stone-50",
      },
    ],
  });

  await prisma.batch.createMany({
    data: [
      {
        id: "batch_vb_2610",
        productId: "prod_veda_vitc",
        brandId: "brand_vedabotanics",
        batchCode: "VB-2610-A1",
        mfgDate: "2026-10-12",
        expiryDate: "2028-10-11",
        mrpInr: 799,
        manufacturingFacility: "Peenya GMP Facility #2, Bengaluru",
        coaLabName: "Eurofins Analytical Services India",
        coaStatus: "passed",
        coaSummary: "Assay 10.1% Ethyl Ascorbic Acid; pH 4.2; Microbial & Heavy Metals (Pb, As, Hg): Absent/ND (IS 4707 Part 2 compliant).",
        status: "ACTIVE",
        recallReason: null,
        totalUnits: 45,
      },
      {
        id: "batch_sd_2611",
        productId: "prod_solis_spf",
        brandId: "brand_solisderma",
        batchCode: "SD-2611-B2",
        mfgDate: "2026-11-05",
        expiryDate: "2028-11-04",
        mrpInr: 699,
        manufacturingFacility: "Solis Dermaceuticals Plant, Baddi (HP)",
        coaLabName: "TUV SUD South Asia Testing Lab",
        coaStatus: "passed",
        coaSummary: "In-vivo ISO 24444 SPF 53.4 / PA++++ confirmed; Photostability >96% at 4h; Parabens & Oxybenzone ND.",
        status: "ACTIVE",
        recallReason: null,
        totalUnits: 35,
      },
      {
        id: "batch_nn_2409",
        productId: "prod_noor_elixir",
        brandId: "brand_noorneem",
        batchCode: "NN-2409-X1",
        mfgDate: "2024-09-01",
        expiryDate: "2026-08-31",
        mrpInr: 1299,
        manufacturingFacility: "Sitapura Botanical Unit, Jaipur",
        coaLabName: "Vimta Labs Hyderabad",
        coaStatus: "passed",
        coaSummary: "Bakuchiol purity 99.1%; Peroxide value within pharmacopeia limits at release.",
        status: "ACTIVE",
        recallReason: null,
        totalUnits: 10,
      },
      {
        id: "batch_sd_2607_recall",
        productId: "prod_solis_bha",
        brandId: "brand_solisderma",
        batchCode: "SD-2607-R9",
        mfgDate: "2026-07-14",
        expiryDate: "2028-07-13",
        mrpInr: 549,
        manufacturingFacility: "Solis Dermaceuticals Plant, Baddi (HP)",
        coaLabName: "TUV SUD South Asia Testing Lab",
        coaStatus: "passed",
        coaSummary: "Formula passed release QA; voluntary packaging recall issued for faulty dropper seal gasket.",
        status: "RECALLED",
        recallReason: "Voluntary precaution: inner dropper seal variance in Lot SD-2607-R9 causing oxidation. Do not use — eligible for free brand replacement.",
        totalUnits: 10,
      },
    ],
  });

  // 5 fixed demo codes + 95 generated Base32+checksum codes = 100 sample codes
  const fixedCodes = [
    {
      id: "code_1",
      serial: "GS-VED-104821-7F2A",
      batchId: "batch_vb_2610",
      productId: "prod_veda_vitc",
      brandId: "brand_vedabotanics",
      batchCode: "VB-2610-A1",
      tamperPin: "4821",
      channelAllocation: "Nykaa Fulfilled",
      scanCount: 1,
      firstScannedAt: new Date("2026-12-08T14:20:00.000Z"),
      lastScannedAt: new Date("2026-12-08T14:20:00.000Z"),
      status: "ACTIVATED" as const,
    },
    {
      id: "code_2",
      serial: "GS-SOL-309114-9C4D",
      batchId: "batch_sd_2611",
      productId: "prod_solis_spf",
      brandId: "brand_solisderma",
      batchCode: "SD-2611-B2",
      tamperPin: "9114",
      channelAllocation: "Tira Online",
      scanCount: 0,
      firstScannedAt: null,
      lastScannedAt: null,
      status: "UNUSED" as const,
    },
    {
      id: "code_3",
      serial: "GS-VED-772310-3E8B",
      batchId: "batch_vb_2610",
      productId: "prod_veda_vitc",
      brandId: "brand_vedabotanics",
      batchCode: "VB-2610-A1",
      tamperPin: "2310",
      channelAllocation: "Amazon Official Store",
      scanCount: 9,
      firstScannedAt: new Date("2026-11-18T09:12:00.000Z"),
      lastScannedAt: new Date("2026-12-09T18:44:00.000Z"),
      status: "FLAGGED" as const,
    },
    {
      id: "code_4",
      serial: "GS-NOR-551029-1A6C",
      batchId: "batch_nn_2409",
      productId: "prod_noor_elixir",
      brandId: "brand_noorneem",
      batchCode: "NN-2409-X1",
      tamperPin: "1029",
      channelAllocation: "Noor & Neem D2C",
      scanCount: 1,
      firstScannedAt: new Date("2026-12-05T11:30:00.000Z"),
      lastScannedAt: new Date("2026-12-05T11:30:00.000Z"),
      status: "ACTIVATED" as const,
    },
    {
      id: "code_5",
      serial: "GS-SOL-664201-5D9E",
      batchId: "batch_sd_2607_recall",
      productId: "prod_solis_bha",
      brandId: "brand_solisderma",
      batchCode: "SD-2607-R9",
      tamperPin: "4201",
      channelAllocation: "Purplle",
      scanCount: 1,
      firstScannedAt: new Date("2026-11-29T16:05:00.000Z"),
      lastScannedAt: new Date("2026-11-29T16:05:00.000Z"),
      status: "ACTIVATED" as const,
    },
  ];

  const batchConfigs = [
    { batchId: "batch_vb_2610", productId: "prod_veda_vitc", brandId: "brand_vedabotanics", batchCode: "VB-2610-A1", channel: "Nykaa Fulfilled", count: 43 },
    { batchId: "batch_sd_2611", productId: "prod_solis_spf", brandId: "brand_solisderma", batchCode: "SD-2611-B2", channel: "Tira Online", count: 34 },
    { batchId: "batch_nn_2409", productId: "prod_noor_elixir", brandId: "brand_noorneem", batchCode: "NN-2409-X1", channel: "Noor & Neem D2C", count: 9 },
    { batchId: "batch_sd_2607_recall", productId: "prod_solis_bha", brandId: "brand_solisderma", batchCode: "SD-2607-R9", channel: "Purplle", count: 9 },
  ];

  const codeRows = fixedCodes.map((c) => ({
    id: c.id,
    serial: c.serial,
    batchId: c.batchId,
    productId: c.productId,
    brandId: c.brandId,
    hmacSig: signSerialCode(c.serial, c.batchCode),
    tamperPin: c.tamperPin,
    channelAllocation: c.channelAllocation,
    status: c.status,
    scanCount: c.scanCount,
    firstScannedAt: c.firstScannedAt,
    lastScannedAt: c.lastScannedAt,
  }));

  for (const cfg of batchConfigs) {
    for (let i = 0; i < cfg.count; i++) {
      const serial = generateBase32SerialCode();
      codeRows.push({
        id: `code_${codeRows.length + 1}`,
        serial,
        batchId: cfg.batchId,
        productId: cfg.productId,
        brandId: cfg.brandId,
        hmacSig: signSerialCode(serial, cfg.batchCode),
        tamperPin: generateTamperPin(),
        channelAllocation: cfg.channel,
        status: "UNUSED",
        scanCount: 0,
        firstScannedAt: null,
        lastScannedAt: null,
      });
    }
  }

  await prisma.code.createMany({ data: codeRows });

  await prisma.scan.createMany({
    data: [
      { id: "scan_1", codeId: "code_1", scannedSerial: "GS-VED-104821-7F2A", result: "GENUINE", ipHash: hashIpAddress("103.21.58.11"), city: "Bengaluru", state: "Karnataka", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)", scannedAt: new Date("2026-12-08T14:20:00.000Z") },
      { id: "scan_2", codeId: "code_3", scannedSerial: "GS-VED-772310-3E8B", result: "GENUINE", ipHash: hashIpAddress("49.36.120.22"), city: "Mumbai", state: "Maharashtra", userAgent: "Mozilla/5.0 (Linux; Android 14)", scannedAt: new Date("2026-11-18T09:12:00.000Z") },
      { id: "scan_3", codeId: "code_3", scannedSerial: "GS-VED-772310-3E8B", result: "GENUINE", ipHash: hashIpAddress("106.193.44.81"), city: "New Delhi", state: "Delhi", userAgent: "Mozilla/5.0 (Linux; Android 13)", scannedAt: new Date("2026-11-22T12:40:00.000Z") },
      { id: "scan_4", codeId: "code_3", scannedSerial: "GS-VED-772310-3E8B", result: "SUSPICIOUS", ipHash: hashIpAddress("117.211.90.15"), city: "Surat", state: "Gujarat", userAgent: "Mozilla/5.0 (iPhone)", scannedAt: new Date("2026-11-27T17:15:00.000Z") },
      { id: "scan_5", codeId: "code_3", scannedSerial: "GS-VED-772310-3E8B", result: "SUSPICIOUS", ipHash: hashIpAddress("157.49.12.77"), city: "Patna", state: "Bihar", userAgent: "Mozilla/5.0 (Android 14)", scannedAt: new Date("2026-12-03T10:05:00.000Z") },
      { id: "scan_6", codeId: "code_3", scannedSerial: "GS-VED-772310-3E8B", result: "SUSPICIOUS", ipHash: hashIpAddress("223.185.11.4"), city: "Jaipur", state: "Rajasthan", userAgent: "Mozilla/5.0 (Android 15)", scannedAt: new Date("2026-12-09T18:44:00.000Z") },
      { id: "scan_7", codeId: "code_4", scannedSerial: "GS-NOR-551029-1A6C", result: "GENUINE", ipHash: hashIpAddress("103.55.10.2"), city: "Pune", state: "Maharashtra", userAgent: "Mozilla/5.0 (iPhone)", scannedAt: new Date("2026-12-05T11:30:00.000Z") },
      { id: "scan_8", codeId: "code_5", scannedSerial: "GS-SOL-664201-5D9E", result: "RECALLED", ipHash: hashIpAddress("122.172.88.1"), city: "Hyderabad", state: "Telangana", userAgent: "Mozilla/5.0 (Android 14)", scannedAt: new Date("2026-11-29T16:05:00.000Z") },
    ],
  });

  await prisma.fakeReport.createMany({
    data: [
      {
        id: "rpt_1",
        caseNumber: "RPT-IN-2026-4091",
        brandId: "brand_vedabotanics",
        codeId: "code_3",
        reportedSerial: "GS-VED-772310-3E8B",
        batchCode: "VB-2610-A1",
        productName: "Kumkumadi Radiance 10% Vitamin C Serum",
        platform: "Instagram / WhatsApp",
        sellerName: "@glow_deals_india",
        city: "New Delhi",
        pincode: "110005",
        issueType: "fake_qr",
        description: "Bought at 55% discount via Instagram DM. QR scanned as already verified 8 times across multiple cities and serum color is dark brown.",
        reporterContact: "priya.sharma@example.in",
        status: "CONFIRMED_FAKE",
        brandNotifiedAt: new Date("2026-12-05T09:00:00.000Z"),
      },
      {
        id: "rpt_2",
        caseNumber: "RPT-IN-2026-4118",
        brandId: "brand_solisderma",
        codeId: null,
        reportedSerial: "GS-SOL-000912-FAKE",
        batchCode: "SD-2501-Z0",
        productName: "Ultra-Light Zinc + Centella Fluid SPF 50+ PA++++",
        platform: "Flipkart (Third-Party Seller)",
        sellerName: "BeautyBazaar_Wholesale",
        city: "Mumbai",
        pincode: "400050",
        issueType: "texture_odor_mismatch",
        description: "Outer shrink wrap was missing, font on MRP sticker looked smudged, and QR returned invalid/not found on GlowSure.",
        reporterContact: "arjun.k@example.in",
        status: "INVESTIGATING",
      },
      {
        id: "rpt_3",
        caseNumber: "RPT-IN-2026-4152",
        brandId: "brand_noorneem",
        codeId: "code_4",
        reportedSerial: "GS-NOR-551029-1A6C",
        batchCode: "NN-2409-X1",
        productName: "Saffron & Rosewater Bakuchiol Night Elixir",
        platform: "Local Store",
        sellerName: "Shree Ganesh Cosmetics, FC Road",
        city: "Pune",
        pincode: "411004",
        issueType: "expired_relabelled",
        description: "Store pasted a 2027 expiry sticker over the carton, but scanning the GlowSure QR revealed original expiry was Aug 2026.",
        reporterContact: null,
        status: "NEW",
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: "user_glowsure_admin",
      actorEmail: "admin@glowsure.in",
      action: "REPORT_CONFIRMED_FAKE",
      targetType: "FakeReport",
      targetId: "rpt_1",
      details: "Confirmed counterfeit Instagram reseller @glow_deals_india and notified VedaBotanics Lab.",
    },
  });

  await prisma.demoRequest.create({
    data: {
      brandName: "Kesar & Clay Skincare",
      contactName: "Meera Kapoor",
      email: "meera@kesarandclay.in",
      phone: "+91 98201 55412",
      monthlyUnits: "25,000 - 1,00,000 units/month",
      message: "Looking to roll out unit-level QR codes on our Vitamin C and SPF range sold via Amazon & Nykaa.",
      status: "NEW",
    },
  });

  console.log(`Seeded GlowSure Phase 1 data with ${codeRows.length} sample codes.`);
  }

  // Phase 2: 8 sample BrandBatchRules (clearly marked as sample data — verify before launch)
  const existingBatchRules = await prisma.brandBatchRule.count();
  if (existingBatchRules === 0) {
    await prisma.brandBatchRule.createMany({
      data: [
        {
          id: "rule_minimalist",
          brandSlug: "minimalist",
          brandName: "Minimalist",
          patternRegex: "^[A-Z]{2}(\\d{2})(0[1-9]|1[0-2])[A-Z0-9]{1,5}$",
          decodeStrategy: "PREFIX2_YYMM",
          formatExample: "MN2508A1",
          decodeNotes: "Sample data, verify before launch. 2-letter prefix + YY + MM + lot suffix (e.g. MN2508A1 = Aug 2025).",
          shelfLifeMonths: 24,
          paoMonths: 6,
          isSampleData: true,
          isActive: true,
        },
        {
          id: "rule_the_ordinary",
          brandSlug: "the-ordinary",
          brandName: "The Ordinary",
          patternRegex: "^([1-9])([A-HJ-M])(\\d{1,3})$",
          decodeStrategy: "YEAR_MONTH_LETTER",
          formatExample: "5D12",
          decodeNotes: "Sample data, verify before launch. 1-digit year + month letter A-M skipping I + batch digits (e.g. 5D12 = Apr 2025).",
          shelfLifeMonths: 36,
          paoMonths: 12,
          isSampleData: true,
          isActive: true,
        },
        {
          id: "rule_cerave",
          brandSlug: "cerave",
          brandName: "CeraVe",
          patternRegex: "^[A-Z0-9]{2}([A-Z])([1-9OND])(\\d{2})$",
          decodeStrategy: "LOREAL_GROUP_6",
          formatExample: "28Y401",
          decodeNotes: "Sample data, verify before launch. 6-char L'Oreal group lot code where 3rd char is year (X=2023, Y=2024, Z=2025, A=2026) and 4th char is month (1-9, O, N, D).",
          shelfLifeMonths: 36,
          paoMonths: 12,
          isSampleData: true,
          isActive: true,
        },
        {
          id: "rule_lrp",
          brandSlug: "la-roche-posay",
          brandName: "La Roche-Posay",
          patternRegex: "^[A-Z0-9]{2}([A-Z])([1-9OND])(\\d{2})$",
          decodeStrategy: "LOREAL_GROUP_6",
          formatExample: "54Y802",
          decodeNotes: "Sample data, verify before launch. 6-char lot code where 3rd char encodes year and 4th char encodes month (e.g. 54Y802 = Aug 2024).",
          shelfLifeMonths: 36,
          paoMonths: 12,
          isSampleData: true,
          isActive: true,
        },
        {
          id: "rule_cosrx",
          brandSlug: "cosrx",
          brandName: "COSRX",
          patternRegex: "^(20\\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])[A-Z0-9]{0,5}$",
          decodeStrategy: "YYYYMMDD_PREFIX",
          formatExample: "20250412A",
          decodeNotes: "Sample data, verify before launch. YYYYMMDD manufacturing date prefix followed by optional batch character.",
          shelfLifeMonths: 36,
          paoMonths: 12,
          isSampleData: true,
          isActive: true,
        },
        {
          id: "rule_cetaphil",
          brandSlug: "cetaphil",
          brandName: "Cetaphil",
          patternRegex: "^[A-Z]{2}(\\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])[A-Z0-9]*$",
          decodeStrategy: "PREFIX2_YYMMDD",
          formatExample: "CP241122",
          decodeNotes: "Sample data, verify before launch. 2-letter prefix + YYMMDD date (e.g. CP241122 = Nov 22, 2024).",
          shelfLifeMonths: 36,
          paoMonths: 12,
          isSampleData: true,
          isActive: true,
        },
        {
          id: "rule_plum",
          brandSlug: "plum",
          brandName: "Plum Goodness",
          patternRegex: "^[A-Z]{2}(0[1-9]|1[0-2])(\\d{2})[A-Z0-9]{1,5}$",
          decodeStrategy: "PREFIX2_MMYY",
          formatExample: "PL0925B3",
          decodeNotes: "Sample data, verify before launch. 2-letter prefix + MM + YY + lot suffix (e.g. PL0925B3 = Sep 2025).",
          shelfLifeMonths: 24,
          paoMonths: 6,
          isSampleData: true,
          isActive: true,
        },
        {
          id: "rule_dot_and_key",
          brandSlug: "dot-and-key",
          brandName: "Dot & Key",
          patternRegex: "^[A-Z]{2}(\\d{2})([A-HJ-M])(\\d{1,3})$",
          decodeStrategy: "PREFIX2_YY_MONTHLETTER",
          formatExample: "DK25J14",
          decodeNotes: "Sample data, verify before launch. 2-letter prefix + YY + month letter A-M skipping I + sequence (e.g. DK25J14 = Sep 2025).",
          shelfLifeMonths: 24,
          paoMonths: 6,
          isSampleData: true,
          isActive: true,
        },
      ],
    });
    console.log("Seeded 8 sample BrandBatchRule entries.");
  }

  // Phase 2: Sellers, Reviews & Multi-reporter Community Fake Reports
  const existingSellers = await prisma.seller.count();
  if (existingSellers === 0) {
    await prisma.seller.createMany({
      data: [
        {
          id: "seller_nykaa_official",
          name: "Nykaa E-Retail Official",
          normalizedName: "nykaa e-retail official",
          platform: "Nykaa",
          url: "https://www.nykaa.com",
        },
        {
          id: "seller_rk_world",
          name: "RK World Infocom Pvt Ltd",
          normalizedName: "rk world infocom pvt ltd",
          platform: "Amazon",
          url: "https://www.amazon.in",
        },
        {
          id: "seller_beautybazaar",
          name: "BeautyBazaar_Wholesale",
          normalizedName: "beautybazaar_wholesale",
          platform: "Flipkart",
          url: "https://www.flipkart.com",
        },
        {
          id: "seller_meesho_dealhub",
          name: "GlowKart DealHub",
          normalizedName: "glowkart dealhub",
          platform: "Meesho",
          url: "https://www.meesho.com",
        },
        {
          id: "seller_freshglow_chemist",
          name: "FreshGlow Chemist",
          normalizedName: "freshglow chemist",
          platform: "Other",
          url: null,
        },
      ],
    });

    await prisma.sellerReview.createMany({
      data: [
        {
          sellerId: "seller_nykaa_official",
          rating: 5,
          isPositive: true,
          comment: "Fresh Minimalist batch delivered with intact outer shrink wrap and crisp font printing.",
          ipHash: hashIpAddress("49.37.10.1"),
          createdAt: new Date("2026-12-01T10:00:00.000Z"),
        },
        {
          sellerId: "seller_nykaa_official",
          rating: 5,
          isPositive: true,
          comment: "CeraVe cleanser batch decoded to 2026 manufacturing, pump seal was untouched.",
          ipHash: hashIpAddress("49.37.10.2"),
          createdAt: new Date("2026-12-08T10:00:00.000Z"),
        },
        {
          sellerId: "seller_nykaa_official",
          rating: 4,
          isPositive: true,
          comment: "Good packaging, invoice matched brand importer details.",
          ipHash: hashIpAddress("49.37.10.3"),
          createdAt: new Date("2026-12-12T10:00:00.000Z"),
        },
        {
          sellerId: "seller_rk_world",
          rating: 5,
          isPositive: true,
          comment: "Sealed COSRX Snail Mucin, batch code matched manufacturing date on box.",
          ipHash: hashIpAddress("103.21.58.101"),
          createdAt: new Date("2026-12-03T10:00:00.000Z"),
        },
        {
          sellerId: "seller_rk_world",
          rating: 4,
          isPositive: true,
          comment: "Packaging clean and quick delivery; outer barcode unscratched.",
          ipHash: hashIpAddress("103.21.58.102"),
          createdAt: new Date("2026-12-09T10:00:00.000Z"),
        },
        {
          sellerId: "seller_rk_world",
          rating: 5,
          isPositive: true,
          comment: "Checked batch on GlowSure and seal looked clean.",
          ipHash: hashIpAddress("103.21.58.103"),
          createdAt: new Date("2026-12-14T10:00:00.000Z"),
        },
        {
          sellerId: "seller_beautybazaar",
          rating: 2,
          isPositive: false,
          comment: "Serum smelled overly perfumed and batch stamp smudged easily.",
          ipHash: hashIpAddress("117.211.90.10"),
          createdAt: new Date("2026-12-04T10:00:00.000Z"),
        },
        {
          sellerId: "seller_freshglow_chemist",
          rating: 4,
          isPositive: true,
          comment: "Local store bill provided, only 1 review so far.",
          ipHash: hashIpAddress("122.172.88.50"),
          createdAt: new Date("2026-12-10T10:00:00.000Z"),
        },
      ],
    });

    await prisma.fakeReport.createMany({
      data: [
        {
          id: "rpt_phase2_1",
          caseNumber: "RPT-IN-2026-5011",
          brandName: "The Ordinary",
          sellerId: "seller_meesho_dealhub",
          batchCode: "BADBATCH99",
          productName: "Niacinamide 10% + Zinc 1% 30ml",
          platform: "Meesho",
          sellerName: "GlowKart DealHub",
          city: "Lucknow",
          pincode: "226001",
          issueType: "texture_odor_mismatch",
          issueTags: ["packaging", "smell", "texture"],
          description: "Watery consistency with strong floral scent unlike usual formula; spelling errors on back label.",
          photoUrls: [],
          reporterIpHash: hashIpAddress("157.49.12.11"),
          status: "CONFIRMED_FAKE",
          adminNotes: "Multiple independent buyer reports confirmed counterfeit font and watery texture.",
          createdAt: new Date("2026-12-02T10:00:00.000Z"),
        },
        {
          id: "rpt_phase2_2",
          caseNumber: "RPT-IN-2026-5012",
          brandName: "The Ordinary",
          sellerId: "seller_meesho_dealhub",
          batchCode: "99Z0",
          productName: "Glycolic Acid 7% Toning Solution",
          platform: "Meesho",
          sellerName: "GlowKart DealHub",
          city: "Jaipur",
          pincode: "302001",
          issueType: "broken_seal",
          issueTags: ["seal_broken", "packaging", "smell"],
          description: "No inner seal under cap and batch code does not match standard format.",
          photoUrls: [],
          reporterIpHash: hashIpAddress("223.185.11.21"),
          status: "CONFIRMED_FAKE",
          adminNotes: "Confirmed non-standard batch format + tampered nozzle seal.",
          createdAt: new Date("2026-12-07T10:00:00.000Z"),
        },
        {
          id: "rpt_phase2_3",
          caseNumber: "RPT-IN-2026-5013",
          brandName: "CeraVe",
          sellerId: "seller_meesho_dealhub",
          batchCode: "28X000",
          productName: "Moisturising Cream 340g",
          platform: "Meesho",
          sellerName: "GlowKart DealHub",
          city: "Patna",
          pincode: "800001",
          issueType: "expired_relabelled",
          issueTags: ["expired", "packaging"],
          description: "White sticker placed over original expiry stamp; cream separated into oil and paste.",
          photoUrls: [],
          reporterIpHash: hashIpAddress("106.193.44.31"),
          status: "CONFIRMED_FAKE",
          adminNotes: "Confirmed over-stickering and separated emulsion.",
          createdAt: new Date("2026-12-11T10:00:00.000Z"),
        },
        {
          id: "rpt_phase2_4",
          caseNumber: "RPT-IN-2026-5021",
          brandName: "Minimalist",
          sellerId: "seller_beautybazaar",
          batchCode: "MN2301ZZ",
          productName: "Salicylic Acid 2% Face Serum",
          platform: "Flipkart",
          sellerName: "BeautyBazaar_Wholesale",
          city: "Ahmedabad",
          pincode: "380009",
          issueType: "broken_seal",
          issueTags: ["seal_broken", "packaging"],
          description: "Carton foil seal was sliced open and re-taped with clear cellophane.",
          photoUrls: [],
          reporterIpHash: hashIpAddress("117.211.90.41"),
          status: "CONFIRMED_FAKE",
          adminNotes: "Confirmed tampered carton seal.",
          createdAt: new Date("2026-12-06T10:00:00.000Z"),
        },
        {
          id: "rpt_phase2_5",
          caseNumber: "RPT-IN-2026-5022",
          brandName: "COSRX",
          sellerId: "seller_beautybazaar",
          batchCode: "20230101X",
          productName: "Advanced Snail 96 Mucin Power Essence",
          platform: "Flipkart",
          sellerName: "BeautyBazaar_Wholesale",
          city: "Pune",
          pincode: "411001",
          issueType: "texture_odor_mismatch",
          issueTags: ["texture", "smell"],
          description: "Mucus texture is completely missing; feels like thin glycerin water with alcohol smell.",
          photoUrls: [],
          reporterIpHash: hashIpAddress("49.36.120.42"),
          status: "CONFIRMED_FAKE",
          adminNotes: "Second independent confirmed counterfeit report for this seller.",
          createdAt: new Date("2026-12-13T10:00:00.000Z"),
        },
        {
          id: "rpt_phase2_6",
          caseNumber: "RPT-IN-2026-5031",
          brandName: "Minimalist",
          sellerId: "seller_nykaa_official",
          batchCode: "MN2508A1",
          productName: "Niacinamide 10% Face Serum",
          platform: "Nykaa",
          sellerName: "Nykaa E-Retail Official",
          city: "Bengaluru",
          pincode: "560001",
          issueType: "other",
          issueTags: ["other"],
          description: "Box corner dented in courier transit; batch decoded fine after review.",
          photoUrls: [],
          reporterIpHash: hashIpAddress("103.55.10.99"),
          status: "DISMISSED",
          adminNotes: "Outer transit dent only; batch format and invoice verified consistent.",
          createdAt: new Date("2026-12-09T10:00:00.000Z"),
        },
      ],
    });

    // Link existing Phase 1 Flipkart report rpt_2 to seller_beautybazaar if present
    await prisma.fakeReport.updateMany({
      where: { id: "rpt_2", sellerId: null },
      data: { sellerId: "seller_beautybazaar", brandName: "Solis Derma India" },
    });

    console.log("Seeded 5 sellers, reviews, and Phase 2 community reports.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
