export type Locale = "en" | "hi";

export const TRANSLATIONS = {
  en: {
    brandTagline: "Consumer Skincare Check",
    topBanner:
      "Check Any Skincare Before or After Buying · Batch Decoder, Seller Trust Scores & Community Alerts",
    nav: {
      home: "Home",
      exploreFeatures: "Explore Features",
      exploreTitle: "Consumer Skincare Safety Tools",
      exploreSubtitle: "Check products before buying or after delivery — zero sign-up needed.",
      checkLink: "Link / Seller",
      checkLinkDesc: "Check a marketplace URL & seller risk before paying.",
      delivery: "Delivery Check",
      deliveryDesc: "5-point seal, print, smell & invoice inspection.",
      check: "Batch Check",
      checkDesc: "Decode manufacturing dates & expiry from batch codes.",
      sellers: "Sellers",
      sellersDesc: "Look up Amazon, Nykaa, Flipkart & Meesho seller scores.",
      report: "Report Fake",
      reportDesc: "Flag suspicious packs & upload up to 3 evidence photos.",
      verify: "Brand QR",
      verifyDesc: "Check partner brand QR seals & scan history.",
      brands: "Brands",
      dashboard: "Brand Portal",
      admin: "Admin",
    },
    hero: {
      pill: "No Brand Sign-Up Needed · Works for Any Pack",
      title: "Check your skincare in 10 seconds, before or after buying.",
      subtitle:
        "Check a product link & seller before paying, run a 60-second inspection after delivery arrives, or decode printed batch codes & expiry dates.",
      checkLinkBtn: "Check product link / seller",
      deliveryBtn: "Post-delivery check",
      checkBatchBtn: "Check batch code",
      checkSellerBtn: "Browse sellers",
      reportBtn: "Report suspicious product",
      placeholder: "Enter bottle code (e.g. GS-SOL-309114-9C4D) or paste QR link",
      scanBtn: "Scan QR",
      verifyBtn: "Verify Now",
      verifying: "Verifying...",
    },
    stats: {
      counterfeitRateTitle: "Counterfeit Risk Online",
      counterfeitRateDesc:
        "Nearly 1 in 4 online beauty buyers have received fake, tampered, or expired skincare.",
      unitsTitle: "Supported Batch Rules",
      scansTitle: "Total Checks Done",
      brandsTitle: "Tracked Sellers",
    },
    howItWorks: {
      heading: "How GlowSure Helps You Shop Safely in 4 Steps",
      subheading:
        "Independent consumer checks — works even when the skincare brand is not partnered with us.",
      steps: [
        {
          title: "1. Decode the Batch Code",
          desc: "Type the batch code stamped on your serum, cream, or sunscreen to check format consistency and estimated expiry.",
        },
        {
          title: "2. Check the Seller Before Ordering",
          desc: "Search Amazon, Nykaa, Flipkart, or Meesho sellers to see moderated counterfeit reports and community reviews.",
        },
        {
          title: "3. Scan Brand QR Seals (Optional)",
          desc: "If a partner brand prints a GlowSure QR seal on the carton, scan it for unit-level verification.",
        },
        {
          title: "4. Warn Other Buyers",
          desc: "Upload photos of broken seals, odd smells, or over-stickered expiry dates so our moderators can alert the community.",
        },
      ],
    },
    verdictBadges: {
      authentic: "CODE VALID IN RECORDS",
      suspicious_multi_scan: "ALREADY SCANNED, BE CAREFUL",
      expired: "BATCH CONSISTENT · EXPIRED",
      recalled: "SAFETY RECALL · DO NOT USE",
      invalid_signature: "NOT FOUND OR INVALID",
      not_found: "NOT FOUND OR INVALID",
    },
    checkPage: {
      pill: "Consumer Batch Decoder · Free & Public",
      title: "Check Skincare Batch Code & Expiry",
      subtitle:
        "Pick the brand and type the batch code stamped on your bottle or box. Works without brand login.",
      disclaimer:
        "Guidance only — this is not proof of authenticity. Counterfeiters can copy real batch codes onto fake packs; also inspect seller reputation and packaging.",
      brandLabel: "Select or search brand",
      brandSearchPlaceholder: "Search brand (e.g. Minimalist, CeraVe, COSRX...)",
      batchLabel: "Batch / Lot Code",
      batchPlaceholder: "e.g. MN2508A1, 28Y401, 20250412A",
      optionalDates: "Optional: compare with date printed on pack",
      mfgLabel: "Printed Mfg Date (optional)",
      expLabel: "Printed Expiry Date (optional)",
      photoLabel: "Pack photo (optional)",
      checkBtn: "Check Batch Code",
      checkingBtn: "Checking...",
      calcTab: "Fallback Expiry Calculator",
      calcTitle: "Don't see your brand? Calculate Expiry Manually",
      calcSubtitle:
        "Enter the manufacturing date printed on the bottle plus its shelf life or PAO (months after opening).",
      calcMfg: "Manufacturing Date",
      calcShelf: "Unopened Shelf Life (months)",
      calcPao: "PAO after opening (months, optional)",
      calcOpened: "Date Opened (optional)",
      calcBtn: "Calculate Expiry & Freshness",
      statuses: {
        LOOKS_CONSISTENT: "FORMAT LOOKS CONSISTENT",
        EXPIRED: "MAY BE EXPIRED",
        FORMAT_MISMATCH: "FORMAT MISMATCH — BE CAREFUL",
        UNKNOWN_BRAND_OR_FORMAT: "UNKNOWN BRAND OR FORMAT",
      },
    },
    sellersPage: {
      pill: "Marketplace Seller Risk Lookup",
      title: "Check a Skincare Seller Before Buying",
      subtitle:
        "Search sellers on Amazon, Nykaa, Flipkart, Meesho, or local stores. Only moderated, confirmed reports affect risk scores.",
      searchPlaceholder: "Search seller name (e.g. RK World, GlowKart DealHub, BeautyBazaar...)",
      addSellerTitle: "Seller not listed yet? Add them to check & track",
      notEnoughData: "Not enough data",
      communityNotice:
        "Reported by community — trust scores reflect moderated community reports & reviews, not a legal verdict.",
    },
    verifyPage: {
      title: "Verify Brand-Sealed Skincare QR Manually",
      subtitle:
        "Got a GlowSure QR sticker that is scratched? Type the 12-character Base32 code or GS- serial printed on the pack.",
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
        "Warn other Indian shoppers about broken seals, strange smell/texture, or over-stickered expiry dates. Up to 3 photos allowed.",
      submitBtn: "Submit Community Report",
      communityBanner:
        "All public listings below are 'reported by community' and are not proven legal facts. Moderators review every case before it affects seller scores.",
    },
    brandAuth: {
      title: "Brand Dashboard",
      subtitle:
        "Manage skincare SKUs, mint 12-char Base32 QR batches, export CSV/PDF sheets, and view city scan analytics.",
      signInTab: "Sign In",
      registerTab: "Register New Brand",
      otpTab: "Login with Email OTP",
      passwordTab: "Password",
      emailLabel: "Brand Compliance Email",
      passwordLabel: "Password",
      otpLabel: "6-digit OTP",
      sendOtpBtn: "Send OTP",
      sendingOtpBtn: "Sending OTP...",
      verifyLoginBtn: "Verify and login",
      verifyingBtn: "Verifying...",
      resendOtpBtn: "Resend OTP",
      resendInPrefix: "Resend in",
      changeEmailBtn: "Change email",
      otpSentHint:
        "Enter the 6-digit code sent to your email (valid for 10 minutes).",
      invalidOtpError:
        "Invalid or expired OTP. After 5 wrong attempts, request a new code.",
      otpRequestError: "Could not send OTP right now. Please try again.",
      signupOtpNotice:
        "registered (status: PENDING admin approval). Enter the 6-digit OTP sent to your email to verify your email and sign in.",
    },
  },
  hi: {
    brandTagline: "ग्राहक स्किनकेयर जांच",
    topBanner:
      "खरीदने से पहले या बाद में स्किनकेयर जांचें · बैच कोड डिकोडर, सेलर ट्रस्ट स्कोर और कम्युनिटी अलर्ट",
    nav: {
      home: "होम",
      exploreFeatures: "फीचर्स देखें",
      exploreTitle: "ग्राहक स्किनकेयर जांच टूल्स",
      exploreSubtitle: "खरीदने से पहले या डिलीवरी के बाद जांच करें — बिना लॉगिन के।",
      checkLink: "लिंक / सेलर",
      checkLinkDesc: "भुगतान से पहले प्रोडक्ट लिंक और सेलर जोखिम जांचें।",
      delivery: "डिलीवरी जांच",
      deliveryDesc: "डिलीवरी के बाद सील, प्रिंटिंग और टेक्सचर की 5-पॉइंट जांच।",
      check: "बैच जांच",
      checkDesc: "बैच कोड से निर्माण तिथि और एक्सपायरी अनुमान जानें।",
      sellers: "सेलर्स",
      sellersDesc: "Amazon, Nykaa, Flipkart और Meesho सेलर के स्कोर देखें।",
      report: "नकली रिपोर्ट",
      reportDesc: "संदिग्ध पैक की शिकायत और 3 फोटो अपलोड करें।",
      verify: "ब्रांड QR",
      verifyDesc: "पार्टनर ब्रांड QR सील और स्कैन हिस्ट्री जांचें।",
      brands: "ब्रांड्स",
      dashboard: "ब्रांड पोर्टल",
      admin: "एडमिन",
    },
    hero: {
      pill: "बिना ब्रांड लॉगिन के किसी भी पैक की जांच करें",
      title: "स्किनकेयर खरीदने से पहले या बाद में, 10 सेकंड में जांचें।",
      subtitle:
        "भुगतान करने से पहले प्रोडक्ट लिंक और सेलर जांचें, डिलीवरी आने के बाद पैकिंग व सील चेक करें, या बॉटल का बैच कोड व एक्सपायरी देखें।",
      checkLinkBtn: "प्रोडक्ट लिंक / सेलर जांचें",
      deliveryBtn: "डिलीवरी के बाद जांच",
      checkBatchBtn: "बैच कोड जांचें",
      checkSellerBtn: "सभी सेलर्स देखें",
      reportBtn: "संदिग्ध प्रोडक्ट रिपोर्ट करें",
      placeholder: "यूनिट कोड डालें (जैसे GS-SOL-309114-9C4D) या QR लिंक पेस्ट करें",
      scanBtn: "QR स्कैन करें",
      verifyBtn: "अभी जांचें",
      verifying: "जांच हो रही है...",
    },
    stats: {
      counterfeitRateTitle: "ऑनलाइन नकली जोखिम",
      counterfeitRateDesc:
        "ऑनलाइन ब्यूटी खरीदारों में से लगभग 4 में से 1 को संदिग्ध या बदली हुई एक्सपायरी वाले उत्पाद मिले हैं।",
      unitsTitle: "सपोर्टेड बैच नियम",
      scansTitle: "कुल जांचें",
      brandsTitle: "ट्रैक किए गए सेलर",
    },
    howItWorks: {
      heading: "4 आसान स्टेप्स में GlowSure आपको सुरक्षित खरीदारी में मदद करता है",
      subheading:
        "स्वतंत्र ग्राहक जांच — यह तब भी काम करती है जब ब्रांड हमारे साथ जुड़ा न हो।",
      steps: [
        {
          title: "1. बैच कोड डिकोड करें",
          desc: "सीरम, क्रीम या सनस्क्रीन पर छपा बैच कोड डालें और फॉर्मेट व अनुमानित एक्सपायरी देखें।",
        },
        {
          title: "2. ऑर्डर से पहले सेलर जांचें",
          desc: "Amazon, Nykaa, Flipkart या Meesho सेलर के कन्फर्म रिपोर्ट और रिव्यू देखें।",
        },
        {
          title: "3. ब्रांड QR सील स्कैन करें (वैकल्पिक)",
          desc: "यदि पैक पर GlowSure QR सील है, तो यूनिट-लेवल जांच के लिए स्कैन करें।",
        },
        {
          title: "4. दूसरे खरीदारों को चेतावनी दें",
          desc: "टूटी सील, अजीब गंध या बदली गई तारीख की फोटो अपलोड कर रिपोर्ट दर्ज करें।",
        },
      ],
    },
    verdictBadges: {
      authentic: "रिकॉर्ड में कोड मान्य है",
      suspicious_multi_scan: "पहले ही स्कैन हो चुका है, सावधान रहें",
      expired: "बैच मेल खाता है · एक्सपायर हो चुका है",
      recalled: "सुरक्षा रिकॉल · उपयोग न करें",
      invalid_signature: "रिकॉर्ड में नहीं मिला या अमान्य",
      not_found: "रिकॉर्ड में नहीं मिला या अमान्य",
    },
    checkPage: {
      pill: "ग्राहक बैच डिकोडर · मुफ़्त और पब्लिक",
      title: "स्किनकेयर बैच कोड और एक्सपायरी जांचें",
      subtitle:
        "ब्रांड चुनें और पैकेट पर छपा बैच कोड डालें। किसी ब्रांड लॉगिन की ज़रूरत नहीं।",
      disclaimer:
        "यह केवल मार्गदर्शन (Guidance) है — असली होने का प्रमाण नहीं है। नकली विक्रेता असली बैच कोड भी कॉपी कर सकते हैं; सेलर स्कोर और पैकेजिंग भी जांचें।",
      brandLabel: "ब्रांड चुनें या खोजें",
      brandSearchPlaceholder: "ब्रांड खोजें (जैसे Minimalist, CeraVe, COSRX...)",
      batchLabel: "बैच / लॉट कोड",
      batchPlaceholder: "जैसे MN2508A1, 28Y401, 20250412A",
      optionalDates: "वैकल्पिक: पैक पर छपी तारीख से मिलान करें",
      mfgLabel: "पैक पर छपी Mfg तारीख (वैकल्पिक)",
      expLabel: "पैक पर छपी Expiry तारीख (वैकल्पिक)",
      photoLabel: "पैक फोटो (वैकल्पिक)",
      checkBtn: "बैच कोड जांचें",
      checkingBtn: "जांच हो रही है...",
      calcTab: "एक्सपायरी कैलकुलेटर",
      calcTitle: "आपका ब्रांड लिस्ट में नहीं है? हाथ से एक्सपायरी निकालें",
      calcSubtitle:
        "पैक पर लिखी निर्माण तिथि और शेल्फ-लाइफ या PAO (खोलने के बाद महीने) दर्ज करें।",
      calcMfg: "निर्माण तिथि (Mfg Date)",
      calcShelf: "शेल्फ लाइफ (महीने)",
      calcPao: "खोलने के बाद PAO (महीने, वैकल्पिक)",
      calcOpened: "खोलने की तारीख (वैकल्पिक)",
      calcBtn: "एक्सपायरी और ताज़गी निकालें",
      statuses: {
        LOOKS_CONSISTENT: "बैच कोड फॉर्मेट सही लग रहा है",
        EXPIRED: "प्रोडक्ट एक्सपायर हो सकता है",
        FORMAT_MISMATCH: "ब्रांड के सामान्य फॉर्मेट से मेल नहीं खाता — सावधान रहें",
        UNKNOWN_BRAND_OR_FORMAT: "ब्रांड या फॉर्मेट अभी डेटाबेस में नहीं है",
      },
    },
    sellersPage: {
      pill: "मार्केटप्लेस सेलर ट्रस्ट स्कोर",
      title: "खरीदने से पहले स्किनकेयर सेलर जांचें",
      subtitle:
        "Amazon, Nykaa, Flipkart, Meesho या लोकल दुकान के सेलर खोजें। केवल सत्यापित (Confirmed) रिपोर्ट्स से स्कोर तय होता है।",
      searchPlaceholder: "सेलर का नाम खोजें...",
      addSellerTitle: "सेलर लिस्ट में नहीं है? ट्रैक करने के लिए जोड़ें",
      notEnoughData: "पर्याप्त डेटा नहीं (Not enough data)",
      communityNotice:
        "कम्युनिटी द्वारा रिपोर्ट किया गया (Reported by community) — यह कानूनी फैसला नहीं, बल्कि मॉडरेटेड संकेतों पर आधारित स्कोर है।",
    },
    verifyPage: {
      title: "हाथ से ब्रांड QR कोड जांचें",
      subtitle:
        "QR स्टिकर खराब हो गया है? पैकेट पर छपा बॉटल कोड नीचे लिखें।",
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
        "टूटी सील, अजीब गंध/बनावट या बदली गई एक्सपायरी के बारे में अन्य ग्राहकों को सचेत करें (अधिकतम 3 फोटो)।",
      submitBtn: "रिपोर्ट सबमिट करें",
      communityBanner:
        "नीचे दी गई सभी रिपोर्ट्स 'कम्युनिटी द्वारा रिपोर्ट की गई' (Reported by community) हैं और इन्हें अंतिम प्रमाण न मानें। मॉडरेटर हर केस की जांच करते हैं।",
    },
    brandAuth: {
      title: "ब्रांड डैशबोर्ड",
      subtitle:
        "स्किनकेयर SKU जोड़ें, 12-अक्षरों के Base32 QR बैच बनाएं, CSV/PDF शीट डाउनलोड करें और शहर-वार स्कैन एनालिटिक्स देखें।",
      signInTab: "साइन इन",
      registerTab: "नया ब्रांड रजिस्टर करें",
      otpTab: "ईमेल OTP से लॉगिन",
      passwordTab: "पासवर्ड",
      emailLabel: "ब्रांड अनुपालन ईमेल",
      passwordLabel: "पासवर्ड",
      otpLabel: "6-अंकीय OTP",
      sendOtpBtn: "OTP भेजें",
      sendingOtpBtn: "OTP भेजा जा रहा है...",
      verifyLoginBtn: "सत्यापित करें और लॉगिन करें",
      verifyingBtn: "सत्यापन हो रहा है...",
      resendOtpBtn: "OTP फिर से भेजें",
      resendInPrefix: "फिर से भेजें",
      changeEmailBtn: "ईमेल बदलें",
      otpSentHint:
        "अपने ईमेल पर भेजा गया 6-अंकीय कोड दर्ज करें (10 मिनट तक मान्य) ।",
      invalidOtpError:
        "अमान्य या एक्सपायर OTP। 5 गलत प्रयासों के बाद नया OTP मंगाएं।",
      otpRequestError: "अभी OTP नहीं भेजा जा सका। कृपया फिर प्रयास करें।",
      signupOtpNotice:
        "रजिस्टर हो गया (स्थिति: एडमिन अनुमोदन लंबित) । ईमेल सत्यापित करने और साइन इन करने के लिए भेजा गया 6-अंकीय OTP दर्ज करें।",
    },
  },
} as const;
