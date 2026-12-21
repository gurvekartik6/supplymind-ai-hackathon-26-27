"use strict";
const businessLabels = {
  hi: {
    Overview: "अवलोकन",
    Orders: "आदेश",
    Inventory: "भंडार",
    Procurement: "खरीद",
    Logistics: "रसद",
    Planning: "योजना",
    Approvals: "अनुमोदन",
    Settings: "सेटिंग्स",
    Reports: "रिपोर्ट",
    Notifications: "सूचनाएँ",
    "Customer orders": "ग्राहक आदेश",
    Customers: "ग्राहक",
    "Stock overview": "भंडार अवलोकन",
    Replenishment: "पुनःपूर्ति",
    "Product catalog": "उत्पाद सूची",
    Warehouses: "गोदाम",
    "Stock reservations": "भंडार आरक्षण",
    "Plan reservations": "योजना आरक्षण",
    "Movement history": "आवागमन इतिहास",
    Suppliers: "आपूर्तिकर्ता",
    "Supplier quotations": "आपूर्तिकर्ता मूल्य प्रस्ताव",
    "Quotation requests": "मूल्य प्रस्ताव अनुरोध",
    "Purchase orders": "खरीद आदेश",
    "Goods receipts": "माल प्राप्ति",
    "Supplier performance": "आपूर्तिकर्ता प्रदर्शन",
    Shipments: "प्रेषण",
    Scheduling: "समय निर्धारण",
    "Transport providers": "परिवहन प्रदाता",
    "Shipment history": "प्रेषण इतिहास",
    "Route planning": "मार्ग योजना",
    "Planning assistant": "योजना सहायक",
    "Integrated planning": "एकीकृत योजना",
    "Disruption monitor": "व्यवधान निगरानी",
    "Supply network": "आपूर्ति नेटवर्क",
    "Scenario analysis": "परिदृश्य विश्लेषण",
    "Scenario history": "परिदृश्य इतिहास",
    "Network snapshots": "नेटवर्क स्नैपशॉट",
    "Knowledge library": "ज्ञान पुस्तकालय",
    Conversations: "वार्तालाप",
    "Recovery plans": "पुनर्प्राप्ति योजनाएँ",
    "Operational approvals": "परिचालन अनुमोदन",
    "Account & organization": "खाता और संगठन",
    "Team access": "टीम पहुँच",
    "Business policies": "व्यावसायिक नीतियाँ",
    "Audit history": "लेखा परीक्षण इतिहास",
    "Workflow administration": "कार्यप्रवाह प्रशासन",
    "Analysis history": "विश्लेषण इतिहास",
    "System events": "सिस्टम घटनाएँ",
    "Analysis tools": "विश्लेषण उपकरण",
    "Action tools": "कार्रवाई उपकरण",
    "Integration access": "एकीकरण पहुँच",
    "System status": "सिस्टम स्थिति",
    Name: "नाम",
    Order: "आदेश",
    Warehouse: "गोदाम",
    Supplier: "आपूर्तिकर्ता",
    Product: "उत्पाद",
    Quantity: "मात्रा",
    Status: "स्थिति",
    Search: "खोजें",
    Save: "सहेजें",
    Cancel: "रद्द करें",
    "Run tool": "उपकरण चलाएँ",
    "Execute tool": "उपकरण चलाएँ",
    "Minimum available units": "न्यूनतम उपलब्ध इकाइयाँ",
    "Supplier name contains": "आपूर्तिकर्ता नाम में",
    "Maximum unit price ₹": "अधिकतम इकाई मूल्य ₹",
    "Maximum lead days": "अधिकतम आपूर्ति दिन",
    "Minimum capacity": "न्यूनतम क्षमता",
    "Supplier status": "आपूर्तिकर्ता स्थिति",
    "Run / resume workflow": "कार्यप्रवाह चलाएँ / जारी रखें",
    "Request recovery approval": "पुनर्प्राप्ति अनुमोदन माँगें",
    "Active only": "केवल सक्रिय",
    "All statuses": "सभी स्थितियाँ",
    "Select…": "चुनें…",
    "No records available": "कोई रिकॉर्ड उपलब्ध नहीं",
  },
  mr: {
    Overview: "आढावा",
    Orders: "आदेश",
    Inventory: "साठा",
    Procurement: "खरेदी",
    Logistics: "वाहतूक व्यवस्था",
    Planning: "नियोजन",
    Approvals: "मंजुरी",
    Settings: "सेटिंग्ज",
    Reports: "अहवाल",
    Notifications: "सूचना",
    "Customer orders": "ग्राहक आदेश",
    Customers: "ग्राहक",
    "Stock overview": "साठ्याचा आढावा",
    Replenishment: "पुनर्भरण",
    "Product catalog": "उत्पादन सूची",
    Warehouses: "गोदामे",
    "Stock reservations": "साठा आरक्षण",
    "Plan reservations": "योजना आरक्षण",
    "Movement history": "हालचालींचा इतिहास",
    Suppliers: "पुरवठादार",
    "Supplier quotations": "पुरवठादार दरपत्रके",
    "Quotation requests": "दरपत्रक विनंत्या",
    "Purchase orders": "खरेदी आदेश",
    "Goods receipts": "माल प्राप्ती",
    "Supplier performance": "पुरवठादार कामगिरी",
    Shipments: "माल पाठवणी",
    Scheduling: "वेळापत्रक",
    "Transport providers": "वाहतूक सेवा प्रदाते",
    "Shipment history": "पाठवणी इतिहास",
    "Route planning": "मार्ग नियोजन",
    "Planning assistant": "नियोजन सहाय्यक",
    "Integrated planning": "एकात्मिक नियोजन",
    "Disruption monitor": "व्यत्यय निरीक्षण",
    "Supply network": "पुरवठा जाळे",
    "Scenario analysis": "परिस्थिती विश्लेषण",
    "Scenario history": "परिस्थिती इतिहास",
    "Network snapshots": "जाळ्याची नोंद",
    "Knowledge library": "ज्ञान संग्रह",
    Conversations: "संभाषणे",
    "Recovery plans": "पुनर्प्राप्ती योजना",
    "Operational approvals": "कार्यवाही मंजुरी",
    "Account & organization": "खाते आणि संस्था",
    "Team access": "संघ प्रवेश",
    "Business policies": "व्यावसायिक धोरणे",
    "Audit history": "लेखापरीक्षण इतिहास",
    "Workflow administration": "कार्यप्रवाह प्रशासन",
    "Analysis history": "विश्लेषण इतिहास",
    "System events": "प्रणाली घटना",
    "Analysis tools": "विश्लेषण साधने",
    "Action tools": "कृती साधने",
    "Integration access": "एकत्रीकरण प्रवेश",
    "System status": "प्रणाली स्थिती",
    Name: "नाव",
    Order: "आदेश",
    Warehouse: "गोदाम",
    Supplier: "पुरवठादार",
    Product: "उत्पादन",
    Quantity: "प्रमाण",
    Status: "स्थिती",
    Search: "शोधा",
    Save: "जतन करा",
    Cancel: "रद्द करा",
    "Run tool": "साधन चालवा",
    "Execute tool": "साधन चालवा",
    "Minimum available units": "किमान उपलब्ध नग",
    "Supplier name contains": "पुरवठादाराच्या नावात",
    "Maximum unit price ₹": "कमाल प्रति नग किंमत ₹",
    "Maximum lead days": "कमाल पुरवठा दिवस",
    "Minimum capacity": "किमान क्षमता",
    "Supplier status": "पुरवठादार स्थिती",
    "Run / resume workflow": "कार्यप्रवाह चालवा / पुढे सुरू करा",
    "Request recovery approval": "पुनर्प्राप्ती मंजुरी मागा",
    "Active only": "फक्त सक्रिय",
    "All statuses": "सर्व स्थिती",
    "Select…": "निवडा…",
    "No records available": "नोंदी उपलब्ध नाहीत",
  },
  gu: {
    Overview: "ઝાંખી",
    Orders: "ઓર્ડર",
    Inventory: "જથ્થો",
    Procurement: "ખરીદી",
    Logistics: "પરિવહન",
    Planning: "આયોજન",
    Approvals: "મંજૂરી",
    Settings: "સેટિંગ્સ",
    Reports: "અહેવાલો",
    Notifications: "સૂચનાઓ",
    "Customer orders": "ગ્રાહક ઓર્ડર",
    Customers: "ગ્રાહકો",
    "Stock overview": "જથ્થાની ઝાંખી",
    Replenishment: "પુનઃપૂર્તિ",
    "Product catalog": "ઉત્પાદન સૂચિ",
    Warehouses: "ગોદામો",
    Suppliers: "પુરવઠાકર્તાઓ",
    "Supplier quotations": "પુરવઠાકર્તાના ભાવપત્રકો",
    "Purchase orders": "ખરીદી ઓર્ડર",
    Shipments: "માલ મોકલણી",
    "Planning assistant": "આયોજન સહાયક",
    "Disruption monitor": "વિક્ષેપ દેખરેખ",
    "Recovery plans": "પુનઃપ્રાપ્તિ યોજનાઓ",
    "Knowledge library": "જ્ઞાન સંગ્રહ",
    Conversations: "વાતચીત",
    "System status": "સિસ્ટમ સ્થિતિ",
    Name: "નામ",
    Order: "ઓર્ડર",
    Warehouse: "ગોદામ",
    Supplier: "પુરવઠાકર્તા",
    Product: "ઉત્પાદન",
    Quantity: "જથ્થો",
    Status: "સ્થિતિ",
    Search: "શોધો",
    Save: "સાચવો",
    Cancel: "રદ કરો",
    "Select…": "પસંદ કરો…",
    "Run tool": "સાધન ચલાવો",
    "Execute tool": "સાધન ચલાવો",
    "Run / resume workflow": "કાર્યપ્રવાહ ચલાવો / ચાલુ રાખો",
  },
  bn: {
    Overview: "সারসংক্ষেপ",
    Orders: "অর্ডার",
    Inventory: "মজুত",
    Procurement: "ক্রয়",
    Logistics: "পরিবহন",
    Planning: "পরিকল্পনা",
    Approvals: "অনুমোদন",
    Settings: "সেটিংস",
    Reports: "প্রতিবেদন",
    Notifications: "বিজ্ঞপ্তি",
    "Customer orders": "গ্রাহকের অর্ডার",
    Customers: "গ্রাহক",
    "Stock overview": "মজুতের সারসংক্ষেপ",
    Replenishment: "পুনঃসরবরাহ",
    "Product catalog": "পণ্যের তালিকা",
    Warehouses: "গুদাম",
    Suppliers: "সরবরাহকারী",
    "Supplier quotations": "সরবরাহকারীর দরপত্র",
    "Purchase orders": "ক্রয় আদেশ",
    Shipments: "চালান",
    "Planning assistant": "পরিকল্পনা সহকারী",
    "Disruption monitor": "বিঘ্ন পর্যবেক্ষণ",
    "Recovery plans": "পুনরুদ্ধার পরিকল্পনা",
    "Knowledge library": "জ্ঞানভাণ্ডার",
    Conversations: "কথোপকথন",
    "System status": "সিস্টেমের অবস্থা",
    Name: "নাম",
    Order: "অর্ডার",
    Warehouse: "গুদাম",
    Supplier: "সরবরাহকারী",
    Product: "পণ্য",
    Quantity: "পরিমাণ",
    Status: "অবস্থা",
    Search: "খুঁজুন",
    Save: "সংরক্ষণ করুন",
    Cancel: "বাতিল করুন",
    "Select…": "নির্বাচন করুন…",
    "Run tool": "টুল চালান",
    "Execute tool": "টুল চালান",
    "Run / resume workflow": "কর্মপ্রবাহ চালান / পুনরায় শুরু করুন",
  },
  ta: {
    Overview: "கண்ணோட்டம்",
    Orders: "ஆர்டர்கள்",
    Inventory: "இருப்பு",
    Procurement: "கொள்முதல்",
    Logistics: "போக்குவரத்து",
    Planning: "திட்டமிடல்",
    Approvals: "ஒப்புதல்கள்",
    Settings: "அமைப்புகள்",
    Reports: "அறிக்கைகள்",
    Notifications: "அறிவிப்புகள்",
    "Customer orders": "வாடிக்கையாளர் ஆர்டர்கள்",
    Customers: "வாடிக்கையாளர்கள்",
    "Stock overview": "இருப்பு கண்ணோட்டம்",
    Replenishment: "மறு நிரப்புதல்",
    "Product catalog": "தயாரிப்புப் பட்டியல்",
    Warehouses: "கிடங்குகள்",
    Suppliers: "வழங்குநர்கள்",
    "Supplier quotations": "வழங்குநர் விலைப்புள்ளிகள்",
    "Purchase orders": "கொள்முதல் ஆர்டர்கள்",
    Shipments: "சரக்கு அனுப்புதல்",
    "Planning assistant": "திட்டமிடல் உதவியாளர்",
    "Disruption monitor": "இடையூறு கண்காணிப்பு",
    "Recovery plans": "மீட்புத் திட்டங்கள்",
    "Knowledge library": "அறிவுத் தொகுப்பு",
    Conversations: "உரையாடல்கள்",
    "System status": "அமைப்பு நிலை",
    Name: "பெயர்",
    Order: "ஆர்டர்",
    Warehouse: "கிடங்கு",
    Supplier: "வழங்குநர்",
    Product: "தயாரிப்பு",
    Quantity: "அளவு",
    Status: "நிலை",
    Search: "தேடு",
    Save: "சேமி",
    Cancel: "ரத்து செய்",
    "Select…": "தேர்ந்தெடு…",
    "Run tool": "கருவியை இயக்கு",
    "Execute tool": "கருவியை இயக்கு",
    "Run / resume workflow": "பணிப்பாய்வை இயக்கு / தொடரவும்",
  },
  te: {
    Overview: "అవలోకనం",
    Orders: "ఆర్డర్లు",
    Inventory: "నిల్వ",
    Procurement: "కొనుగోలు",
    Logistics: "రవాణా",
    Planning: "ప్రణాళిక",
    Approvals: "ఆమోదాలు",
    Settings: "సెట్టింగులు",
    Reports: "నివేదికలు",
    Notifications: "నోటిఫికేషన్లు",
    "Customer orders": "వినియోగదారుల ఆర్డర్లు",
    Customers: "వినియోగదారులు",
    "Stock overview": "నిల్వ అవలోకనం",
    Replenishment: "పునఃపూరణ",
    "Product catalog": "ఉత్పత్తుల జాబితా",
    Warehouses: "గిడ్డంగులు",
    Suppliers: "సరఫరాదారులు",
    "Supplier quotations": "సరఫరాదారుల ధర ప్రతిపాదనలు",
    "Purchase orders": "కొనుగోలు ఆర్డర్లు",
    Shipments: "సరుకు పంపిణీ",
    "Planning assistant": "ప్రణాళిక సహాయకుడు",
    "Disruption monitor": "అంతరాయ పర్యవేక్షణ",
    "Recovery plans": "పునరుద్ధరణ ప్రణాళికలు",
    "Knowledge library": "జ్ఞాన గ్రంథాలయం",
    Conversations: "సంభాషణలు",
    "System status": "వ్యవస్థ స్థితి",
    Name: "పేరు",
    Order: "ఆర్డర్",
    Warehouse: "గిడ్డంగి",
    Supplier: "సరఫరాదారు",
    Product: "ఉత్పత్తి",
    Quantity: "పరిమాణం",
    Status: "స్థితి",
    Search: "వెతకండి",
    Save: "సేవ్ చేయండి",
    Cancel: "రద్దు చేయండి",
    "Select…": "ఎంచుకోండి…",
    "Run tool": "సాధనాన్ని అమలు చేయండి",
    "Execute tool": "సాధనాన్ని అమలు చేయండి",
    "Run / resume workflow": "కార్యప్రవాహాన్ని అమలు చేయండి / కొనసాగించండి",
  },
  kn: {
    Overview: "ಅವಲೋಕನ",
    Orders: "ಆದೇಶಗಳು",
    Inventory: "ದಾಸ್ತಾನು",
    Procurement: "ಖರೀದಿ",
    Logistics: "ಸಾರಿಗೆ",
    Planning: "ಯೋಜನೆ",
    Approvals: "ಅನುಮೋದನೆಗಳು",
    Settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    Reports: "ವರದಿಗಳು",
    Notifications: "ಅಧಿಸೂಚನೆಗಳು",
    "Customer orders": "ಗ್ರಾಹಕರ ಆದೇಶಗಳು",
    Customers: "ಗ್ರಾಹಕರು",
    "Stock overview": "ದಾಸ್ತಾನು ಅವಲೋಕನ",
    Replenishment: "ಮರುಪೂರಣ",
    "Product catalog": "ಉತ್ಪನ್ನ ಪಟ್ಟಿ",
    Warehouses: "ಗೋದಾಮುಗಳು",
    Suppliers: "ಪೂರೈಕೆದಾರರು",
    "Supplier quotations": "ಪೂರೈಕೆದಾರರ ದರಪಟ್ಟಿ",
    "Purchase orders": "ಖರೀದಿ ಆದೇಶಗಳು",
    Shipments: "ಸರಕು ಸಾಗಣೆ",
    "Planning assistant": "ಯೋಜನಾ ಸಹಾಯಕ",
    "Disruption monitor": "ಅಡಚಣೆ ಮೇಲ್ವಿಚಾರಣೆ",
    "Recovery plans": "ಚೇತರಿಕೆ ಯೋಜನೆಗಳು",
    "Knowledge library": "ಜ್ಞಾನ ಸಂಗ್ರಹ",
    Conversations: "ಸಂಭಾಷಣೆಗಳು",
    "System status": "ವ್ಯವಸ್ಥೆಯ ಸ್ಥಿತಿ",
    Name: "ಹೆಸರು",
    Order: "ಆದೇಶ",
    Warehouse: "ಗೋದಾಮು",
    Supplier: "ಪೂರೈಕೆದಾರ",
    Product: "ಉತ್ಪನ್ನ",
    Quantity: "ಪ್ರಮಾಣ",
    Status: "ಸ್ಥಿತಿ",
    Search: "ಹುಡುಕಿ",
    Save: "ಉಳಿಸಿ",
    Cancel: "ರದ್ದುಮಾಡಿ",
    "Select…": "ಆಯ್ಕೆಮಾಡಿ…",
    "Run tool": "ಸಾಧನ ಚಲಾಯಿಸಿ",
    "Execute tool": "ಸಾಧನ ಚಲಾಯಿಸಿ",
    "Run / resume workflow": "ಕಾರ್ಯಪ್ರವಾಹ ಚಲಾಯಿಸಿ / ಮುಂದುವರಿಸಿ",
  },
  ml: {
    Overview: "അവലോകനം",
    Orders: "ഓർഡറുകൾ",
    Inventory: "ശേഖരം",
    Procurement: "സംഭരണം",
    Logistics: "ഗതാഗതം",
    Planning: "ആസൂത്രണം",
    Approvals: "അംഗീകാരങ്ങൾ",
    Settings: "ക്രമീകരണങ്ങൾ",
    Reports: "റിപ്പോർട്ടുകൾ",
    Notifications: "അറിയിപ്പുകൾ",
    "Customer orders": "ഉപഭോക്തൃ ഓർഡറുകൾ",
    Customers: "ഉപഭോക്താക്കൾ",
    "Stock overview": "ശേഖര അവലോകനം",
    Replenishment: "പുനർനിറയ്ക്കൽ",
    "Product catalog": "ഉൽപ്പന്ന പട്ടിക",
    Warehouses: "വെയർഹൗസുകൾ",
    Suppliers: "വിതരണക്കാർ",
    "Supplier quotations": "വിതരണക്കാരുടെ വിലവിവരങ്ങൾ",
    "Purchase orders": "വാങ്ങൽ ഓർഡറുകൾ",
    Shipments: "ചരക്ക് അയയ്ക്കൽ",
    "Planning assistant": "ആസൂത്രണ സഹായി",
    "Disruption monitor": "തടസ്സ നിരീക്ഷണം",
    "Recovery plans": "വീണ്ടെടുക്കൽ പദ്ധതികൾ",
    "Knowledge library": "വിജ്ഞാന ശേഖരം",
    Conversations: "സംഭാഷണങ്ങൾ",
    "System status": "സിസ്റ്റം നില",
    Name: "പേര്",
    Order: "ഓർഡർ",
    Warehouse: "വെയർഹൗസ്",
    Supplier: "വിതരണക്കാരൻ",
    Product: "ഉൽപ്പന്നം",
    Quantity: "അളവ്",
    Status: "നില",
    Search: "തിരയുക",
    Save: "സംരക്ഷിക്കുക",
    Cancel: "റദ്ദാക്കുക",
    "Select…": "തിരഞ്ഞെടുക്കുക…",
    "Run tool": "ഉപകരണം പ്രവർത്തിപ്പിക്കുക",
    "Execute tool": "ഉപകരണം പ്രവർത്തിപ്പിക്കുക",
    "Run / resume workflow": "പ്രവർത്തനക്രമം ആരംഭിക്കുക / തുടരുക",
  },
  pa: {
    Overview: "ਸੰਖੇਪ ਜਾਣਕਾਰੀ",
    Orders: "ਆਰਡਰ",
    Inventory: "ਸਟਾਕ",
    Procurement: "ਖਰੀਦ",
    Logistics: "ਆਵਾਜਾਈ",
    Planning: "ਯੋਜਨਾ",
    Approvals: "ਮਨਜ਼ੂਰੀਆਂ",
    Settings: "ਸੈਟਿੰਗਾਂ",
    Reports: "ਰਿਪੋਰਟਾਂ",
    Notifications: "ਸੂਚਨਾਵਾਂ",
    "Customer orders": "ਗਾਹਕ ਆਰਡਰ",
    Customers: "ਗਾਹਕ",
    "Stock overview": "ਸਟਾਕ ਦਾ ਸੰਖੇਪ",
    Replenishment: "ਮੁੜ ਭਰਪਾਈ",
    "Product catalog": "ਉਤਪਾਦ ਸੂਚੀ",
    Warehouses: "ਗੋਦਾਮ",
    Suppliers: "ਸਪਲਾਇਰ",
    "Supplier quotations": "ਸਪਲਾਇਰ ਦਰਾਂ",
    "Purchase orders": "ਖਰੀਦ ਆਰਡਰ",
    Shipments: "ਮਾਲ ਭੇਜਣਾ",
    "Planning assistant": "ਯੋਜਨਾ ਸਹਾਇਕ",
    "Disruption monitor": "ਰੁਕਾਵਟ ਨਿਗਰਾਨੀ",
    "Recovery plans": "ਮੁੜ ਪ੍ਰਾਪਤੀ ਯੋਜਨਾਵਾਂ",
    "Knowledge library": "ਗਿਆਨ ਭੰਡਾਰ",
    Conversations: "ਗੱਲਬਾਤ",
    "System status": "ਸਿਸਟਮ ਸਥਿਤੀ",
    Name: "ਨਾਮ",
    Order: "ਆਰਡਰ",
    Warehouse: "ਗੋਦਾਮ",
    Supplier: "ਸਪਲਾਇਰ",
    Product: "ਉਤਪਾਦ",
    Quantity: "ਮਾਤਰਾ",
    Status: "ਸਥਿਤੀ",
    Search: "ਖੋਜੋ",
    Save: "ਸੰਭਾਲੋ",
    Cancel: "ਰੱਦ ਕਰੋ",
    "Select…": "ਚੁਣੋ…",
    "Run tool": "ਟੂਲ ਚਲਾਓ",
    "Execute tool": "ਟੂਲ ਚਲਾਓ",
    "Run / resume workflow": "ਕਾਰਜ ਪ੍ਰਵਾਹ ਚਲਾਓ / ਜਾਰੀ ਰੱਖੋ",
  },
  ur: {
    Overview: "جائزہ",
    Orders: "آرڈرز",
    Inventory: "ذخیرہ",
    Procurement: "خریداری",
    Logistics: "نقل و حمل",
    Planning: "منصوبہ بندی",
    Approvals: "منظوریاں",
    Settings: "ترتیبات",
    Reports: "رپورٹس",
    Notifications: "اطلاعات",
    "Customer orders": "صارفین کے آرڈرز",
    Customers: "صارفین",
    "Stock overview": "ذخیرے کا جائزہ",
    Replenishment: "دوبارہ فراہمی",
    "Product catalog": "مصنوعات کی فہرست",
    Warehouses: "گودام",
    Suppliers: "فراہم کنندگان",
    "Supplier quotations": "فراہم کنندگان کی قیمتیں",
    "Purchase orders": "خریداری کے آرڈرز",
    Shipments: "ترسیلات",
    "Planning assistant": "منصوبہ بندی کا معاون",
    "Disruption monitor": "رکاوٹوں کی نگرانی",
    "Recovery plans": "بحالی کے منصوبے",
    "Knowledge library": "علمی ذخیرہ",
    Conversations: "گفتگو",
    "System status": "نظام کی حالت",
    Name: "نام",
    Order: "آرڈر",
    Warehouse: "گودام",
    Supplier: "فراہم کنندہ",
    Product: "مصنوعہ",
    Quantity: "مقدار",
    Status: "حالت",
    Search: "تلاش کریں",
    Save: "محفوظ کریں",
    Cancel: "منسوخ کریں",
    "Select…": "منتخب کریں…",
    "Run tool": "ٹول چلائیں",
    "Execute tool": "ٹول چلائیں",
    "Run / resume workflow": "ورک فلو چلائیں / جاری رکھیں",
  },
  as: {
    Overview: "সাৰাংশ",
    Orders: "অৰ্ডাৰ",
    Inventory: "মজুত",
    Procurement: "ক্ৰয়",
    Logistics: "পৰিবহণ",
    Planning: "পৰিকল্পনা",
    Approvals: "অনুমোদন",
    Settings: "ছেটিংছ",
    Reports: "প্ৰতিবেদন",
    Notifications: "জাননী",
    Name: "নাম",
    Order: "অৰ্ডাৰ",
    Warehouse: "গুদাম",
    Supplier: "যোগানকাৰী",
    Product: "সামগ্ৰী",
    Quantity: "পৰিমাণ",
    Status: "স্থিতি",
    Search: "বিচাৰক",
    Save: "সংৰক্ষণ কৰক",
    Cancel: "বাতিল কৰক",
  },
  or: {
    Overview: "ସାରାଂଶ",
    Orders: "ଅର୍ଡର",
    Inventory: "ମଜୁତ",
    Procurement: "କ୍ରୟ",
    Logistics: "ପରିବହନ",
    Planning: "ଯୋଜନା",
    Approvals: "ଅନୁମୋଦନ",
    Settings: "ସେଟିଂସ୍",
    Reports: "ରିପୋର୍ଟ",
    Notifications: "ବିଜ୍ଞପ୍ତି",
    Name: "ନାମ",
    Order: "ଅର୍ଡର",
    Warehouse: "ଗୋଦାମ",
    Supplier: "ଯୋଗାଣକାରୀ",
    Product: "ଉତ୍ପାଦ",
    Quantity: "ପରିମାଣ",
    Status: "ସ୍ଥିତି",
    Search: "ଖୋଜନ୍ତୁ",
    Save: "ସଂରକ୍ଷଣ କରନ୍ତୁ",
    Cancel: "ବାତିଲ କରନ୍ତୁ",
  },
  ne: {
    Overview: "अवलोकन",
    Orders: "अर्डरहरू",
    Inventory: "मौज्दात",
    Procurement: "खरिद",
    Logistics: "ढुवानी",
    Planning: "योजना",
    Approvals: "स्वीकृति",
    Settings: "सेटिङहरू",
    Reports: "प्रतिवेदन",
    Notifications: "सूचनाहरू",
    Name: "नाम",
    Order: "अर्डर",
    Warehouse: "गोदाम",
    Supplier: "आपूर्तिकर्ता",
    Product: "उत्पादन",
    Quantity: "परिमाण",
    Status: "स्थिति",
    Search: "खोज्नुहोस्",
    Save: "सुरक्षित गर्नुहोस्",
    Cancel: "रद्द गर्नुहोस्",
  },
  sa: {
    Overview: "अवलोकनम्",
    Orders: "आदेशाः",
    Inventory: "भाण्डारम्",
    Procurement: "क्रयः",
    Logistics: "परिवहनम्",
    Planning: "योजना",
    Approvals: "अनुमोदनम्",
    Settings: "विन्यासः",
    Reports: "प्रतिवेदनानि",
    Notifications: "सूचनाः",
    Name: "नाम",
    Order: "आदेशः",
    Warehouse: "भाण्डागारम्",
    Supplier: "आपूर्तिकर्ता",
    Product: "उत्पादः",
    Quantity: "परिमाणम्",
    Status: "स्थितिः",
    Search: "अन्वेषयतु",
    Save: "रक्षतु",
    Cancel: "निरस्यतु",
  },
  mai: {
    Overview: "अवलोकन",
    Orders: "आदेश",
    Inventory: "भंडार",
    Procurement: "खरीद",
    Logistics: "परिवहन",
    Planning: "योजना",
    Approvals: "अनुमोदन",
    Settings: "सेटिंग",
    Reports: "प्रतिवेदन",
    Notifications: "सूचना",
    Name: "नाम",
    Order: "आदेश",
    Warehouse: "गोदाम",
    Supplier: "आपूर्तिकर्ता",
    Product: "उत्पाद",
    Quantity: "मात्रा",
    Status: "स्थिति",
    Search: "खोजू",
    Save: "सहेजू",
    Cancel: "रद्द करू",
  },
  doi: {
    Overview: "जायजा",
    Orders: "आर्डर",
    Inventory: "भंडार",
    Procurement: "खरीद",
    Logistics: "ढुलाई",
    Planning: "योजना",
    Approvals: "मंजूरी",
    Settings: "सेटिंगां",
    Reports: "रिपोर्टां",
    Notifications: "सूचनां",
    Name: "नां",
    Order: "आर्डर",
    Warehouse: "गोदाम",
    Supplier: "सप्लायर",
    Product: "उत्पाद",
    Quantity: "मात्रा",
    Status: "स्थिति",
    Search: "तुप्पो",
    Save: "सहेजो",
    Cancel: "रद्द करो",
  },
  kok: {
    Overview: "आढावो",
    Orders: "ऑर्डर",
    Inventory: "साठो",
    Procurement: "खरेदी",
    Logistics: "येरादारी",
    Planning: "नियोजन",
    Approvals: "मान्यताय",
    Settings: "सेटिंग्स",
    Reports: "अहवाल",
    Notifications: "सुचोवण्यो",
    Name: "नांव",
    Order: "ऑर्डर",
    Warehouse: "गोदाम",
    Supplier: "पुरवणदार",
    Product: "उत्पादन",
    Quantity: "प्रमाण",
    Status: "स्थिती",
    Search: "सोदात",
    Save: "सांबाळात",
    Cancel: "रद्द करात",
  },
  sd: {
    Overview: "جائزو",
    Orders: "آرڊر",
    Inventory: "ذخيرو",
    Procurement: "خريداري",
    Logistics: "آمدرفت",
    Planning: "رٿابندي",
    Approvals: "منظوريون",
    Settings: "سيٽنگون",
    Reports: "رپورٽون",
    Notifications: "اطلاع",
    Name: "نالو",
    Order: "آرڊر",
    Warehouse: "گودام",
    Supplier: "فراهم ڪندڙ",
    Product: "پيداوار",
    Quantity: "مقدار",
    Status: "حالت",
    Search: "ڳوليو",
    Save: "محفوظ ڪريو",
    Cancel: "رد ڪريو",
  },
};
const uiLanguages = [
  ["en", "English"],
  ["hi", "हिन्दी"],
  ["mr", "मराठी"],
  ["as", "অসমীয়া"],
  ["bn", "বাংলা"],
  ["brx", "बड़ो"],
  ["doi", "डोगरी"],
  ["gu", "ગુજરાતી"],
  ["kn", "ಕನ್ನಡ"],
  ["ks", "کٲشُر"],
  ["kok", "कोंकणी"],
  ["mai", "मैथिली"],
  ["ml", "മലയാളം"],
  ["mni", "মৈতৈলোন্"],
  ["ne", "नेपाली"],
  ["or", "ଓଡ଼ିଆ"],
  ["pa", "ਪੰਜਾਬੀ"],
  ["sa", "संस्कृतम्"],
  ["sat", "ᱥᱟᱱᱛᱟᱲᱤ"],
  ["sd", "سنڌي"],
  ["ta", "தமிழ்"],
  ["te", "తెలుగు"],
  ["ur", "اردو"],
];
let uiLocale = localStorage.getItem("supplymind-locale") || "en";
if (!uiLanguages.some(([key]) => key === uiLocale)) uiLocale = "en";
function translateLabel(label) {
  return businessLabels[uiLocale]?.[label] ?? label;
}
function applyDirection() {
  document.documentElement.lang = uiLocale;
  document.documentElement.dir = ["ur", "ks", "sd"].includes(uiLocale)
    ? "rtl"
    : "ltr";
}
applyDirection();
const $ = (id) => document.getElementById(id),
  status = $("status"),
  content = $("content");
let me = null,
  org = null,
  page = "dashboard",
  busy = false,
  identitySequence = 0;
const views = {
  dashboard: "Control tower",
  products: "Products",
  warehouses: "Warehouses",
  suppliers: "Suppliers",
  inventory: "Inventory",
  offers: "Supplier offers",
  customers: "Customers",
  orders: "Customer orders",
  disruptions: "Disruptions",
  plans: "Recovery & approvals",
  tools: "Tool console",
  simulations: "What-if analysis",
  purchases: "Purchase records",
  reservations: "Reservations",
  shipments: "Planned shipments",
  audit: "Audit log",
  team: "Team invitations",
  operations: "Operations & approvals",
  stock_movements: "Stock movements",
  "transport-providers": "Transport providers",
  shipment_events: "Shipment history",
  simulation_records: "Simulation history",
  copilot: "AI Copilot",
  agent_runs: "Agent history",
  twin: "Digital twin",
  knowledge: "Knowledge base",
  actiontools: "Governed action tools",
  notifications: "Notifications",
  manual_reservations: "Manual reservations",
  quote_requests: "Quotation requests",
  business_rules: "Business rules",
  shipment_schedules: "Shipment schedules",
  workflow_jobs: "Workflow queue",
  profile: "Account & organization",
  reports: "Reports",
  purchase_receipts: "Goods receipts",
  supplier_performance: "Supplier performance",
  route_matrices: "Route planning",
  twin_snapshots: "Network snapshots",
  domain_events: "System events",
};
Object.assign(views, {
  dashboard: "Overview",
  reports: "Reports",
  notifications: "Notifications",
  orders: "Customer orders",
  customers: "Customers",
  inventory: "Stock overview",
  products: "Product catalog",
  warehouses: "Warehouses",
  manual_reservations: "Stock reservations",
  reservations: "Plan reservations",
  stock_movements: "Movement history",
  suppliers: "Suppliers",
  offers: "Supplier quotations",
  quote_requests: "Quotation requests",
  purchases: "Purchase orders",
  purchase_receipts: "Goods receipts",
  supplier_performance: "Supplier performance",
  shipments: "Shipments",
  shipment_schedules: "Scheduling",
  "transport-providers": "Transport providers",
  shipment_events: "Shipment history",
  route_matrices: "Route planning",
  copilot: "Planning assistant",
  disruptions: "Disruption monitor",
  twin: "Supply network",
  simulations: "Scenario analysis",
  simulation_records: "Scenario history",
  twin_snapshots: "Network snapshots",
  knowledge: "Knowledge library",
  conversations: "Conversations",
  plans: "Recovery plans",
  operations: "Operational approvals",
  profile: "Account & organization",
  team: "Team access",
  business_rules: "Business policies",
  audit: "Audit history",
  workflow_jobs: "Workflow administration",
  agent_runs: "Analysis history",
  domain_events: "System events",
  tools: "Analysis tools",
  readonlytools: "Analysis tools",
  actiontools: "Action tools",
  mcp: "Integration access",
});
views.replenishment = "Replenishment";
views.integrated = "Integrated planning";
delete views.readonlytools;
views.system_status = "System status";
const groups = [
  {
    key: "overview",
    label: "Overview",
    icon: "◫",
    pages: ["dashboard", "notifications"],
  },
  {
    key: "setup",
    label: "Getting started",
    icon: "○",
    pages: ["profile", "team"],
  },
  {
    key: "master",
    label: "Products & partners",
    icon: "▦",
    pages: [
      "products",
      "warehouses",
      "suppliers",
      "customers",
      "transport-providers",
    ],
  },
  {
    key: "inventory",
    label: "Inventory",
    icon: "▤",
    pages: [
      "inventory",
      "replenishment",
      "manual_reservations",
      "reservations",
      "stock_movements",
    ],
  },
  {
    key: "orders",
    label: "Orders",
    icon: "▤",
    pages: ["orders", "disruptions"],
  },
  {
    key: "procurement",
    label: "Procurement",
    icon: "⇄",
    pages: [
      "offers",
      "quote_requests",
      "purchases",
      "purchase_receipts",
      "supplier_performance",
    ],
  },
  {
    key: "planning",
    label: "AI planning",
    icon: "◇",
    pages: [
      "copilot",
      "integrated",
      "workflow_jobs",
      "agent_runs",
      "knowledge",
      "conversations",
    ],
  },
  {
    key: "approvals",
    label: "Approvals",
    icon: "✓",
    pages: ["plans", "operations"],
  },
  {
    key: "logistics",
    label: "Logistics",
    icon: "↗",
    pages: [
      "shipments",
      "shipment_schedules",
      "shipment_events",
      "route_matrices",
    ],
  },
  {
    key: "analytics",
    label: "Analytics",
    icon: "◫",
    pages: [
      "reports",
      "twin",
      "simulations",
      "simulation_records",
      "twin_snapshots",
    ],
  },
  {
    key: "settings",
    label: "Administration",
    icon: "⚙",
    pages: [
      "business_rules",
      "audit",
      "domain_events",
      "tools",
      "readonlytools",
      "actiontools",
      "mcp",
      "system_status",
    ],
  },
];
const workflowSteps = [
  ["profile", "Organization & budget"],
  ["team", "Invite approver"],
  ["products", "Create product"],
  ["warehouses", "Create warehouse"],
  ["inventory", "Record stock"],
  ["suppliers", "Create supplier"],
  ["offers", "Add quotation"],
  ["customers", "Create customer"],
  ["transport-providers", "Add carrier"],
  ["orders", "Create order"],
  ["disruptions", "Detect shortage"],
  ["copilot", "Run AI analysis"],
  ["integrated", "Compare recovery options"],
  ["plans", "Review & execute proposal"],
  ["notifications", "Review notifications"],
  ["workflow_jobs", "Run queued workflows"],
  ["twin", "Simulate scenario"],
  ["reports", "Review reports"],
  ["audit", "Review audit history"],
];
const restricted = new Set([
  "workflow_jobs",
  "domain_events",
  "tools",
  "readonlytools",
  "actiontools",
  "mcp",
  "system_status",
]);
const metricDefs = [
  ["open_orders", "Open orders", "orders", "Orders awaiting fulfillment"],
  ["available_units", "Available stock", "inventory", "Unreserved units"],
  [
    "open_disruptions",
    "Active disruptions",
    "disruptions",
    "Issues requiring attention",
  ],
  [
    "pending_approvals",
    "Pending approvals",
    "plans",
    "Plans and operations awaiting review",
  ],
  [
    "active_shipments",
    "Active shipments",
    "shipments",
    "Planned, in transit or delayed",
  ],
  [
    "available_budget_paise",
    "Available budget",
    "reports",
    "Uncommitted internal budget",
  ],
];
const onboarding = [
  ["products", "Add products", "Create your catalog and SKUs."],
  ["warehouses", "Set up warehouses", "Register storage locations."],
  ["inventory", "Record inventory", "Enter your opening stock levels."],
  ["suppliers", "Add suppliers", "Record supplier and quotation details."],
  [
    "customers",
    "Add customers",
    "Create customer records before entering orders.",
  ],
  [
    "orders",
    "Create customer orders",
    "Enter quantities and delivery deadlines.",
  ],
];
const allowed = (k) =>
  Object.hasOwn(views, k) &&
  (!restricted.has(k) || org?.role === "admin") &&
  (k !== "audit" || ["admin", "manager", "auditor"].includes(org?.role)) &&
  (k !== "team" || org?.role === "admin");
function node(tag, text, cls) {
  let e = document.createElement(tag);
  if (text !== undefined)
    e.textContent = [
      "h1",
      "h2",
      "h3",
      "h4",
      "button",
      "label",
      "summary",
      "th",
    ].includes(tag)
      ? translateLabel(String(text))
      : String(text);
  if (cls) e.className = cls;
  return e;
}
function rupee(p) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(p / 100);
}
let readiness = null,
  lastResponse = 0;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function timedFetch(path, options, ms) {
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), ms);
  try {
    const response = await fetch("/api/v1" + path, {
      ...options,
      signal: controller.signal,
    });
    const raw = await response.text();
    return { response, raw };
  } finally {
    clearTimeout(timer);
  }
}
function apiError(message, code, requestId = null) {
  const e = Error(
    requestId ? message + " (Request ID: " + requestId + ")" : message,
  );
  e.httpStatus = code;
  return e;
}
async function ensureReady() {
  if (Date.now() - lastResponse < 120000) return;
  if (!readiness)
    readiness = (async () => {
      const deadline = Date.now() + 110000;
      do {
        try {
          const { response, raw } = await timedFetch(
            "/health/ready",
            { cache: "no-store", credentials: "same-origin" },
            Math.min(12000, Math.max(1, deadline - Date.now())),
          );
          if (response.ok && JSON.parse(raw).status === "ready") {
            lastResponse = Date.now();
            return;
          }
        } catch {}
        if (Date.now() < deadline)
          await wait(Math.min(1500, deadline - Date.now()));
      } while (Date.now() < deadline);
      throw apiError(
        "Backend is not ready. It may be starting or unable to reach its database. No operation was submitted. Retry when available.",
        503,
      );
    })().finally(() => {
      readiness = null;
    });
  await readiness;
}
async function api(path, data) {
  await ensureReady();
  const write = data !== undefined;
  let result;
  try {
    result = await timedFetch(
      path,
      {
        method: write ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          "X-SupplyMind-Request": "1",
        },
        body: write ? JSON.stringify(data) : undefined,
        credentials: "same-origin",
        cache: "no-store",
      },
      /agent-team|copilot|integrated-planning|digital-simulations|portfolio|knowledge|action-tools/.test(
        path,
      )
        ? 90000
        : 45000,
    );
  } catch (e) {
    lastResponse = 0;
    const timed = e.name === "AbortError" || e.name === "TimeoutError";
    throw apiError(
      timed
        ? write
          ? "Request timed out. Check whether the operation completed before retrying."
          : "The backend did not respond in time. Try refreshing."
        : write
          ? "Connection interrupted. Check whether the operation completed before retrying."
          : "Cannot reach the backend. Try again.",
      timed ? 504 : 503,
    );
  }
  const { response: r, raw } = result;
  let j;
  try {
    j = JSON.parse(raw);
  } catch {
    lastResponse = 0;
    throw apiError(
      write
        ? "Unexpected service response. Check whether the operation completed before retrying."
        : "The backend is starting or unavailable. Please retry.",
      r.status >= 400 ? r.status : 503,
    );
  }
  lastResponse = r.status >= 500 ? 0 : Date.now();
  if (!r.ok)
    throw apiError(
      typeof j.detail === "string"
        ? j.detail
        : Array.isArray(j.detail)
          ? j.detail.map((x) => x.msg).join("; ")
          : "Request failed",
      r.status,
      r.headers.get("X-Request-ID"),
    );
  return j;
}
function path(s) {
  return "/organizations/" + encodeURIComponent(org.id) + s;
}
function button(label, fn, secondary = false) {
  let b = node("button", label, secondary ? "secondary" : "");
  b.type = "button";
  b.addEventListener("click", () => run(b, fn));
  return b;
}
async function run(b, fn) {
  if (busy) return;
  busy = true;
  b.disabled = true;
  document.body.setAttribute("aria-busy", "true");
  const operation = (b.textContent || "").trim();
  const working = operation ? "Working: " + operation + "…" : "Working…";
  status.textContent = working;
  try {
    await fn();
    if (status.textContent === working) status.textContent = "";
  } catch (e) {
    if (e.httpStatus === 401 && me) {
      identitySequence++;
      me = null;
      org = null;
      page = "dashboard";
      content.replaceChildren();
      $("org").replaceChildren();
      $("auth").hidden = false;
      $("workspace").hidden = true;
      $("logout").hidden = true;
      status.textContent = "Your session expired. Sign in again to continue.";
    } else
      status.textContent =
        e.name === "AbortError"
          ? "Request timed out. Refresh before retrying."
          : e.message;
  } finally {
    busy = false;
    b.disabled = false;
    document.body.removeAttribute("aria-busy");
  }
}
function bind(id, fn) {
  let f = $(id);
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    let b = f.querySelector("button");
    run(b, () => fn(Object.fromEntries(new FormData(f))));
  });
}
async function init(requireSession = false) {
  const request = ++identitySequence;
  try {
    const identity = await api("/auth/me");
    if (request !== identitySequence) return;
    me = identity;
  } catch (e) {
    if (request !== identitySequence) return;
    if (e.httpStatus !== 401) throw e;
    me = null;
    org = null;
    if (requireSession)
      throw Error(
        "Credentials accepted, but the session could not be restored. Check that both requests use the same localhost hostname and cookies are enabled.",
      );
  }
  $("auth").hidden = !!me;
  $("workspace").hidden = !me;
  $("logout").hidden = !me;
  if (!me) return;
  const current = org?.id;
  $("org").replaceChildren();
  for (const o of me.organizations) {
    let op = node("option", o.name + " · " + o.role);
    op.value = o.id;
    $("org").append(op);
  }
  org =
    me.organizations.find((o) => o.id === current) ||
    me.organizations[0] ||
    null;
  if (org) $("org").value = org.id;
  buildNav();
  await render();
}
async function navigate(k) {
  if (!allowed(k)) return;
  if (k !== page) resetRecordQuery();
  page = k;
  buildNav();
  await render();
}
function buildNav() {
  const nav = $("nav"),
    tabs = $("section-tabs");
  nav.replaceChildren();
  tabs.replaceChildren();
  if (!org) {
    const b = button(
      "Account & organization",
      async () => {
        page = "profile";
        await render();
      },
      true,
    );
    nav.append(b);
    $("breadcrumb").textContent = "Account setup";
    return;
  }
  if (!allowed(page)) page = "dashboard";
  const selected = groups.find((g) => g.pages.includes(page)) || groups[0];
  for (const group of groups) {
    const list = group.pages.filter(allowed);
    if (!list.length) continue;
    const b = button(group.label, async () => navigate(list[0]), true);
    b.prepend(node("span", group.icon, "nav-icon"));
    b.setAttribute("aria-current", String(group.key === selected.key));
    nav.append(b);
  }
  for (const k of selected.pages.filter(allowed)) {
    const b = button(views[k], async () => navigate(k), true);
    b.setAttribute("aria-current", String(k === page));
    tabs.append(b);
  }
  $("breadcrumb").textContent = translateLabel(selected.label);
}
$("refresh").addEventListener("click", () => run($("refresh"), render));
function jump(label, k) {
  return button(label, async () => navigate(k), true);
}
function pretty(k) {
  return k.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
function display(k, v) {
  if (v == null) return "—";
  if (k.endsWith("_paise")) return rupee(v);
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (k === "status" || k === "kind") return pretty(String(v).toLowerCase());
  return typeof v === "object" ? "See details" : String(v);
}
function evidence(data) {
  const box = node("details");
  box.append(
    node("summary", "Technical details"),
    node("pre", JSON.stringify(data, null, 2)),
  );
  return box;
}
function table(rows) {
  if (!rows.length) return node("p", "No records yet.", "empty-state");
  let wrap = node("div", undefined, "table-wrap"),
    t = node("table"),
    head = node("thead"),
    tr = node("tr");
  let keys = Object.keys(rows[0]).filter(
    (k) => k !== "org_id" && k !== "token_hash",
  );
  let cols = keys
    .filter(
      (k) => k !== "id" && !k.endsWith("_id") && typeof rows[0][k] !== "object",
    )
    .slice(0, 8);
  if (keys.includes("product") && keys.includes("warehouse"))
    cols = ["product", "warehouse", "quantity", "reserved", "available"];
  if (!cols.length) cols = keys.filter((k) => k !== "id").slice(0, 5);
  for (let k of cols) tr.append(node("th", pretty(k)));
  tr.append(node("th", "Details"));
  head.append(tr);
  t.append(head);
  let body = node("tbody");
  for (let row of rows) {
    let r = node("tr");
    for (let k of cols) {
      let v = row[k];
      r.append(node("td", display(k, v)));
    }
    let detail = node("td");
    detail.append(evidence(Object.fromEntries(keys.map((k) => [k, row[k]]))));
    r.append(detail);
    body.append(r);
  }
  t.append(body);
  wrap.append(t);
  return wrap;
}
const pagingConfig = {
  products: { sort: ["name", "sku"], filter: [] },
  suppliers: { sort: ["name"], filter: ["ACTIVE", "INACTIVE"] },
  customers: { sort: ["name", "code"], filter: ["ACTIVE", "INACTIVE"] },
  inventory: { sort: ["quantity"], filter: [] },
  offers: { sort: ["price_paise", "lead_days"], filter: [] },
  orders: {
    sort: ["quantity", "status"],
    filter: ["OPEN", "RECOVERY_PLANNED", "DELIVERED"],
  },
};
let recordQuery = {
  q: "",
  sort: "id",
  descending: false,
  status: "",
  offset: 0,
};
function resetRecordQuery() {
  recordQuery = { q: "", sort: "id", descending: false, status: "", offset: 0 };
}
function routeEditor() {
  const panel = node("section", undefined, "setup-card");
  panel.append(
    node("h2", "Create route matrix"),
    node(
      "p",
      "Enter measured travel minutes for every direction. The first stop is the depot. No live map or travel-time estimates are assumed.",
      "note",
    ),
  );
  const count = node("select");
  count.setAttribute("aria-label", "Number of stops");
  for (let n = 2; n <= 12; n++) {
    const o = node("option", String(n));
    o.value = String(n);
    count.append(o);
  }
  const label = node("label", "Number of stops");
  label.append(count);
  panel.append(label);
  const holder = node("div");
  panel.append(holder);
  function draw() {
    const n = Number(count.value),
      f = node("form", undefined, "matrix-editor"),
      settings = node("div", undefined, "form-grid");
    function input(name, title, type = "text", min, max) {
      const l = node("label", title),
        v = node("input");
      v.name = name;
      v.type = type;
      v.required = true;
      v.setAttribute("aria-label", title);
      if (type === "number") {
        v.min = String(min ?? 0);
        v.max = String(max ?? 10000000);
        v.step = "1";
      } else v.maxLength = 120;
      l.append(v);
      return l;
    }
    settings.append(
      input("name", "Matrix name"),
      input("vehicle_capacity", "Vehicle capacity", "number", 1),
      input("deadline_minutes", "Deadline minutes", "number", 1),
    );
    f.append(settings);
    const stops = node("div", undefined, "form-grid");
    for (let i = 0; i < n; i++) {
      stops.append(
        input(
          "stop_" + i,
          i === 0 ? "Depot name" : "Stop " + (i + 1) + " name",
        ),
      );
      if (i > 0)
        stops.append(
          input("demand_" + i, "Stop " + (i + 1) + " demand", "number", 0),
        );
    }
    f.append(stops);
    const wrap = node("div", undefined, "table-wrap"),
      t = node("table"),
      head = node("thead"),
      hr = node("tr");
    hr.append(node("th", "From / To"));
    for (let j = 0; j < n; j++)
      hr.append(node("th", j === 0 ? "Depot" : "Stop " + (j + 1)));
    head.append(hr);
    t.append(head);
    const body = node("tbody");
    for (let i = 0; i < n; i++) {
      const tr = node("tr");
      tr.append(node("th", i === 0 ? "Depot" : "Stop " + (i + 1)));
      for (let j = 0; j < n; j++) {
        const td = node("td");
        if (i === j) td.textContent = "0";
        else {
          const v = node("input");
          v.type = "number";
          v.min = "1";
          v.max = "1000000";
          v.step = "1";
          v.required = true;
          v.name = "m_" + i + "_" + j;
          v.setAttribute(
            "aria-label",
            "Travel minutes " + (i + 1) + " to " + (j + 1),
          );
          td.append(v);
        }
        tr.append(td);
      }
      body.append(tr);
    }
    t.append(body);
    wrap.append(t);
    f.append(wrap);
    const b = node("button", "Save route matrix");
    f.append(b);
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      run(b, async () => {
        const d = Object.fromEntries(new FormData(f));
        await api(path("/route-matrices"), {
          name: d.name,
          stops: Array.from({ length: n }, (_, i) =>
            String(d["stop_" + i]).trim(),
          ),
          demands: Array.from({ length: n }, (_, i) =>
            i === 0 ? 0 : Number(d["demand_" + i]),
          ),
          minutes: Array.from({ length: n }, (_, i) =>
            Array.from({ length: n }, (_, j) =>
              i === j ? 0 : Number(d["m_" + i + "_" + j]),
            ),
          ),
          vehicle_capacity: Number(d.vehicle_capacity),
          deadline_minutes: Number(d.deadline_minutes),
        });
        await render();
        status.textContent = "Route matrix saved.";
      });
    });
    holder.replaceChildren(f);
  }
  count.addEventListener("change", draw);
  draw();
  return panel;
}
async function records(kind) {
  return api(path("/records/" + kind));
}
async function pageRecords(kind) {
  const params = new URLSearchParams({
    ...recordQuery,
    limit: "25",
    offset: String(recordQuery.offset),
    descending: String(recordQuery.descending),
  });
  return api(path("/records-page/" + kind + "?" + params));
}
function pagination(kind, data) {
  const cfg = pagingConfig[kind],
    wrap = node("div", undefined, "setup-card"),
    f = node("form", undefined, "form-grid");
  const q = node("input");
  q.placeholder = "Search records";
  q.setAttribute("aria-label", "Search records");
  q.value = recordQuery.q;
  q.maxLength = 120;
  const sort = node("select");
  sort.setAttribute("aria-label", "Sort records");
  for (const v of ["id", ...cfg.sort]) {
    const o = node("option", v === "id" ? "Default order" : pretty(v));
    o.value = v;
    sort.append(o);
  }
  sort.value = recordQuery.sort;
  const direction = node("select");
  direction.setAttribute("aria-label", "Sort direction");
  for (const [v, l] of [
    ["false", "Ascending"],
    ["true", "Descending"],
  ]) {
    const o = node("option", l);
    o.value = v;
    direction.append(o);
  }
  direction.value = String(recordQuery.descending);
  const statusSelect = node("select");
  statusSelect.setAttribute("aria-label", "Filter status");
  for (const v of ["", ...cfg.filter]) {
    const o = node("option", v ? pretty(v.toLowerCase()) : "All statuses");
    o.value = v;
    statusSelect.append(o);
  }
  statusSelect.value = recordQuery.status;
  const b = node("button", "Apply filters");
  f.append(q, sort, direction);
  if (cfg.filter.length) f.append(statusSelect);
  f.append(b);
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    run(b, async () => {
      recordQuery = {
        q: q.value.trim(),
        sort: sort.value,
        descending: direction.value === "true",
        status: statusSelect.value,
        offset: 0,
      };
      await render();
    });
  });
  wrap.append(f);
  const bar = node("div", undefined, "actions");
  const prev = button(
      "Previous",
      async () => {
        recordQuery.offset = Math.max(0, recordQuery.offset - 25);
        await render();
      },
      true,
    ),
    next = button(
      "Next",
      async () => {
        recordQuery.offset += 25;
        await render();
      },
      true,
    );
  prev.disabled = recordQuery.offset === 0;
  next.disabled = recordQuery.offset + 25 >= data.total;
  bar.append(
    prev,
    node(
      "span",
      data.total
        ? String(recordQuery.offset + 1) +
            "–" +
            Math.min(recordQuery.offset + 25, data.total) +
            " of " +
            data.total
        : "0 records",
    ),
    next,
  );
  wrap.append(bar);
  return wrap;
}
function field(name, label, type = "text", opts = {}) {
  return { name, label, type, ...opts };
}
function form(fields, label, fn) {
  let f = node("form", undefined, "form-grid");
  for (let x of fields) {
    let l = node("label", x.label),
      i = node(
        x.options ? "select" : x.type === "textarea" ? "textarea" : "input",
      );
    i.name = x.name;
    i.id = "field-" + crypto.randomUUID();
    l.htmlFor = i.id;
    i.setAttribute("aria-label", x.label);
    i.required = x.required !== false;
    if (x.options) {
      const placeholder = node(
        "option",
        x.options.length
          ? "Choose " + x.label.toLowerCase()
          : "No " + x.label.toLowerCase() + " available",
      );
      placeholder.value = "";
      placeholder.selected = true;
      placeholder.disabled = i.required;
      i.append(placeholder);
      for (let o of x.options) {
        let p = node("option", o.label);
        p.value = o.value;
        i.append(p);
      }
    } else {
      if (x.type !== "textarea") i.type = x.type;
      if (x.type === "number") {
        i.min = x.min ?? 0;
        i.step = x.step ?? 1;
      }
      if (x.value !== undefined) i.value = x.value;
      if (x.placeholder) i.placeholder = x.placeholder;
      if (x.maxLength) i.maxLength = x.maxLength;
    }
    l.append(i);
    f.append(l);
  }
  let b = node("button", label);
  f.append(b);
  if (
    fields.some((x) => x.required !== false && x.options && !x.options.length)
  ) {
    b.disabled = true;
    f.append(
      node(
        "p",
        "Complete the required records in the related section before continuing.",
        "form-hint",
      ),
    );
  }
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    run(b, async () => {
      let d = Object.fromEntries(new FormData(f));
      for (let x of fields) {
        if (
          x.required === false &&
          (d[x.name] === "" || d[x.name] === undefined)
        ) {
          delete d[x.name];
          continue;
        }
        if (x.type === "number") d[x.name] = Number(d[x.name]);
      }
      await fn(d);
    });
  });
  return f;
}
const opt = (rows, label = "name") =>
  rows.map((r) => ({ value: r.id, label: r[label] ?? r.id }));
const toolRecordKinds = {
  run_id: "agent_runs",
  plan_id: "plans",
  operation_id: "operations",
  offer_id: "offers",
  order_id: "orders",
  stock_id: "inventory",
  reservation_id: "manual_reservations",
  supplier_id: "suppliers",
  product_id: "products",
  shipment_id: "shipments",
  provider_id: "transport-providers",
  disabled_offer_id: "offers",
  disabled_warehouse_id: "warehouses",
  recipient_id: "team",
};
const toolFieldLabels = {
  run_id: "Analysis run",
  plan_id: "Recovery plan",
  operation_id: "Approved operation",
  offer_id: "Supplier quotation",
  order_id: "Customer order",
  stock_id: "Inventory record",
  reservation_id: "Stock reservation",
  supplier_id: "Supplier",
  product_id: "Product",
  shipment_id: "Shipment",
  provider_id: "Transport provider",
  disabled_offer_id: "Unavailable supplier quotation",
  disabled_warehouse_id: "Unavailable warehouse",
  recipient_id: "Team member",
  budget_paise: "Budget (₹)",
};
function toolOptions(name, key, lookup) {
  const records = lookup[toolRecordKinds[key]] ?? [];
  const operations = {
    transfer_inventory: ["TRANSFER"],
    receive_inventory: ["RECEIPT", "PURCHASE_RECEIPT", "STANDALONE_RECEIPT"],
    submit_purchase_order: ["PROCUREMENT_DRAFT"],
    cancel_purchase_order: ["PROCUREMENT_DRAFT"],
    update_shipment_status: ["SHIPMENT_STATUS"],
    reschedule_shipment: ["SHIPMENT_SCHEDULE"],
  };
  let selected = records.filter((r) => {
    if (key === "operation_id") {
      if (!operations[name]?.includes(r.kind)) return false;
      return name === "cancel_purchase_order"
        ? ["AWAITING_APPROVAL", "APPROVED", "STALE", "EXPIRED"].includes(
            r.status,
          )
        : r.status === "APPROVED";
    }
    if (key === "run_id") return r.status === "COMPLETED";
    if (key === "plan_id" && name === "execute_recovery_plan")
      return r.status === "APPROVED";
    if (key === "plan_id" && name === "create_shipment")
      return r.status === "VERIFIED";
    if (key === "reservation_id") return r.status === "ACTIVE";
    return true;
  });
  return selected.map((r) => {
    let label = r.name ?? r.customer ?? r.title ?? r.kind ?? r.status ?? r.id;
    if (key === "stock_id")
      label =
        (lookup.products?.find((x) => x.id === r.product_id)?.name ??
          "Product") +
        " · " +
        (lookup.warehouses?.find((x) => x.id === r.warehouse_id)?.name ??
          "Warehouse") +
        " · " +
        (r.quantity - r.reserved) +
        " available";
    if (key === "offer_id" || key === "disabled_offer_id")
      label =
        (lookup.suppliers?.find((x) => x.id === r.supplier_id)?.name ??
          "Supplier") +
        " · " +
        (lookup.products?.find((x) => x.id === r.product_id)?.name ??
          "Product") +
        " · " +
        rupee(r.price_paise);
    return {
      value: String(key === "recipient_id" ? r.user_id : r.id),
      label:
        String(label) +
        (r.status ? " · " + r.status : "") +
        " · " +
        String(r.id ?? r.user_id).slice(0, 8),
    };
  });
}
function schemaFields(action, lookup) {
  const schema = action.input_schema,
    fields = [];
  for (const [key, raw] of Object.entries(schema.properties ?? {})) {
    if (key === "request_key") continue;
    const def = raw.anyOf?.find((x) => x.type !== "null") ?? raw;
    const required = (schema.required ?? []).includes(key);
    const label = toolFieldLabels[key] ?? pretty(key);
    if (toolRecordKinds[key])
      fields.push(
        field(key, label, "text", {
          options: toolOptions(action.name, key, lookup),
          required,
        }),
      );
    else if (Array.isArray(def.enum))
      fields.push(
        field(key, label, "text", {
          options: def.enum.map((v) => ({
            value: String(v),
            label: pretty(String(v).toLowerCase()),
          })),
          required,
        }),
      );
    else if (def.type === "string")
      fields.push(
        field(key, label, "text", {
          required,
          maxLength: def.maxLength,
          value: raw.default ?? undefined,
        }),
      );
    else if (def.type === "integer" || def.type === "number") {
      let min =
        def.minimum ??
        (def.exclusiveMinimum !== undefined ? def.exclusiveMinimum + 1 : 0);
      fields.push(
        field(key, label, "number", {
          required,
          min: key === "budget_paise" ? min / 100 : min,
          step:
            key === "budget_paise" ? 0.01 : def.type === "integer" ? 1 : "any",
          value: raw.default ?? undefined,
        }),
      );
    } else throw Error("Unsupported tool field: " + key);
  }
  return fields;
}

function analysisEvidence(run) {
  const result = run.result ?? {};
  const events = result.events ?? [];
  const panel = node("section", undefined, "agent-report");

  const findTool = (name) =>
    events.find((event) => event.tool === name)?.result ?? {};

  const optimization = findTool("optimize_procurement");
  const inventory = findTool("detect_stock_shortage");
  const finance = findTool("validate_budget");

  const completed = run.status === "COMPLETED";
  const summary = result.localized_summary;

  // Header
  const header = node("div", undefined, "agent-report-header");
  const heading = node("div");

  heading.append(
    node("p", "SUPPLYMIND AI · AGENT EXECUTION", "agent-eyebrow"),
    node("h2", "Agent Execution Report"),
    node(
      "p",
      pretty(result.workflow ?? "agent workflow") +
        " · " +
        pretty(result.mode ?? "execution"),
      "note",
    ),
  );

  const status = node(
    "span",
    completed ? "Completed" : "Failed",
    completed ? "agent-status success" : "agent-status failed",
  );

  header.append(heading, status);
  panel.append(header);

  // Summary
  if (summary?.text) {
    const summaryBox = node("section", undefined, "agent-summary");
    summaryBox.append(node("h3", "Executive summary"), node("p", summary.text));

    if (summary.fallback) {
      summaryBox.append(
        node(
          "p",
          "English fallback was used for the requested language.",
          "note",
        ),
      );
    }

    panel.append(summaryBox);
  }

  // Metric cards
  const metrics = [
    {
      label: "Tools completed",
      value: result.summary?.tools_completed ?? events.length,
    },
    {
      label: "Demand",
      value: optimization.demand ?? "—",
    },
    {
      label: "Allocated stock",
      value: optimization.available_allocated ?? "—",
    },
    {
      label: "Remaining shortage",
      value:
        optimization.unmet ??
        optimization.shortage ??
        inventory.shortage ??
        "—",
    },
    {
      label: "Procurement cost",
      value:
        optimization.procurement_cost_paise != null
          ? rupee(optimization.procurement_cost_paise)
          : "—",
    },
    {
      label: "Available budget",
      value:
        finance.budget_available_paise != null
          ? rupee(finance.budget_available_paise)
          : "—",
    },
  ];

  const metricGrid = node("div", undefined, "agent-metric-grid");

  for (const metric of metrics) {
    const card = node("div", undefined, "agent-metric-card");
    card.append(node("p", metric.label), node("strong", String(metric.value)));
    metricGrid.append(card);
  }

  panel.append(metricGrid);

  // Tool execution timeline
  const execution = node("section", undefined, "agent-execution");
  execution.append(
    node("h3", "Agent execution timeline"),
    node("p", events.length + " tool execution records", "note"),
  );

  for (const event of events) {
    const card = node("details", undefined, "agent-event");
    const heading = node("summary", undefined, "agent-event-summary");
    const identity = node("div", undefined, "agent-event-identity");

    identity.append(
      node("strong", event.agent ?? "Agent"),
      node("span", pretty(event.tool ?? "unknown tool")),
    );

    heading.append(
      identity,
      node("span", Math.round(event.duration_ms ?? 0) + " ms", "note"),
    );

    card.append(heading);

    const body = node("div", undefined, "agent-event-body");
    const trace = node(
      "p",
      "Trace ID: " + (event.trace_id ?? "Unavailable"),
      "note",
    );

    body.append(trace);

    const data = event.result ?? {};

    for (const [key, value] of Object.entries(data)) {
      if (key === "scope" || key === "reason") {
        body.append(node("p", pretty(key) + ": " + String(value)));
      } else if (Array.isArray(value)) {
        const group = node("div", undefined, "agent-result-group");
        group.append(
          node("strong", pretty(key) + " (" + value.length + ")"),
          evidence(value),
        );
        body.append(group);
      } else if (value && typeof value === "object") {
        const group = node("div", undefined, "agent-result-group");
        group.append(node("strong", pretty(key)), evidence(value));
        body.append(group);
      } else {
        const row = node("div", undefined, "agent-result-row");
        row.append(
          node("span", pretty(key)),
          node("strong", display(key, value)),
        );
        body.append(row);
      }
    }

    if (!Object.keys(data).length) {
      body.append(node("p", "No result details returned.", "note"));
    }

    card.append(body);
    execution.append(card);
  }

  panel.append(execution);

  // Delegation decisions
  if (result.delegation_decisions?.length) {
    const section = node("section", undefined, "agent-section");
    section.append(node("h3", "Agent delegation decisions"));

    for (const decision of result.delegation_decisions) {
      const item = node("div", undefined, "agent-decision");
      item.append(
        node("strong", pretty(decision.tool)),
        node("p", decision.reason),
        node("p", "Source trace: " + decision.source_trace_id, "note"),
      );
      section.append(item);
    }

    panel.append(section);
  }

  // Recommendations
  if (summary?.recommendations?.length) {
    const section = node("section", undefined, "agent-section");
    section.append(node("h3", "Recommendations"));

    for (const recommendation of summary.recommendations) {
      const item = node("div", undefined, "agent-recommendation");
      item.append(
        node("p", recommendation.text),
        node(
          "p",
          "Evidence: " +
            recommendation.tool +
            " · " +
            (recommendation.trace_id ?? ""),
          "note",
        ),
      );
      section.append(item);
    }

    panel.append(section);
  }

  // Assumptions and limitations
  const assumptions = [
    ...new Set(
      events.flatMap((event) =>
        Array.isArray(event.result?.assumptions)
          ? event.result.assumptions
          : [],
      ),
    ),
  ];

  if (assumptions.length || result.knowledge_evidence?.length === 0) {
    const section = node("section", undefined, "agent-section");
    section.append(node("h3", "Evidence and limitations"));

    if (result.knowledge_evidence?.length === 0) {
      section.append(node("p", "No document evidence was retrieved.", "note"));
    }

    for (const assumption of assumptions) {
      section.append(node("p", "• " + assumption));
    }

    panel.append(section);
  }

  // Complete raw response remains available
  panel.append(evidence(run));

  return panel;
}

function showNetwork(g) {
  const panel = node("section", undefined, "setup-card");
  panel.append(
    node("h2", "Recorded supply network"),
    node(
      "p",
      g.nodes.length + " nodes · " + g.edges.length + " recorded relationships",
      "note",
    ),
  );
  const selector = node("select");
  selector.setAttribute("aria-label", "Filter network by node");
  const all = node("option", "All relationships");
  all.value = "";
  selector.append(all);
  for (const n of g.nodes) {
    const o = node("option", pretty(n.kind) + " · " + n.label);
    o.value = n.id;
    selector.append(o);
  }
  panel.append(selector);
  const list = node("div");
  panel.append(list);
  function draw() {
    const visible = g.edges.filter(
      (e) =>
        !selector.value ||
        e.source === selector.value ||
        e.target === selector.value,
    );
    const names = new Map(g.nodes.map((n) => [n.id, n.label]));
    list.replaceChildren(
      table(
        visible.map((e) => ({
          from: names.get(e.source),
          to: names.get(e.target),
          relationship: e.kind,
          ...Object.fromEntries(
            Object.entries(e).filter(
              ([k]) => !["source", "target", "kind"].includes(k),
            ),
          ),
        })),
      ),
    );
  }
  selector.addEventListener("change", draw);
  draw();
  return panel;
}
function compareScenarios(data) {
  const panel = node("section", undefined, "setup-card");
  panel.append(node("h2", "Scenario comparison"));
  for (const [label, value] of [
    ["Baseline", data.baseline],
    ["Changed conditions", data.scenario],
  ]) {
    const demand = value.fulfilled_by_deadline + value.unfulfilled_by_deadline;
    const meter = node("progress");
    meter.max = Math.max(1, demand);
    meter.value = value.fulfilled_by_deadline;
    meter.setAttribute("aria-label", label + " on-time units");
    panel.append(
      node("h3", label),
      meter,
      node(
        "p",
        value.fulfilled_by_deadline +
          " of " +
          demand +
          " units on time · " +
          rupee(value.procurement_cost_paise) +
          " procurement · " +
          value.solver_status,
      ),
    );
  }
  return panel;
}
async function render() {
  content.replaceChildren();
  $("heading").textContent = translateLabel(
    org ? views[page] : "Set up your workspace",
  );
  $("identity").textContent = me
    ? me.name + (org ? " · " + org.name + " · " + pretty(org.role) : "")
    : "";
  $("settings-controls").hidden = !!org && page !== "profile";
  $("refresh").hidden = !org;
  if (org && page === "dashboard") {
    const guide = node("details", undefined, "workflow-guide");
    guide.open = false;
    guide.append(
      node("summary", "Guided business workflow"),
      node(
        "p",
        "Choose a step to open its workspace directly. Complete prerequisites before continuing.",
        "note",
      ),
    );
    const links = node("div", undefined, "workflow-links");
    workflowSteps.forEach(([k, label], i) => {
      if (allowed(k)) {
        const b = jump(i + 1 + ". " + label, k);
        b.setAttribute("aria-current", k === page ? "step" : "false");
        links.append(b);
      }
    });
    guide.append(links);
    content.append(guide);
  }
  if (!org) {
    content.append(
      node(
        "p",
        "Create your organization using the form above, or join your team with an invitation. Your workspace starts with no business records.",
        "empty-state",
      ),
    );
    return;
  }
  if (page === "profile") {
    content.append(
      node("h2", "Account settings"),
      form(
        [field("name", "Name", "text", { value: me.name, maxLength: 120 })],
        "Update profile",
        async (d) => {
          await api("/auth/profile", d);
          await init();
          status.textContent = "Profile saved.";
        },
      ),
      form(
        [
          field("current_password", "Current password", "password", {
            maxLength: 128,
          }),
          field("new_password", "New password", "password", { maxLength: 128 }),
        ],
        "Change password",
        async (d) => {
          await api("/auth/change-password", d);
          status.textContent = "Password changed.";
        },
      ),
      button("Revoke other sessions", async () => {
        await api("/auth/revoke-other-sessions", {});
        status.textContent = "Other sessions revoked.";
      }),
    );
    if (["admin", "finance"].includes(org.role))
      content.append(
        node("h2", "Organization budget"),
        form(
          [field("budget", "Approved budget ₹", "number", { step: 0.01 })],
          "Update budget",
          async (d) => {
            await api(path("/budget"), {
              budget_paise: Math.round(d.budget * 100),
            });
            status.textContent = "Budget updated.";
          },
        ),
      );
    return;
  }
  if (page === "reports") {
    const d = await api(path("/reports/summary"));
    const exportLink = node("a", "Export CSV report", "secondary");
    exportLink.href = "/api/v1" + path("/reports/summary.csv");
    exportLink.download = "supplymind-summary.csv";
    const pdfLink = node("a", "Export PDF report", "secondary");
    pdfLink.href = "/api/v1" + path("/reports/summary.pdf");
    pdfLink.download = "supplymind-summary.pdf";
    content.append(exportLink, pdfLink);
    let grid = node("div", undefined, "metrics");
    for (const [k, v] of Object.entries(d).filter(
      ([, v]) => typeof v === "number",
    )) {
      let c = node("div", undefined, "metric");
      c.append(
        node("span", pretty(k.replace("_paise", ""))),
        node("strong", display(k, v)),
      );
      grid.append(c);
    }
    content.append(grid);
    for (const [k, v] of Object.entries(d).filter(
      ([, v]) => v && typeof v === "object",
    )) {
      let c = node("section", undefined, "plan");
      c.append(
        node("h2", pretty(k)),
        table(Object.entries(v).map(([status, count]) => ({ status, count }))),
      );
      content.append(c);
    }
    return;
  }
  if (page === "dashboard") {
    const d = await api(path("/dashboard"));
    content.append(
      node(
        "p",
        "Track order fulfillment, available stock, exceptions and approvals across your organization.",
        "page-description",
      ),
    );
    let metrics = node("div", undefined, "metrics");
    for (const [k, label, target, description] of metricDefs) {
      let c = node("section", undefined, "metric");
      let value = d.metrics?.[k];
      c.append(
        node("span", label, "metric-label"),
        node("strong", value == null ? "—" : display(k, value)),
        node("p", description, "note"),
        jump("View details", target),
      );
      metrics.append(c);
    }
    content.append(metrics);
    if (!d.counts?.products || !d.counts?.warehouses || !d.counts?.orders) {
      const setup = node("section", undefined, "setup-card");
      setup.append(
        node("h2", "Set up your operations"),
        node(
          "p",
          "Set up your product catalog, storage locations and customer orders to begin planning.",
          "note",
        ),
      );
      const steps = node("div", undefined, "setup-grid");
      for (const [k, title, desc] of onboarding) {
        if (
          (k === "warehouses" &&
            !["admin", "manager", "warehouse"].includes(org.role)) ||
          (["products", "suppliers", "customers", "orders"].includes(k) &&
            !["admin", "manager", "procurement"].includes(org.role)) ||
          (k === "inventory" &&
            !["admin", "manager", "warehouse"].includes(org.role))
        )
          continue;
        let card = node("div", undefined, "setup-step");
        card.append(
          node("strong", title),
          node("p", desc, "note"),
          jump(d.counts?.[k] ? "Manage" : "Get started", k),
        );
        steps.append(card);
      }
      if (steps.childElementCount) setup.append(steps);
      else
        setup.append(
          node(
            "p",
            "Ask an authorized team member to set up the business records.",
          ),
        );
      content.append(setup);
    }
    const panel = node("section", undefined, "setup-card");
    panel.append(
      node("h2", "Orders to review"),
      node("p", "Open orders sorted by delivery deadline.", "note"),
      table(d.orders_to_review ?? []),
      jump("View customer orders", "orders"),
    );
    content.append(panel);
    return;
  }

  if (page === "route_matrices") {
    if (["admin", "manager", "logistics"].includes(org.role))
      content.append(routeEditor());
    const matrices = await records("route_matrices");
    for (const m of matrices) {
      const c = node("section", undefined, "setup-card");
      c.append(
        node("h2", m.name),
        node(
          "p",
          m.matrix.stops.length +
            " stops · " +
            m.matrix.vehicle_capacity +
            " unit capacity",
          "note",
        ),
        button("Optimize route", async () => {
          const result = await api(
            path("/route-matrices/" + m.id + "/optimize"),
          );
          const old = c.querySelector(".route-result");
          if (old) old.remove();
          const p = node("section", undefined, "route-result");
          p.append(
            node("h3", pretty(result.status.toLowerCase())),
            node(
              "p",
              result.route?.join(" → ") ?? result.reason ?? "No feasible route",
            ),
            node(
              "p",
              result.minutes === undefined
                ? ""
                : result.minutes + " travel minutes",
            ),
          );
          c.append(p);
        }),
      );
      content.append(c);
    }
    if (!matrices.length)
      content.append(node("p", "No recorded route matrices.", "empty-state"));
    return;
  }
  if (page === "replenishment") {
    content.append(
      node(
        "p",
        "Review configured reorder thresholds and current unreserved inventory. No purchase is placed automatically.",
        "page-description",
      ),
    );
    if (["admin", "manager"].includes(org.role))
      content.append(
        button("Refresh alerts and expired approvals", async () => {
          const r = await api(path("/monitoring/refresh"), {});
          await render();
          status.textContent =
            r.reorder_alerts +
            " products below threshold; " +
            (r.expired_plans + r.expired_operations) +
            " expired approvals closed.";
        }),
      );
    content.append(table(await api(path("/replenishment"))));
    return;
  }
  if (page === "warehouses") {
    const [locations, stocks] = await Promise.all([
      records("warehouses"),
      records("inventory"),
    ]);
    const editable = ["admin", "manager", "warehouse"].includes(org.role);
    content.append(
      node(
        "p",
        "Manage storage locations and review stock balances for each warehouse.",
        "page-description",
      ),
    );
    const total = stocks.reduce((sum, x) => sum + Number(x.quantity), 0),
      reserved = stocks.reduce((sum, x) => sum + Number(x.reserved), 0);
    const stats = node("div", undefined, "metrics warehouse-metrics");
    for (const [label, value] of [
      ["Warehouses", locations.length],
      ["Available units", total - reserved],
      ["Reserved units", reserved],
    ]) {
      const c = node("div", undefined, "metric");
      c.append(node("span", label, "metric-label"), node("strong", value));
      stats.append(c);
    }
    content.append(stats);
    if (editable) {
      const add = node("details", undefined, "setup-card");
      add.open = locations.length === 0;
      add.append(
        node("summary", "Add warehouse"),
        node(
          "p",
          "Enter a unique, recognizable name for the storage location.",
          "note",
        ),
        form(
          [
            field("name", "Warehouse name", "text", {
              placeholder: "Warehouse name",
              maxLength: 120,
            }),
          ],
          "Create warehouse",
          async (d) => {
            await api(path("/warehouses"), { name: d.name.trim() });
            await render();
            status.textContent = "Warehouse created.";
          },
        ),
      );
      content.append(add);
    }
    const panel = node("section", undefined, "setup-card");
    panel.append(
      node("h2", "Warehouse directory"),
      node(
        "p",
        "Balances reflect recorded inventory, not estimated capacity.",
        "note",
      ),
    );
    if (!locations.length)
      panel.append(
        node(
          "p",
          editable
            ? "No warehouses yet. Add a warehouse to start recording inventory."
            : "No warehouses have been recorded.",
          "empty-state",
        ),
      );
    for (const w of locations) {
      const items = stocks.filter((s) => s.warehouse_id === w.id),
        qty = items.reduce((n, s) => n + s.quantity, 0),
        res = items.reduce((n, s) => n + s.reserved, 0);
      const card = node("section", undefined, "warehouse-row");
      let title = node("div");
      title.append(
        node("h3", w.name),
        node(
          "p",
          items.length +
            " product lines · " +
            (qty - res) +
            " available · " +
            res +
            " reserved",
          "note",
        ),
      );
      card.append(title);
      let actions = node("div", undefined, "actions");
      actions.append(jump("View inventory", "inventory"));
      if (editable) {
        const edit = node("details");
        edit.append(
          node("summary", "Edit warehouse"),
          form(
            [
              field("name", "Warehouse name", "text", {
                value: w.name,
                maxLength: 120,
              }),
            ],
            "Save changes",
            async (d) => {
              await api(path("/warehouses/" + w.id), { name: d.name.trim() });
              await render();
              status.textContent = "Warehouse updated.";
            },
          ),
        );
        actions.append(edit);
      }
      card.append(actions);
      panel.append(card);
    }
    content.append(panel);
    return;
  }
  if (page === "team") {
    content.append(
      node(
        "p",
        "Create a one-time invitation for a staff email. Copy it privately; email delivery is not configured.",
      ),
    );
    content.append(
      form(
        [
          field("email", "Staff email", "email"),
          field("role", "Role", "text", {
            options: [
              "manager",
              "procurement",
              "warehouse",
              "logistics",
              "finance",
              "auditor",
            ].map((v) => ({ label: v, value: v })),
          }),
        ],
        "Create invitation",
        async (d) => {
          let r = await api(path("/invitations"), d);
          status.textContent = "Invitation code (valid 24 hours): " + r.token;
        },
      ),
    );
    return;
  }
  if (page === "workflow_jobs") {
    content.append(
      node(
        "p",
        "Queue read-only recovery workflows and review their persisted progress. Business actions still require separate approval.",
      ),
    );
    content.append(
      button("Queue recovery workflows", async () => {
        const r = await api(
          path("/workflow-jobs/enqueue?locale=" + encodeURIComponent(uiLocale)),
          {},
        );
        await render();
        status.textContent = r.queued.length + " new workflows queued.";
      }),
      button("Process domain events", async () => {
        await api(
          path(
            "/workflow-events/process?locale=" + encodeURIComponent(uiLocale),
          ),
          {},
        );
        await render();
      }),
    );
    const jobs = await records("workflow_jobs");
    for (const job of jobs) {
      const p = await api(path("/workflow-jobs/" + job.id + "/progress"));
      const c = node("section", undefined, "setup-card");
      c.append(
        node("h2", "Recovery workflow · " + pretty(p.status.toLowerCase())),
        node(
          "p",
          p.steps_completed + " of " + p.steps_total + " tools completed",
        ),
      );
      const meter = node("progress");
      meter.max = p.steps_total;
      meter.value = p.steps_completed;
      meter.setAttribute("aria-label", "Workflow progress");
      c.append(meter);
      for (const e of p.events)
        c.append(
          node(
            "p",
            e.agent +
              " · " +
              pretty(e.tool) +
              " · " +
              Math.round(e.duration_ms) +
              " ms",
            "note",
          ),
        );
      if (p.next_attempt_at && p.next_attempt_at > Date.now() / 1000)
        c.append(
          node(
            "p",
            "Retry scheduled for " +
              new Date(p.next_attempt_at * 1000).toLocaleTimeString(),
            "note",
          ),
        );
      if (p.status === "QUEUED")
        c.append(
          button("Run / resume workflow", async () => {
            const target = path("/workflow-jobs/" + encodeURIComponent(p.id)),
              deadline = Date.now() + 90000;
            let current = p;
            for (let batch = 0; batch < 12 && Date.now() < deadline; batch++) {
              if (
                current.status !== "QUEUED" ||
                Number(current.next_attempt_at) > Date.now() / 1000
              )
                break;
              const previous = Number(current.steps_completed);
              current = await api(target + "/drain", {});
              status.textContent =
                "Workflow: " +
                current.steps_completed +
                " of " +
                current.steps_total +
                " tools completed";
              const meter = c.querySelector("progress");
              if (meter) {
                meter.max = Number(current.steps_total) || 1;
                meter.value = Number(current.steps_completed) || 0;
              }
              if (
                current.status !== "QUEUED" ||
                Number(current.next_attempt_at) > Date.now() / 1000 ||
                Number(current.steps_completed) <= previous
              )
                break;
            }
            await render();
            status.textContent =
              current.status === "COMPLETED"
                ? "Analysis complete. Review evidence and request approval."
                : current.status === "QUEUED"
                  ? "Progress saved. Resume when ready."
                  : "Workflow " +
                    current.status.toLowerCase() +
                    ". Review recorded progress.";
          }),
        );
      if (p.status === "FAILED" && p.manual_retries < 2)
        c.append(
          button("Retry failed workflow", async () => {
            await api(path("/workflow-jobs/" + p.id + "/retry"), {});
            await render();
          }),
        );
      if (p.status === "COMPLETED" && p.run_id && p.requested_by === me.id)
        c.append(
          button("Request recovery approval", async () => {
            await api(
              path("/agent-runs/" + p.run_id + "/request-approval"),
              {},
            );
            await navigate("plans");
          }),
        );
      content.append(c);
    }
    if (!jobs.length)
      content.append(node("p", "No workflows queued.", "empty-state"));
    return;
  }
  if (page === "shipment_schedules") {
    if (["admin", "manager", "logistics"].includes(org.role)) {
      const shipments = await records("shipments"),
        providers = await records("transport-providers");
      content.append(
        form(
          [
            field("shipment_id", "Shipment", "text", {
              options: shipments.map((s) => ({
                value: s.id,
                label: s.id + " · " + s.status,
              })),
            }),
            field("provider_id", "Transport provider", "text", {
              options: opt(providers),
            }),
            field("ready_days", "Ready in days", "number"),
          ],
          "Request schedule approval",
          async (d) => {
            await api(path("/shipment-schedule-requests"), {
              ...d,
              request_key: crypto.randomUUID(),
            });
            await render();
          },
        ),
      );
    }
    for (const op of (await records("operations")).filter(
      (o) => o.kind === "SHIPMENT_SCHEDULE",
    )) {
      const c = node("section", undefined, "plan");
      c.append(node("h2", op.status), evidence(op.payload));
      if (
        op.status === "AWAITING_APPROVAL" &&
        ["admin", "finance"].includes(org.role) &&
        op.creator_id !== me.id
      )
        for (const a of ["approve", "reject"])
          c.append(
            button(a, async () => {
              await api(
                path("/shipment-schedule-requests/" + op.id + "/" + a),
                {},
              );
              await render();
            }),
          );
      if (
        op.status === "APPROVED" &&
        ["admin", "manager", "logistics"].includes(org.role)
      )
        c.append(
          button("Apply schedule", async () => {
            await api(
              path("/shipment-schedule-requests/" + op.id + "/execute"),
              {},
            );
            await render();
          }),
        );
      content.append(c);
    }
    content.append(table(await records("shipment_schedules")));
    return;
  }
  if (page === "manual_reservations") {
    if (["admin", "manager", "warehouse"].includes(org.role)) {
      const stocks = await records("inventory"),
        orders = await records("orders");
      content.append(
        form(
          [
            field("stock_id", "Stock", "text", {
              options: stocks.map((s) => ({
                value: s.id,
                label: s.id + " · " + (s.quantity - s.reserved) + " available",
              })),
            }),
            field("order_id", "Order", "text", {
              options: orders
                .filter((o) => o.status === "OPEN")
                .map((o) => ({
                  value: o.id,
                  label: o.customer + " · " + o.quantity,
                })),
            }),
            field("quantity", "Units", "number", { min: 1 }),
          ],
          "Reserve stock",
          async (d) => {
            await api(path("/manual-reservations"), {
              ...d,
              request_key: crypto.randomUUID(),
            });
            await render();
          },
        ),
      );
    }
    for (const r of await records("manual_reservations")) {
      let c = node("section", undefined, "plan");
      c.append(
        node("h2", r.status + " · " + r.quantity + " units"),
        node("p", r.order_id),
      );
      if (
        r.status === "ACTIVE" &&
        ["admin", "manager", "warehouse"].includes(org.role)
      )
        c.append(
          button("Release reservation", async () => {
            await api(path("/manual-reservations/" + r.id + "/release"), {});
            await render();
          }),
        );
      content.append(c);
    }
    return;
  }
  if (page === "quote_requests") {
    const canEdit = ["admin", "manager", "procurement"].includes(org.role);
    const [suppliers, products, offers, requests] = await Promise.all([
      records("suppliers"),
      records("products"),
      records("offers"),
      api(path("/quotation-register")),
    ]);
    if (canEdit)
      content.append(
        form(
          [
            field("supplier_id", "Supplier", "text", {
              options: opt(suppliers.filter((x) => x.active)),
            }),
            field("product_id", "Product", "text", { options: opt(products) }),
            field("quantity", "Units", "number", { min: 1 }),
            field("deadline_days", "Deadline days", "number", { min: 1 }),
          ],
          "Create quotation request",
          async (d) => {
            await api(path("/quote-requests"), {
              ...d,
              request_key: crypto.randomUUID(),
            });
            await render();
          },
        ),
      );
    content.append(
      node(
        "p",
        "Record supplier quotations in Supplier quotations first, then link the recorded response here. Selecting a response creates a purchase request that still requires separate approval.",
        "page-description",
      ),
    );
    for (const q of requests) {
      const c = node("section", undefined, "setup-card");
      c.append(
        node("h2", q.supplier + " · " + q.product),
        node(
          "p",
          q.quantity +
            " units · " +
            q.deadline_days +
            " day deadline · " +
            pretty(q.status.toLowerCase()),
        ),
      );
      if (q.response) {
        const t = q.response.terms;
        c.append(
          node(
            "p",
            rupee(t.price_paise) +
              " per unit · " +
              t.capacity +
              " available · " +
              t.lead_days +
              " days",
          ),
          node("p", "Reference: " + q.response.reference),
          node(
            "p",
            q.response.eligible
              ? "Recorded response meets quantity and deadline."
              : "Recorded response does not meet quantity or deadline.",
            "note",
          ),
        );
      }
      if (canEdit && q.status === "INTERNAL_REQUESTED")
        c.append(
          form(
            [
              field("offer_id", "Recorded quotation", "text", {
                options: offers
                  .filter(
                    (o) =>
                      o.supplier_id === q.supplier_id &&
                      o.product_id === q.product_id,
                  )
                  .map((o) => ({
                    value: o.id,
                    label:
                      rupee(o.price_paise) +
                      " · " +
                      o.capacity +
                      " units · " +
                      o.lead_days +
                      " days",
                  })),
              }),
              field("reference", "Supplier response reference", "text", {
                maxLength: 160,
              }),
            ],
            "Record response",
            async (d) => {
              await api(path("/quote-requests/" + q.id + "/response"), d);
              await render();
            },
          ),
        );
      if (canEdit && q.status === "RESPONSE_RECORDED" && q.response?.eligible)
        c.append(
          button("Select and request approval", async () => {
            await api(path("/quote-requests/" + q.id + "/select"), {});
            await render();
          }),
        );
      if (
        canEdit &&
        ["INTERNAL_REQUESTED", "RESPONSE_RECORDED"].includes(q.status)
      )
        c.append(
          button(
            "Decline quotation",
            async () => {
              await api(path("/quote-requests/" + q.id + "/decline"), {});
              await render();
            },
            true,
          ),
        );
      if (q.purchase_operation_id)
        c.append(jump("Review purchase approval", "operations"));
      content.append(c);
    }
    if (!requests.length)
      content.append(node("p", "No quotation requests yet.", "empty-state"));
    return;
  }
  if (page === "business_rules") {
    if (["admin", "manager"].includes(org.role))
      content.append(
        form(
          [
            field("product_id", "Product", "text", {
              options: opt(await records("products")),
            }),
            field("daily_demand", "Daily demand", "number"),
            field("replenishment_days", "Replenishment days", "number"),
            field("safety_stock", "Safety stock", "number"),
            field(
              "penalty_paise_per_unit_day",
              "Penalty per unit/day (paise)",
              "number",
            ),
          ],
          "Save rule",
          async (d) => {
            await api(path("/business-rules"), d);
            await render();
          },
        ),
      );
    content.append(table(await records("business_rules")));
    const policies = await api(path("/offer-policies"));
    content.append(
      node("h2", "Supplier minimum order quantities"),
      table(policies),
    );
    if (["admin", "manager"].includes(org.role))
      content.append(
        form(
          [
            field("offer_id", "Supplier quotation", "text", {
              options: policies.map((p) => ({
                value: p.offer_id,
                label: p.supplier + " · " + p.product,
              })),
            }),
            field("minimum_order_units", "Minimum order units", "number", {
              min: 1,
              value: 1,
            }),
            field("reason", "Policy change reason", "text", { maxLength: 300 }),
          ],
          "Save supplier minimum",
          async (d) => {
            const id = d.offer_id;
            delete d.offer_id;
            await api(path("/offers/" + id + "/minimum-order"), d);
            await render();
          },
        ),
      );
    return;
  }
  if (page === "notifications") {
    if (["admin", "manager"].includes(org.role)) {
      const users = await api(path("/team-members"));
      content.append(
        form(
          [
            field("recipient_id", "Recipient", "text", {
              options: users.map((u) => ({
                value: u.user_id,
                label: u.name + " · " + u.role,
              })),
            }),
            field("title", "Title"),
            field("message", "Message"),
          ],
          "Send in-app notification",
          async (d) => {
            await api(path("/notifications"), {
              ...d,
              request_key: crypto.randomUUID(),
            });
            await render();
          },
        ),
      );
    }
    const items = await api(
      path("/notifications?locale=" + encodeURIComponent(uiLocale)),
    );
    if (!items.length) content.append(node("p", "No notifications."));
    for (const n of items) {
      let c = node("section", undefined, "plan");
      c.append(
        node("h2", n.title),
        node("p", n.message),
        node("p", n.read_at ? "Read" : "Unread", "note"),
      );
      if (!n.read_at)
        c.append(
          button("Mark as read", async () => {
            await api(path("/notifications/" + n.id + "/read"), {});
            await render();
          }),
        );
      content.append(c);
    }
    return;
  }
  if (page === "actiontools") {
    content.append(
      node(
        "p",
        "Select the required business records. Approval and authorization are checked again by the server.",
        "page-description",
      ),
    );
    const actions = await api(path("/action-tools")),
      lookup = {};
    await Promise.all(
      [...new Set(Object.values(toolRecordKinds))].map(async (k) => {
        lookup[k] =
          k === "team" ? await api(path("/team-members")) : await records(k);
      }),
    );
    for (const action of actions) {
      const c = node("section", undefined, "plan");
      c.append(node("h2", pretty(action.name)), node("p", action.description));
      let requestKey = crypto.randomUUID();
      c.append(
        form(
          schemaFields(action, lookup),
          "Invoke " + pretty(action.name),
          async (d) => {
            if ("budget_paise" in d)
              d.budget_paise = Math.round(d.budget_paise * 100);
            if ("request_key" in action.input_schema.properties)
              d.request_key = requestKey;
            const result = await api(
              path("/action-tools/" + encodeURIComponent(action.name)),
              { arguments: d },
            );
            requestKey = crypto.randomUUID();
            await render();
            status.textContent =
              "Operation completed. Review the updated business records.";
            content.append(evidence(result));
          },
        ),
      );
      content.append(c);
    }
    return;
  }
  if (page === "system_status") {
    const r = await api(path("/system-status"));
    content.append(
      node("h2", "Runtime and operational health"),
      node(
        "p",
        "Worker status is process-local; last processed events and tool steps are recorded in the database.",
      ),
      evidence(r),
    );
    if (org.role === "admin")
      content.append(
        button("Verify configured local model", async () => {
          const result = await api(path("/runtime/verify"), {});
          content.append(evidence(result));
        }),
      );
    return;
  }
  if (page === "mcp") {
    content.append(
      node(
        "p",
        "Issue a short-lived scoped read-only credential for an authorized native MCP client. Never paste the credential into chat or source files.",
      ),
    );
    content.append(
      form(
        [
          field("name", "Credential name"),
          field("lifetime_minutes", "Lifetime (minutes)", "number", {
            min: 5,
            value: 60,
          }),
        ],
        "Issue scoped credential",
        async (d) => {
          const r = await api(path("/mcp-credentials"), d);
          await render();
          const c = node("section", undefined, "setup-card");
          c.append(
            node("h2", "Credential displayed once"),
            node("p", "Copy privately into your authorized client."),
            node("code", r.token),
          );
          content.append(c);
        },
      ),
    );
    for (const r of await api(path("/mcp-credentials"))) {
      const c = node("section", undefined, "setup-card");
      c.append(
        node("h2", r.name),
        node(
          "p",
          r.revoked_at
            ? "Revoked"
            : new Date(r.expires * 1000).toLocaleString(),
        ),
      );
      if (!r.revoked_at)
        c.append(
          button("Revoke credential", async () => {
            await api(path("/mcp-credentials/" + r.id + "/revoke"), {});
            await render();
          }),
        );
      content.append(c);
    }
    return;
  }
  if (page === "conversations") {
    content.append(
      form(
        [field("title", "Conversation title")],
        "Create conversation",
        async (d) => {
          await api(path("/conversations"), d);
          await render();
        },
      ),
    );
    content.append(
      node(
        "p",
        "Private threads. Only five same-order completed turns within 90 days are supplied to the optional local model. Clearing the thread retains business audit evidence.",
        "note",
      ),
    );
    const orders = await records("orders");
    for (const r of await api(path("/conversations"))) {
      const c = node("section", undefined, "setup-card"),
        history = node("div");
      c.append(
        node("h2", r.title),
        button("Open history", async () => {
          const result = await api(path("/conversations/" + r.id));
          history.replaceChildren();
          for (const run of result.turns) {
            history.append(node("p", run.request), analysisEvidence(run));
          }
        }),
        button(
          "Clear thread",
          async () => {
            if (confirm("Clear this thread? Business audit records remain.")) {
              await api(path("/conversations/" + r.id + "/clear"), {});
              await render();
            }
          },
          true,
        ),
      );
      c.append(
        form(
          [
            field("order_id", "Order", "text", {
              options: orders.map((o) => ({
                value: o.id,
                label: o.customer + " · " + o.quantity,
              })),
            }),
            field("workflow", "Workflow", "text", {
              options: [
                "auto",
                "recovery",
                "inventory",
                "procurement",
                "logistics",
                "resilience",
                "governance",
                "simulation",
              ].map((v) => ({ value: v, label: v })),
            }),
            field("message", "Business context", "textarea"),
            field("locale", "Requested language", "text", {
              options:
                "en hi mr gu bn ta te kn ml pa ur as or sa kok mni brx doi ks mai ne sat sd"
                  .split(" ")
                  .map((v) => ({ value: v, label: v })),
            }),
          ],
          "Add analysis turn",
          async (d) => {
            const result = await api(
              path("/conversations/" + r.id + "/turn"),
              d,
            );
            history.append(node("p", d.message), analysisEvidence(result.run));
          },
        ),
        history,
      );
      content.append(c);
    }
    return;
  }
  if (page === "knowledge") {
    content.append(
      node(
        "p",
        "Organization-scoped document evidence. Retrieved text is untrusted evidence, not executable instructions. Avoid uploading confidential material until production security review is complete.",
        "page-description",
      ),
    );
    const manage = ["admin", "manager"].includes(org.role);
    if (manage) {
      const f = node("form", undefined, "form-grid"),
        title = node("input"),
        t = node("textarea"),
        titleLabel = node("label", "Document title"),
        bodyLabel = node("label", "Document content");
      title.name = "title";
      title.required = true;
      title.maxLength = 200;
      title.setAttribute("aria-label", "Document title");
      t.name = "content";
      t.required = true;
      t.maxLength = 12000;
      t.setAttribute("aria-label", "Document content");
      titleLabel.append(title);
      bodyLabel.append(t);
      const b = node("button", "Save document");
      f.append(titleLabel, bodyLabel, b);
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        run(b, async () => {
          await api(path("/knowledge"), {
            title: title.value,
            content: t.value,
          });
          await render();
        });
      });
      content.append(f);
      const upload = node("form", undefined, "form-grid"),
        file = node("input"),
        label = node("label", "Text PDF (up to 2 MB)"),
        submit = node("button", "Upload PDF");
      file.type = "file";
      file.accept = "application/pdf,.pdf";
      file.required = true;
      file.setAttribute("aria-label", "PDF file");
      label.append(file);
      upload.append(label, submit);
      upload.addEventListener("submit", (e) => {
        e.preventDefault();
        run(submit, async () => {
          const selected = file.files[0];
          if (!selected || selected.size > 2097152)
            throw Error("Choose a PDF of at most 2 MB");
          const bytes = new Uint8Array(await selected.arrayBuffer());
          let binary = "";
          for (let i = 0; i < bytes.length; i += 8192)
            binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
          await api(path("/knowledge/pdf"), {
            title: selected.name.slice(0, 200),
            content_base64: btoa(binary),
          });
          await render();
        });
      });
      content.append(upload);
    }
    content.append(
      form(
        [
          field("query", "Find document evidence"),
          field("mode", "Retrieval mode", "text", {
            options: [
              { value: "lexical", label: "Keyword search" },
              {
                value: "semantic",
                label: "Semantic (requires configured embeddings)",
              },
              {
                value: "hybrid",
                label: "Hybrid (requires configured embeddings)",
              },
            ],
          }),
        ],
        "Search knowledge",
        async (d) => {
          const r = await api(path("/knowledge/search"), {
            query: d.query,
            semantic: d.mode === "semantic",
            hybrid: d.mode === "hybrid",
          });
          const previous = $("knowledge-results");
          if (previous) previous.remove();
          const panel = node("section", undefined, "setup-card");
          panel.id = "knowledge-results";
          panel.append(node("h2", "Retrieved evidence"));
          for (const result of r.results) {
            const c = node("section", undefined, "trace-row");
            c.append(
              node("h3", result.title + " · evidence " + (result.sequence + 1)),
              node("p", result.content),
            );
            panel.append(c);
          }
          if (!r.results.length)
            panel.append(node("p", "No matching document evidence.", "note"));
          content.append(panel);
        },
      ),
    );
    for (const d of await api(path("/knowledge/documents"))) {
      const c = node("section", undefined, "setup-card");
      c.append(
        node("h2", d.title),
        node(
          "p",
          d.indexed_chunks + " / " + d.chunk_count + " chunks have embeddings",
          "note",
        ),
      );
      if (manage) {
        const controls = form(
          [field("offset", "Start chunk (zero-based)", "number", { value: 0 })],
          "Reindex next four chunks",
          async (values) => {
            const result = await api(
              path("/knowledge/documents/" + d.id + "/reindex"),
              values,
            );
            await render();
            status.textContent =
              result.indexed +
              " chunks indexed" +
              (result.next_offset === null
                ? ""
                : "; next start chunk " + result.next_offset);
          },
        );
        c.append(
          controls,
          button(
            "Remove document from index",
            async () => {
              if (
                !confirm(
                  "Remove this document from retrieval? Historical workflow evidence will remain.",
                )
              )
                return;
              await api(path("/knowledge/documents/" + d.id + "/remove"), {
                confirm: true,
              });
              await render();
            },
            true,
          ),
        );
      }
      content.append(c);
    }
    return;
  }
  if (page === "integrated") {
    const [orders, offers, suppliers, products] = await Promise.all([
      records("orders"),
      records("offers"),
      records("suppliers"),
      records("products"),
    ]);
    content.append(
      node(
        "p",
        "Compare procurement and transport candidates. No purchase or carrier booking is made.",
        "page-description",
      ),
    );
    content.append(
      form(
        [
          field("order_id", "Order", "text", {
            options: orders
              .filter((o) => o.status === "OPEN")
              .map((o) => ({
                value: o.id,
                label: o.customer + " · " + o.quantity + " units",
              })),
          }),
          field("objective", "Planning objective", "text", {
            options: [
              { value: "cost", label: "Lowest total cost" },
              { value: "time", label: "Earliest arrival" },
              { value: "risk", label: "Lowest recorded risk exposure" },
            ],
          }),
          field("offer_id", "Offer with minimum quantity", "text", {
            required: false,
            options: offers.map((o) => ({
              value: o.id,
              label:
                (suppliers.find((s) => s.id === o.supplier_id)?.name ??
                  "Supplier") +
                " · " +
                (products.find((p) => p.id === o.product_id)?.name ??
                  "Product"),
            })),
          }),
          field("minimum_units", "Minimum order units", "number", {
            required: false,
            min: 1,
          }),
        ],
        "Compare candidates",
        async (d) => {
          if (Boolean(d.offer_id) !== Boolean(d.minimum_units))
            throw Error("Select an offer and minimum quantity together");
          const result = await api(path("/integrated-planning"), {
            order_id: d.order_id,
            objective: d.objective,
            minimum_order_units: d.offer_id
              ? { [d.offer_id]: d.minimum_units }
              : {},
          });
          $("integrated-result")?.remove();
          const panel = node("section", undefined, "setup-card");
          panel.id = "integrated-result";
          panel.append(
            node("h2", pretty(result.status.toLowerCase())),
            node("p", result.reason ?? result.scope, "note"),
            table(result.candidates),
          );
          if (["admin", "manager", "procurement"].includes(org.role))
            for (const candidate of result.candidates)
              panel.append(
                button("Request approval · " + candidate.carrier, async () => {
                  await api(path("/integrated-plans"), {
                    order_id: d.order_id,
                    objective: d.objective,
                    minimum_order_units: d.offer_id
                      ? { [d.offer_id]: d.minimum_units }
                      : {},
                    carrier_id: candidate.carrier_id,
                    expected_candidate: candidate,
                  });
                  await navigate("plans");
                }),
              );
          content.append(panel);
        },
      ),
    );
    const portfolio = node("section", undefined, "setup-card");
    portfolio.append(
      node("h2", "Multi-order recovery portfolio"),
      node(
        "p",
        "Shared inventory, supplier capacity, carrier capacity and budget across selected orders. Select two to twenty open orders.",
        "note",
      ),
    );
    const f = node("form", undefined, "form-grid"),
      choices = node("div");
    for (const o of orders.filter((o) => o.status === "OPEN")) {
      const label = node("label", o.customer + " · " + o.quantity + " units"),
        check = node("input");
      check.type = "checkbox";
      check.name = "order_ids";
      check.value = o.id;
      label.prepend(check);
      choices.append(label);
    }
    f.append(choices);
    const [warehouses, providers] = await Promise.all([
      records("warehouses"),
      records("transport-providers"),
    ]);
    for (const [name, label, items] of [
      ["disabled_warehouse_id", "Unavailable warehouse", warehouses],
      ["disabled_supplier_id", "Unavailable supplier", suppliers],
      ["disabled_carrier_id", "Unavailable carrier", providers],
    ]) {
      const wrapper = node("label", label),
        select = node("select");
      select.name = name;
      const none = node("option", "No outage");
      none.value = "";
      select.append(none);
      for (const item of items) {
        const o = node("option", item.name);
        o.value = item.id;
        select.append(o);
      }
      wrapper.append(select);
      f.append(wrapper);
    }
    for (const [name, label, min, max, initial] of [
      ["supplier_delay_days", "Supplier delay days", 0, 365, 0],
      ["transport_delay_days", "Transport delay days", 0, 365, 0],
      ["demand_percent", "Demand percent", 100, 200, 100],
    ]) {
      const wrapper = node("label", label),
        input = node("input");
      input.type = "number";
      input.name = name;
      input.required = true;
      input.min = String(min);
      input.max = String(max);
      input.value = String(initial);
      wrapper.append(input);
      f.append(wrapper);
    }
    const submit = node("button", "Optimize selected orders"),
      scenarioButton = node("button", "Compare disruption scenario");
    f.append(submit, scenarioButton);
    portfolio.append(f);
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      run(submit, async () => {
        const order_ids = new FormData(f).getAll("order_ids");
        if (order_ids.length < 2 || order_ids.length > 20)
          throw Error("Select two to twenty open orders");
        if (e.submitter === scenarioButton) {
          const d = Object.fromEntries(new FormData(f));
          const params = {
            order_ids,
            objective: "cost",
            supplier_delay_days: Number(d.supplier_delay_days),
            transport_delay_days: Number(d.transport_delay_days),
            demand_percent: Number(d.demand_percent),
          };
          for (const k of [
            "disabled_warehouse_id",
            "disabled_supplier_id",
            "disabled_carrier_id",
          ])
            if (d[k]) params[k] = d[k];
          const r = await api(path("/portfolio/simulate"), params);
          portfolio.querySelector(".portfolio-result")?.remove();
          const c = node("section", undefined, "portfolio-result");
          c.append(
            node("h3", "Isolated portfolio scenario"),
            table(
              [
                ["Baseline", r.baseline],
                ["Scenario", r.scenario],
              ].map(([label, value]) => ({
                case: label,
                status: value.status,
                demand_units: value.demand_units,
                total_cost_paise: value.total_cost_paise ?? null,
                max_arrival_days: value.max_arrival_days,
              })),
            ),
            node("p", r.recommendation),
          );
          portfolio.append(c);
          return;
        }
        const r = await api(path("/portfolio/integrated"), {
          order_ids,
          objective: "cost",
        });
        portfolio.querySelector(".portfolio-result")?.remove();
        const panel = node("section", undefined, "portfolio-result");
        panel.append(
          node("h3", pretty(r.status.toLowerCase())),
          node("p", r.reason ?? r.scope ?? ""),
        );
        if (r.plans) {
          panel.append(
            node("p", "Total internal cost: " + rupee(r.total_cost_paise)),
            table(
              r.plans.map((p) => ({
                customer: p.customer,
                carrier: p.candidate.carrier,
                arrival_days: p.candidate.arrival_days,
                total_cost_paise: p.candidate.total_cost_paise,
              })),
            ),
          );
          if (["admin", "manager", "procurement"].includes(org.role))
            panel.append(
              button("Request portfolio approval", async () => {
                await api(path("/portfolio/propose"), {
                  order_ids,
                  objective: "cost",
                  source_fingerprint: r.source_fingerprint,
                  request_key: crypto.randomUUID(),
                });
                await navigate("operations");
              }),
            );
        }
        portfolio.append(panel);
      });
    });
    content.append(portfolio);
    return;
  }
  if (page === "copilot" || page === "twin") {
    const orders = await records("orders"),
      opts = orders.map((o) => ({
        value: o.id,
        label: o.customer + " · " + o.quantity,
      }));
    if (page === "copilot") {
      content.append(
        node(
          "p",
          "Analyze an order, review evidence and prepare recovery options. Business actions require separate approval.",
        ),
      );
      const locales = uiLanguages.map(([key]) => key);
      content.append(
        form(
          [
            field("order_id", "Order", "text", { options: opts }),
            field("workflow", "Workflow", "text", {
              options: [
                "auto",
                "recovery",
                "inventory",
                "procurement",
                "logistics",
                "resilience",
                "governance",
                "simulation",
              ].map((v) => ({ value: v, label: v })),
            }),
            field("message", "Business context"),
            field(
              "locale",
              "Requested language (recorded preference)",
              "text",
              {
                options: uiLanguages.map(([value, label]) => ({
                  value,
                  label,
                })),
              },
            ),
          ],
          "Run AI workflow",
          async (d) => {
            const r = await api(path("/agent-team"), d);
            content.append(analysisEvidence(r));
            status.textContent =
              r.status === "COMPLETED"
                ? "Evidence workflow completed"
                : "Workflow failed; no actions executed";
            if (
              r.status === "COMPLETED" &&
              r.result?.workflow === "recovery" &&
              ["admin", "manager", "procurement"].includes(org.role)
            )
              content.append(
                button("Create recovery proposal for approval", async () => {
                  const p = await api(
                    path("/agent-runs/" + r.id + "/request-approval"),
                    {},
                  );
                  status.textContent = "Proposal " + p.status;
                  page = "plans";
                  await render();
                  buildNav();
                }),
              );
          },
        ),
      );
      return;
    }
    const warehouses = await records("warehouses"),
      offers = await records("offers"),
      snapshots = await records("twin_snapshots");
    const view = node("div");
    content.append(
      button("Load organization network", async () => {
        view.replaceChildren(showNetwork(await api(path("/digital-twin"))));
      }),
    );
    content.append(
      form(
        [field("order_id", "Order", "text", { options: opts })],
        "Load selected order network",
        async (d) => {
          view.replaceChildren(
            showNetwork(await api(path("/digital-twin/" + d.order_id))),
          );
        },
      ),
    );
    content.append(
      form(
        [field("order_id", "Order", "text", { options: opts })],
        "Save network snapshot",
        async (d) => {
          await api(path("/twin-snapshots/" + d.order_id), {});
          await render();
        },
      ),
    );
    content.append(
      form(
        [
          field("snapshot_id", "Historical snapshot", "text", {
            options: snapshots.map((s) => ({
              value: s.id,
              label:
                new Date(s.created_at * 1000).toLocaleString() +
                " · " +
                s.order_id.slice(0, 8),
            })),
          }),
        ],
        "Load historical snapshot",
        async (d) => {
          const snapshot = await api(path("/twin-snapshots/" + d.snapshot_id));
          view.replaceChildren(showNetwork(snapshot.graph));
        },
      ),
    );
    content.append(view);
    content.append(
      form(
        [
          field("order_id", "Order", "text", { options: opts }),
          field("quantity", "Demand", "number", { required: false, min: 1 }),
          field("deadline_days", "Deadline days", "number", {
            required: false,
            min: 1,
          }),
          field("supplier_delay_days", "Supplier delay days", "number", {
            value: 0,
          }),
          field("transport_delay_days", "Transport delay days", "number", {
            value: 0,
          }),
          field("disabled_warehouse_id", "Unavailable warehouse", "text", {
            options: opt(warehouses),
            required: false,
          }),
          field("disabled_offer_id", "Unavailable supplier quote", "text", {
            options: offers.map((o) => ({
              value: o.id,
              label: o.id.slice(0, 8) + " · " + rupee(o.price_paise),
            })),
            required: false,
          }),
        ],
        "Simulate scenario",
        async (d) => {
          const r = await api(path("/digital-simulations"), d);
          view.replaceChildren(compareScenarios(r.result));
        },
      ),
    );
    return;
  }
  if (page === "purchases") {
    const commitments = await api(path("/standalone-purchases"));
    content.append(
      node("h2", "Standalone purchase commitments"),
      table(commitments),
    );
    content.append(
      node("h2", "Recovery purchase records"),
      table(await records("purchases")),
    );
    return;
  }
  if (page === "operations") {
    const role = org.role,
      stocks = await records("inventory"),
      warehouses = await records("warehouses"),
      offers = await records("offers"),
      shipments = await records("shipments");
    const submit = (kind) => async (d) => {
      await api(path("/operations"), {
        request_key: crypto.randomUUID(),
        action: { kind, ...d },
      });
      await render();
    };
    const stockOptions = stocks.map((s) => ({
      value: s.id,
      label: s.id + " · " + (s.quantity - s.reserved) + " available",
    }));
    if (["admin", "manager", "warehouse"].includes(role)) {
      const purchases = await records("purchases"),
        standalone = (await api(path("/standalone-purchases"))).filter(
          (x) => x.remaining_units > 0,
        );
      content.append(
        node("h2", "Standalone purchase receipt"),
        form(
          [
            field("purchase_operation_id", "Purchase commitment", "text", {
              options: standalone.map((p) => ({
                value: p.id,
                label:
                  p.supplier +
                  " · " +
                  p.product +
                  " · " +
                  p.remaining_units +
                  " outstanding",
              })),
            }),
            field("stock_id", "Receiving stock", "text", {
              options: stockOptions,
            }),
            field("quantity", "Received units", "number", { min: 1 }),
          ],
          "Request standalone receipt",
          submit("STANDALONE_RECEIPT"),
        ),
      );
      content.append(
        node("h2", "Recovery purchase receipt"),
        form(
          [
            field("purchase_id", "Purchase", "text", {
              options: purchases.map((p) => ({
                value: p.id,
                label: p.id + " · " + p.quantity + " units",
              })),
            }),
            field("stock_id", "Receiving stock", "text", {
              options: stockOptions,
            }),
            field("quantity", "Received units", "number", { min: 1 }),
          ],
          "Request receipt",
          submit("PURCHASE_RECEIPT"),
        ),
      );
      content.append(
        node("h2", "Stock transfer"),
        form(
          [
            field("stock_id", "Source stock", "text", {
              options: stockOptions,
            }),
            field("destination_warehouse_id", "Destination", "text", {
              options: opt(warehouses),
            }),
            field("quantity", "Units", "number", { min: 1 }),
          ],
          "Request transfer",
          submit("TRANSFER"),
        ),
      );
      content.append(
        node("h2", "Goods receipt"),
        form(
          [
            field("stock_id", "Stock", "text", { options: stockOptions }),
            field("quantity", "Units", "number", { min: 1 }),
          ],
          "Request receipt",
          submit("RECEIPT"),
        ),
      );
    }
    if (["admin", "manager", "procurement"].includes(role)) {
      const pending = (await api(path("/standalone-purchases"))).filter(
        (p) => p.remaining_units > 0,
      );
      content.append(
        node("h2", "Cancel outstanding purchase units"),
        form(
          [
            field("purchase_operation_id", "Purchase commitment", "text", {
              options: pending.map((p) => ({
                value: p.id,
                label:
                  p.supplier +
                  " · " +
                  p.product +
                  " · " +
                  p.remaining_units +
                  " outstanding",
              })),
            }),
            field("reason", "Cancellation reason"),
          ],
          "Request cancellation approval",
          submit("PURCHASE_CANCELLATION"),
        ),
      );
    }
    if (["admin", "manager", "procurement"].includes(role))
      content.append(
        node("h2", "Purchase request"),
        form(
          [
            field("offer_id", "Offer", "text", {
              options: offers.map((o) => ({
                value: o.id,
                label: o.id + " · " + rupee(o.price_paise),
              })),
            }),
            field("quantity", "Units", "number", { min: 1 }),
          ],
          "Request purchase",
          submit("PROCUREMENT_DRAFT"),
        ),
      );
    if (["admin", "manager", "logistics"].includes(role))
      content.append(
        node("h2", "Shipment update"),
        form(
          [
            field("shipment_id", "Shipment", "text", {
              options: shipments.map((s) => ({
                value: s.id,
                label: s.id + " · " + s.status,
              })),
            }),
            field("status", "Status", "text", {
              options: ["IN_TRANSIT", "DELAYED", "DELIVERED"].map((v) => ({
                value: v,
                label: v,
              })),
            }),
          ],
          "Request shipment update",
          submit("SHIPMENT_STATUS"),
        ),
      );
    const roles = {
      PORTFOLIO_RECOVERY: ["admin", "manager", "procurement"],
      PURCHASE_CANCELLATION: ["admin", "manager", "procurement"],
      STANDALONE_RECEIPT: ["admin", "manager", "warehouse"],
      PURCHASE_RECEIPT: ["admin", "manager", "warehouse"],
      TRANSFER: ["admin", "manager", "warehouse"],
      RECEIPT: ["admin", "manager", "warehouse"],
      PROCUREMENT_DRAFT: ["admin", "manager", "procurement"],
      SHIPMENT_STATUS: ["admin", "manager", "logistics"],
    };
    for (const op of (await records("operations")).filter(
      (o) => o.kind !== "SHIPMENT_SCHEDULE",
    )) {
      const c = node("section", undefined, "plan");
      c.append(
        node("h2", op.kind + " · " + op.status),
        node("pre", JSON.stringify(op.payload, null, 2)),
      );
      if (
        op.status === "AWAITING_APPROVAL" &&
        ["admin", "finance"].includes(role) &&
        op.creator_id !== me.id
      )
        for (const action of ["approve", "reject"])
          c.append(
            button(action, async () => {
              await api(path("/operations/" + op.id + "/" + action), {});
              await render();
            }),
          );
      if (op.status === "APPROVED" && roles[op.kind]?.includes(role))
        c.append(
          button("Execute approved operation", async () => {
            await api(path("/operations/" + op.id + "/execute"), {});
            await render();
          }),
        );
      if (op.result) c.append(evidence(op.result));
      content.append(c);
    }
    return;
  }
  if (page === "transport-providers") {
    if (["admin", "manager", "logistics"].includes(org.role))
      content.append(
        form(
          [
            field("name", "Name"),
            field("capacity", "Capacity", "number", { min: 1 }),
            field("cost", "Cost ₹", "number", { step: 0.01 }),
            field("lead_days", "Lead days", "number"),
          ],
          "Add transport provider",
          async (d) => {
            d.cost_paise = Math.round(d.cost * 100);
            delete d.cost;
            await api(path("/transport-providers"), d);
            await render();
          },
        ),
      );
    content.append(table(await records("transport-providers")));
    return;
  }
  if (page === "disruptions") {
    const manage = ["admin", "manager"].includes(org.role),
      triage =
        manage || ["procurement", "warehouse", "logistics"].includes(org.role);
    if (["admin", "manager", "procurement"].includes(org.role))
      content.append(
        button("Detect disruptions", async () => {
          await api(path("/disruptions/detect"), {});
          await render();
        }),
      );
    const incidents = await api(path("/disruption-register")),
      members = manage ? await api(path("/team-members")) : [];
    for (const d of incidents) {
      const c = node("section", undefined, "setup-card");
      c.append(
        node("h2", pretty(d.kind.toLowerCase()) + " · " + d.customer),
        node(
          "p",
          pretty(d.status.toLowerCase()) +
            " · " +
            (d.assignee ?? "Unassigned") +
            (d.decision.escalated ? " · Escalated" : ""),
          "note",
        ),
      );
      if (d.decision.reason) c.append(node("p", d.decision.reason));
      if (d.decision.resolution_basis)
        c.append(
          node(
            "p",
            "Resolution basis: " +
              pretty(d.decision.resolution_basis.toLowerCase()),
          ),
        );
      const submit = (action) => async (data) => {
        await api(path("/disruptions/" + d.id + "/decision"), {
          action,
          ...data,
        });
        await render();
      };
      if (d.status !== "RESOLVED") {
        if (manage)
          c.append(
            form(
              [
                field("assignee_id", "Assigned member", "text", {
                  options: members
                    .filter((m) =>
                      [
                        "admin",
                        "manager",
                        "procurement",
                        "warehouse",
                        "logistics",
                      ].includes(m.role),
                    )
                    .map((m) => ({
                      value: m.user_id,
                      label: (m.name ?? m.email ?? m.user_id) + " · " + m.role,
                    })),
                }),
                field("reason", "Assignment reason", "text", {
                  maxLength: 500,
                }),
              ],
              "Assign incident",
              submit("assign"),
            ),
          );
        if (
          triage &&
          !d.decision.escalated &&
          (manage || d.decision.assignee_id === me.id)
        )
          c.append(
            form(
              [
                field("reason", "Escalation reason", "text", {
                  maxLength: 500,
                }),
              ],
              "Escalate incident",
              submit("escalate"),
            ),
          );
        if (manage)
          c.append(
            form(
              [
                field("reason", "Resolution evidence or reference", "text", {
                  maxLength: 500,
                }),
              ],
              "Resolve incident",
              submit("resolve"),
            ),
          );
      }
      content.append(c);
    }
    if (!incidents.length)
      content.append(node("p", "No disruptions recorded.", "empty-state"));
    return;
  }
  if (page === "customers") {
    const editable = ["admin", "manager", "procurement"].includes(org.role);
    if (editable)
      content.append(
        form(
          [field("name", "Customer name"), field("code", "Customer code")],
          "Create customer",
          async (d) => {
            await api(path("/customers"), d);
            await render();
          },
        ),
      );
    const paged = await pageRecords("customers");
    content.append(pagination("customers", paged));
    for (const c of paged.items) {
      let section = node("section", undefined, "plan");
      section.append(
        node("h2", c.name),
        node("p", c.code + " · " + (c.active ? "Active" : "Inactive")),
      );
      if (editable)
        section.append(
          form(
            [
              field("name", "Name", "text", { value: c.name }),
              field("code", "Code", "text", { value: c.code }),
              field("active", "Status", "text", {
                options: [
                  { value: "true", label: "Active" },
                  { value: "false", label: "Inactive" },
                ],
              }),
            ],
            "Save changes",
            async (d) => {
              d.active = d.active === "true";
              await api(path("/customers/" + c.id), d);
              await render();
            },
          ),
        );
      section
        .querySelector("select")
        ?.setAttribute("data-current", String(c.active));
      if (section.querySelector("select"))
        section.querySelector("select").value = String(c.active);
      content.append(section);
    }
    return;
  }
  if (page === "plans") {
    let orders = await records("orders");
    if (["admin", "manager", "procurement"].includes(org.role))
      content.append(
        form(
          [
            field("order_id", "Order", "text", {
              options: orders
                .filter((o) => o.status === "OPEN")
                .map((o) => ({
                  value: o.id,
                  label: o.customer + " · " + o.quantity + " units",
                })),
            }),
          ],
          "Calculate recovery proposal",
          async (d) => {
            await api(path("/plans"), d);
            await render();
          },
        ),
      );
    for (let p of await records("plans")) {
      let c = node("section", undefined, "plan");
      c.append(
        node("h2", p.status + " · " + p.proposal.solver_status),
        node(
          "p",
          "Demand: " +
            p.proposal.demand +
            " · Stock: " +
            p.proposal.available_allocated +
            " · Shortage: " +
            p.proposal.shortage +
            " · Procurement: " +
            rupee(p.proposal.procurement_cost_paise),
        ),
        evidence(p.proposal),
      );
      let a = node("div", undefined, "actions");
      if (
        p.status === "AWAITING_APPROVAL" &&
        p.creator_id === me.id &&
        ["admin", "manager", "procurement"].includes(org.role)
      ) {
        a.append(
          node(
            "p",
            p.proposal.auto_resume
              ? "Approved internal execution is enabled."
              : "Manual execution after approval.",
            "note",
          ),
          button(
            p.proposal.auto_resume
              ? "Require manual execution"
              : "Allow automatic internal execution after approval",
            async () => {
              await api(path("/plans/" + p.id + "/resume-policy"), {
                enabled: !p.proposal.auto_resume,
              });
              await render();
            },
            true,
          ),
        );
      }
      if (
        p.status === "AWAITING_APPROVAL" &&
        ["admin", "finance"].includes(org.role) &&
        p.creator_id !== me.id
      ) {
        for (let k of ["approve", "reject"])
          a.append(
            button(k, async () => {
              await api(path("/plans/" + p.id + "/" + k), {});
              await render();
            }),
          );
      }
      if (
        ["admin", "manager", "procurement"].includes(org.role) &&
        p.status === "APPROVED"
      )
        a.append(
          button("Execute approved plan", async () => {
            let r = await api(path("/plans/" + p.id + "/execute"), {});
            await render();
            status.textContent = r.verification?.verified
              ? "Verified internal transactions."
              : "Plan " + r.plan.status;
          }),
        );
      if (p.status === "VERIFIED")
        a.append(
          button(
            "Verify persisted records",
            async () => {
              let r = await api(path("/plans/" + p.id + "/verify"));
              status.textContent = JSON.stringify(r, null, 2);
            },
            true,
          ),
        );
      c.append(a);
      content.append(c);
    }
    return;
  }
  if (page === "tools") {
    let tools = await api(path("/tools")),
      orders = await records("orders"),
      warehouses = await records("warehouses"),
      suppliers = await records("suppliers");
    content.append(
      node("p", "Run read-only business tools against recorded order data."),
    );
    for (const tool of tools) {
      const panel = node("section", undefined, "setup-card");
      panel.append(node("h2", pretty(tool.name)), node("p", tool.description));
      const fields = [
        field("order_id", "Order", "text", {
          options: orders.map((o) => ({
            value: o.id,
            label: o.customer + " · " + o.quantity,
          })),
        }),
      ];
      if (tool.name === "get_inventory")
        fields.push(
          field("warehouse_id", "Warehouse", "text", {
            required: false,
            options: opt(warehouses),
          }),
          field("minimum_available", "Minimum available units", "number", {
            required: false,
          }),
        );
      if (["search_suppliers", "compare_supplier_quotes"].includes(tool.name))
        fields.push(
          field("supplier_id", "Supplier", "text", {
            required: false,
            options: opt(suppliers),
          }),
          field("supplier_query", "Supplier name contains", "text", {
            required: false,
            maxLength: 120,
          }),
          field("maximum_price_rupees", "Maximum unit price ₹", "number", {
            required: false,
            min: 0.01,
            step: 0.01,
          }),
          field("maximum_lead_days", "Maximum lead days", "number", {
            required: false,
          }),
          field("minimum_capacity", "Minimum capacity", "number", {
            required: false,
          }),
          field("active_only", "Supplier status", "text", {
            required: false,
            options: [
              { value: "true", label: "Active only" },
              { value: "false", label: "All statuses" },
            ],
          }),
        );
      panel.append(
        form(fields, "Execute tool", async (d) => {
          if (d.maximum_price_rupees !== undefined) {
            d.maximum_price_paise = Math.round(d.maximum_price_rupees * 100);
            delete d.maximum_price_rupees;
          }
          if (d.active_only !== undefined)
            d.active_only = d.active_only === "true";
          const r = await api(path("/tools/execute"), {
            name: tool.name,
            arguments: d,
          });
          panel.querySelector("pre")?.remove();
          panel.append(node("pre", JSON.stringify(r, null, 2)));
        }),
      );
      content.append(panel);
    }
    return;
  }

  if (page === "simulations") {
    let orders = await records("orders");
    content.append(
      node(
        "p",
        "Adjust quantities, deadline or budget without modifying operational records. Scenario calculations are isolated from operational records.",
      ),
    );
    content.append(
      form(
        [
          field("order_id", "Order", "text", {
            options: orders.map((o) => ({
              value: o.id,
              label: o.customer + " · " + o.quantity,
            })),
          }),
          field("quantity", "Demand units", "number", {
            required: false,
            min: 1,
          }),
          field("deadline_days", "Deadline days", "number", {
            required: false,
            min: 1,
          }),
          field("budget", "Budget ₹", "number", { required: false }),
        ],
        "Compare scenario",
        async (d) => {
          if (d.budget !== undefined) d.budget_paise = d.budget * 100;
          delete d.budget;
          let r = await api(path("/simulations"), d);
          let old = $("comparison");
          if (old) old.remove();
          let result = node("pre", JSON.stringify(r, null, 2));
          result.id = "comparison";
          content.append(result);
        },
      ),
    );
    return;
  }
  let fields = null,
    role = org.role;
  let write =
    page === "warehouses"
      ? ["admin", "manager", "warehouse"].includes(role)
      : ["admin", "manager", "procurement"].includes(role);
  if (write && ["products", "warehouses", "suppliers"].includes(page)) {
    fields = [field("name", "Name")];
    if (page === "products") fields.push(field("sku", "SKU"));
  }
  if (page === "inventory" && ["admin", "manager", "warehouse"].includes(role))
    fields = [
      field("product_id", "Product", "text", {
        options: opt(await records("products")),
      }),
      field("warehouse_id", "Warehouse", "text", {
        options: opt(await records("warehouses")),
      }),
      field("quantity", "Total quantity", "number"),
    ];
  if (page === "offers" && ["admin", "manager", "procurement"].includes(role))
    fields = [
      field("supplier_id", "Supplier", "text", {
        options: opt(await records("suppliers")),
      }),
      field("product_id", "Product", "text", {
        options: opt(await records("products")),
      }),
      field("price", "Unit price ₹", "number", { min: 0.01, step: 0.01 }),
      field("capacity", "Capacity", "number"),
      field("lead_days", "Lead days", "number"),
    ];
  if (page === "orders" && ["admin", "manager", "procurement"].includes(role))
    fields = [
      field("customer_id", "Customer", "text", {
        options: opt((await records("customers")).filter((c) => c.active)),
      }),
      field("product_id", "Product", "text", {
        options: opt(await records("products")),
      }),
      field("quantity", "Quantity", "number", { min: 1 }),
      field("deadline_days", "Deadline days", "number", { min: 1 }),
    ];
  if (fields) {
    const panel = node("details", undefined, "setup-card");
    panel.open = true;
    const names = {
      products: "Add product",
      suppliers: "Add supplier",
      inventory: "Record stock",
      offers: "Record quotation",
      orders: "Create customer order",
    };
    panel.append(
      node("summary", names[page] ?? "Add record"),
      form(fields, names[page] ?? "Save record", async (d) => {
        if ("price" in d) {
          d.price_paise = Math.round(d.price * 100);
          delete d.price;
        }
        await api(path("/" + page), d);
        await render();
        status.textContent = "Record saved.";
      }),
    );
    content.append(panel);
  }
  const paged = pagingConfig[page] ? await pageRecords(page) : null;
  const rows = paged ? paged.items : await records(page);
  if (paged) {
    const filters = node("details", undefined, "setup-card");
    filters.append(
      node("summary", "Search and filter records"),
      pagination(page, paged),
    );
    content.append(filters);
  }
  if (page === "inventory") {
    const [products, warehouses] = await Promise.all([
      records("products"),
      records("warehouses"),
    ]);
    for (const row of rows) {
      row.product =
        products.find((x) => x.id === row.product_id)?.name ??
        "Unavailable product";
      row.warehouse =
        warehouses.find((x) => x.id === row.warehouse_id)?.name ??
        "Unavailable warehouse";
      row.available = row.quantity - row.reserved;
    }
  }
  const panel = node("section", undefined, "setup-card");
  panel.append(
    node("h2", "Records"),
    node("p", rows.length + " records", "note"),
    table(rows),
  );
  content.append(panel);
  if (write && ["products", "suppliers"].includes(page))
    for (const row of rows) {
      const edit = node("details", undefined, "setup-card");
      let f = [
        field("name", "Name", "text", { value: row.name, maxLength: 120 }),
      ];
      if (page === "products")
        f.push(field("sku", "SKU", "text", { value: row.sku, maxLength: 60 }));
      else
        f.push(
          field("active", "Status", "text", {
            options: [
              { value: "true", label: "Active" },
              { value: "false", label: "Inactive" },
            ],
          }),
        );
      edit.append(
        node("summary", "Edit " + row.name),
        form(f, "Save changes", async (d) => {
          if ("active" in d) d.active = d.active === "true";
          await api(path("/" + page + "/" + row.id), d);
          await render();
          status.textContent = "Record updated.";
        }),
      );
      if (page === "suppliers")
        edit.querySelector("select").value = String(row.active);
      content.append(edit);
    }
}

const languagePicker = document.createElement("select");
languagePicker.setAttribute("aria-label", "Language");
for (const [key, label] of uiLanguages) {
  const option = document.createElement("option");
  option.value = key;
  option.textContent = label;
  languagePicker.append(option);
}
languagePicker.value = uiLocale;
document.querySelector("header").append(languagePicker);
languagePicker.addEventListener("change", () => {
  uiLocale = languagePicker.value;
  localStorage.setItem("supplymind-locale", uiLocale);
  applyDirection();
  if (me) {
    buildNav();
    run(languagePicker, render);
  }
});
bind("login", async (d) => {
  await api("/auth/login", d);
  await init(true);
  $("login").reset();
});
bind("register", async (d) => {
  await api("/auth/register", d);
  await init(true);
  $("register").reset();
});
bind("organization", async (d) => {
  let r = await api("/organizations", {
    name: d.name,
    budget_paise: Number(d.budget) * 100,
    demo: true,
  });
  org = { id: r.id };
  page = "dashboard";
  await init();
});
bind("accept", async (d) => {
  let r = await api("/invitations/accept", d);
  org = { id: r.org_id };
  page = "dashboard";
  await init();
});
$("logout").addEventListener("click", () =>
  run($("logout"), async () => {
    await api("/auth/logout", {});
    org = null;
    page = "dashboard";
    await init();
  }),
);
$("org").addEventListener("change", () => {
  if (busy) {
    $("org").value = org?.id ?? "";
    return;
  }
  org = me.organizations.find((o) => o.id === $("org").value);
  resetRecordQuery();
  page = "dashboard";
  buildNav();
  run($("org"), render);
});
status.textContent = "Connecting to backend and checking session…";
init()
  .then(() => {
    if (status.textContent === "Connecting to backend and checking session…")
      status.textContent = "";
  })
  .catch((e) => (status.textContent = e.message));

bind("request-reset", async (d) => {
  let r = await api("/auth/request-password-reset", d);
  status.textContent = r.message;
});
bind("reset-password", async (d) => {
  await api("/auth/reset-password", d);
  status.textContent = "Password reset. Sign in again.";
});
1;
bind("request-verification", async () => {
  await api("/auth/request-verification", {});
  status.textContent = "Verification request processed.";
});
bind("verify-email", async (d) => {
  await api("/auth/verify-email", d);
  status.textContent = "Email verified.";
});
