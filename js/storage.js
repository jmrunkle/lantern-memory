// Local persistence for child profiles, Guest Mode, progress, Leitner queue, and lanterns.

const STORAGE_KEY = "lantern_memory_v1";
const MS_PER_DAY = 86400000;

const LEGACY_STAGE_MAP = {
  "3a": "3",
  "3b": "4",
  "4": "5",
  "5": "6"
};

function migrateLegacyStage(stage) {
  if (typeof stage !== "string") return "1";
  return LEGACY_STAGE_MAP[stage] || stage;
}

function migrateProfileProgress(progress) {
  if (!progress || typeof progress !== "object") return {};
  const next = {};
  for (const [itemId, entry] of Object.entries(progress)) {
    if (!entry || typeof entry !== "object") continue;
    next[itemId] = {
      ...entry,
      stage: migrateLegacyStage(entry.stage)
    };
  }
  return next;
}

export const BOX_INTERVAL_DAYS = {
  1: 1,
  2: 3,
  3: 7,
  4: 30
};

export const AVATAR_CHOICES = ["🕯️", "🌟", "🕊️", "🌿", "🐑", "☀️", "🌙", "📖"];

const DEFAULT_SETTINGS = {
  theme: "evening",
  audio: {
    voiceURI: "",
    rate: 0.88
  },
  passThreshold: 80
};

function createEmptyProfileData() {
  return {
    progress: {}, // itemId -> { stage, mastered, leitnerBox, nextReviewAt, lastPracticedAt }
    lanterns: []  // [{ itemId, variantId, earnedAt }]
  };
}

function createInitialState() {
  const defaultId = "profile-default";
  return {
    version: 1,
    activeProfileId: defaultId,
    profiles: [
      {
        id: defaultId,
        name: "Little Lamp",
        avatar: "🕯️",
        createdAt: Date.now(),
        ...createEmptyProfileData()
      }
    ],
    settings: {
      theme: DEFAULT_SETTINGS.theme,
      audio: { ...DEFAULT_SETTINGS.audio },
      passThreshold: DEFAULT_SETTINGS.passThreshold
    }
  };
}

function safeLoadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createInitialState();

    const profiles = Array.isArray(parsed.profiles)
      ? parsed.profiles.map((p) => ({
          id: String(p.id || generateId("profile")),
          name: String(p.name || "Reader").slice(0, 32),
          avatar: String(p.avatar || "🕯️"),
          createdAt: Number(p.createdAt || Date.now()),
          progress: migrateProfileProgress(p.progress),
          lanterns: Array.isArray(p.lanterns) ? p.lanterns : []
        }))
      : [];

    const activeProfileId =
      parsed.activeProfileId === "guest" ||
      profiles.some((p) => p.id === parsed.activeProfileId)
        ? parsed.activeProfileId
        : profiles[0]?.id || "guest";

    return {
      version: 1,
      activeProfileId,
      profiles,
      settings: {
        theme: parsed.settings?.theme === "parchment" ? "parchment" : "evening",
        audio: {
          voiceURI: String(parsed.settings?.audio?.voiceURI || ""),
          rate: clampRate(parsed.settings?.audio?.rate ?? DEFAULT_SETTINGS.audio.rate)
        },
        passThreshold: clampThreshold(
          parsed.settings?.passThreshold ?? DEFAULT_SETTINGS.passThreshold
        )
      }
    };
  } catch {
    return createInitialState();
  }
}

function clampRate(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return DEFAULT_SETTINGS.audio.rate;
  return Math.max(0.6, Math.min(1.2, Math.round(n * 100) / 100));
}

function clampThreshold(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return DEFAULT_SETTINGS.passThreshold;
  return Math.max(50, Math.min(100, Math.round(n)));
}

function generateId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

let state = safeLoadState();
// Untracked Guest Mode lives solely in memory and is never persisted to localStorage.
let guestData = createEmptyProfileData();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

function getActiveBucket() {
  if (state.activeProfileId === "guest") {
    return guestData;
  }
  let profile = state.profiles.find((p) => p.id === state.activeProfileId);
  if (!profile) {
    if (state.profiles.length > 0) {
      profile = state.profiles[0];
      state.activeProfileId = profile.id;
    } else {
      state.activeProfileId = "guest";
      return guestData;
    }
  }
  return profile;
}

function persistIfTracked() {
  if (state.activeProfileId !== "guest") {
    saveState();
  }
}

/* ---------- Profiles & Guest Mode ---------- */

export function isGuestMode() {
  return state.activeProfileId === "guest";
}

export function listProfiles() {
  return state.profiles.map((p) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    createdAt: p.createdAt,
    lanternCount: Array.isArray(p.lanterns) ? p.lanterns.length : 0
  }));
}

export function getActiveProfile() {
  if (isGuestMode()) {
    return {
      id: "guest",
      name: "Guest Mode",
      avatar: "🌿",
      isGuest: true,
      lanternCount: guestData.lanterns.length
    };
  }
  const found = state.profiles.find((p) => p.id === state.activeProfileId);
  if (!found) {
    return {
      id: "guest",
      name: "Guest Mode",
      avatar: "🌿",
      isGuest: true,
      lanternCount: guestData.lanterns.length
    };
  }
  return {
    id: found.id,
    name: found.name,
    avatar: found.avatar,
    isGuest: false,
    lanternCount: found.lanterns.length
  };
}

export function createProfile(name, avatar = "🕯️") {
  const cleanName = String(name || "").trim().slice(0, 32);
  if (!cleanName) {
    throw new Error("Please enter a profile name.");
  }
  const profile = {
    id: generateId("profile"),
    name: cleanName,
    avatar: avatar || "🕯️",
    createdAt: Date.now(),
    ...createEmptyProfileData()
  };
  state.profiles.push(profile);
  state.activeProfileId = profile.id;
  saveState();
  return getActiveProfile();
}

export function switchProfile(profileId) {
  if (profileId === "guest") {
    state.activeProfileId = "guest";
    // Fresh untracked session when entering Guest Mode
    guestData = createEmptyProfileData();
    saveState();
    return getActiveProfile();
  }
  const exists = state.profiles.some((p) => p.id === profileId);
  if (!exists) {
    throw new Error("Profile not found.");
  }
  state.activeProfileId = profileId;
  saveState();
  return getActiveProfile();
}

export function deleteProfile(profileId) {
  const idx = state.profiles.findIndex((p) => p.id === profileId);
  if (idx === -1) return getActiveProfile();
  state.profiles.splice(idx, 1);
  if (state.activeProfileId === profileId) {
    state.activeProfileId = state.profiles[0]?.id || "guest";
    if (state.activeProfileId === "guest") {
      guestData = createEmptyProfileData();
    }
  }
  saveState();
  return getActiveProfile();
}

/* ---------- Settings ---------- */

export function getTheme() {
  return state.settings.theme;
}

export function setTheme(theme) {
  state.settings.theme = theme === "parchment" ? "parchment" : "evening";
  saveState();
  return state.settings.theme;
}

export function getAudioSettings() {
  return { ...state.settings.audio };
}

export function setAudioSettings({ voiceURI, rate }) {
  if (typeof voiceURI === "string") {
    state.settings.audio.voiceURI = voiceURI;
  }
  if (rate !== undefined) {
    state.settings.audio.rate = clampRate(rate);
  }
  saveState();
  return { ...state.settings.audio };
}

export function getPassThreshold() {
  return state.settings.passThreshold;
}

export function setPassThreshold(pct) {
  state.settings.passThreshold = clampThreshold(pct);
  saveState();
  return state.settings.passThreshold;
}

/* ---------- Progress & Leitner Spaced Repetition ---------- */

export function getItemProgress(itemId) {
  const bucket = getActiveBucket();
  const entry = bucket.progress[itemId];
  if (!entry) {
    return {
      stage: "1",
      mastered: false,
      leitnerBox: 0,
      nextReviewAt: null,
      lastPracticedAt: null
    };
  }
  return { ...entry };
}

export function setItemStage(itemId, stage) {
  const bucket = getActiveBucket();
  const prev = bucket.progress[itemId] || {
    stage: "1",
    mastered: false,
    leitnerBox: 0,
    nextReviewAt: null,
    lastPracticedAt: null
  };
  bucket.progress[itemId] = {
    ...prev,
    stage,
    lastPracticedAt: Date.now()
  };
  persistIfTracked();
  return { ...bucket.progress[itemId] };
}

export function recordMasterySuccess(itemId) {
  const bucket = getActiveBucket();
  const prev = bucket.progress[itemId];
  const isFirstMastery = !prev?.mastered;
  const nextBox = isFirstMastery ? 1 : Math.min(4, (prev?.leitnerBox || 1) + 1);
  const nextIntervalDays = BOX_INTERVAL_DAYS[nextBox] || 1;
  const now = Date.now();

  bucket.progress[itemId] = {
    stage: "mastered",
    mastered: true,
    leitnerBox: nextBox,
    nextReviewAt: now + nextIntervalDays * MS_PER_DAY,
    lastPracticedAt: now
  };
  persistIfTracked();

  return {
    isFirstMastery,
    leitnerBox: nextBox,
    nextIntervalDays,
    progress: { ...bucket.progress[itemId] }
  };
}

export function recordNeedsPractice(itemId, dropToStage3 = false) {
  const bucket = getActiveBucket();
  const prev = bucket.progress[itemId] || {};
  const now = Date.now();

  bucket.progress[itemId] = {
    stage: dropToStage3 ? "3" : prev.mastered ? "6" : "3",
    mastered: Boolean(prev.mastered),
    leitnerBox: 1,
    nextReviewAt: now, // Due immediately in Today's Review
    lastPracticedAt: now
  };
  persistIfTracked();
  return { ...bucket.progress[itemId] };
}

export function getDueReviewItemIds(now = Date.now()) {
  const bucket = getActiveBucket();
  return Object.entries(bucket.progress)
    .filter(([, p]) => p && typeof p.nextReviewAt === "number" && p.nextReviewAt <= now)
    .sort((a, b) => a[1].nextReviewAt - b[1].nextReviewAt)
    .map(([id]) => id);
}

/* ---------- Lantern Collection ---------- */

export function awardLantern(itemId, variantId) {
  const bucket = getActiveBucket();
  const existingIdx = bucket.lanterns.findIndex((l) => l.itemId === itemId);
  const record = {
    itemId,
    variantId,
    earnedAt: Date.now()
  };
  if (existingIdx >= 0) {
    bucket.lanterns[existingIdx] = {
      ...bucket.lanterns[existingIdx],
      variantId
    };
  } else {
    bucket.lanterns.push(record);
  }
  persistIfTracked();
  return record;
}

export function getEarnedLanterns() {
  const bucket = getActiveBucket();
  return [...bucket.lanterns].sort((a, b) => a.earnedAt - b.earnedAt);
}

export function getLanternForItem(itemId) {
  const bucket = getActiveBucket();
  return bucket.lanterns.find((l) => l.itemId === itemId) || null;
}

export function getLessonMasteryCount(lessonNum, itemIds) {
  const bucket = getActiveBucket();
  if (Array.isArray(itemIds)) {
    const mastered = itemIds.filter(
      (id) =>
        bucket.progress[id]?.mastered ||
        bucket.lanterns.some((l) => l.itemId === id)
    ).length;
    return { mastered, total: itemIds.length };
  }
  const prefix = `bc1-l${String(lessonNum).padStart(2, "0")}-`;
  const mastered = Object.entries(bucket.progress).filter(
    ([id, p]) => id.startsWith(prefix) && p?.mastered
  ).length;
  return { mastered, total: 0 };
}
