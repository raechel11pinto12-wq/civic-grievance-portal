import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000/api/complaints";
const CITIZENS_API = "http://127.0.0.1:8000/api/citizens";
const STATUS_OPTIONS = ["Submitted", "In Progress", "Resolved", "Reopened"];
const DEPARTMENT_OPTIONS = [
  "Auto (AI Decide)",
  "Electricity",
  "Water Supply",
  "Roads & Bridges",
  "Sanitation & Waste",
  "Public Safety & Streetlights",
  "Municipal General",
];
const ADMIN_PASSCODE = "GOV-ADMIN";
const DELAY_COOLDOWN_DAYS = 7;
const SPAM_WINDOW_MS = 60 * 1000;
const DUPLICATE_RADIUS_KM = 0.35;

const STORAGE_ACTIVE_CITIZEN = "loksetu_active_citizen";
const STORAGE_CITIZENS_DB = "loksetu_citizens_db";
const STORAGE_EVIDENCE_MAP = "loksetu_evidence_map";
const STORAGE_CREATED_AT_MAP = "loksetu_created_at_map";
const STORAGE_OFFENDER_TRACKER = "loksetu_offender_tracker";
const STORAGE_LANG = "loksetu_lang";
const STORAGE_HI_CACHE = "loksetu_hi_translation_cache";

const HI_UI_MAP = {
  "Translate this page to हिन्दी?": "क्या आप इस पृष्ठ का हिन्दी में अनुवाद चाहते हैं?",
  "Translate to हिन्दी": "हिन्दी में अनुवाद करें",
  "Show Original (English)": "मूल अंग्रेज़ी दिखाएँ",
  "English": "अंग्रेज़ी",
  "हिन्दी": "हिन्दी",
  "A bridge between citizens and public action—file issues clearly, route them straight to the right department, and track real progress.":
    "नागरिकों और जन-कार्रवाई के बीच एक सेतु—समस्या स्पष्ट रूप से दर्ज करें, सही विभाग तक पहुँचाएँ और वास्तविक प्रगति ट्रैक करें।",
  "Citizen Portal": "नागरिक पोर्टल",
  "Hotspot Map": "हॉटस्पॉट मानचित्र",
  "Govt / Admin Portal": "प्रशासन / अधिकारी पोर्टल",
  "File a Complaint": "शिकायत दर्ज करें",
  "Track & Feedback": "स्थिति और प्रतिक्रिया",
  "Step 1 of 2 • Mandatory Before Filing": "चरण 1 / 2 • शिकायत से पहले अनिवार्य",
  "Citizen Registration Required": "नागरिक पंजीकरण आवश्यक",
  "Register once to unlock the complaint form. Your profile stays saved unless you delete your account.":
    "शिकायत फ़ॉर्म खोलने के लिए एक बार पंजीकरण करें। आपका खाता तब तक सुरक्षित रहेगा जब तक आप इसे हटाते नहीं हैं।",
  "Register": "पंजीकरण करें",
  "Sign In": "साइन इन करें",
  "Sign In & Continue": "साइन इन करें और आगे बढ़ें",
  "Register & Unlock Form": "पंजीकरण करें और फ़ॉर्म खोलें",
  "Sign Out": "साइन आउट करें",
  "Delete Account": "खाता हटाएँ",
  "What happened and where?": "क्या हुआ और कहाँ हुआ?",
  "Speak Complaint": "बोलकर लिखें",
  "Stop Listening": "सुनना रोकें",
  "Freshen Text": "वाक्य सुधारें",
  "Frame Formally": "औपचारिक प्रारूप",
  "Advisor Tips (make it clearer for faster action):": "सुझाव (त्वरित कार्रवाई के लिए इसे अधिक स्पष्ट बनाएँ):",
  "Possible Duplicate Entry Detected:": "संभावित डुप्लिकेट शिकायत मिली:",
  "Allow Separate Submission": "अलग शिकायत के रूप में भेजें",
  "Confirmed: Submit Anyway": "पुष्टि की गई: फिर भी भेजें",
  "Department / Jurisdiction (Optional Override)": "विभाग / क्षेत्राधिकार (वैकल्पिक बदलाव)",
  "Leave on \"Auto (AI Decide)\" or select a department manually if you want to override AI routing.":
    "स्वतः निर्णय के लिए \"Auto (AI Decide)\" रहने दें या स्वयं विभाग चुनें।",
  "Issue Location (Manual or GPS)": "समस्या का स्थान (मैन्युअल या GPS)",
  "Fill My GPS": "मेरा GPS भरें",
  "Locating...": "स्थान खोजा जा रहा है...",
  "Hide Lat/Lng": "अक्षांश/देशांतर छुपाएँ",
  "Edit Lat/Lng": "अक्षांश/देशांतर बदलें",
  "Manual Address / Area / Landmark (where the issue actually is)":
    "पता / क्षेत्र / पहचान चिह्न (जहाँ समस्या वास्तव में है)",
  "Find Lat/Lng": "अक्षांश/देशांतर खोजें",
  "Latitude": "अक्षांश (Latitude)",
  "Longitude": "देशांतर (Longitude)",
  "Photo Evidence (Optional)": "फ़ोटो साक्ष्य (वैकल्पिक)",
  "Attach a photo of the issue if available": "उपलब्ध होने पर समस्या की फ़ोटो जोड़ें",
  "Upload Photo": "फ़ोटो अपलोड करें",
  "Change Photo": "फ़ोटो बदलें",
  "Remove": "हटाएँ",
  "Submit Complaint": "शिकायत भेजें",
  "Analyzing with AI...": "AI द्वारा विश्लेषण हो रहा है...",
  "Refresh Status": "स्थिति ताज़ा करें",
  "No matching complaints found.": "कोई मेल खाती शिकायत नहीं मिली।",
  "View Attached Photo": "संलग्न फ़ोटो देखें",
  "Issue Resolved": "समस्या हल हो गई",
  "Not Resolved (Reopen)": "हल नहीं हुई (पुनः खोलें)",
  "Flag Delay & Escalate": "देरी दर्ज करें और आगे बढ़ाएँ",
  "Copy RTI Draft": "RTI ड्राफ़्ट कॉपी करें",
  "RTI Draft Copied!": "RTI ड्राफ़्ट कॉपी हो गया!",
  "Refresh Map": "मानचित्र ताज़ा करें",
  "Top Hotspot Zones": "शीर्ष हॉटस्पॉट क्षेत्र",
  "Government / Official Sign-In": "सरकारी / अधिकारी लॉगिन",
  "Restricted to authorized department officials. Regular citizens do not have access to official status controls or hotspot maps.":
    "यह केवल अधिकृत अधिकारियों के लिए है। सामान्य नागरिकों को स्थिति बदलने या हॉटस्पॉट मानचित्र की अनुमति नहीं है।",
  "Unlock Official Portal": "अधिकारी पोर्टल खोलें",
  "Refresh List": "सूची ताज़ा करें",
  "Lock Official View": "अधिकारी दृश्य लॉक करें",
  "Mark Alerts Seen": "अलर्ट देखे गए चिह्नित करें",
  "View Full Photo": "पूरी फ़ोटो देखें",
  "Official Status:": "आधिकारिक स्थिति:",
  "Close": "बंद करें",
};

const translationCache = new Map();

function loadPersistentTranslationCache() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_HI_CACHE) || "{}");
    Object.entries(saved).forEach(([k, v]) => translationCache.set(k, v));
  } catch {
    // Ignore storage read errors
  }
}

function savePersistentTranslation(key, value) {
  translationCache.set(key, value);
  try {
    const current = JSON.parse(localStorage.getItem(STORAGE_HI_CACHE) || "{}");
    current[key] = value;
    const keys = Object.keys(current);
    if (keys.length > 200) {
      keys.slice(0, keys.length - 200).forEach((oldKey) => delete current[oldKey]);
    }
    localStorage.setItem(STORAGE_HI_CACHE, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

loadPersistentTranslationCache();

function tUi(text, lang) {
  if (lang !== "hi") return text;
  return HI_UI_MAP[text] || text;
}

function getSeverityClass(severity) {
  const level = (severity || "").toLowerCase();
  if (level === "low") return "badge badge-low";
  if (level === "medium") return "badge badge-medium";
  if (level === "high") return "badge badge-high";
  if (level === "critical") return "badge badge-critical";
  return "badge badge-medium";
}

function getSeverityColor(severity) {
  const level = (severity || "").toLowerCase();
  if (level === "critical") return "#dc2626";
  if (level === "high") return "#ea580c";
  if (level === "medium") return "#ca8a04";
  if (level === "low") return "#16a34a";
  return "#2563eb";
}

function getSeverityScore(severity) {
  const level = (severity || "").toLowerCase();
  if (level === "critical") return 4;
  if (level === "high") return 3;
  if (level === "medium") return 2;
  if (level === "low") return 1;
  return 2;
}

function getStatusClass(status) {
  const normalized = (status || "Submitted").toLowerCase();
  if (normalized === "resolved") return "status-pill status-resolved";
  if (normalized === "in progress") return "status-pill status-progress";
  if (normalized === "reopened") return "status-pill status-reopened";
  return "status-pill status-submitted";
}

function bumpSeverityOnEscalation(currentSeverity) {
  const level = (currentSeverity || "").toLowerCase();
  if (level === "critical") return "Critical";
  return "High";
}

function buildCitizenId(name, contact) {
  const hash = Math.abs(
    `${name}:${contact}`.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
  );
  return `CIT-${name.slice(0, 3).toUpperCase()}-${(hash % 9000) + 1000}`;
}

function loadOffenderTracker() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_OFFENDER_TRACKER) || "{}");
  } catch {
    return {};
  }
}

function saveOffenderTracker(tracker) {
  localStorage.setItem(STORAGE_OFFENDER_TRACKER, JSON.stringify(tracker));
}

function normalizeText(str) {
  return (str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getKeywords(str) {
  const stopWords = new Set([
    "the", "and", "for", "with", "that", "this", "from", "have", "has", "are",
    "was", "were", "near", "road", "street", "area", "issue", "problem", "is",
    "in", "on", "at", "to", "of", "a", "an", "my", "our", "there", "here",
  ]);
  return normalizeText(str)
    .split(" ")
    .filter((w) => w.length >= 3 && !stopWords.has(w));
}

function distanceKm(lat1, lon1, lat2, lon2) {
  const a = Number(lat1);
  const b = Number(lon1);
  const c = Number(lat2);
  const d = Number(lon2);
  if ([a, b, c, d].some((n) => Number.isNaN(n))) return Infinity;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(c - a);
  const dLon = toRad(d - b);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a)) * Math.cos(toRad(c)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function buildHotspotClusters(complaints) {
  const valid = (Array.isArray(complaints) ? complaints : []).filter(
    (c) => !Number.isNaN(Number(c.latitude)) && !Number.isNaN(Number(c.longitude))
  );

  if (valid.length === 0) {
    return [];
  }

  const buckets = new Map();
  valid.forEach((c) => {
    const lat = Number(c.latitude);
    const lng = Number(c.longitude);
    const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        latSum: 0,
        lngSum: 0,
        items: [],
        maxSeverityScore: 0,
        topSeverity: "Low",
        unresolvedCount: 0,
        label: c.manual_location || `${lat.toFixed(3)}, ${lng.toFixed(3)}`,
      });
    }
    const bucket = buckets.get(key);
    bucket.latSum += lat;
    bucket.lngSum += lng;
    bucket.items.push(c);
    const score = getSeverityScore(c.severity);
    if (score >= bucket.maxSeverityScore) {
      bucket.maxSeverityScore = score;
      bucket.topSeverity = c.severity || "Medium";
    }
    if ((c.status || "Submitted").toLowerCase() !== "resolved") {
      bucket.unresolvedCount += 1;
    }
    if (c.manual_location && bucket.label.includes(",")) {
      bucket.label = c.manual_location;
    }
  });

  return Array.from(buckets.values())
    .map((b) => ({
      ...b,
      lat: b.latSum / b.items.length,
      lng: b.lngSum / b.items.length,
      count: b.items.length,
    }))
    .sort((a, b) => b.count - a.count || b.maxSeverityScore - a.maxSeverityScore);
}

function findLikelyDuplicates(description, manualLocation, lat, lng, selectedDept, complaints) {
  const newNorm = normalizeText(description);
  const newWords = new Set(getKeywords(description));
  const newLocNorm = normalizeText(manualLocation);

  if (!newNorm && !newLocNorm) return [];

  return (Array.isArray(complaints) ? complaints : [])
    .map((c) => {
      const existingText = `${c.formal_summary || ""} ${c.description || ""}`;
      const existingNorm = normalizeText(existingText);
      const existingWords = new Set(getKeywords(existingText));
      const existingLocNorm = normalizeText(c.manual_location || "");

      let overlapCount = 0;
      newWords.forEach((w) => {
        if (existingWords.has(w)) overlapCount += 1;
      });

      const exactOrNearPhrase =
        (newNorm.length >= 15 && existingNorm.includes(newNorm.slice(0, 25))) ||
        (existingNorm.length >= 15 && newNorm.includes(existingNorm.slice(0, 25)));

      const sameManualLoc =
        Boolean(newLocNorm) &&
        Boolean(existingLocNorm) &&
        (existingLocNorm.includes(newLocNorm) || newLocNorm.includes(existingLocNorm));

      const km = distanceKm(lat, lng, c.latitude, c.longitude);
      const nearbyCoords = km <= DUPLICATE_RADIUS_KM;

      const sameDept =
        selectedDept &&
        selectedDept !== "Auto (AI Decide)" &&
        c.department &&
        c.department.toLowerCase() === selectedDept.toLowerCase();

      const textMatch = exactOrNearPhrase || overlapCount >= 2;
      const locationMatch = sameManualLoc || nearbyCoords;

      if ((textMatch && locationMatch) || (exactOrNearPhrase && sameDept)) {
        return {
          complaint: c,
          reason: sameManualLoc
            ? `Matching location "${c.manual_location}" & similar issue`
            : nearbyCoords
            ? `Within ${km.toFixed(2)} km & similar issue`
            : "Very similar complaint summary & department",
        };
      }
      return null;
    })
    .filter(Boolean)
    .slice(0, 3);
}

function evaluateSpamAndOffender(citizenId, description, complaints, tracker) {
  const clean = (description || "").trim();
  const norm = normalizeText(clean);
  const reasons = [];

  const record = tracker[citizenId] || {
    strikes: 0,
    lastSubmittedAt: 0,
    recentTexts: [],
    cooldownUntil: 0,
  };

  const now = Date.now();
  if (record.cooldownUntil && now < record.cooldownUntil) {
    const secsLeft = Math.ceil((record.cooldownUntil - now) / 1000);
    return {
      blocked: true,
      reasons: [
        `Repeat-offender cooldown active (${secsLeft}s remaining) due to prior spam/low-effort flags.`,
      ],
      strikes: record.strikes,
    };
  }

  const hasRepeatedCharRun = /(.)\1{4,}/i.test(clean);
  const words = norm.split(" ").filter(Boolean);
  const uniqueWords = new Set(words);
  const lowVariety =
    words.length >= 4 && uniqueWords.size <= Math.max(1, Math.floor(words.length * 0.35));
  const noVowelsGibberish =
    norm.replace(/\s+/g, "").length >= 6 &&
    !/[aeiou]/i.test(norm) &&
    !/\d/.test(norm);

  if (clean.length < 10 || hasRepeatedCharRun || lowVariety || noVowelsGibberish) {
    reasons.push("Low-effort or gibberish text detected");
  }

  if (record.lastSubmittedAt && now - record.lastSubmittedAt < SPAM_WINDOW_MS) {
    reasons.push("Submitted too soon after a previous complaint (< 60s)");
  }

  const repeatedByUser = (record.recentTexts || []).includes(norm);
  const repeatedInList =
    norm.length >= 10 &&
    (Array.isArray(complaints) ? complaints : []).some(
      (c) => normalizeText(c.formal_summary || c.description || "") === norm
    );

  if (repeatedByUser || repeatedInList) {
    reasons.push("Duplicate/identical complaint text detected");
  }

  return {
    blocked: reasons.length > 0,
    reasons,
    strikes: record.strikes,
  };
}

function loadCreatedAtMap() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_CREATED_AT_MAP) || "{}");
  } catch {
    return {};
  }
}

function saveCreatedAtForKey(key, isoDate) {
  if (!key || !isoDate) return;
  const map = loadCreatedAtMap();
  if (!map[key]) {
    map[key] = isoDate;
    localStorage.setItem(STORAGE_CREATED_AT_MAP, JSON.stringify(map));
  }
}

function getComplaintTimestamp(complaint, createdAtMap = {}) {
  const direct =
    complaint.created_at ||
    complaint.createdAt ||
    complaint.timestamp ||
    complaint.submitted_at;
  if (direct) return direct;

  if (complaint.tracking_id && createdAtMap[complaint.tracking_id]) {
    return createdAtMap[complaint.tracking_id];
  }
  if (complaint.id != null && createdAtMap[String(complaint.id)]) {
    return createdAtMap[String(complaint.id)];
  }
  return null;
}

function getDaysElapsedLabel(complaint, createdAtMap = {}) {
  const rawDate = getComplaintTimestamp(complaint, createdAtMap);
  if (!rawDate) return "Just filed (< 1 day)";

  const createdMs = new Date(rawDate).getTime();
  if (Number.isNaN(createdMs)) return "Just filed (< 1 day)";

  const diffMs = Math.max(0, Date.now() - createdMs);
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (days === 0) return "< 1 day ago (Today)";
  if (days === 1) return "1 day ago";
  return `${days} days ago`;
}

function getDelayEligibility(complaint, createdAtMap = {}) {
  const rawDate = getComplaintTimestamp(complaint, createdAtMap);
  if (!rawDate) {
    return { canFlagDelay: false, daysRemaining: DELAY_COOLDOWN_DAYS };
  }

  const createdMs = new Date(rawDate).getTime();
  if (Number.isNaN(createdMs)) {
    return { canFlagDelay: false, daysRemaining: DELAY_COOLDOWN_DAYS };
  }

  const cooldownMs = DELAY_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  const elapsedMs = Date.now() - createdMs;
  if (elapsedMs >= cooldownMs) {
    return { canFlagDelay: true, daysRemaining: 0 };
  }

  const daysRemaining = Math.max(
    1,
    Math.ceil((cooldownMs - elapsedMs) / (24 * 60 * 60 * 1000))
  );
  return { canFlagDelay: false, daysRemaining };
}

function loadEvidenceMap() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_EVIDENCE_MAP) || "{}");
  } catch {
    return {};
  }
}

function saveEvidenceForTracking(trackingId, name, preview) {
  if (!trackingId || !preview) return;
  const map = loadEvidenceMap();
  map[trackingId] = {
    evidence_name: name || "evidence.jpg",
    evidence_preview: preview,
  };
  localStorage.setItem(STORAGE_EVIDENCE_MAP, JSON.stringify(map));
}

function analyzeDraft(text, hasEvidence, manualLocation, selectedDept) {
  const clean = text.trim();
  const tips = [];
  if (clean.length < 30) {
    tips.push("Add a bit more detail about what is broken or unsafe.");
  }
  const hasLocationCue =
    Boolean(manualLocation.trim()) ||
    /\b(near|opp|opposite|behind|beside|road|street|lane|marg|stop|station|gate|sector|ward|colony|chowk|nagar|bridge|school|hospital)\b/i.test(clean);
  if (!hasLocationCue) {
    tips.push("Mention a landmark/address or enter a manual location (the issue may not be at your current spot).");
  }
  const hasTimeCue = /\b(today|yesterday|day|days|week|weeks|month|months|since|hour|hours|morning|night)\b/i.test(clean);
  if (!hasTimeCue) {
    tips.push("Include how long the issue has been happening.");
  }
  if (!hasEvidence) {
    tips.push("Adding a photo helps officials verify faster.");
  }
  if (selectedDept === "Auto (AI Decide)") {
    tips.push("You can leave department on Auto or choose one manually if you already know it.");
  }
  return tips;
}

function freshenComplaintText(rawText, manualLocation) {
  let cleaned = (rawText || "")
    .replace(/\s+/g, " ")
    .replace(/\b(um+|uh+|ah+|er+|like|you know|basically|actually|sort of|kind of)\b/gi, " ")
    .replace(/\s+([,.!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";

  const clauses = cleaned
    .split(/(?<=[.!?])\s+|\s+(?=(?:there is|there are|it has been|since|near|opposite|beside|causing|blocking|leaking|broken)\b)/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const cap = part.charAt(0).toUpperCase() + part.slice(1);
      return /[.!?]$/.test(cap) ? cap : `${cap}.`;
    });

  let result = clauses.join(" ");
  if (manualLocation && manualLocation.trim() && !result.toLowerCase().includes(manualLocation.trim().toLowerCase())) {
    result = `${result} Reported near ${manualLocation.trim()}.`;
  }
  return result.trim();
}

function buildFormalDraft(rawText, manualLocation, lat, lng, selectedDept) {
  const freshened = freshenComplaintText(rawText, manualLocation);
  if (!freshened) return "";
  const locPart = manualLocation.trim()
    ? `Location: ${manualLocation.trim()} (GPS: ${lat}, ${lng}).`
    : `GPS coordinates: (${lat}, ${lng}).`;
  const deptPart =
    selectedDept && selectedDept !== "Auto (AI Decide)"
      ? ` Target Department: ${selectedDept}.`
      : "";
  return `Formal Civic Grievance: ${freshened} ${locPart}${deptPart} Requesting timely inspection and resolution.`;
}

async function translateDynamicToHindi(text) {
  const clean = (text || "").trim();
  if (!clean) return "";
  if (HI_UI_MAP[clean]) return HI_UI_MAP[clean];
  if (/[\u0900-\u097F]/.test(clean) && !/[a-zA-Z]{2,}/.test(clean)) {
    return clean;
  }

  const cacheKey = `dyn:en->hi:${clean}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    clean.slice(0, 450)
  )}&langpair=en|hi`;
  const res = await fetch(url);
  const data = await res.json();
  const translated = data?.responseData?.translatedText;
  if (!translated || /INVALID LANGUAGE PAIR/i.test(translated)) {
    return clean;
  }
  savePersistentTranslation(cacheKey, translated);
  return translated;
}

function buildRtiDraft(complaint) {
  return [
    `Subject: RTI / Escalation Follow-Up for Grievance ${complaint.tracking_id}`,
    `Department: ${complaint.department || "Concerned Municipal Authority"}`,
    `Current Status: ${complaint.status || "Submitted"} | Severity: ${complaint.severity || "Medium"}`,
    `Location: ${complaint.manual_location ? `${complaint.manual_location} ` : ""}(GPS: ${complaint.latitude}, ${complaint.longitude})`,
    `Issue Summary: ${complaint.formal_summary || ""}`,
    ``,
    `Request: Please provide (1) the current action taken report, (2) name/designation of the assigned officer, and (3) expected date of resolution for grievance ${complaint.tracking_id}.`,
  ].join("\n");
}

export default function App() {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem(STORAGE_LANG);
    return saved === "hi" ? "hi" : "en";
  });

  const [view, setView] = useState("citizen");
  const [citizenTab, setCitizenTab] = useState("file");

  // Admin / Govt official gate
  const [isAdminAuthed, setIsAdminAuthed] = useState(false);
  const [adminCodeInput, setAdminCodeInput] = useState("");
  const [adminAuthError, setAdminAuthError] = useState("");

  // Citizen account state
  const [authMode, setAuthMode] = useState("register");
  const [citizenName, setCitizenName] = useState("");
  const [citizenContact, setCitizenContact] = useState("");
  const [loginLookup, setLoginLookup] = useState("");
  const [citizensDb, setCitizensDb] = useState([]);
  const [registeredCitizen, setRegisteredCitizen] = useState(null);
  const [regMessage, setRegMessage] = useState("");

  // Complaint inputs
  const [description, setDescription] = useState("");
  const [selectedDept, setSelectedDept] = useState("Auto (AI Decide)");
  const [manualLocation, setManualLocation] = useState("");
  const [latitude, setLatitude] = useState(19.076);
  const [longitude, setLongitude] = useState(72.8777);
  const [showCoords, setShowCoords] = useState(true);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState(
    "Enter any address/landmark or coordinates manually—your current spot isn't required."
  );

  // Duplicate & Spam / Offender state
  const [duplicateMatches, setDuplicateMatches] = useState([]);
  const [allowDuplicateSubmit, setAllowDuplicateSubmit] = useState(false);
  const [offenderTracker, setOffenderTracker] = useState(() => loadOffenderTracker());

  // Hotspot Map state & Leaflet refs (Admin-only)
  const [hotspotDeptFilter, setHotspotDeptFilter] = useState("All");
  const [selectedClusterKey, setSelectedClusterKey] = useState(null);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);

  // Audio-to-Text
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const recognitionRef = useRef(null);

  // Optional Photo Evidence
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidencePreview, setEvidencePreview] = useState("");
  const [expandedPhoto, setExpandedPhoto] = useState(null);

  // Complaints & cached dynamic translations
  const [complaints, setComplaints] = useState([]);
  const [hiDynamicMap, setHiDynamicMap] = useState({});
  const [createdAtMap, setCreatedAtMap] = useState(() => loadCreatedAtMap());
  const [trackingSearch, setTrackingSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_LANG, lang);
  }, [lang]);

  useEffect(() => {
    if (lang !== "hi" || complaints.length === 0) return;
    let active = true;

    async function translateVisibleComplaints() {
      const updates = {};
      for (const c of complaints) {
        const text = c.formal_summary || "";
        if (!text || hiDynamicMap[text]) continue;
        const hi = await translateDynamicToHindi(text);
        if (hi && hi !== text) {
          updates[text] = hi;
        }
      }
      if (active && Object.keys(updates).length > 0) {
        setHiDynamicMap((prev) => ({ ...prev, ...updates }));
      }
    }

    translateVisibleComplaints();
    return () => {
      active = false;
    };
  }, [lang, complaints]);

  function getDisplayText(text) {
    if (lang !== "hi" || !text) return text;
    return HI_UI_MAP[text] || hiDynamicMap[text] || text;
  }

  useEffect(() => {
    let parsedDb = [];
    const savedDb = localStorage.getItem(STORAGE_CITIZENS_DB);
    if (savedDb) {
      try {
        const list = JSON.parse(savedDb);
        if (Array.isArray(list)) parsedDb = list;
      } catch {
        localStorage.removeItem(STORAGE_CITIZENS_DB);
      }
    }
    setCitizensDb(parsedDb);

    const savedActive = localStorage.getItem(STORAGE_ACTIVE_CITIZEN);
    if (savedActive) {
      try {
        const active = JSON.parse(savedActive);
        if (active) setRegisteredCitizen(active);
      } catch {
        localStorage.removeItem(STORAGE_ACTIVE_CITIZEN);
      }
    }
  }, []);

  function saveCitizensDb(nextDb) {
    setCitizensDb(nextDb);
    localStorage.setItem(STORAGE_CITIZENS_DB, JSON.stringify(nextDb));
  }

  async function fetchComplaints() {
    try {
      const res = await fetch(API_BASE);
      const data = await res.json();
      const evidenceMap = loadEvidenceMap();
      const existingDates = loadCreatedAtMap();
      const nowIso = new Date().toISOString();
      let datesChanged = false;

      const merged = (Array.isArray(data) ? data : []).map((c) => {
        const serverDate =
          c.created_at || c.createdAt || c.timestamp || c.submitted_at;
        if (serverDate) {
          if (c.tracking_id && !existingDates[c.tracking_id]) {
            existingDates[c.tracking_id] = serverDate;
            datesChanged = true;
          }
          if (c.id != null && !existingDates[String(c.id)]) {
            existingDates[String(c.id)] = serverDate;
            datesChanged = true;
          }
        } else {
          if (c.tracking_id && !existingDates[c.tracking_id]) {
            existingDates[c.tracking_id] = nowIso;
            datesChanged = true;
          }
          if (c.id != null && !existingDates[String(c.id)]) {
            existingDates[String(c.id)] = nowIso;
            datesChanged = true;
          }
        }

        const localEv = evidenceMap[c.tracking_id];
        if (!c.evidence_preview && localEv) {
          return {
            ...c,
            evidence_name: c.evidence_name || localEv.evidence_name,
            evidence_preview: localEv.evidence_preview,
          };
        }
        return c;
      });

      if (datesChanged) {
        localStorage.setItem(STORAGE_CREATED_AT_MAP, JSON.stringify(existingDates));
      }
      setCreatedAtMap({ ...existingDates });
      setComplaints(merged);
    } catch {
      setError("Could not reach backend at http://127.0.0.1:8000");
    }
  }

  useEffect(() => {
    fetchComplaints();
  }, []);

  useEffect(() => {
    setAllowDuplicateSubmit(false);
    if (!description.trim() && !manualLocation.trim()) {
      setDuplicateMatches([]);
      return;
    }
    const matches = findLikelyDuplicates(
      description,
      manualLocation,
      latitude,
      longitude,
      selectedDept,
      complaints
    );
    setDuplicateMatches(matches);
  }, [description, manualLocation, latitude, longitude, selectedDept, complaints]);

  const hotspotComplaints =
    hotspotDeptFilter === "All"
      ? complaints
      : complaints.filter((c) => c.department === hotspotDeptFilter);
  const hotspotClusters = buildHotspotClusters(hotspotComplaints);
  const selectedCluster =
    hotspotClusters.find((cl) => cl.key === selectedClusterKey) || hotspotClusters[0] || null;

  useEffect(() => {
    if (view !== "hotspots" || !isAdminAuthed) {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markersLayerRef.current = null;
      }
      return;
    }

    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView([19.076, 72.8777], 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);
      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    layer.clearLayers();

    const resizeTimer = setTimeout(() => map.invalidateSize(), 60);

    if (hotspotClusters.length > 0) {
      const bounds = [];
      hotspotClusters.forEach((cluster) => {
        const color = getSeverityColor(cluster.topSeverity);
        const radius = Math.min(28, 10 + cluster.count * 4);
        const marker = L.circleMarker([cluster.lat, cluster.lng], {
          radius,
          color,
          fillColor: color,
          fillOpacity: 0.35,
          weight: 2.5,
        });

        marker.bindPopup(
          `<strong>${cluster.label}</strong><br/>${cluster.count} complaint(s) • ${cluster.topSeverity}`
        );
        marker.on("click", () => setSelectedClusterKey(cluster.key));
        marker.addTo(layer);
        bounds.push([cluster.lat, cluster.lng]);
      });

      if (bounds.length === 1) {
        map.setView(bounds[0], 14);
      } else if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [30, 30] });
      }
    }

    return () => {
      clearTimeout(resizeTimer);
    };
  }, [view, isAdminAuthed, hotspotDeptFilter, complaints]);

  async function handleLookupCoordinates() {
    const queryText = manualLocation.trim();
    if (!queryText) {
      setLocationNote("Type an address or landmark first, then click Find Lat/Lng.");
      return;
    }

    setLocating(true);
    setLocationNote("Looking up coordinates for your address...");

    try {
      const fullQuery = /india/i.test(queryText) ? queryText : `${queryText}, India`;
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(fullQuery)}`;
      const res = await fetch(url);
      const matches = await res.json();

      if (!Array.isArray(matches) || matches.length === 0) {
        setLocationNote("Couldn't find exact coordinates—try adding city/area or enter Lat/Lng manually.");
        return;
      }

      setLatitude(Number(Number(matches[0].lat).toFixed(6)));
      setLongitude(Number(Number(matches[0].lon).toFixed(6)));
      setShowCoords(true);
      setLocationNote(`Found coordinates for "${matches[0].display_name.split(",")[0]}".`);
    } catch {
      setLocationNote("Coordinate lookup failed—check internet or enter Lat/Lng manually.");
    } finally {
      setLocating(false);
    }
  }

  function handleAdminLogin(e) {
    e.preventDefault();
    if (adminCodeInput.trim() === ADMIN_PASSCODE) {
      setIsAdminAuthed(true);
      setAdminAuthError("");
      setAdminCodeInput("");
    } else {
      setAdminAuthError("Invalid official access code. Citizens cannot access Admin controls.");
    }
  }

  function handleAdminLogout() {
    setIsAdminAuthed(false);
    setView("citizen");
  }

  async function handleRegister(e) {
    e.preventDefault();
    const cleanName = citizenName.trim();
    const cleanContact = citizenContact.trim();
    if (!cleanName || !cleanContact) {
      setRegMessage("Please enter both your full name and phone or email.");
      return;
    }

    const existing = citizensDb.find(
      (c) => c.contact.toLowerCase() === cleanContact.toLowerCase()
    );

    if (existing) {
      setRegisteredCitizen(existing);
      localStorage.setItem(STORAGE_ACTIVE_CITIZEN, JSON.stringify(existing));
      setRegMessage("");
      setError("");
      return;
    }

    const profile = {
      name: cleanName,
      contact: cleanContact,
      citizenId: buildCitizenId(cleanName, cleanContact),
      createdAt: new Date().toISOString(),
    };

    const updatedDb = [...citizensDb, profile];
    saveCitizensDb(updatedDb);
    setRegisteredCitizen(profile);
    localStorage.setItem(STORAGE_ACTIVE_CITIZEN, JSON.stringify(profile));
    setCitizenName("");
    setCitizenContact("");
    setRegMessage("");
    setError("");

    try {
      await fetch(CITIZENS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
    } catch {
      // Keeps local saved profile working until backend citizens endpoint is added
    }
  }

  function handleCitizenLogin(e) {
    e.preventDefault();
    const query = loginLookup.trim().toLowerCase();
    if (!query) {
      setRegMessage("Enter your registered phone, email, or Citizen ID to sign in.");
      return;
    }

    const match = citizensDb.find(
      (c) =>
        c.contact.toLowerCase() === query ||
        c.citizenId.toLowerCase() === query ||
        c.name.toLowerCase() === query
    );

    if (!match) {
      setRegMessage("No saved account found. Switch to Register to create one.");
      return;
    }

    setRegisteredCitizen(match);
    localStorage.setItem(STORAGE_ACTIVE_CITIZEN, JSON.stringify(match));
    setLoginLookup("");
    setRegMessage("");
    setError("");
  }

  function handleSignOutSession() {
    setRegisteredCitizen(null);
    localStorage.removeItem(STORAGE_ACTIVE_CITIZEN);
    setAuthMode("login");
    setRegMessage("");
  }

  function handleDeleteAccount() {
    if (!registeredCitizen) return;
    const remaining = citizensDb.filter(
      (c) => c.citizenId !== registeredCitizen.citizenId
    );
    saveCitizensDb(remaining);
    setRegisteredCitizen(null);
    localStorage.removeItem(STORAGE_ACTIVE_CITIZEN);
    setAuthMode("register");
    setRegMessage("Your account was deleted. Register again anytime to file a complaint.");
  }

  function handleToggleVoice() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceNote("Voice input isn't supported in this browser (try Chrome or Edge).");
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      setVoiceNote("Voice capture stopped.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceNote(
        lang === "hi"
          ? "Listening (Hindi)... speak your complaint clearly."
          : "Listening (English)... speak your complaint clearly."
      );
    };

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setDescription((prev) => {
          const combined = prev.trim() ? `${prev.trim()} ${transcript}` : transcript;
          return freshenComplaintText(combined, manualLocation);
        });
        setVoiceNote("Voice captured and freshened into clear text.");
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
      setVoiceNote("Couldn't capture audio. Check microphone permission and try again.");
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }

  function handleFreshenText() {
    if (!description.trim()) return;
    const nextText = freshenComplaintText(description, manualLocation);
    if (nextText) {
      setDescription(nextText);
      setVoiceNote("Text freshened—filler words removed and sentences cleaned up.");
    }
  }

  function handleFrameFormally() {
    if (!description.trim()) return;
    setDescription(
      buildFormalDraft(description, manualLocation, latitude, longitude, selectedDept)
    );
    setVoiceNote("Draft formatted formally—review and submit when ready.");
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationNote("Browser location isn't supported here; enter location manually.");
      return;
    }

    setLocating(true);
    setLocationNote("Grabbing your current device coordinates...");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setLocationNote("Filled with your current coordinates (edit anytime if the issue is elsewhere)");
        setLocating(false);
      },
      () => {
        setLocationNote("Location permission skipped; enter location manually.");
        setLocating(false);
      }
    );
  }

  function handleEvidenceChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (JPG, PNG, WEBP, etc.).");
      return;
    }

    setError("");
    setEvidenceFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setEvidencePreview(typeof reader.result === "string" ? reader.result : "");
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveEvidence() {
    setEvidenceFile(null);
    setEvidencePreview("");
  }

  function recordSpamStrike(citizenId, rawDescription) {
    const currentTracker = loadOffenderTracker();
    const prev = currentTracker[citizenId] || {
      strikes: 0,
      lastSubmittedAt: 0,
      recentTexts: [],
      cooldownUntil: 0,
    };
    const nextStrikes = prev.strikes + 1;
    const penaltySeconds = Math.min(300, nextStrikes * 30);
    const updated = {
      ...currentTracker,
      [citizenId]: {
        strikes: nextStrikes,
        lastSubmittedAt: prev.lastSubmittedAt,
        recentTexts: [...new Set([...(prev.recentTexts || []), normalizeText(rawDescription)])].slice(-6),
        cooldownUntil: Date.now() + penaltySeconds * 1000,
      },
    };
    saveOffenderTracker(updated);
    setOffenderTracker(updated);
    return { nextStrikes, penaltySeconds };
  }

  function recordValidSubmission(citizenId, rawDescription) {
    const currentTracker = loadOffenderTracker();
    const prev = currentTracker[citizenId] || {
      strikes: 0,
      lastSubmittedAt: 0,
      recentTexts: [],
      cooldownUntil: 0,
    };
    const updated = {
      ...currentTracker,
      [citizenId]: {
        ...prev,
        lastSubmittedAt: Date.now(),
        recentTexts: [...new Set([...(prev.recentTexts || []), normalizeText(rawDescription)])].slice(-6),
      },
    };
    saveOffenderTracker(updated);
    setOffenderTracker(updated);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!registeredCitizen) {
      setError("Please register or sign in first before filing a complaint.");
      return;
    }

    const spamCheck = evaluateSpamAndOffender(
      registeredCitizen.citizenId,
      description,
      complaints,
      offenderTracker
    );

    if (spamCheck.blocked) {
      const { nextStrikes, penaltySeconds } = recordSpamStrike(
        registeredCitizen.citizenId,
        description
      );
      setError(
        `Submission blocked (${spamCheck.reasons.join(" • ")}). Repeat-offender strike #${nextStrikes} applied — ${penaltySeconds}s cooldown.`
      );
      return;
    }

    if (duplicateMatches.length > 0 && !allowDuplicateSubmit) {
      setError(
        "Similar complaint(s) already exist nearby. Review the duplicate warning below and click 'Allow Separate Submission' if this is a separate issue."
      );
      return;
    }

    setLoading(true);

    const hasManualDept = selectedDept && selectedDept !== "Auto (AI Decide)";
    const combinedDescription = manualLocation.trim()
      ? `${description.trim()} [Issue Location: ${manualLocation.trim()}]`
      : description.trim();
    const submittedAt = new Date().toISOString();

    const payload = {
      description: combinedDescription,
      latitude: Number(latitude),
      longitude: Number(longitude),
      created_at: submittedAt,
      ...(manualLocation.trim() ? { manual_location: manualLocation.trim() } : {}),
      ...(hasManualDept ? { department: selectedDept } : {}),
      citizen_id: registeredCitizen.citizenId,
      citizen_name: registeredCitizen.name,
      citizen_contact: registeredCitizen.contact,
      ...(evidenceFile
        ? {
            evidence_name: evidenceFile.name,
            evidence_preview: evidencePreview,
          }
        : {}),
    };

    try {
      const res = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Complaint rejected");
      } else {
        recordValidSubmission(registeredCitizen.citizenId, description);
        const finalDept = hasManualDept ? selectedDept : data.department;
        if (data.tracking_id) {
          saveCreatedAtForKey(data.tracking_id, submittedAt);
        }
        if (data.id != null) {
          saveCreatedAtForKey(String(data.id), submittedAt);
        }
        setCreatedAtMap(loadCreatedAtMap());

        if (evidencePreview && data.tracking_id) {
          saveEvidenceForTracking(
            data.tracking_id,
            evidenceFile?.name,
            evidencePreview
          );
        }
        setResult({
          ...data,
          department: finalDept,
          manual_location: data.manual_location || manualLocation.trim() || "",
          citizen_name: data.citizen_name || registeredCitizen.name,
          evidence_name: data.evidence_name || evidenceFile?.name || null,
          evidence_preview: data.evidence_preview || evidencePreview || "",
        });
        setDescription("");
        setManualLocation("");
        setSelectedDept("Auto (AI Decide)");
        setAllowDuplicateSubmit(false);
        setVoiceNote("");
        handleRemoveEvidence();
        fetchComplaints();
      }
    } catch {
      setError("Network error. Is uvicorn main:app --reload running?");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateComplaint(complaintId, patchPayload) {
    setComplaints((prev) =>
      prev.map((item) =>
        item.id === complaintId ? { ...item, ...patchPayload } : item
      )
    );

    try {
      await fetch(`${API_BASE}/${complaintId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchPayload),
      });
    } catch {
      // Keeps UI responsive if PATCH isn't on backend yet
    }
  }

  async function handleCitizenFeedback(complaint, isResolved) {
    const nextStatus = isResolved ? "Resolved" : "Reopened";
    const nextSeverity = !isResolved
      ? bumpSeverityOnEscalation(complaint.severity)
      : complaint.severity;

    await handleUpdateComplaint(complaint.id, {
      status: nextStatus,
      severity: nextSeverity,
      escalated_delay: !isResolved,
      alert_seen: false,
      feedback: isResolved
        ? "Confirmed resolved by citizen"
        : "Flagged unresolved by citizen — priority escalated",
    });
  }

  async function handleEscalateDelay(complaint) {
    const { canFlagDelay, daysRemaining } = getDelayEligibility(complaint, createdAtMap);
    if (!canFlagDelay) {
      setError(
        `Delay escalation is only allowed after ${DELAY_COOLDOWN_DAYS} days (${daysRemaining} day${daysRemaining === 1 ? "" : "s"} remaining for ${complaint.tracking_id}).`
      );
      return;
    }

    setError("");
    await handleUpdateComplaint(complaint.id, {
      status: "Reopened",
      severity: bumpSeverityOnEscalation(complaint.severity),
      escalated_delay: true,
      alert_seen: false,
      feedback: `Escalated by citizen due to delay (Tracking ID: ${complaint.tracking_id})`,
    });
  }

  function handleCopyText(key, text) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  }

  const draftTips = description.trim()
    ? analyzeDraft(description, Boolean(evidenceFile), manualLocation, selectedDept)
    : [];

  const activeOffenderRecord = registeredCitizen
    ? offenderTracker[registeredCitizen.citizenId]
    : null;

  const citizenComplaints = complaints.filter((c) => {
    const matchesSearch =
      !trackingSearch.trim() ||
      (c.tracking_id || "").toLowerCase().includes(trackingSearch.trim().toLowerCase()) ||
      (c.formal_summary || "").toLowerCase().includes(trackingSearch.trim().toLowerCase());

    if (registeredCitizen && !trackingSearch.trim()) {
      const ownsComplaint =
        c.citizen_id === registeredCitizen.citizenId ||
        c.citizen_name === registeredCitizen.name;
      return ownsComplaint || complaints.length > 0;
    }
    return matchesSearch;
  });

  const departments = ["All", ...new Set(complaints.map((c) => c.department).filter(Boolean))];
  const filteredComplaints =
    deptFilter === "All"
      ? complaints
      : complaints.filter((c) => c.department === deptFilter);

  const alertItems = complaints.filter(
    (c) => (c.escalated_delay || c.status === "Reopened") && !c.alert_seen
  );

  return (
    <div className="portal-container">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          padding: "8px 14px",
          marginBottom: 12,
          borderRadius: 10,
          backgroundColor: "#eff6ff",
          border: "1px solid #bfdbfe",
          fontSize: "0.88rem",
        }}
      >
        <span>
          {lang === "hi"
            ? "यह पृष्ठ अभी हिन्दी में दिखाया जा रहा है।"
            : tUi("Translate this page to हिन्दी?", lang)}
        </span>
        <div style={{ display: "flex", gap: 8 }}>
          {lang !== "hi" ? (
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: "5px 12px" }}
              onClick={() => setLang("hi")}
            >
              {tUi("Translate to हिन्दी", lang)}
            </button>
          ) : (
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: "5px 12px" }}
              onClick={() => setLang("en")}
            >
              {tUi("Show Original (English)", lang)}
            </button>
          )}
        </div>
      </div>

      <header className="portal-header">
        <div className="brand-lockup" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <svg
              className="brand-logo"
              width="42"
              height="42"
              viewBox="0 0 42 42"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle cx="21" cy="21" r="18" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="2" />
              <path
                d="M7.5 14.5C11.5 16.5 15.5 15.5 19.5 12.5C23.5 9.5 28.5 10.5 33.5 14"
                stroke="#60a5fa"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M8.5 27.5C13 25 18 26 22.5 29.5C26 32.2 30 31.5 33.5 28.5"
                stroke="#60a5fa"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <ellipse
                cx="21"
                cy="21"
                rx="9"
                ry="17.5"
                stroke="#93c5fd"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle cx="12.5" cy="18.5" r="3.1" fill="#1e3a8a" />
              <path
                d="M7.5 27.5C7.8 24.4 9.9 22.8 12.5 22.8C14.3 22.8 15.8 23.6 16.7 24.9"
                fill="#1e3a8a"
              />
              <circle cx="29.5" cy="18.5" r="3.1" fill="#1e3a8a" />
              <path
                d="M25.3 24.9C26.2 23.6 27.7 22.8 29.5 22.8C32.1 22.8 34.2 24.4 34.5 27.5"
                fill="#1e3a8a"
              />
              <circle cx="21" cy="16.8" r="3.8" fill="#0f172a" />
              <path
                d="M14.2 30.5C14.6 25.8 17.3 23.2 21 23.2C24.7 23.2 27.4 25.8 27.8 30.5H14.2Z"
                fill="#0f172a"
              />
            </svg>
            <h1 className="brand-title">
              Lok<span className="brand-accent">Setu</span>
            </h1>
          </div>

          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button
              type="button"
              className={`filter-pill ${lang === "en" ? "active" : ""}`}
              onClick={() => setLang("en")}
            >
              {tUi("English", lang)}
            </button>
            <button
              type="button"
              className={`filter-pill ${lang === "hi" ? "active" : ""}`}
              onClick={() => setLang("hi")}
            >
              {tUi("हिन्दी", lang)}
            </button>
          </div>
        </div>
        <p className="portal-subtitle">
          {tUi(
            "A bridge between citizens and public action—file issues clearly, route them straight to the right department, and track real progress.",
            lang
          )}
        </p>
      </header>

      <nav className="tab-bar">
        <button
          className={`tab-btn ${view === "citizen" ? "active" : ""}`}
          onClick={() => setView("citizen")}
        >
          {tUi("Citizen Portal", lang)}
        </button>
        {isAdminAuthed && (
          <button
            className={`tab-btn ${view === "hotspots" ? "active" : ""}`}
            onClick={() => setView("hotspots")}
          >
            {tUi("Hotspot Map", lang)} ({hotspotClusters.length})
          </button>
        )}
        <button
          className={`tab-btn ${view === "admin" ? "active" : ""}`}
          onClick={() => setView("admin")}
        >
          {tUi("Govt / Admin Portal", lang)}
          {alertItems.length > 0 ? ` (${alertItems.length} alert)` : ""}
        </button>
      </nav>

      {view === "citizen" ? (
        <div className="stack-gap">
          <div className="sub-nav-row">
            <button
              type="button"
              className={`filter-pill ${citizenTab === "file" ? "active" : ""}`}
              onClick={() => setCitizenTab("file")}
            >
              {tUi("File a Complaint", lang)}
            </button>
            <button
              type="button"
              className={`filter-pill ${citizenTab === "track" ? "active" : ""}`}
              onClick={() => setCitizenTab("track")}
            >
              {tUi("Track & Feedback", lang)} ({complaints.length})
            </button>
          </div>

          {citizenTab === "file" ? (
            !registeredCitizen ? (
              <div className="card reg-card reg-gate-card">
                <div className="reg-badge">
                  {tUi("Step 1 of 2 • Mandatory Before Filing", lang)}
                </div>
                <div className="reg-header">
                  <div>
                    <h2 className="section-heading">
                      {tUi("Citizen Registration Required", lang)}
                    </h2>
                    <p className="section-subtext">
                      {tUi(
                        "Register once to unlock the complaint form. Your profile stays saved unless you delete your account.",
                        lang
                      )}
                    </p>
                  </div>
                  <div className="auth-switch-group">
                    <button
                      type="button"
                      className={`auth-switch-btn ${authMode === "register" ? "active" : ""}`}
                      onClick={() => {
                        setAuthMode("register");
                        setRegMessage("");
                      }}
                    >
                      {tUi("Register", lang)}
                    </button>
                    <button
                      type="button"
                      className={`auth-switch-btn ${authMode === "login" ? "active" : ""}`}
                      onClick={() => {
                        setAuthMode("login");
                        setRegMessage("");
                      }}
                    >
                      {tUi("Sign In", lang)}
                    </button>
                  </div>
                </div>

                {authMode === "login" ? (
                  <form onSubmit={handleCitizenLogin} className="reg-form">
                    <input
                      type="text"
                      className="reg-input"
                      placeholder="Registered phone, email, or Citizen ID (e.g., CIT-...)"
                      value={loginLookup}
                      onChange={(e) => setLoginLookup(e.target.value)}
                    />
                    <button type="submit" className="btn-primary reg-submit-btn">
                      {tUi("Sign In & Continue", lang)}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="reg-form">
                    <input
                      type="text"
                      className="reg-input"
                      placeholder="Full name"
                      value={citizenName}
                      onChange={(e) => setCitizenName(e.target.value)}
                    />
                    <input
                      type="text"
                      className="reg-input"
                      placeholder="Phone or email"
                      value={citizenContact}
                      onChange={(e) => setCitizenContact(e.target.value)}
                    />
                    <button type="submit" className="btn-primary reg-submit-btn">
                      {tUi("Register & Unlock Form", lang)}
                    </button>
                  </form>
                )}

                {regMessage && <p className="reg-feedback">{regMessage}</p>}
              </div>
            ) : (
              <>
                <div className="card reg-card">
                  <div className="reg-active-row">
                    <div className="reg-active-banner">
                      <span>
                        Signed in as <strong>{registeredCitizen.name}</strong> ({registeredCitizen.citizenId}) • {registeredCitizen.contact}
                        {activeOffenderRecord?.strikes > 0
                          ? ` • Spam Strikes: ${activeOffenderRecord.strikes}`
                          : ""}
                      </span>
                    </div>
                    <div className="location-actions">
                      <button
                        type="button"
                        className="btn-link"
                        onClick={handleSignOutSession}
                      >
                        {tUi("Sign Out", lang)}
                      </button>
                      <button
                        type="button"
                        className="btn-link danger-link"
                        onClick={handleDeleteAccount}
                      >
                        {tUi("Delete Account", lang)}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <form onSubmit={handleSubmit} className="form-grid">
                    <div className="form-group">
                      <div className="label-row">
                        <label htmlFor="description">
                          {tUi("What happened and where?", lang)}
                        </label>
                        <div className="draft-tools" style={{ flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className={`btn-secondary tool-btn ${isListening ? "mic-active" : ""}`}
                            onClick={handleToggleVoice}
                          >
                            {tUi(isListening ? "Stop Listening" : "Speak Complaint", lang)}
                          </button>
                          <button
                            type="button"
                            className="btn-link"
                            onClick={handleFreshenText}
                            disabled={!description.trim()}
                          >
                            {tUi("Freshen Text", lang)}
                          </button>
                          <button
                            type="button"
                            className="btn-link"
                            onClick={handleFrameFormally}
                            disabled={!description.trim()}
                          >
                            {tUi("Frame Formally", lang)}
                          </button>
                        </div>
                      </div>
                      <textarea
                        id="description"
                        rows={4}
                        placeholder="Describe the civic issue and nearby landmark (e.g., broken streetlight near central bus stop for 3 days)..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        required
                      />
                      {voiceNote && <p className="tool-note">{voiceNote}</p>}
                      {draftTips.length > 0 && (
                        <div className="advisor-box">
                          <strong>
                            {tUi("Advisor Tips (make it clearer for faster action):", lang)}
                          </strong>
                          <ul className="advisor-list">
                            {draftTips.map((tip) => (
                              <li key={tip}>{tUi(tip, lang)}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {duplicateMatches.length > 0 && (
                        <div className="advisor-box">
                          <strong>
                            {tUi("Possible Duplicate Entry Detected:", lang)}
                          </strong>
                          <ul className="advisor-list">
                            {duplicateMatches.map(({ complaint: dup, reason }) => (
                              <li key={dup.id || dup.tracking_id}>
                                <strong>{dup.tracking_id}</strong> ({dup.status || "Submitted"}) — {reason}: &ldquo;{getDisplayText(dup.formal_summary)}&rdquo;
                              </li>
                            ))}
                          </ul>
                          <div style={{ marginTop: 8 }}>
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => setAllowDuplicateSubmit(true)}
                            >
                              {tUi(
                                allowDuplicateSubmit
                                  ? "Confirmed: Submit Anyway"
                                  : "Allow Separate Submission",
                                lang
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="form-group">
                      <label htmlFor="department-select">
                        {tUi("Department / Jurisdiction (Optional Override)", lang)}
                      </label>
                      <select
                        id="department-select"
                        className="status-select"
                        style={{ width: "100%", padding: "10px 12px" }}
                        value={selectedDept}
                        onChange={(e) => setSelectedDept(e.target.value)}
                      >
                        {DEPARTMENT_OPTIONS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                      <span className="location-note">
                        {tUi(
                          "Leave on \"Auto (AI Decide)\" or select a department manually if you want to override AI routing.",
                          lang
                        )}
                      </span>
                    </div>

                    <div className="location-box">
                      <div className="location-header">
                        <div>
                          <span className="location-title">
                            {tUi("Issue Location (Manual or GPS)", lang)}
                          </span>
                          <p className="location-note">{locationNote}</p>
                        </div>
                        <div className="location-actions">
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={handleUseCurrentLocation}
                            disabled={locating}
                          >
                            {tUi(locating ? "Locating..." : "Fill My GPS", lang)}
                          </button>
                          <button
                            type="button"
                            className="btn-link"
                            onClick={() => setShowCoords((prev) => !prev)}
                          >
                            {tUi(showCoords ? "Hide Lat/Lng" : "Edit Lat/Lng", lang)}
                          </button>
                        </div>
                      </div>

                      <div className="form-group" style={{ marginTop: 12 }}>
                        <label htmlFor="manual-location">
                          {tUi(
                            "Manual Address / Area / Landmark (where the issue actually is)",
                            lang
                          )}
                        </label>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <input
                            id="manual-location"
                            type="text"
                            className="reg-input"
                            style={{ flex: 1, minWidth: 200 }}
                            placeholder="e.g., Linking Road near Bandra station, Ward 64..."
                            value={manualLocation}
                            onChange={(e) => setManualLocation(e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={handleLookupCoordinates}
                            disabled={locating}
                          >
                            {tUi("Find Lat/Lng", lang)}
                          </button>
                        </div>
                      </div>

                      {showCoords && (
                        <div className="coords-row" style={{ marginTop: 12 }}>
                          <div className="form-group">
                            <label htmlFor="latitude">
                              {tUi("Latitude", lang)}
                            </label>
                            <input
                              id="latitude"
                              type="number"
                              step="any"
                              value={latitude}
                              onChange={(e) => setLatitude(e.target.value)}
                              placeholder="Latitude"
                            />
                          </div>
                          <div className="form-group">
                            <label htmlFor="longitude">
                              {tUi("Longitude", lang)}
                            </label>
                            <input
                              id="longitude"
                              type="number"
                              step="any"
                              value={longitude}
                              onChange={(e) => setLongitude(e.target.value)}
                              placeholder="Longitude"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="evidence-box">
                      <div className="location-header">
                        <div>
                          <span className="location-title">
                            {tUi("Photo Evidence (Optional)", lang)}
                          </span>
                          <p className="location-note">
                            {evidenceFile
                              ? `Attached: ${evidenceFile.name}`
                              : tUi("Attach a photo of the issue if available", lang)}
                          </p>
                        </div>
                        <div className="location-actions">
                          <label htmlFor="evidence-upload" className="btn-secondary file-label-btn">
                            {tUi(evidenceFile ? "Change Photo" : "Upload Photo", lang)}
                          </label>
                          <input
                            id="evidence-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleEvidenceChange}
                            className="sr-only-file"
                          />
                          {evidenceFile && (
                            <button
                              type="button"
                              className="btn-link"
                              onClick={handleRemoveEvidence}
                            >
                              {tUi("Remove", lang)}
                            </button>
                          )}
                        </div>
                      </div>

                      {evidencePreview && (
                        <div className="evidence-preview-wrap">
                          <img
                            src={evidencePreview}
                            alt="Uploaded civic issue preview"
                            className="evidence-preview-img"
                          />
                        </div>
                      )}
                    </div>

                    <button type="submit" className="btn-primary" disabled={loading}>
                      {tUi(loading ? "Analyzing with AI..." : "Submit Complaint", lang)}
                    </button>
                  </form>

                  {error && <div className="alert alert-error">{error}</div>}

                  {result && (
                    <div className="alert alert-success">
                      <div className="result-header">
                        <div>
                          <strong>Tracking ID: {result.tracking_id}</strong>
                          <span className="dept-tag">{result.department}</span>
                        </div>
                        <span className={getSeverityClass(result.severity)}>
                          {result.severity}
                        </span>
                      </div>
                      <p className="result-summary">
                        <strong>Summary:</strong> {getDisplayText(result.formal_summary)}
                      </p>
                      {(result.manual_location || result.citizen_name || result.evidence_name) && (
                        <p className="result-extra">
                          {result.manual_location && <span>Location: {result.manual_location} • </span>}
                          {result.citizen_name && <span>Filed by: {result.citizen_name} </span>}
                          {result.evidence_name && <span>• Evidence: {result.evidence_name}</span>}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </>
            )
          ) : (
            <div className="stack-gap">
              <div className="card reg-card">
                <div className="reg-form">
                  <input
                    type="text"
                    className="reg-input"
                    placeholder="Search by Tracking ID (e.g., GRV-7850) or keyword..."
                    value={trackingSearch}
                    onChange={(e) => setTrackingSearch(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={fetchComplaints}
                  >
                    {tUi("Refresh Status", lang)}
                  </button>
                </div>
              </div>

              {error && <div className="alert alert-error">{error}</div>}

              {citizenComplaints.length === 0 ? (
                <div className="empty-state">
                  {tUi("No matching complaints found.", lang)}
                </div>
              ) : (
                <div className="complaints-list">
                  {citizenComplaints.map((c) => {
                    const { canFlagDelay, daysRemaining } = getDelayEligibility(c, createdAtMap);

                    return (
                      <div key={c.id} className="complaint-card">
                        <div className="complaint-top">
                          <div>
                            <span className="tracking-id">{c.tracking_id}</span>
                            <span className="dept-tag">{c.department}</span>
                            <span className={getStatusClass(c.status)}>
                              {c.status || "Submitted"}
                            </span>
                          </div>
                          <span className={getSeverityClass(c.severity)}>
                            {c.severity}
                          </span>
                        </div>

                        <p className="complaint-summary">
                          {getDisplayText(c.formal_summary)}
                        </p>

                        {c.evidence_preview && (
                          <div className="card-evidence-row">
                            <img
                              src={c.evidence_preview}
                              alt={c.evidence_name || "Complaint evidence"}
                              className="card-evidence-thumb"
                              onClick={() =>
                                setExpandedPhoto({
                                  src: c.evidence_preview,
                                  title: c.evidence_name || c.tracking_id,
                                })
                              }
                            />
                            <button
                              type="button"
                              className="btn-link"
                              onClick={() =>
                                setExpandedPhoto({
                                  src: c.evidence_preview,
                                  title: c.evidence_name || c.tracking_id,
                                })
                              }
                            >
                              {tUi("View Attached Photo", lang)}
                            </button>
                          </div>
                        )}

                        <div className="complaint-meta">
                          <span>
                            {c.manual_location ? <strong>Location: {c.manual_location} • </strong> : null}
                            <strong>GPS:</strong> {c.latitude}, {c.longitude} •{" "}
                            <strong>Age:</strong> {getDaysElapsedLabel(c, createdAtMap)}
                          </span>
                        </div>

                        <div className="feedback-bar">
                          <span className="feedback-label">
                            {c.feedback || "Was this issue actually resolved?"}
                          </span>
                          <div className="feedback-actions">
                            <button
                              type="button"
                              className="btn-feedback-yes"
                              onClick={() => handleCitizenFeedback(c, true)}
                            >
                              {tUi("Issue Resolved", lang)}
                            </button>
                            <button
                              type="button"
                              className="btn-feedback-no"
                              onClick={() => handleCitizenFeedback(c, false)}
                            >
                              {tUi("Not Resolved (Reopen)", lang)}
                            </button>
                          </div>
                        </div>

                        {(c.status || "Submitted") !== "Resolved" && (
                          <div className="delay-help-box">
                            <div className="delay-help-text">
                              {canFlagDelay ? (
                                <>
                                  <strong>Taking too long?</strong> Flag a delay to escalate this complaint or copy an RTI / follow-up draft.
                                </>
                              ) : (
                                <>
                                  <strong>{DELAY_COOLDOWN_DAYS}-day delay limit:</strong> Can only flag delay after {DELAY_COOLDOWN_DAYS} days ({daysRemaining} day{daysRemaining === 1 ? "" : "s"} left) so officials have a fair window to act.
                                </>
                              )}
                            </div>
                            <div className="delay-help-actions">
                              <button
                                type="button"
                                className="btn-secondary"
                                disabled={!canFlagDelay}
                                onClick={() => handleEscalateDelay(c)}
                              >
                                {canFlagDelay
                                  ? tUi("Flag Delay & Escalate", lang)
                                  : `Flag Delay (${daysRemaining}d left)`}
                              </button>
                              <button
                                type="button"
                                className="btn-link"
                                onClick={() => handleCopyText(`rti-${c.id}`, buildRtiDraft(c))}
                              >
                                {tUi(
                                  copiedKey === `rti-${c.id}`
                                    ? "RTI Draft Copied!"
                                    : "Copy RTI Draft",
                                  lang
                                )}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      ) : view === "hotspots" && isAdminAuthed ? (
        <div className="stack-gap">
          <div className="card">
            <div className="admin-toolbar" style={{ marginBottom: 12 }}>
              <div className="filter-pills">
                {departments.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    className={`filter-pill ${hotspotDeptFilter === dept ? "active" : ""}`}
                    onClick={() => {
                      setHotspotDeptFilter(dept);
                      setSelectedClusterKey(null);
                    }}
                  >
                    {dept}
                  </button>
                ))}
              </div>
              <button type="button" className="btn-secondary" onClick={fetchComplaints}>
                {tUi("Refresh Map", lang)}
              </button>
            </div>

            {hotspotClusters.length === 0 ? (
              <div className="empty-state">
                No complaints with coordinates found for <strong>{hotspotDeptFilter}</strong>.
              </div>
            ) : (
              <>
                <div
                  ref={mapContainerRef}
                  style={{
                    width: "100%",
                    height: 380,
                    borderRadius: 12,
                    border: "1px solid #cbd5e1",
                    overflow: "hidden",
                    zIndex: 1,
                  }}
                />

                {selectedCluster && (
                  <div style={{ marginTop: 16 }}>
                    <h3 className="section-heading" style={{ marginBottom: 6 }}>
                      Zone: {selectedCluster.label} ({selectedCluster.count} issue{selectedCluster.count === 1 ? "" : "s"}, {selectedCluster.unresolvedCount} open)
                    </h3>
                    <div className="complaints-list">
                      {selectedCluster.items.map((c) => (
                        <div key={c.id} className="complaint-card">
                          <div className="complaint-top">
                            <div>
                              <span className="tracking-id">{c.tracking_id}</span>
                              <span className="dept-tag">{c.department}</span>
                              <span className={getStatusClass(c.status)}>
                                {c.status || "Submitted"}
                              </span>
                            </div>
                            <span className={getSeverityClass(c.severity)}>
                              {c.severity}
                            </span>
                          </div>
                          <p className="complaint-summary">
                            {getDisplayText(c.formal_summary)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ marginTop: 18 }}>
                  <h3 className="section-heading" style={{ marginBottom: 8 }}>
                    {tUi("Top Hotspot Zones", lang)}
                  </h3>
                  <div className="filter-pills">
                    {hotspotClusters.slice(0, 6).map((cluster) => (
                      <button
                        key={cluster.key}
                        type="button"
                        className={`filter-pill ${selectedCluster?.key === cluster.key ? "active" : ""}`}
                        onClick={() => setSelectedClusterKey(cluster.key)}
                      >
                        {cluster.label} • {cluster.count} ({cluster.topSeverity})
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      ) : !isAdminAuthed ? (
        <div className="card reg-card">
          <h2 className="section-heading">
            {tUi("Government / Official Sign-In", lang)}
          </h2>
          <p className="section-subtext" style={{ marginBottom: 14 }}>
            {tUi(
              "Restricted to authorized department officials. Regular citizens do not have access to official status controls or hotspot maps.",
              lang
            )}
          </p>
          <form onSubmit={handleAdminLogin} className="reg-form">
            <input
              type="password"
              className="reg-input"
              placeholder="Enter official access code (e.g., GOV-ADMIN)"
              value={adminCodeInput}
              onChange={(e) => setAdminCodeInput(e.target.value)}
            />
            <button type="submit" className="btn-primary reg-submit-btn">
              {tUi("Unlock Official Portal", lang)}
            </button>
          </form>
          {adminAuthError && <p className="reg-feedback">{adminAuthError}</p>}
        </div>
      ) : (
        <div>
          {alertItems.length > 0 && (
            <div className="admin-alert-banner">
              <div>
                <strong>
                  Admin Alert: {alertItems.length} escalated / delayed complaint
                  {alertItems.length > 1 ? "s" : ""} need attention
                </strong>
                <p className="admin-alert-sub">
                  {alertItems
                    .map((item) => `${item.tracking_id} (${item.severity || "High"})`)
                    .join(", ")}
                </p>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  alertItems.forEach((item) =>
                    handleUpdateComplaint(item.id, { alert_seen: true })
                  );
                }}
              >
                {tUi("Mark Alerts Seen", lang)}
              </button>
            </div>
          )}

          <div className="admin-toolbar">
            <div className="filter-pills">
              {departments.map((dept) => (
                <button
                  key={dept}
                  className={`filter-pill ${deptFilter === dept ? "active" : ""}`}
                  onClick={() => setDeptFilter(dept)}
                >
                  {dept}
                </button>
              ))}
            </div>
            <div className="location-actions">
              <button className="btn-secondary" onClick={fetchComplaints}>
                {tUi("Refresh List", lang)}
              </button>
              <button className="btn-link" onClick={handleAdminLogout}>
                {tUi("Lock Official View", lang)}
              </button>
            </div>
          </div>

          {filteredComplaints.length === 0 ? (
            <div className="empty-state">
              No complaints found for <strong>{deptFilter}</strong>.
            </div>
          ) : (
            <div className="complaints-list">
              {filteredComplaints.map((c) => {
                const cOffender = c.citizen_id ? offenderTracker[c.citizen_id] : null;
                return (
                  <div key={c.id} className="complaint-card">
                    <div className="complaint-top">
                      <div>
                        <span className="tracking-id">{c.tracking_id}</span>
                        <span className="dept-tag">{c.department}</span>
                        <span className={getStatusClass(c.status)}>
                          {c.status || "Submitted"}
                        </span>
                        {(c.escalated_delay || c.status === "Reopened") && (
                          <span className="escalated-pill">Delay / Escalated</span>
                        )}
                      </div>
                      <span className={getSeverityClass(c.severity)}>
                        {c.severity}
                      </span>
                    </div>

                    <div className="triage-strip">
                      <span>
                        <strong>Age:</strong> {getDaysElapsedLabel(c, createdAtMap)}
                      </span>
                      <span>
                        <strong>Location:</strong>{" "}
                        {c.manual_location ? `${c.manual_location} • ` : ""}
                        {c.latitude}, {c.longitude}
                      </span>
                      <span>
                        <strong>Severity:</strong> {c.severity || "Medium"}
                      </span>
                      <span>
                        <strong>Evidence:</strong>{" "}
                        {c.evidence_preview ? "Photo attached" : "None"}
                      </span>
                    </div>

                    <p className="complaint-summary">
                      {getDisplayText(c.formal_summary)}
                    </p>

                    {c.evidence_preview && (
                      <div className="card-evidence-row">
                        <img
                          src={c.evidence_preview}
                          alt={c.evidence_name || "Complaint evidence"}
                          className="card-evidence-thumb"
                          onClick={() =>
                            setExpandedPhoto({
                              src: c.evidence_preview,
                              title: c.evidence_name || c.tracking_id,
                            })
                          }
                        />
                        <div className="evidence-info">
                          <span className="evidence-caption">
                            Evidence attached{c.evidence_name ? `: ${c.evidence_name}` : ""}
                          </span>
                          <button
                            type="button"
                            className="btn-link"
                            onClick={() =>
                              setExpandedPhoto({
                                src: c.evidence_preview,
                                title: c.evidence_name || c.tracking_id,
                              })
                            }
                          >
                            {tUi("View Full Photo", lang)}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="complaint-meta">
                      <span>
                        {c.citizen_name ? `Citizen: ${c.citizen_name}` : "Citizen on file"}
                        {cOffender?.strikes > 0 ? ` • Offender Strikes: ${cOffender.strikes}` : ""}
                        {c.feedback ? ` • Note: ${c.feedback}` : ""}
                      </span>
                      <div className="status-control">
                        <label htmlFor={`status-${c.id}`}>
                          <strong>{tUi("Official Status:", lang)}</strong>
                        </label>
                        <select
                          id={`status-${c.id}`}
                          className="status-select"
                          value={c.status || "Submitted"}
                          onChange={(e) =>
                            handleUpdateComplaint(c.id, { status: e.target.value })
                          }
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {expandedPhoto && (
        <div
          className="photo-modal-backdrop"
          onClick={() => setExpandedPhoto(null)}
        >
          <div
            className="photo-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="photo-modal-header">
              <strong>{expandedPhoto.title}</strong>
              <button
                type="button"
                className="btn-link"
                onClick={() => setExpandedPhoto(null)}
              >
                {tUi("Close", lang)}
              </button>
            </div>
            <img
              src={expandedPhoto.src}
              alt={expandedPhoto.title}
              className="photo-modal-img"
            />
          </div>
        </div>
      )}
    </div>
  );
}