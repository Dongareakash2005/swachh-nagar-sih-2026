export type Language = 'marathi' | 'hindi' | 'english' | 'others';

export const languageOptions: { value: Language; label: string }[] = [
  { value: 'marathi', label: 'Marathi' },
  { value: 'hindi', label: 'Hindi' },
  { value: 'english', label: 'English' },
  { value: 'others', label: 'Others' },
];

export const translations = {
  marathi: {
    // Core UI strings
    report: "तक्रार नोंदवा",
    submit: "सादर करा",
    savedOffline: "स्थानिक पातळीवर जतन केले — ऑनलाइन झाल्यावर सिंक होईल",
    demoLabel: "डेमो",
    upvote: "समर्थन",
    comment: "टिप्पणी",
    map: "नकाशा", 
    profile: "प्रोफाइल",
    reportAgain: "पुन्हा नोंदवा",
    statusPending: "स्थिती: प्रलंबित",
    statusInProgress: "स्थिती: प्रक्रिया सुरू", 
    statusResolved: "स्थिती: निवारण झाले",
    
    // Additional strings
    home: "मुख्यपृष्ठ",
    requestLocation: "स्थान परवानगी द्या",
    useThisLocation: "हे स्थान वापरा",
    selectDistrict: "जिल्हा निवडा",
    allowLocation: "तुमचे क्षेत्र स्वयंचलितपणे शोधण्यासाठी स्थान परवानगी द्या",
    detectingLocation: "स्थान शोधत आहे...",
    locationDetected: "स्थान आढळले:",
    manualSelection: "किंवा स्वतः निवडा:",
    selectLanguage: "भाषा निवडा",
    continue: "पुढे जा",
    
    // Report screen
    capturePhoto: "फोटो काढा",
    issueType: "समस्येचा प्रकार",
    severity: "तीव्रता",
    description: "वर्णन",
    optional: "पर्यायी",
    recordVoiceNote: "व्हॉइस नोंद रेकॉर्ड करा",
    location: "स्थान",
    cancel: "रद्द करा",
    
    // Feed
    localFeed: "स्थानिक तक्रार फीड",
    search: "कीवर्ड किंवा प्रभागानुसार शोधा...",
    minutesAgo: "मिनिटांपूर्वी",
    hoursAgo: "तासांपूर्वी",
    daysAgo: "दिवसांपूर्वी",
    confidence: "अचूकता",
    comments: "टिप्पण्या",
    viewDetails: "तपशील पहा",
    addComment: "टिप्पणी जोडा...",
    postComment: "पोस्ट करा",
    
    // Map
    allReports: "सर्व",
    road: "रस्ता",
    garbage: "कचरा", 
    water: "पाणी",
    streetlight: "पथदिवे",
    unresolved: "प्रलंबित",
    
    // Profile
    myReports: "माझ्या तक्रारी",
    settings: "सेटिंग्ज",
    language: "भाषा",
    onlineMode: "ऑनलाइन मोड",
    offlineMode: "ऑफलाइन मोड",
    slaCountdown: "SLA: ५ दिवस शिल्लक",
    rateResolution: "निवारणाचे मूल्यांकन करा",
    
    // Status and notifications
    reportSubmitted: "तक्रार यशस्वीरित्या नोंदवली गेली! ID:",
    syncComplete: "सिंक पूर्ण - तक्रार अपलोड झाली",
    tamperDetected: "⚠️ फेरफार आढळली",
    highPriority: "🔴 उच्च प्राधान्य",
    
    // Issue types
    pothole: "खड्डा",
    brokenRoad: "खराब रस्ता",
    garbagePile: "कचऱ्याचा ढीग",
    drainageIssue: "सांडपाणी समस्या",
    waterLogging: "पाणी साचणे",
    brokenStreetlight: "बंद पथदिवा",
    other: "इतर"
  },

  hindi: {
    // Core UI strings
    report: "रिपोर्ट करें",
    submit: "सबमिट करें", 
    savedOffline: "स्थानीय रूप से सहेजा गया — ऑनलाइन होने पर सिंक करेगा",
    demoLabel: "हार्डकोडेड डेमो",
    upvote: "अपवोट",
    comment: "टिप्पणी", 
    map: "मानचित्र",
    profile: "प्रोफ़ाइल",
    reportAgain: "फिर से रिपोर्ट करें",
    statusPending: "स्थिति: लंबित",
    statusInProgress: "स्थिति: प्रगति पर",
    statusResolved: "स्थिति: हल हुआ",
    
    // Additional strings
    home: "होम",
    requestLocation: "स्थान अनुमति का अनुरोध करें",
    useThisLocation: "इस स्थान का उपयोग करें",
    selectDistrict: "जिला चुनें",
    allowLocation: "अपने जिले का स्वचालित पता लगाने के लिए स्थान पहुंच की अनुमति दें",
    detectingLocation: "आपका स्थान खोजा जा रहा है...",
    locationDetected: "स्थान का पता चला:",
    manualSelection: "या मैन्युअल रूप से चुनें:",
    selectLanguage: "भाषा चुनें",
    continue: "जारी रखें",
    
    // Report screen
    capturePhoto: "फोटो लें",
    issueType: "समस्या का प्रकार",
    severity: "गंभीरता",
    description: "विवरण",
    optional: "वैकल्पिक",
    recordVoiceNote: "आवाज का नोट रिकॉर्ड करें",
    location: "स्थान",
    cancel: "रद्द करें",
    
    // Feed
    localFeed: "स्थानीय सामाजिक फीड",
    search: "कीवर्ड या वार्ड द्वारा खोजें...",
    minutesAgo: "मिनट पहले",
    hoursAgo: "घंटे पहले", 
    daysAgo: "दिन पहले",
    confidence: "विश्वास",
    comments: "टिप्पणियां",
    viewDetails: "विवरण देखें",
    addComment: "टिप्पणी जोड़ें...",
    postComment: "पोस्ट करें",
    
    // Map
    allReports: "सभी",
    road: "सड़क",
    garbage: "कचरा",
    water: "पानी", 
    streetlight: "स्ट्रीट लाइट",
    unresolved: "अनसुलझा",
    
    // Profile
    myReports: "मेरी रिपोर्ट्स",
    settings: "सेटिंग्स",
    language: "भाषा",
    onlineMode: "ऑनलाइन मोड",
    offlineMode: "ऑफलाइन मोड",
    slaCountdown: "SLA: 5 दिन बचे हैं",
    rateResolution: "इस समाधान को रेट करें",
    
    // Status and notifications
    reportSubmitted: "रिपोर्ट सफलतापूर्वक सबमिट की गई! ID:",
    syncComplete: "सिंक पूर्ण - रिपोर्ट अपलोड की गई",
    tamperDetected: "⚠️ छेड़छाड़ का पता चला",
    highPriority: "🔴 उच्च प्राथमिकता",
    
    // Issue types
    pothole: "गड्ढा",
    brokenRoad: "टूटी सड़क",
    garbagePile: "कचरे का ढेर",
    drainageIssue: "नाली की समस्या",
    waterLogging: "जल भराव",
    brokenStreetlight: "टूटी स्ट्रीट लाइट",
    other: "अन्य"
  },

  english: {
    // Core UI strings
    report: "Report",
    submit: "Submit",
    savedOffline: "Saved locally — will sync when online",
    demoLabel: "Hardcoded demo",
    upvote: "Upvote",
    comment: "Comment",
    map: "Map", 
    profile: "Profile",
    reportAgain: "Report Again",
    statusPending: "Status: Pending",
    statusInProgress: "Status: Submitted", 
    statusResolved: "Status: Resolved",
    
    // Additional strings
    home: "Home",
    requestLocation: "Request Location Permission",
    useThisLocation: "Use this location",
    selectDistrict: "Select District",
    allowLocation: "Allow location access to detect your municipal area automatically",
    detectingLocation: "Detecting your location...",
    locationDetected: "Location detected:",
    manualSelection: "Or select manually:",
    selectLanguage: "Select Language",
    continue: "Continue",
    
    // Report screen
    capturePhoto: "Capture Photo",
    issueType: "Issue Type",
    severity: "Severity",
    description: "Description",
    optional: "Optional",
    recordVoiceNote: "Record Voice Note",
    location: "Location",
    cancel: "Cancel",
    
    // Feed
    localFeed: "Local Social Feed",
    search: "Search by keyword or ward...",
    minutesAgo: "minutes ago",
    hoursAgo: "hours ago",
    daysAgo: "days ago",
    confidence: "confidence",
    comments: "comments",
    viewDetails: "View Details",
    addComment: "Add comment...",
    postComment: "Post",
    
    // Map
    allReports: "All",
    road: "Road",
    garbage: "Garbage", 
    water: "Water",
    streetlight: "Streetlight",
    unresolved: "Unresolved",
    
    // Profile
    myReports: "My Reports",
    settings: "Settings",
    language: "Language",
    onlineMode: "Online Mode",
    offlineMode: "Offline Mode",
    slaCountdown: "SLA: 5 days remaining",
    rateResolution: "Rate this resolution",
    
    // Status and notifications
    reportSubmitted: "Report submitted successfully! ID:",
    syncComplete: "Sync complete - report uploaded",
    tamperDetected: "⚠️ Tamper detected",
    highPriority: "🔴 High Priority",
    
    // Issue types
    pothole: "Pothole",
    brokenRoad: "Broken Road",
    garbagePile: "Garbage Pile",
    drainageIssue: "Drainage Issue",
    waterLogging: "Water Logging",
    brokenStreetlight: "Broken Streetlight",
    other: "Other"
  },

  others: {
    report: "Report",
    submit: "Submit",
    savedOffline: "Saved locally — will sync when online",
    demoLabel: "Hardcoded demo",
    upvote: "Upvote",
    comment: "Comment",
    map: "Map", 
    profile: "Profile",
    reportAgain: "Report Again",
    statusPending: "Status: Pending",
    statusInProgress: "Status: Submitted", 
    statusResolved: "Status: Resolved",
    home: "Home",
    requestLocation: "Request Location Permission",
    useThisLocation: "Use this location",
    selectDistrict: "Select District",
    allowLocation: "Allow location access to detect your municipal area automatically",
    detectingLocation: "Detecting your location...",
    locationDetected: "Location detected:",
    manualSelection: "Or select manually:",
    selectLanguage: "Select Language",
    continue: "Continue",
    capturePhoto: "Capture Photo",
    issueType: "Issue Type",
    severity: "Severity",
    description: "Description",
    optional: "Optional",
    recordVoiceNote: "Record Voice Note",
    location: "Location",
    cancel: "Cancel",
    localFeed: "Local Social Feed",
    search: "Search by keyword or ward...",
    minutesAgo: "minutes ago",
    hoursAgo: "hours ago",
    daysAgo: "days ago",
    confidence: "confidence",
    comments: "comments",
    viewDetails: "View Details",
    addComment: "Add comment...",
    postComment: "Post",
    allReports: "All",
    road: "Road",
    garbage: "Garbage", 
    water: "Water",
    streetlight: "Streetlight",
    unresolved: "Unresolved",
    myReports: "My Reports",
    settings: "Settings",
    language: "Language",
    onlineMode: "Online Mode",
    offlineMode: "Offline Mode",
    slaCountdown: "SLA: 5 days remaining",
    rateResolution: "Rate this resolution",
    reportSubmitted: "Report submitted successfully! ID:",
    syncComplete: "Sync complete - report uploaded",
    tamperDetected: "⚠️ Tamper detected",
    highPriority: "🔴 High Priority",
    pothole: "Pothole",
    brokenRoad: "Broken Road",
    garbagePile: "Garbage Pile",
    drainageIssue: "Drainage Issue",
    waterLogging: "Water Logging",
    brokenStreetlight: "Broken Streetlight",
    other: "Other"
  }
};