import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import {
  ALLOWED_AI_INTENTS,
  aiIntentOutputSchema,
} from '../../validators/voiceValidator.js';

export const INTENT_TO_CATEGORY = {
  ROAD_POTHOLE: 'ROAD',
  ROAD_DAMAGE: 'ROAD',
  OPEN_MANHOLE: 'ROAD',
  WATER_LEAKAGE: 'WATER',
  WATER_SHORTAGE: 'WATER',
  WATER_SCHEDULE: 'WATER',
  TANKER_REQUEST: 'WATER',
  GARBAGE_COLLECTION: 'SANITATION',
  OVERFLOWING_BIN: 'SANITATION',
  PUBLIC_CLEANLINESS: 'SANITATION',
  STREETLIGHT_FAILURE: 'STREETLIGHT',
  DARK_AREA: 'STREETLIGHT',
  BUS_ROUTE_SEARCH: 'TRANSPORT',
  BUS_STOP_SEARCH: 'TRANSPORT',
  PUBLIC_FACILITY_SEARCH: 'FACILITY',
  FACILITY_DAMAGE: 'FACILITY',
  TRACK_COMPLAINT: 'TRACKING',
  GENERAL_HELP: 'HELP',
  UNKNOWN: 'UNKNOWN',
};

export const COMPLAINT_INTENTS = new Set([
  'ROAD_POTHOLE',
  'ROAD_DAMAGE',
  'OPEN_MANHOLE',
  'WATER_LEAKAGE',
  'WATER_SHORTAGE',
  'TANKER_REQUEST',
  'GARBAGE_COLLECTION',
  'OVERFLOWING_BIN',
  'PUBLIC_CLEANLINESS',
  'STREETLIGHT_FAILURE',
  'DARK_AREA',
  'FACILITY_DAMAGE',
]);

const RESPONSE_TEMPLATES = {
  'en-IN': {
    lowConfidence: 'I could not hear that clearly. Could you please repeat or edit the text below?',
    askLocation: (label) =>
      `I understood this is about ${label}. Please share or select the location on the map so we can review your summary.`,
    readyConfirm: (label, loc) =>
      `I have prepared a ${label} report near ${loc}. Please check the summary and confirm before I submit it.`,
    trackAskId: 'Please share your complaint ID, such as CV-2026-00001, so I can check its status.',
    trackFoundId: (id) => `Checking the latest status for complaint ${id}.`,
    waterSchedule: (area) =>
      area
        ? `Looking up verified water supply schedules for ${area}.`
        : 'Which ward or area would you like to check the water supply schedule for?',
    busSearch: 'Searching verified bus routes and stops for your trip.',
    busAskDetails: 'Please tell me your starting stop, destination, or bus route number.',
    facilitySearch: 'Searching verified public facilities nearby.',
    help: 'You can speak in Telugu, Hindi, or English to report potholes, water leaks, garbage, streetlights, find buses or public toilets, or track a complaint.',
    unknown: 'I did not catch which civic service you need. Please describe the issue or pick a service card.',
  },
  'te-IN': {
    lowConfidence: 'మీరు చెప్పినది స్పష్టంగా వినిపించలేదు. దయచేసి మళ్లీ చెప్పండి లేదా టైప్ చేయండి.',
    askLocation: (label) =>
      `${label} గురించి మీ సమస్య అర్థమైంది. దయచేసి మ్యాప్‌లో లేదా టెక్స్ట్ ద్వారా స్థానాన్ని తెలియజేయండి.`,
    readyConfirm: (label, loc) =>
      `${loc} వద్ద ${label} ఫిర్యాదు సిద్ధంగా ఉంది. దయచేసి వివరాలను పరిశీలించి నిర్ధారించండి.`,
    trackAskId: 'మీ ఫిర్యాదు స్థితిని తెలుసుకోవడానికి దయచేసి CV-2026-00001 వంటి ఫిర్యాదు ఐడిని చెప్పండి.',
    trackFoundId: (id) => `ఫిర్యాదు ${id} తాజా స్థితిని తనిఖీ చేస్తున్నాను.`,
    waterSchedule: (area) =>
      area
        ? `${area} ప్రాంతం నీటి సరఫరా షెడ్యూల్‌ను పరిశీలిస్తున్నాను.`
        : 'ఏ ప్రాంతం లేదా వార్డు నీటి సరఫరా సమయం కావాలో చెప్పండి.',
    busSearch: 'ధృవీకరించబడిన బస్సు రూట్లు మరియు స్టాప్‌లను వెతుకుతున్నాను.',
    busAskDetails: 'దయచేసి మీరు ఎక్కడి నుండి ఎక్కడికి వెళ్లాలనుకుంటున్నారో లేదా బస్సు నంబర్ చెప్పండి.',
    facilitySearch: 'దగ్గరలోని పబ్లిక్ టాయిలెట్లు, పార్కులు మరియు సౌకర్యాలను వెతుకుతున్నాను.',
    help: 'మీరు గుంతలు, నీటి లీకేజీ, చెత్త, వీధి దీపాలు, బస్సు వివరాలు, పబ్లిక్ సౌకర్యాలు లేదా ఫిర్యాదు ట్రాకింగ్ కోసం తెలుగులో మాట్లాడవచ్చు.',
    unknown: 'మీరు ఏ పౌర సేవ గురించి అడుగుతున్నారో స్పష్టంగా తెలియలేదు. దయచేసి మరోసారి చెప్పండి.',
  },
  'hi-IN': {
    lowConfidence: 'आपकी बात स्पष्ट नहीं सुनाई दी। कृपया दोबारा बोलें या नीचे लिखकर सुधारें।',
    askLocation: (label) =>
      `मुझे ${label} की समस्या समझ आ गई है। कृपया मानचित्र पर स्थान चुनें या पता बताएं।`,
    readyConfirm: (label, loc) =>
      `${loc} के लिए ${label} शिकायत का सारांश तैयार है। कृपया इसे जांचकर सबमिट करने की पुष्टि करें।`,
    trackAskId: 'अपनी शिकायत की स्थिति जानने के लिए कृपया CV-2026-00001 जैसा शिकायत आईडी बताएं।',
    trackFoundId: (id) => `शिकायत ${id} की ताज़ा स्थिति देखी जा रही है।`,
    waterSchedule: (area) =>
      area
        ? `${area} क्षेत्र के सत्यापित जल आपूर्ति समय की जानकारी खोजी जा रही है।`
        : 'कृपया बताएं कि आपको किस क्षेत्र या वार्ड का पानी आपूर्ति समय जानना है।',
    busSearch: 'सत्यापित बस रूट और स्टॉप खोजे जा रहे हैं।',
    busAskDetails: 'कृपया अपनी शुरुआती जगह, गंतव्य, या बस रूट नंबर बताएं।',
    facilitySearch: 'नज़दीकी सत्यापित सार्वजनिक सुविधाएं खोजी जा रही हैं।',
    help: 'आप गड्ढे, पानी रिसाव, कचरा, स्ट्रीटलाइट, बस रूट, सार्वजनिक शौचालय या शिकायत की स्थिति जानने के लिए हिंदी, तेलुगु या अंग्रेजी में बोल सकते हैं।',
    unknown: 'मुझे यह स्पष्ट नहीं हुआ कि आपको कौन-सी नागरिक सेवा चाहिए। कृपया समस्या दोबारा बताएं।',
  },
};

const INTENT_LABELS = {
  ROAD_POTHOLE: { 'en-IN': 'pothole', 'te-IN': 'రోడ్డు గుంత', 'hi-IN': 'सड़क का गड्ढा' },
  ROAD_DAMAGE: { 'en-IN': 'road damage', 'te-IN': 'రోడ్డు మరమ్మతు', 'hi-IN': 'सड़क क्षति' },
  OPEN_MANHOLE: { 'en-IN': 'open manhole', 'te-IN': 'తెరిచిన మ్యాన్‌హోల్', 'hi-IN': 'खुला मैनहोल' },
  WATER_LEAKAGE: { 'en-IN': 'water leakage', 'te-IN': 'నీటి లీకేజీ', 'hi-IN': 'पानी का रिसाव' },
  WATER_SHORTAGE: { 'en-IN': 'water shortage', 'te-IN': 'నీటి కొరత', 'hi-IN': 'पानी की कमी' },
  TANKER_REQUEST: { 'en-IN': 'water tanker request', 'te-IN': 'వాటర్ ట్యాంకర్ అభ్యర్థన', 'hi-IN': 'पानी टैंकर अनुरोध' },
  GARBAGE_COLLECTION: { 'en-IN': 'garbage collection', 'te-IN': 'చెత్త సేకరణ', 'hi-IN': 'कचरा संग्रहण' },
  OVERFLOWING_BIN: { 'en-IN': 'overflowing bin', 'te-IN': 'నిండిపోయిన చెత్త డబ్బా', 'hi-IN': 'भरा हुआ कूड़ेदान' },
  PUBLIC_CLEANLINESS: { 'en-IN': 'public cleanliness', 'te-IN': 'పరిసరాల పరిశుభ్రత', 'hi-IN': 'सार्वजनिक स्वच्छता' },
  STREETLIGHT_FAILURE: { 'en-IN': 'broken streetlight', 'te-IN': 'వీధి దీపం పనిచేయకపోవడం', 'hi-IN': 'खराब स्ट्रीटलाइट' },
  DARK_AREA: { 'en-IN': 'dark public area', 'te-IN': 'చీకటి ప్రాంతం', 'hi-IN': 'अंधेरा क्षेत्र' },
  FACILITY_DAMAGE: { 'en-IN': 'damaged public facility', 'te-IN': 'దెబ్బతిన్న ప్రజా సౌకర్యం', 'hi-IN': 'क्षतिग्रस्त सार्वजनिक सुविधा' },
};

export function getAiProviderStatus() {
  return {
    geminiConfigured: Boolean(env.geminiApiKey),
    provider: env.geminiApiKey ? 'gemini' : 'rule-fallback',
    model: env.geminiApiKey ? env.geminiModel : null,
  };
}

function extractComplaintId(text) {
  const match = text.toUpperCase().match(/CV[-\s]?(\d{4})[-\s]?(\d{4,6})/);
  if (!match) return null;
  return `CV-${match[1]}-${match[2].padStart(5, '0')}`;
}

function extractLocationHeuristic(text) {
  const patterns = [
    /\b(?:near|at|in|on|beside|opposite|behind|towards)\s+([\p{L}\p{M}\p{N}\s,.-]{3,60})/iu,
    /([\p{L}\p{M}\p{N}\s,.-]{3,50}?)(?:\s+(?:వద్ద|దగ్గర)|లో)(?=\s|$|[.,!?])/iu,
    /([\p{L}\p{M}\p{N}\s,.-]{3,50}?)\s+(?:के पास|में|पर)(?=\s|$|[.,!?])/iu,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1]) {
      return m[1].trim().replace(/[.,!?]+$/, '');
    }
  }
  return null;
}

function extractRouteEndpoints(text) {
  const m = text.match(/from\s+([\p{L}\p{M}\p{N}\s.-]{2,40})\s+to\s+([\p{L}\p{M}\p{N}\s.-]{2,40})/iu);
  if (m) {
    return {
      origin: m[1].trim(),
      destination: m[2].trim().replace(/[.,!?]+$/, ''),
    };
  }
  const hiMatch = text.match(/([^\s,]+)\s+से\s+([^\s,]+)\s+(?:तक|जाने)/iu);
  if (hiMatch) {
    return { origin: hiMatch[1].trim(), destination: hiMatch[2].trim() };
  }
  const teMatch = text.match(/([^\s,]+)\s+నుండి\s+([^\s,]+)/iu);
  if (teMatch) {
    return { origin: teMatch[1].trim(), destination: teMatch[2].trim() };
  }
  return { origin: null, destination: null };
}

function classifyWithRules({ transcript, language, conversationContext }) {
  const lower = transcript.toLowerCase();
  const t = RESPONSE_TEMPLATES[language] || RESPONSE_TEMPLATES['en-IN'];
  const complaintId = extractComplaintId(transcript);
  const { origin, destination } = extractRouteEndpoints(transcript);
  let locationText =
    extractLocationHeuristic(transcript) ||
    conversationContext?.collectedEntities?.locationText ||
    null;

  let intent = 'UNKNOWN';
  let confidence = 0.78;
  let facilityType = null;
  let wardOrArea = conversationContext?.collectedEntities?.wardOrArea || null;

  if (
    complaintId ||
    /(track|status|check complaint|complaint id|స్థితి|ట్రాక్|ఫిర్యాదు.*ఏమైంది|स्थिति|स्टेटस|शिकायत.*हाल)/i.test(
      transcript
    )
  ) {
    intent = 'TRACK_COMPLAINT';
    confidence = complaintId ? 0.92 : 0.78;
  } else if (/(manhole|మ్యాన్‌హోల్|मैनहोल)/i.test(lower)) {
    intent = 'OPEN_MANHOLE';
    confidence = 0.9;
  } else if (/(pothole|potholes|guntha|గుంత|గుంతలు|gadda|गड्ढा|गड्ढे)/i.test(lower)) {
    intent = 'ROAD_POTHOLE';
    confidence = 0.89;
  } else if (/(broken road|damaged road|road damage|bad road|road.*flood|road.*crack|footpath|రోడ్డు|सड़क|गली)/i.test(lower)) {
    intent = 'ROAD_DAMAGE';
    confidence = 0.84;
  } else if (/(tanker|ట్యాంకర్|टैंकर)/i.test(lower)) {
    intent = 'TANKER_REQUEST';
    confidence = 0.88;
  } else if (/(water schedule|supply time|water timing|నీటి సమయం|నీళ్లు ఎప్పుడు|पानी कब|पानी का समय|जलापूर्ति)/i.test(lower)) {
    intent = 'WATER_SCHEDULE';
    confidence = 0.86;
    if (!wardOrArea && locationText) wardOrArea = locationText;
  } else if (/(water leak|pipe leak|leaking|burst pipe|లీకేజీ|పైపు పగిలి|నీరు వృధా|पानी बह|लीकेज|पाइप फूट)/i.test(lower)) {
    intent = 'WATER_LEAKAGE';
    confidence = 0.88;
  } else if (/(no water|water shortage|dirty water|water problem|water issue|నీళ్లు|నీరు|నీటి కొరత|पानी|जल)/i.test(lower)) {
    intent = 'WATER_SHORTAGE';
    confidence = 0.84;
  } else if (/(overflowing bin|dustbin|garbage bin|డబ్బా నిండి|कूड़ेदान|डस्टबिन)/i.test(lower)) {
    intent = 'OVERFLOWING_BIN';
    confidence = 0.86;
  } else if (/(garbage|trash|waste|rubbish|litter|chetha|చెత్త|kachra|कचरा|कूड़ा)/i.test(lower)) {
    intent = 'GARBAGE_COLLECTION';
    confidence = 0.87;
  } else if (/(dirty|unclean|smell|sewage|drain|sanitation|శుభ్రత|మురుగు|गंदगी|नाली|सफाई)/i.test(lower)) {
    intent = 'PUBLIC_CLEANLINESS';
    confidence = 0.82;
  } else if (/(streetlight|street light|lamp|pole light|దీపం|వీధి దీపం|లైట్|स्ट्रीटलाइट|बत्ती|लैंप)/i.test(lower)) {
    intent = 'STREETLIGHT_FAILURE';
    confidence = 0.88;
  } else if (/(dark area|no light|dark street|చీకటి|अंधेरा)/i.test(lower)) {
    intent = 'DARK_AREA';
    confidence = 0.82;
  } else if (
    /(toilet|washroom|restroom|park|clinic|facility|water kiosk|టాయిలెట్|మరుగుదొడ్డి|పార్క్|शौचालय|पार्क)/i.test(lower)
  ) {
    if (/(broken|dirty|damaged|not working|issue|problem|smell|closed|పాడై|బలహీన|దెబ్బ|खराब|टूटा|गंदा)/i.test(lower)) {
      intent = 'FACILITY_DAMAGE';
      confidence = 0.84;
    } else {
      intent = 'PUBLIC_FACILITY_SEARCH';
      confidence = 0.85;
    }
    if (/(toilet|washroom|restroom|టాయిలెట్|మరుగుదొడ్డి|शौचालय)/i.test(lower)) facilityType = 'PUBLIC_TOILET';
    else if (/(park|పార్క్|पार्क)/i.test(lower)) facilityType = 'PARK';
  } else if (/(bus stop|bus shelter|nearest stop|బస్ స్టాప్|बस स्टॉप)/i.test(lower)) {
    intent = 'BUS_STOP_SEARCH';
    confidence = 0.85;
  } else if (/(bus|route|transport|బస్సు|రూట్|बस|रूट)/i.test(lower)) {
    intent = 'BUS_ROUTE_SEARCH';
    confidence = 0.86;
  } else if (/(help|what can you do|సహాయం|मदद)/i.test(lower)) {
    intent = 'GENERAL_HELP';
    confidence = 0.9;
  } else if (conversationContext?.previousIntent && COMPLAINT_INTENTS.has(conversationContext.previousIntent)) {
    intent = conversationContext.previousIntent;
    if (!locationText && transcript.trim().length >= 3) {
      locationText = transcript.trim();
    }
    confidence = 0.8;
  } else {
    confidence = 0.35;
  }

  const category = INTENT_TO_CATEGORY[intent] || 'UNKNOWN';
  const requiresConfirmation = COMPLAINT_INTENTS.has(intent);
  const missingFields = [];
  let followUpQuestion = null;
  let spokenResponse = t.unknown;

  if (COMPLAINT_INTENTS.has(intent)) {
    const label = INTENT_LABELS[intent]?.[language] || intent.toLowerCase().replace(/_/g, ' ');
    if (!locationText) {
      missingFields.push('locationText');
      followUpQuestion = t.askLocation(label);
      spokenResponse = followUpQuestion;
    } else {
      spokenResponse = t.readyConfirm(label, locationText);
    }
  } else if (intent === 'TRACK_COMPLAINT') {
    if (!complaintId) {
      missingFields.push('complaintId');
      followUpQuestion = t.trackAskId;
      spokenResponse = t.trackAskId;
    } else {
      spokenResponse = t.trackFoundId(complaintId);
    }
  } else if (intent === 'WATER_SCHEDULE') {
    if (!wardOrArea) {
      missingFields.push('wardOrArea');
      followUpQuestion = t.waterSchedule(null);
      spokenResponse = followUpQuestion;
    } else {
      spokenResponse = t.waterSchedule(wardOrArea);
    }
  } else if (intent === 'BUS_ROUTE_SEARCH' || intent === 'BUS_STOP_SEARCH') {
    if (!origin && !destination && !locationText && !/\d+[a-z]?/i.test(transcript)) {
      missingFields.push('origin_or_route');
      followUpQuestion = t.busAskDetails;
      spokenResponse = t.busAskDetails;
    } else {
      spokenResponse = t.busSearch;
    }
  } else if (intent === 'PUBLIC_FACILITY_SEARCH') {
    spokenResponse = t.facilitySearch;
  } else if (intent === 'GENERAL_HELP') {
    spokenResponse = t.help;
  } else {
    missingFields.push('intent');
    followUpQuestion = t.unknown;
  }

  return aiIntentOutputSchema.parse({
    intent,
    category,
    description: transcript.trim(),
    extractedEntities: {
      locationText,
      complaintId,
      origin,
      destination,
      wardOrArea,
      facilityType,
    },
    missingFields,
    language,
    confidence,
    requiresConfirmation,
    followUpQuestion,
    spokenResponse,
  });
}

async function classifyWithGemini({ transcript, language, conversationContext }) {
  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });

  const systemInstruction = [
    'You are the CivicVoice AI triage assistant for public infrastructure & civic services in India.',
    `Target response language: ${language}. Use natural, polite, concise phrasing in that language (English for en-IN, Telugu script for te-IN, Devanagari Hindi for hi-IN).`,
    `Allowed intents ONLY: ${ALLOWED_AI_INTENTS.join(', ')}.`,
    'Map category strictly from intent: ROAD, WATER, SANITATION, STREETLIGHT, TRANSPORT, FACILITY, TRACKING, HELP, or UNKNOWN.',
    'STRICT RULES:',
    '1. Never invent coordinates, addresses, complaint IDs, water schedules, bus timings, or complaint statuses.',
    '2. Never claim a complaint has been submitted or received by any government agency.',
    '3. For any complaint intent (ROAD_*, OPEN_MANHOLE, WATER_LEAKAGE, WATER_SHORTAGE, TANKER_REQUEST, GARBAGE_COLLECTION, OVERFLOWING_BIN, PUBLIC_CLEANLINESS, STREETLIGHT_FAILURE, DARK_AREA, FACILITY_DAMAGE), set requiresConfirmation=true.',
    '4. If locationText is missing for a complaint, include "locationText" in missingFields and ask a short followUpQuestion.',
    '5. Return ONLY valid JSON matching the exact schema keys: intent, category, description, extractedEntities{locationText, complaintId, origin, destination, wardOrArea, facilityType}, missingFields, language, confidence, requiresConfirmation, followUpQuestion, spokenResponse.',
  ].join('\n');

  const promptPayload = JSON.stringify({
    transcript,
    language,
    previousContext: conversationContext || null,
  });

  const response = await ai.models.generateContent({
    model: env.geminiModel,
    contents: promptPayload,
    config: {
      systemInstruction,
      temperature: 0.1,
      responseMimeType: 'application/json',
    },
  });

  const rawText = response.text || '';
  const parsedJson = JSON.parse(rawText);
  const validated = aiIntentOutputSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error(`Gemini output failed schema validation: ${validated.error.message}`);
  }
  return validated.data;
}

export async function processVoiceIntent({ transcript, language = 'en-IN', speechConfidence = null, conversationContext = null }) {
  const t = RESPONSE_TEMPLATES[language] || RESPONSE_TEMPLATES['en-IN'];

  if (typeof speechConfidence === 'number' && speechConfidence < 0.55) {
    const lowConfPayload = aiIntentOutputSchema.parse({
      intent: 'UNKNOWN',
      category: 'UNKNOWN',
      description: transcript,
      extractedEntities: {
        locationText: null,
        complaintId: null,
        origin: null,
        destination: null,
        wardOrArea: null,
        facilityType: null,
      },
      missingFields: ['clear_transcript'],
      language,
      confidence: speechConfidence,
      requiresConfirmation: false,
      followUpQuestion: t.lowConfidence,
      spokenResponse: t.lowConfidence,
    });
    return {
      result: lowConfPayload,
      provider: 'confidence-gate',
      geminiConfigured: Boolean(env.geminiApiKey),
      lowConfidence: true,
    };
  }

  if (env.geminiApiKey) {
    try {
      const result = await classifyWithGemini({ transcript, language, conversationContext });
      return {
        result,
        provider: 'gemini',
        geminiConfigured: true,
        lowConfidence: result.confidence < 0.55,
      };
    } catch (err) {
      logger.warn('Gemini intent call failed, falling back to rule-based parser', {
        error: err.message,
      });
    }
  }

  const fallbackResult = classifyWithRules({ transcript, language, conversationContext });
  return {
    result: fallbackResult,
    provider: 'rule-fallback',
    geminiConfigured: Boolean(env.geminiApiKey),
    lowConfidence: fallbackResult.confidence < 0.55,
  };
}
