export const DEFAULT_MAP_CENTER = [
  Number(import.meta.env.VITE_DEFAULT_MAP_LAT) || 17.385,
  Number(import.meta.env.VITE_DEFAULT_MAP_LNG) || 78.4867,
];

export const DEFAULT_MAP_ZOOM = Number(import.meta.env.VITE_DEFAULT_MAP_ZOOM) || 12;

export const MAP_TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

export const MAP_ATTRIBUTION =
  import.meta.env.VITE_MAP_ATTRIBUTION || '&copy; OpenStreetMap contributors';

export const SERVICE_MODULES = [
  {
    key: 'ROAD',
    slug: 'roads',
    route: '/services/roads',
    title: {
      'en-IN': 'Road Infrastructure',
      'te-IN': 'రోడ్ల మౌలిక సదుపాయాలు',
      'hi-IN': 'सड़क अवसंरचना',
    },
    summary: {
      'en-IN': 'Report potholes, damaged roads, open manholes & view nearby road hazards.',
      'te-IN': 'రోడ్డు గుంతలు, దెబ్బతిన్న రోడ్లు, తెరిచిన మ్యాన్‌హోల్స్ నివేదించండి.',
      'hi-IN': 'गड्ढे, टूटी सड़कें, खुले मैनहोल की शिकायत करें और नज़दीकी रिपोर्ट देखें।',
    },
    issueTypes: [
      { value: 'ROAD_POTHOLE', label: 'Pothole' },
      { value: 'ROAD_DAMAGE', label: 'Damaged / Broken Road' },
      { value: 'OPEN_MANHOLE', label: 'Open / Unsafe Manhole' },
    ],
    accent: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    key: 'WATER',
    slug: 'water',
    route: '/services/water',
    title: {
      'en-IN': 'Water Services',
      'te-IN': 'నీటి సరఫరా సేవలు',
      'hi-IN': 'जल सेवाएं',
    },
    summary: {
      'en-IN': 'Verified supply schedules, leakage reports, water shortage & tanker assistance.',
      'te-IN': 'ధృవీకరించబడిన నీటి సరఫరా సమయాలు, లీకేజీలు మరియు ట్యాంకర్ అభ్యర్థనలు.',
      'hi-IN': 'सत्यापित जल आपूर्ति समय, रिसाव रिपोर्ट और टैंकर सहायता अनुरोध।',
    },
    issueTypes: [
      { value: 'WATER_LEAKAGE', label: 'Water Pipe Leakage' },
      { value: 'WATER_SHORTAGE', label: 'Water Shortage / Low Pressure' },
      { value: 'TANKER_REQUEST', label: 'Water Tanker Assistance' },
    ],
    accent: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  {
    key: 'SANITATION',
    slug: 'sanitation',
    route: '/services/sanitation',
    title: {
      'en-IN': 'Sanitation',
      'te-IN': 'పారిశుద్ధ్యం',
      'hi-IN': 'स्वच्छता सेवाएं',
    },
    summary: {
      'en-IN': 'Report uncollected garbage, overflowing bins & dirty public spaces.',
      'te-IN': 'చెత్త సేకరణ లేకపోవడం, నిండిన చెత్త డబ్బాలు మరియు పరిసరాల అపరిశుభ్రత.',
      'hi-IN': 'कचरा न उठना, भरे कूड़ेदान और गंदे सार्वजनिक स्थानों की शिकायत।',
    },
    issueTypes: [
      { value: 'GARBAGE_COLLECTION', label: 'Uncollected Garbage' },
      { value: 'OVERFLOWING_BIN', label: 'Overflowing Garbage Bin' },
      { value: 'PUBLIC_CLEANLINESS', label: 'Dirty Public Space / Drain' },
    ],
    accent: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    key: 'STREETLIGHT',
    slug: 'streetlights',
    route: '/services/streetlights',
    title: {
      'en-IN': 'Streetlights',
      'te-IN': 'వీధి దీపాలు',
      'hi-IN': 'स्ट्रीटलाइट सेवा',
    },
    summary: {
      'en-IN': 'Report non-working streetlights & dark unsafe public zones.',
      'te-IN': 'పనిచేయని వీధి దీపాలు మరియు చీకటిగా ఉన్న ప్రాంతాలను నివేదించండి.',
      'hi-IN': 'खराब स्ट्रीटलाइट और अंधेरे असुरक्षित सार्वजनिक स्थानों की रिपोर्ट करें।',
    },
    issueTypes: [
      { value: 'STREETLIGHT_FAILURE', label: 'Non-working Streetlight' },
      { value: 'DARK_AREA', label: 'Dark Public Area / Safety Risk' },
    ],
    accent: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  {
    key: 'TRANSPORT',
    slug: 'transport',
    route: '/services/transport',
    title: {
      'en-IN': 'Public Transport',
      'te-IN': 'ప్రజా రవాణా',
      'hi-IN': 'सार्वजनिक परिवहन',
    },
    summary: {
      'en-IN': 'Voice & text bus route search, stops, directions & verified schedules.',
      'te-IN': 'బస్సు రూట్లు, స్టాప్‌లు, మార్గాలు మరియు ధృవీకరించబడిన సమయాలు తెలుసుకోండి.',
      'hi-IN': 'बोलकर या लिखकर बस रूट, स्टॉप, दिशा-निर्देश और सत्यापित समय खोजें।',
    },
    issueTypes: [{ value: 'TRANSPORT_ISSUE', label: 'Bus Stop / Shelter Issue' }],
    accent: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    key: 'FACILITY',
    slug: 'facilities',
    route: '/services/facilities',
    title: {
      'en-IN': 'Public Facilities',
      'te-IN': 'ప్రజా సౌకర్యాలు',
      'hi-IN': 'सार्वजनिक सुविधाएं',
    },
    summary: {
      'en-IN': 'Locate public toilets, parks & water kiosks, or report damaged facilities.',
      'te-IN': 'పబ్లిక్ టాయిలెట్లు, పార్కులు గుర్తించండి లేదా పాడైన సౌకర్యాలను నివేదించండి.',
      'hi-IN': 'सार्वजनिक शौचालय, पार्क और पेयजल बूथ खोजें या क्षति की रिपोर्ट करें।',
    },
    issueTypes: [{ value: 'FACILITY_DAMAGE', label: 'Damaged / Unhygienic Facility' }],
    accent: 'bg-purple-50 text-purple-800 border-purple-200',
  },
];

export const STATUS_COLORS = {
  Submitted: 'bg-slate-100 text-slate-800 border-slate-300',
  'Under Review': 'bg-blue-50 text-blue-800 border-blue-300',
  Assigned: 'bg-indigo-50 text-indigo-800 border-indigo-300',
  'In Progress': 'bg-amber-50 text-amber-800 border-amber-300',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  Closed: 'bg-teal-50 text-teal-900 border-teal-300',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-300',
  Duplicate: 'bg-orange-50 text-orange-800 border-orange-300',
  Reopened: 'bg-purple-50 text-purple-800 border-purple-300',
};

export const VALID_STATUS_TRANSITIONS = {
  Submitted: ['Under Review', 'Assigned', 'Rejected', 'Duplicate'],
  'Under Review': ['Assigned', 'In Progress', 'Rejected', 'Duplicate'],
  Assigned: ['In Progress', 'Under Review', 'Resolved', 'Rejected', 'Duplicate'],
  'In Progress': ['Resolved', 'Assigned', 'Under Review', 'Rejected'],
  Resolved: ['Closed', 'Reopened'],
  Closed: ['Reopened'],
  Rejected: ['Reopened'],
  Duplicate: ['Under Review'],
  Reopened: ['Under Review', 'Assigned', 'In Progress', 'Rejected'],
};

export const ALL_STATUSES = Object.keys(STATUS_COLORS);

export const INTENT_TO_ISSUE_MAP = {
  ROAD_POTHOLE: { category: 'ROAD', issueType: 'ROAD_POTHOLE' },
  ROAD_DAMAGE: { category: 'ROAD', issueType: 'ROAD_DAMAGE' },
  OPEN_MANHOLE: { category: 'ROAD', issueType: 'OPEN_MANHOLE' },
  WATER_LEAKAGE: { category: 'WATER', issueType: 'WATER_LEAKAGE' },
  WATER_SHORTAGE: { category: 'WATER', issueType: 'WATER_SHORTAGE' },
  TANKER_REQUEST: { category: 'WATER', issueType: 'TANKER_REQUEST' },
  GARBAGE_COLLECTION: { category: 'SANITATION', issueType: 'GARBAGE_COLLECTION' },
  OVERFLOWING_BIN: { category: 'SANITATION', issueType: 'OVERFLOWING_BIN' },
  PUBLIC_CLEANLINESS: { category: 'SANITATION', issueType: 'PUBLIC_CLEANLINESS' },
  STREETLIGHT_FAILURE: { category: 'STREETLIGHT', issueType: 'STREETLIGHT_FAILURE' },
  DARK_AREA: { category: 'STREETLIGHT', issueType: 'DARK_AREA' },
  FACILITY_DAMAGE: { category: 'FACILITY', issueType: 'FACILITY_DAMAGE' },
};
