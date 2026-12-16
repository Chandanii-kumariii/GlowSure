export type Locale = "en" | "hi";

export const TRANSLATIONS = {
  en: {
    brandTagline: "India Trust Layer",
    topBanner:
      "Independent Trust Layer for Indian Skincare · Works across Nykaa, Amazon, Flipkart, Tira, Purplle & Offline Stores",
    nav: {
      home: "Home",
      verify: "Manual Verify",
      brands: "Verified Brands",
      report: "Report Fake",
      dashboard: "Brand Dashboard",
      admin: "Admin",
    },
    hero: {
      pill: "Instant Skincare Authenticity Check",
      title: "Scan karo, asli pehchano.",
      subtitle:
        "Bought skincare from Nykaa, Amazon, Flipkart, Meesho, or a local store? Scan the bottle's QR code to check if it's genuine, fresh, and safe to use.",
      placeholder: "Enter bottle code (e.g. GS-SOL-309114-9C4D) or paste QR link",
      scanBtn: "Scan QR",
      verifyBtn: "Verify Now",
      verifying: "Verifying...",
    },
    stats: {
      counterfeitRateTitle: "Counterfeit Risk Online",
      counterfeitRateDesc: "Nearly 1 in 4 online beauty buyers have received fake, tampered, or expired skincare.",
      unitsTitle: "Protected Bottles",
      scansTitle: "Total Checks Done",
      brandsTitle: "Verified Brands",
    },
    howItWorks: {
      heading: "How GlowSure Protects Your Skin in 4 Simple Steps",
      subheading: "We're not a shopping site — we're an independent check that works on products bought anywhere.",
      steps: [
        {
          title: "1. Brands Seal Each Bottle",
          desc: "Every genuine bottle gets its own unique, tamper-proof QR code straight from the brand.",
        },
        {
          title: "2. You Scan or Type the Code",
          desc: "Scan the QR with your phone camera, or type the printed bottle code by hand if the sticker is scratched.",
        },
        {
          title: "3. Check Freshness & Expiry",
          desc: "Instantly see if the bottle is genuine, when it was made, how many months are left, and lab test results.",
        },
        {
          title: "4. Spot Copies & Report Fakes",
          desc: "If counterfeiters copy one QR onto fake bottles, we warn you right away so you can report the seller.",
        },
      ],
    },
    verdictBadges: {
      authentic: "GENUINE",
      suspicious_multi_scan: "ALREADY SCANNED, BE CAREFUL",
      expired: "GENUINE BATCH · EXPIRED",
      recalled: "SAFETY RECALL · DO NOT USE",
      invalid_signature: "INVALID OR FAKE",
      not_found: "INVALID OR FAKE",
    },
    verifyPage: {
      title: "Verify Skincare & Cosmetics Manually",
      subtitle:
        "QR sticker scratched or damaged? Type the 12-character Base32 code or GS- serial printed on the pack.",
      reportSuspicious: "Report suspicious product",
      mfgDate: "Manufacturing Date",
      expiryDate: "Expiry Date",
      freshness: "Freshness",
      scanCount: "Total Scans",
      firstScan: "First Scanned",
    },
    reportPage: {
      title: "Report Counterfeit or Tampered Skincare",
      subtitle:
        "Flag unauthorized sellers, cloned QR labels, or expired over-stickered skincare anywhere in India.",
      submitBtn: "Submit Counterfeit Report",
    },
  },
  hi: {
    brandTagline: "भारत ट्रस्ट लेयर",
    topBanner:
      "भारतीय स्किनकेयर के लिए स्वतंत्र ट्रस्ट लेयर · Nykaa, Amazon, Flipkart, Tira, Purplle और लोकल दुकानों पर काम करता है",
    nav: {
      home: "होम",
      verify: "कोड जांचें",
      brands: "सत्यापित ब्रांड",
      report: "नकली रिपोर्ट",
      dashboard: "ब्रांड डैशबोर्ड",
      admin: "एडमिन",
    },
    hero: {
      pill: "भारत के लिए यूनिट-लेवल स्किनकेयर ऑथेंटिकेशन",
      title: "स्कैन करो, असली पहचानो।",
      subtitle:
        "Nykaa, Amazon, Flipkart, Meesho या लोकल दुकान से स्किनकेयर खरीदा है? बॉटल का QR स्कैन करें और तुरंत असली-नकली, निर्माण तिथि, एक्सपायरी और स्कैन हिस्ट्री जांचें।",
      placeholder: "यूनिट कोड डालें (जैसे GS-SOL-309114-9C4D) या QR लिंक पेस्ट करें",
      scanBtn: "QR स्कैन करें",
      verifyBtn: "अभी जांचें",
      verifying: "जांच हो रही है...",
    },
    stats: {
      counterfeitRateTitle: "नकली और ग्रे-मार्केट जोखिम",
      counterfeitRateDesc: "ऑनलाइन ब्यूटी खरीदारों में से लगभग 4 में से 1 को संदिग्ध या बदली हुई एक्सपायरी वाले उत्पाद मिले हैं।",
      unitsTitle: "रजिस्टर्ड QR यूनिट्स",
      scansTitle: "सत्यापित स्कैन",
      brandsTitle: "सत्यापित ब्रांड्स",
    },
    howItWorks: {
      heading: "4 आसान स्टेप्स में GlowSure आपकी त्वचा की सुरक्षा कैसे करता है",
      subheading: "हम कोई मार्केटप्लेस नहीं, एक स्वतंत्र ट्रस्ट लेयर हैं — कहीं से भी खरीदा गया प्रोडक्ट जांचें।",
      steps: [
        {
          title: "1. ब्रांड यूनिट QR बनाता है",
          desc: "ब्रांड हर एक बॉटल के लिए रैंडम 12-अक्षर Base32 + चेकसम और क्रिप्टोग्राफिक QR कोड बनाते हैं।",
        },
        {
          title: "2. QR स्कैन या कोड दर्ज करें",
          desc: "सील पर लगे QR को स्कैन करें (/v/[code] खुलेगा) या /verify पर हाथ से कोड डालें।",
        },
        {
          title: "3. ताज़गी और लैब जांच",
          desc: "असली / पहले से स्कैन / नकली स्टेटस, Mfg/Expiry तारीख और बची हुई शेल्फ-लाइफ तुरंत देखें।",
        },
        {
          title: "4. क्लोन अलर्ट और रिपोर्टिंग",
          desc: "एक ही कोड बार-बार स्कैन होने पर अलर्ट मिलता है और आप फोटो के साथ नकली विक्रेता की रिपोर्ट कर सकते हैं।",
        },
      ],
    },
    verdictBadges: {
      authentic: "असली (GENUINE)",
      suspicious_multi_scan: "पहले ही स्कैन हो चुका है, सावधान रहें",
      expired: "असली बैच · एक्सपायर हो चुका है",
      recalled: "सुरक्षा रिकॉल · उपयोग न करें",
      invalid_signature: "अमान्य या नकली (FAKE)",
      not_found: "अमान्य या नकली (FAKE)",
    },
    verifyPage: {
      title: "हाथ से स्किनकेयर कोड जांचें",
      subtitle:
        "QR स्टिकर खराब हो गया है? पैकेट पर छपा बॉटल कोड नीचे लिखें और तुरंत असली-नकली जांचें।",
      reportSuspicious: "संदिग्ध प्रोडक्ट की रिपोर्ट करें",
      mfgDate: "निर्माण तिथि (Mfg)",
      expiryDate: "समाप्ति तिथि (Expiry)",
      freshness: "ताज़गी (Freshness)",
      scanCount: "कुल स्कैन",
      firstScan: "पहला स्कैन",
    },
    reportPage: {
      title: "नकली या छेड़छाड़ किए गए प्रोडक्ट की रिपोर्ट करें",
      subtitle:
        "भारत में किसी भी ऑनलाइन प्लेटफॉर्म या दुकान के नकली QR, टूटी सील या बदली गई एक्सपायरी की शिकायत दर्ज करें।",
      submitBtn: "रिपोर्ट सबमिट करें",
    },
  },
} as const;
