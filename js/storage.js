// Local persistence for child profiles, Guest Mode, progress, Leitner queue, and lanterns.

import { STAGE_ORDER } from "./engine.js";

const STORAGE_KEY = "lantern_memory_v1";
const MS_PER_DAY = 86400000;

const VALID_STAGES = new Set([...STAGE_ORDER, "mastered"]);

const LEGACY_STAGE_MAP = {
  "1": "read",
  "1.5": "backward",
  "2": "first",
  "3": "word",
  "3a": "word",
  "3b": "backward",
  "4": "backward",
  "5": "tile",
  "6": "full",
  mastered: "mastered"
};

function migrateLegacyStage(stage) {
  if (typeof stage !== "string") return "read";
  if (VALID_STAGES.has(stage)) return stage;
  return LEGACY_STAGE_MAP[stage] || "read";
}

function sanitizeScores(rawScores) {
  if (!rawScores || typeof rawScores !== "object") return { scores: {}, changed: false };
  const scores = {};
  let changed = false;
  for (const [key, val] of Object.entries(rawScores)) {
    if (!STAGE_ORDER.includes(key)) {
      changed = true;
      continue;
    }
    const num = Number(val);
    if (!Number.isFinite(num)) {
      changed = true;
      continue;
    }
    const clamped = Math.max(0, Math.min(100, Math.round(num)));
    if (clamped !== val) changed = true;
    scores[key] = clamped;
  }
  return { scores, changed };
}

function stageRank(stageId) {
  if (stageId === "mastered") return STAGE_ORDER.length;
  const idx = STAGE_ORDER.indexOf(stageId);
  return idx === -1 ? 0 : idx;
}

function migrateProfileProgress(progress) {
  if (!progress || typeof progress !== "object") {
    return { progress: {}, changed: false };
  }
  const next = {};
  let changed = false;
  for (const [itemId, entry] of Object.entries(progress)) {
    if (!entry || typeof entry !== "object") {
      changed = true;
      continue;
    }
    const migratedStage = entry.mastered ? "mastered" : migrateLegacyStage(entry.stage);
    const migratedUnlocked =
      entry.mastered || migratedStage === "mastered"
        ? "mastered"
        : migrateLegacyStage(entry.unlockedStage || entry.stage || migratedStage);
    const finalUnlocked =
      stageRank(migratedUnlocked) >= stageRank(migratedStage)
        ? migratedUnlocked
        : migratedStage;
    const { scores, changed: scoresChanged } = sanitizeScores(entry.scores);

    if (
      migratedStage !== entry.stage ||
      finalUnlocked !== entry.unlockedStage ||
      !entry.scores ||
      scoresChanged
    ) {
      changed = true;
    }

    next[itemId] = {
      ...entry,
      stage: migratedStage,
      unlockedStage: finalUnlocked,
      scores
    };
  }
  return { progress: next, changed };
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
  passThreshold: 80,
  parentOverride: false
};

function createEmptyProfileData() {
  return {
    progress: {}, // itemId -> { stage, unlockedStage, scores, mastered, leitnerBox, nextReviewAt, lastPracticedAt }
    lanterns: []  // [{ itemId, variantId, earnedAt }]
  };
}

function createInitialState() {
  const defaultId = "profile-default";
  return {
    version: 2,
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
      passThreshold: DEFAULT_SETTINGS.passThreshold,
      parentOverride: DEFAULT_SETTINGS.parentOverride
    }
  };
}

function safeLoadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createInitialState();

    let needsSave = parsed.version !== 2;

    const profiles = Array.isArray(parsed.profiles)
      ? parsed.profiles.map((p) => {
          const { progress, changed } = migrateProfileProgress(p.progress);
          if (changed) needsSave = true;
          return {
            id: String(p.id || generateId("profile")),
            name: String(p.name || "Reader").slice(0, 32),
            avatar: String(p.avatar || "🕯️"),
            createdAt: Number(p.createdAt || Date.now()),
            progress,
            lanterns: Array.isArray(p.lanterns) ? p.lanterns : []
          };
        })
      : [];

    const activeProfileId =
      parsed.activeProfileId === "guest" ||
      profiles.some((p) => p.id === parsed.activeProfileId)
        ? parsed.activeProfileId
        : profiles[0]?.id || "guest";

    const nextState = {
      version: 2,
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
        ),
        parentOverride: Boolean(parsed.settings?.parentOverride)
      }
    };

    if (needsSave) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      } catch {
        // Ignore storage quota errors gracefully.
      }
    }

    return nextState;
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

function cloneProgress(entry) {
  return {
    stage: entry.stage,
    unlockedStage: entry.unlockedStage,
    scores: { ...(entry.scores || {}) },
    mastered: Boolean(entry.mastered),
    leitnerBox: Number(entry.leitnerBox || 0),
    nextReviewAt: entry.nextReviewAt ?? null,
    lastPracticedAt: entry.lastPracticedAt ?? null
  };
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

export function updateProfile(profileId, { name, avatar } = {}) {
  const profile = state.profiles.find((p) => p.id === profileId);
  if (!profile) {
    throw new Error("Profile not found.");
  }
  if (name !== undefined) {
    const cleanName = String(name || "").trim().slice(0, 32);
    if (!cleanName) {
      throw new Error("Please enter a profile name.");
    }
    profile.name = cleanName;
  }
  if (avatar !== undefined) {
    profile.avatar = String(avatar || profile.avatar || "🕯️");
  }
  saveState();
  return {
    id: profile.id,
    name: profile.name,
    avatar: profile.avatar,
    createdAt: profile.createdAt,
    lanternCount: Array.isArray(profile.lanterns) ? profile.lanterns.length : 0
  };
}

export function switchProfile(profileId) {
  if (profileId === "guest") {
    state.activeProfileId = "guest";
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

export function getParentOverride() {
  return Boolean(state.settings.parentOverride);
}

export function setParentOverride(enabled) {
  state.settings.parentOverride = Boolean(enabled);
  saveState();
  return state.settings.parentOverride;
}

/* ---------- Progress & Leitner Spaced Repetition ---------- */

export function getItemProgress(itemId) {
  const bucket = getActiveBucket();
  const entry = bucket.progress[itemId];
  if (!entry) {
    return {
      stage: "read",
      unlockedStage: "read",
      scores: {},
      mastered: false,
      leitnerBox: 0,
      nextReviewAt: null,
      lastPracticedAt: null
    };
  }
  return cloneProgress(entry);
}

export function setItemStage(itemId, stage) {
  const bucket = getActiveBucket();
  const prev = bucket.progress[itemId] || {
    stage: "read",
    unlockedStage: "read",
    scores: {},
    mastered: false,
    leitnerBox: 0,
    nextReviewAt: null,
    lastPracticedAt: null
  };
  const nextStage = migrateLegacyStage(stage);
  const prevUnlocked = migrateLegacyStage(prev.unlockedStage || prev.stage || "read");
  const nextUnlocked = prev.mastered ? "mastered" : prevUnlocked;

  bucket.progress[itemId] = {
    ...prev,
    stage: prev.mastered ? "mastered" : nextStage,
    unlockedStage: nextUnlocked,
    scores: { ...(prev.scores || {}) },
    lastPracticedAt: Date.now()
  };
  persistIfTracked();
  return cloneProgress(bucket.progress[itemId]);
}

export function recordStagePass(itemId, stageId, score = 100) {
  if (!STAGE_ORDER.includes(stageId)) {
    return getItemProgress(itemId);
  }
  const bucket = getActiveBucket();
  const prev = bucket.progress[itemId] || {
    stage: "read",
    unlockedStage: "read",
    scores: {},
    mastered: false,
    leitnerBox: 0,
    nextReviewAt: null,
    lastPracticedAt: null
  };

  const cleanScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const prevScores = prev.scores || {};
  const bestScore =
    typeof prevScores[stageId] === "number"
      ? Math.max(prevScores[stageId], cleanScore)
      : cleanScore;

  const idx = STAGE_ORDER.indexOf(stageId);
  const nextUnlockedCandidate =
    idx + 1 < STAGE_ORDER.length ? STAGE_ORDER[idx + 1] : "full";
  const currentUnlocked = prev.mastered
    ? "mastered"
    : migrateLegacyStage(prev.unlockedStage || prev.stage || "read");
  const nextUnlocked =
    stageRank(nextUnlockedCandidate) > stageRank(currentUnlocked)
      ? nextUnlockedCandidate
      : currentUnlocked;

  const currentStage = prev.mastered ? "mastered" : migrateLegacyStage(prev.stage || "read");
  const nextStage =
    prev.mastered
      ? "mastered"
      : stageRank(nextUnlockedCandidate) > stageRank(currentStage)
      ? nextUnlockedCandidate
      : currentStage;

  bucket.progress[itemId] = {
    ...prev,
    stage: nextStage,
    unlockedStage: nextUnlocked,
    scores: {
      ...prevScores,
      [stageId]: bestScore
    },
    lastPracticedAt: Date.now()
  };
  persistIfTracked();
  return cloneProgress(bucket.progress[itemId]);
}

export function recordMasterySuccess(itemId, score = null) {
  const bucket = getActiveBucket();
  const prev = bucket.progress[itemId];
  const isFirstMastery = !prev?.mastered;
  const nextBox = isFirstMastery ? 1 : Math.min(4, (prev?.leitnerBox || 1) + 1);
  const nextIntervalDays = BOX_INTERVAL_DAYS[nextBox] || 1;
  const now = Date.now();
  const prevScores = { ...(prev?.scores || {}) };

  if (score !== null && Number.isFinite(Number(score))) {
    const cleanScore = Math.max(0, Math.min(100, Math.round(Number(score))));
    prevScores.full =
      typeof prevScores.full === "number"
        ? Math.max(prevScores.full, cleanScore)
        : cleanScore;
  }

  bucket.progress[itemId] = {
    stage: "mastered",
    unlockedStage: "mastered",
    scores: prevScores,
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
    progress: cloneProgress(bucket.progress[itemId])
  };
}

export function recordNeedsPractice(itemId, dropToWord = false) {
  const bucket = getActiveBucket();
  const prev = bucket.progress[itemId] || {};
  const now = Date.now();
  const prevUnlocked = prev.mastered
    ? "mastered"
    : migrateLegacyStage(prev.unlockedStage || prev.stage || "word");
  const nextUnlocked =
    stageRank(prevUnlocked) >= stageRank("word") ? prevUnlocked : "word";

  bucket.progress[itemId] = {
    stage: dropToWord ? "word" : prev.mastered ? "full" : "word",
    unlockedStage: prev.mastered ? "full" : nextUnlocked,
    scores: { ...(prev.scores || {}) },
    mastered: Boolean(prev.mastered),
    leitnerBox: 1,
    nextReviewAt: now, // Due immediately in Today's Review
    lastPracticedAt: now
  };
  persistIfTracked();
  return cloneProgress(bucket.progress[itemId]);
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
