// Lantern Memory — Main Application Controller & Programmatic SVG Lantern Generator.

import {
  PRAYERS,
  CATECHISM_LESSONS,
  loadCatechismLesson,
  getLoadedLesson,
  findLessonForItemId,
  getItemById,
  resolveItemById
} from "./data.js";

import {
  AVATAR_CHOICES,
  BOX_INTERVAL_DAYS,
  isGuestMode,
  listProfiles,
  getActiveProfile,
  createProfile,
  updateProfile,
  switchProfile,
  deleteProfile,
  getTheme,
  setTheme,
  getAudioSettings,
  setAudioSettings,
  getPassThreshold,
  setPassThreshold,
  getParentOverride,
  setParentOverride,
  getItemProgress,
  setItemStage,
  recordStagePass,
  recordMasterySuccess,
  recordNeedsPractice,
  getDueReviewItemIds,
  awardLantern,
  getEarnedLanterns,
  getLanternForItem,
  getLessonMasteryCount
} from "./storage.js";

import {
  isSpeechSupported,
  getAvailableVoices,
  onVoicesChanged,
  setVoice,
  setRate,
  stopSpeech,
  speakText,
  speakPhrasesSequence,
  playGentleChime
} from "./audio.js";

import {
  STAGE_ORDER,
  STAGE_META,
  FADE_TIERS,
  MAX_WORD_BANK_SIZE,
  MAX_DAILY_REVIEW_ITEMS,
  DAILY_REVIEW_FADE_RATIO,
  getStageMeta,
  getStagesForItem,
  getNextStage,
  getPreviousStage,
  isStageUnlocked,
  getLanternGlowLevel,
  getEffectivePassThreshold,
  computeQuestionAccuracy,
  isAttemptPassing,
  getItemPhrases,
  createFirstLetterSession,
  buildFirstLetterChoices,
  createFadeSession,
  getHiddenIndicesForRatio,
  getHiddenIndicesForTier,
  createRollingWordBank,
  ensureBlankInVisibleBank,
  consumeBankChip,
  consumeBankChipForWord,
  applyWordHint,
  getBackwardChainStep,
  buildScrambleTiles,
  normalizeTileText
} from "./engine.js";

/* =========================================================================
   Programmatic SVG Lantern Generator
   ========================================================================= */

const LANTERN_PALETTES = [
  // Original 12 palettes (preserved for backward compatibility)
  { id: "amber", label: "Warm Amber", glassTop: "#ffe3a3", glassBottom: "#e6942a", glow: "#f5b84f", flame: "#fff7dc" },
  { id: "honey", label: "Golden Honey", glassTop: "#fff0b3", glassBottom: "#d99d26", glow: "#f2c94c", flame: "#fffbe8" },
  { id: "peach", label: "Soft Peach", glassTop: "#ffd6bf", glassBottom: "#e07b55", glow: "#f4a17e", flame: "#fff4eb" },
  { id: "rose", label: "Evening Rose", glassTop: "#ffd1df", glassBottom: "#cf5d80", glow: "#e98ba9", flame: "#fff2f6" },
  { id: "coral", label: "Dawn Coral", glassTop: "#ffc9b9", glassBottom: "#d95e4c", glow: "#ed8a78", flame: "#fff2ee" },
  { id: "jade", label: "Quiet Jade", glassTop: "#c8f7df", glassBottom: "#3d9e77", glow: "#6bd4a6", flame: "#f1fff8" },
  { id: "teal", label: "Harbor Teal", glassTop: "#c3f2f4", glassBottom: "#2f8c99", glow: "#66cbd4", flame: "#efffff" },
  { id: "azure", label: "Vespers Azure", glassTop: "#cbe4ff", glassBottom: "#3e7cc2", glow: "#74aef0", flame: "#f0f7ff" },
  { id: "lavender", label: "Twilight Lavender", glassTop: "#e3d6ff", glassBottom: "#7b61bd", glow: "#ab94eb", flame: "#f7f3ff" },
  { id: "ivory", label: "Pearl Ivory", glassTop: "#fffdf5", glassBottom: "#d7c9a7", glow: "#efe3c5", flame: "#ffffff" },
  { id: "emerald", label: "Olive Emerald", glassTop: "#d2f5cb", glassBottom: "#4c9646", glow: "#80cf78", flame: "#f4fff2" },
  { id: "plum", label: "Cloister Plum", glassTop: "#f0cde8", glassBottom: "#9a4f8b", glow: "#c983ba", flame: "#fff2fc" },
  // 24 expanded palettes across the full color wheel
  { id: "gold", label: "Sunlit Gold", glassTop: "#fff4b8", glassBottom: "#c99614", glow: "#f7d154", flame: "#fffdf0" },
  { id: "saffron", label: "Warm Saffron", glassTop: "#ffe99e", glassBottom: "#d47e1c", glow: "#f5b041", flame: "#fff9e6" },
  { id: "marigold", label: "Bright Marigold", glassTop: "#ffe196", glassBottom: "#e67f12", glow: "#faa93c", flame: "#fff7e0" },
  { id: "apricot", label: "Soft Apricot", glassTop: "#ffdfc2", glassBottom: "#db864b", glow: "#f7b279", flame: "#fff5ec" },
  { id: "tangerine", label: "Sweet Tangerine", glassTop: "#ffd0ad", glassBottom: "#d95f1e", glow: "#f28e4b", flame: "#fff2e8" },
  { id: "copper", label: "Burnished Copper", glassTop: "#f7cbb2", glassBottom: "#b85c38", glow: "#d98962", flame: "#fff1e8" },
  { id: "crimson", label: "Chapel Crimson", glassTop: "#ffc2c8", glassBottom: "#b52f3e", glow: "#e0606e", flame: "#fff0f2" },
  { id: "ruby", label: "Deep Ruby", glassTop: "#ffb8c6", glassBottom: "#9c2240", glow: "#d45370", flame: "#fff0f3" },
  { id: "scarlet", label: "Ember Scarlet", glassTop: "#ffc4b8", glassBottom: "#cc3a2b", glow: "#eb6f5e", flame: "#fff1ed" },
  { id: "blush", label: "Petal Blush", glassTop: "#ffe0ea", glassBottom: "#d9829d", glow: "#f2acc2", flame: "#fff7fa" },
  { id: "magenta", label: "Royal Magenta", glassTop: "#ffc4ee", glassBottom: "#b33690", glow: "#de6bc0", flame: "#fff0fb" },
  { id: "berry", label: "Mulberry Berry", glassTop: "#f0c2dc", glassBottom: "#8f3269", glow: "#bf6399", flame: "#fff0f8" },
  { id: "orchid", label: "Soft Orchid", glassTop: "#f3d4ff", glassBottom: "#a85cc2", glow: "#cf8fe6", flame: "#fcf2ff" },
  { id: "amethyst", label: "Dusk Amethyst", glassTop: "#e6ccff", glassBottom: "#7a3fb0", glow: "#ab74db", flame: "#f8f0ff" },
  { id: "violet", label: "Starlight Violet", glassTop: "#dfd4ff", glassBottom: "#5c42b8", glow: "#9278e8", flame: "#f5f2ff" },
  { id: "indigo", label: "Midnight Indigo", glassTop: "#cdd4ff", glassBottom: "#3d4ca3", glow: "#7482d9", flame: "#f0f2ff" },
  { id: "cobalt", label: "Deep Cobalt", glassTop: "#c4d9ff", glassBottom: "#2a5ab5", glow: "#638ee0", flame: "#edf3ff" },
  { id: "sapphire", label: "Clear Sapphire", glassTop: "#c2e0ff", glassBottom: "#2167ab", glow: "#5a9bd9", flame: "#edf6ff" },
  { id: "cerulean", label: "Sky Cerulean", glassTop: "#c2ecff", glassBottom: "#217db5", glow: "#5db5e6", flame: "#edfaff" },
  { id: "sky", label: "Morning Sky", glassTop: "#d6f0ff", glassBottom: "#4c99cc", glow: "#85c7f2", flame: "#f2faff" },
  { id: "aqua", label: "Crystal Aqua", glassTop: "#c4fff9", glassBottom: "#269994", glow: "#63d4ce", flame: "#edfffd" },
  { id: "mint", label: "Cool Mint", glassTop: "#d1ffe6", glassBottom: "#3ba173", glow: "#73d6a7", flame: "#f2fff8" },
  { id: "sage", label: "Cloister Sage", glassTop: "#dff0d8", glassBottom: "#618c5d", glow: "#92bd8d", flame: "#f6fcf4" },
  { id: "champagne", label: "Soft Champagne", glassTop: "#fff4d9", glassBottom: "#c4a36e", glow: "#e6c997", flame: "#fffaf0" }
];

const LANTERN_FRAMES = [
  { id: "classic", label: "Classic" },
  { id: "hex", label: "Faceted" },
  { id: "globe", label: "Globe" },
  { id: "chapel", label: "Chapel" }
];

const LANTERN_METALS = [
  { id: "gold", stroke: "#d9b066", dark: "#8e6d32" },
  { id: "bronze", stroke: "#b8875a", dark: "#69452a" },
  { id: "slate", stroke: "#9ba8bd", dark: "#4b5769" }
];

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeVariantId(paletteId, frameId, metalId) {
  return `${paletteId}_${frameId}_${metalId}`;
}

export function parseLanternVariant(variantId) {
  const [pId, fId, mId] = String(variantId || "").split("_");
  const palette = LANTERN_PALETTES.find((p) => p.id === pId) || LANTERN_PALETTES[0];
  const frame = LANTERN_FRAMES.find((f) => f.id === fId) || LANTERN_FRAMES[0];
  const metal = LANTERN_METALS.find((m) => m.id === mId) || LANTERN_METALS[0];
  return {
    id: makeVariantId(palette.id, frame.id, metal.id),
    palette,
    frame,
    metal
  };
}

function getThreeLanternChoices(itemId) {
  const h = hashString(String(itemId || "lantern"));
  const basePalette = h % LANTERN_PALETTES.length;
  const stride = [7, 11, 13, 17][(h >>> 12) % 4];
  const baseFrame = (h >>> 4) % LANTERN_FRAMES.length;
  const baseMetal = (h >>> 8) % LANTERN_METALS.length;

  return [0, 1, 2].map((offset) => {
    const palette = LANTERN_PALETTES[(basePalette + offset * stride) % LANTERN_PALETTES.length];
    const frame = LANTERN_FRAMES[(baseFrame + offset) % LANTERN_FRAMES.length];
    const metal = LANTERN_METALS[(baseMetal + offset) % LANTERN_METALS.length];
    return parseLanternVariant(makeVariantId(palette.id, frame.id, metal.id));
  });
}

let svgCounter = 0;

function renderLanternSvg(variantId, { size = 84, lit = true, glow = true, glowOpacity = 0.48 } = {}) {
  svgCounter += 1;
  const uid = `lg${svgCounter}`;
  const { palette, frame, metal } = parseLanternVariant(variantId);
  const w = Math.round(size);
  const h = Math.round(size * 1.25);

  const glassBody =
    frame.id === "globe"
      ? `<ellipse cx="40" cy="54" rx="22" ry="24" fill="url(#${uid}-g)" stroke="${metal.stroke}" stroke-width="2.5"/>
         <path d="M24 41 Q40 47 56 41 M24 67 Q40 61 56 67" fill="none" stroke="${metal.dark}" stroke-width="1.5" opacity="0.65"/>`
      : frame.id === "hex"
      ? `<polygon points="24,33 56,33 63,54 54,77 26,77 17,54" fill="url(#${uid}-g)" stroke="${metal.stroke}" stroke-width="2.5" stroke-linejoin="round"/>
         <line x1="40" y1="33" x2="40" y2="77" stroke="${metal.stroke}" stroke-width="1.5" opacity="0.72"/>
         <line x1="29" y1="33" x2="29" y2="77" stroke="${metal.dark}" stroke-width="1.2" opacity="0.5"/>
         <line x1="51" y1="33" x2="51" y2="77" stroke="${metal.dark}" stroke-width="1.2" opacity="0.5"/>`
      : frame.id === "chapel"
      ? `<path d="M23 77 L23 44 Q23 30 40 28 Q57 30 57 44 L57 77 Z" fill="url(#${uid}-g)" stroke="${metal.stroke}" stroke-width="2.5" stroke-linejoin="round"/>
         <path d="M32 77 L32 45 Q32 37 40 35 Q48 37 48 45 L48 77" fill="none" stroke="${metal.stroke}" stroke-width="1.5" opacity="0.75"/>`
      : `<rect x="22" y="33" width="36" height="44" rx="6" fill="url(#${uid}-g)" stroke="${metal.stroke}" stroke-width="2.5"/>
         <line x1="34" y1="33" x2="34" y2="77" stroke="${metal.stroke}" stroke-width="1.5" opacity="0.7"/>
         <line x1="46" y1="33" x2="46" y2="77" stroke="${metal.stroke}" stroke-width="1.5" opacity="0.7"/>`;

  const flameMarkup = lit
    ? `<ellipse cx="40" cy="59" rx="10" ry="12" fill="${palette.flame}" opacity="0.32"/>
       <path d="M40 44 C45 51, 47 58, 40 65 C33 58, 35 51, 40 44 Z" fill="${palette.flame}"/>
       <ellipse cx="40" cy="59" rx="2.8" ry="4" fill="#fff"/>`
    : "";

  const glowMarkup =
    lit && glow
      ? `<circle cx="40" cy="55" r="32" fill="url(#${uid}-halo)"/>`
      : "";

  return `
    <svg width="${w}" height="${h}" viewBox="0 0 80 100" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="${uid}-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${palette.glow}" stop-opacity="${glowOpacity}"/>
          <stop offset="100%" stop-color="${palette.glow}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${uid}-g" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${lit ? palette.glassTop : "#465163"}" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="${lit ? palette.glassBottom : "#28303e"}" stop-opacity="0.92"/>
        </linearGradient>
      </defs>
      ${glowMarkup}
      <line x1="40" y1="0" x2="40" y2="13" stroke="${metal.stroke}" stroke-width="2" stroke-linecap="round"/>
      <circle cx="40" cy="17" r="4.5" fill="none" stroke="${metal.stroke}" stroke-width="2.2"/>
      <path d="M27 31 Q40 16 53 31 Z" fill="${metal.dark}" stroke="${metal.stroke}" stroke-width="2" stroke-linejoin="round"/>
      ${glassBody}
      ${flameMarkup}
      <rect x="19" y="76" width="42" height="6" rx="3" fill="${metal.dark}" stroke="${metal.stroke}" stroke-width="1.8"/>
      <path d="M31 82 L49 82 L44 89 L36 89 Z" fill="${metal.dark}" stroke="${metal.stroke}" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>
  `.trim();
}

/* =========================================================================
   Application State
   ========================================================================= */

const appEl = document.getElementById("app");
const modalRoot = document.getElementById("modal-root");
const toastRoot = document.getElementById("toast-root");

const PARENT_HOLD_MS = 2000;

const ui = {
  tab: "prayers", // "prayers" | "catechism" | "shelf"
  view: "list",   // "list" | "practice"
  selectedLesson: null,
  lessonLoading: false,
  lessonError: "",

  // Active Practice Item
  activeItem: null,
  activeStage: "read",
  reviewMode: false,
  reviewQueue: [],
  returnTo: null, // { tab, selectedLesson }

  // Stage 1: Read & Echo
  readCompletedCount: 0,
  readPassed: false,
  speakingPhraseIdx: -1,
  isReadingAll: false,
  echoActive: false,
  readHint: "",

  // Stage 2: Backward Chaining (Progressive Backward Reading Passes)
  chainStep: 1,
  backwardPassProgress: 0,
  backwardFeedback: "",
  backwardFeedbackOk: false,
  backwardComplete: false,

  // Stage 3: Tile Scramble
  scrambleData: null,
  placedTileIds: [],
  tileMissedSlots: new Set(),
  tileWrongIds: new Set(),
  scrambleFeedback: "",
  scrambleFeedbackOk: false,
  shakingTileId: null,
  scrambleComplete: false,
  tilePassed: false,

  // Stage 4: First-Letter Word Builder
  firstSession: null,
  firstSlotIdx: 0,
  firstMode: "pick", // "pick" | "type"
  firstChoices: [],
  firstMissedSlots: new Set(),
  firstWrongChoiceIds: new Set(),
  firstShakingId: null,
  firstFeedback: "",
  firstFeedbackOk: false,
  firstComplete: false,
  firstPassed: false,

  // Stage 5: Word Fade (Rolling Max-7 Word Bank Quiz)
  fadeSession: null,
  fadeTier: 0,
  wordMissedSlots: new Set(),
  wordWrongBankIds: new Set(),
  wordFilled: {}, // wordIndex -> true
  wordHints: {},  // wordIndex -> 0 | 1 | 2
  wordBankState: null, // { visible, queue, maxVisible }
  wordActiveBlankIdx: null,
  wordShakingBankId: null,
  wordFeedback: "",
  wordFeedbackOk: false,
  wordRoundComplete: false,
  wordStagePassed: false,

  // Stage 6: Full Recall (Solo Rolling Max-7 Word Bank + Parent Gate)
  fullMode: "solo", // "solo" | "parent"
  fullSession: null,
  fullHiddenSet: new Set(),
  fullFilled: {},
  fullBankState: null,
  fullActiveBlankIdx: null,
  fullShakingBankId: null,
  fullMissedSlots: new Set(),
  fullWrongBankIds: new Set(),
  fullFeedback: "",
  fullFeedbackOk: false,
  fullComplete: false,
  fullFailed: false,
  recallRevealed: false,
  recallOutcome: null, // null | { title, message }

  // Parent Hold Verification State
  parentHoldRaf: null,
  parentHoldStart: 0,
  parentHoldActive: false,
  parentHoldHint: "",

  // Modals
  modal: null, // null | "profiles" | "settings" | "lantern-picker"
  lanternPickerItem: null,
  newProfileName: "",
  newProfileAvatar: AVATAR_CHOICES[0],
  editingProfileId: null,
  editProfileName: "",
  editProfileAvatar: AVATAR_CHOICES[0]
};

let toastTimer = null;
const shelfLessonLoads = new Set();

function ensureShelfLessonsLoaded() {
  const lanterns = getEarnedLanterns();
  const toLoad = [];
  for (const entry of lanterns) {
    const lessonNum = findLessonForItemId(entry.itemId);
    if (lessonNum === null) continue;
    if (getLoadedLesson(lessonNum) || shelfLessonLoads.has(lessonNum)) continue;
    shelfLessonLoads.add(lessonNum);
    toLoad.push(lessonNum);
  }
  if (toLoad.length === 0) return;
  Promise.allSettled(toLoad.map((n) => loadCatechismLesson(n))).then(() => {
    if (ui.view === "list" && ui.tab === "shelf") render();
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message) {
  if (toastTimer) clearTimeout(toastTimer);
  toastRoot.innerHTML = `<div class="toast" role="status">${escapeHtml(message)}</div>`;
  toastTimer = setTimeout(() => {
    toastRoot.innerHTML = "";
  }, 2800);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

function getContextItemsFor(item) {
  if (!item) return [];
  if (item.track === "prayers") return PRAYERS;
  if (item.track === "catechism") {
    return getLoadedLesson(item.lesson)?.items || [];
  }
  return [];
}

function stageBadgeLabel(progress) {
  if (!progress) return "Stage 1 · Read";
  if (progress.mastered || progress.stage === "mastered") {
    const box = progress.leitnerBox || 1;
    return `Mastered · Box ${box}`;
  }
  const meta = STAGE_META[progress.stage] || STAGE_META.read;
  return `Stage ${meta.index} · ${meta.shortLabel}`;
}

function cancelParentHold(showHint = false) {
  if (ui.parentHoldRaf !== null) {
    cancelAnimationFrame(ui.parentHoldRaf);
    ui.parentHoldRaf = null;
  }
  const wasActive = ui.parentHoldActive;
  ui.parentHoldActive = false;
  ui.parentHoldStart = 0;

  const fillEl = document.querySelector(".hold-verify-fill");
  if (fillEl) fillEl.style.width = "0%";
  const btnEl = document.getElementById("parent-hold-btn");
  if (btnEl) btnEl.classList.remove("holding");

  if (showHint && wasActive) {
    ui.parentHoldHint = "Hold for 2 full seconds to verify.";
    const hintEl = document.getElementById("parent-hold-hint");
    if (hintEl) hintEl.textContent = ui.parentHoldHint;
  }
}

function findNextUnfilledBlank(hiddenSet, filledMap) {
  if (!hiddenSet) return null;
  const ordered = [...hiddenSet].sort((a, b) => a - b);
  for (const idx of ordered) {
    if (!filledMap[idx]) return idx;
  }
  return null;
}

function findNextUnfilledBlankIndex() {
  if (!ui.fadeSession) return null;
  const hiddenSet = getHiddenIndicesForTier(ui.fadeSession, ui.fadeTier);
  return findNextUnfilledBlank(hiddenSet, ui.wordFilled);
}

function setupWordFadeRound(item, tierIndex) {
  if (!ui.fadeSession) {
    ui.fadeSession = createFadeSession(item);
  }
  ui.fadeTier = Math.max(0, Math.min(FADE_TIERS.length - 1, tierIndex));
  const hiddenSet = getHiddenIndicesForTier(ui.fadeSession, ui.fadeTier);
  ui.wordMissedSlots = new Set();
  ui.wordWrongBankIds = new Set();
  ui.wordFilled = {};
  ui.wordHints = {};
  ui.wordBankState = createRollingWordBank(
    ui.fadeSession,
    hiddenSet,
    MAX_WORD_BANK_SIZE,
    getContextItemsFor(item)
  );
  ui.wordActiveBlankIdx = findNextUnfilledBlankIndex();
  if (ui.wordActiveBlankIdx !== null) {
    ensureBlankInVisibleBank(
      ui.wordBankState,
      ui.wordActiveBlankIdx,
      ui.fadeSession.words[ui.wordActiveBlankIdx]?.normalized
    );
  }
  ui.wordShakingBankId = null;
  ui.wordFeedback = "";
  ui.wordFeedbackOk = false;
  ui.wordRoundComplete = ui.wordActiveBlankIdx === null;
  ui.wordStagePassed = false;
}

function setupFullRecallSolo(item) {
  ui.fullSession = createFadeSession(item);
  ui.fullHiddenSet = ui.reviewMode
    ? getHiddenIndicesForRatio(ui.fullSession, DAILY_REVIEW_FADE_RATIO)
    : new Set(ui.fullSession.selectableIndices);
  ui.fullFilled = {};
  ui.fullBankState = createRollingWordBank(
    ui.fullSession,
    ui.fullHiddenSet,
    MAX_WORD_BANK_SIZE,
    getContextItemsFor(item)
  );
  ui.fullActiveBlankIdx = findNextUnfilledBlank(ui.fullHiddenSet, ui.fullFilled);
  if (ui.fullActiveBlankIdx !== null) {
    ensureBlankInVisibleBank(
      ui.fullBankState,
      ui.fullActiveBlankIdx,
      ui.fullSession.words[ui.fullActiveBlankIdx]?.normalized
    );
  }
  ui.fullShakingBankId = null;
  ui.fullMissedSlots = new Set();
  ui.fullWrongBankIds = new Set();
  ui.fullFeedback = "";
  ui.fullFeedbackOk = false;
  ui.fullComplete = ui.fullActiveBlankIdx === null;
  ui.fullFailed = false;
}

function initStageState(item, stage) {
  stopSpeech();
  cancelParentHold(false);

  ui.activeItem = item;
  ui.activeStage = stage;
  ui.speakingPhraseIdx = -1;
  ui.isReadingAll = false;
  ui.echoActive = false;
  ui.readHint = "";
  ui.parentHoldHint = "";

  const phrases = getItemPhrases(item);
  const contextItems = getContextItemsFor(item);

  if (stage === "read") {
    ui.readCompletedCount = 0;
    ui.readPassed = false;
  } else if (stage === "backward") {
    ui.chainStep = 1;
    ui.backwardPassProgress = 0;
    ui.backwardFeedback = "";
    ui.backwardFeedbackOk = false;
    ui.backwardComplete = false;
  } else if (stage === "tile") {
    ui.scrambleData = buildScrambleTiles(item);
    ui.placedTileIds = [];
    ui.tileMissedSlots = new Set();
    ui.tileWrongIds = new Set();
    ui.scrambleFeedback = "";
    ui.scrambleFeedbackOk = false;
    ui.shakingTileId = null;
    ui.scrambleComplete = false;
    ui.tilePassed = false;
  } else if (stage === "first") {
    ui.firstSession = createFirstLetterSession(item);
    ui.firstSlotIdx = 0;
    ui.firstMissedSlots = new Set();
    ui.firstWrongChoiceIds = new Set();
    ui.firstShakingId = null;
    ui.firstFeedback = "";
    ui.firstFeedbackOk = false;
    ui.firstComplete = ui.firstSession.slotIndices.length === 0;
    ui.firstPassed = ui.firstComplete;
    const activeWordIdx = ui.firstSession.slotIndices[0];
    ui.firstChoices =
      activeWordIdx !== undefined
        ? buildFirstLetterChoices(ui.firstSession, activeWordIdx, contextItems)
        : [];
  } else if (stage === "word") {
    ui.fadeSession = createFadeSession(item);
    setupWordFadeRound(item, 0);
  } else if (stage === "full") {
    ui.fullMode = "solo";
    setupFullRecallSolo(item);
    ui.recallRevealed = false;
    ui.recallOutcome = null;
  }
}

/* =========================================================================
   Navigation & Actions
   ========================================================================= */

function openPractice(item, stageOverride = null, { reviewMode = false } = {}) {
  if (!item) return;
  const stages = getStagesForItem(item);
  const progress = getItemProgress(item.id);
  const parentOverride = getParentOverride();
  let targetStage = stageOverride;

  if (!targetStage) {
    if (progress.stage === "mastered") {
      targetStage = "full";
    } else if (stages.includes(progress.stage)) {
      targetStage = progress.stage;
    } else {
      targetStage = stages[0];
    }
  }
  if (!stages.includes(targetStage)) {
    targetStage = stages[0];
  }
  if (!isStageUnlocked(progress, targetStage, parentOverride)) {
    targetStage = stages[0];
  }

  if (ui.view !== "practice") {
    ui.returnTo = { tab: ui.tab, selectedLesson: ui.selectedLesson };
  }
  ui.reviewMode = reviewMode;
  ui.view = "practice";
  initStageState(item, targetStage);
  if (!reviewMode && !progress.mastered && targetStage !== "full") {
    setItemStage(item.id, targetStage);
  }
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function exitPractice() {
  stopSpeech();
  cancelParentHold(false);
  ui.view = "list";
  ui.activeItem = null;
  ui.reviewMode = false;
  if (ui.returnTo) {
    ui.tab = ui.returnTo.tab;
    ui.selectedLesson = ui.returnTo.selectedLesson;
  }
  render();
}

function changeStage(nextStage, { bypassLock = false } = {}) {
  if (!ui.activeItem) return;
  const stages = getStagesForItem(ui.activeItem);
  if (!stages.includes(nextStage)) return;

  const progress = getItemProgress(ui.activeItem.id);
  const parentOverride = getParentOverride() || bypassLock;
  if (!isStageUnlocked(progress, nextStage, parentOverride)) {
    const targetMeta = getStageMeta(ui.activeItem, nextStage);
    const prevStage = getPreviousStage(ui.activeItem, nextStage);
    const prevMeta = getStageMeta(ui.activeItem, prevStage || "read");
    showToast(`Pass Stage ${prevMeta.index} (${prevMeta.shortLabel}) to unlock Stage ${targetMeta.index} (${targetMeta.shortLabel})!`);
    return;
  }

  initStageState(ui.activeItem, nextStage);
  if (!progress.mastered) {
    setItemStage(ui.activeItem.id, nextStage);
  }
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function openLesson(lessonNumber) {
  ui.selectedLesson = lessonNumber;
  ui.lessonError = "";
  const cached = getLoadedLesson(lessonNumber);
  if (cached) {
    ui.lessonLoading = false;
    render();
    return;
  }

  ui.lessonLoading = true;
  render();
  try {
    await loadCatechismLesson(lessonNumber);
    ui.lessonError = "";
  } catch (err) {
    ui.lessonError = err?.message || "Could not load this lesson.";
  } finally {
    ui.lessonLoading = false;
    render();
  }
}

async function startTodaysReview() {
  const dueIds = getDueReviewItemIds();
  if (!dueIds.length) {
    showToast("No items are due for review right now!");
    return;
  }
  ui.reviewQueue = dueIds.slice(0, MAX_DAILY_REVIEW_ITEMS);
  const firstId = ui.reviewQueue[0];
  try {
    const item = await resolveItemById(firstId);
    if (!item) {
      showToast("Could not find the next review item.");
      return;
    }
    openPractice(item, "full", { reviewMode: true });
  } catch (err) {
    showToast(err?.message || "Could not load lesson for review.");
  }
}

async function advanceReviewQueueOrExit() {
  if (!ui.activeItem) {
    exitPractice();
    return;
  }
  ui.reviewQueue = ui.reviewQueue.filter((id) => id !== ui.activeItem.id);
  if (ui.reviewQueue.length === 0) {
    showToast("Today's Review is complete!");
    exitPractice();
    return;
  }
  try {
    const nextItem = await resolveItemById(ui.reviewQueue[0]);
    if (nextItem) {
      openPractice(nextItem, "full", { reviewMode: true });
    } else {
      exitPractice();
    }
  } catch {
    exitPractice();
  }
}

function completeFullRecallMastery(item, score) {
  if (!item) return;
  const cleanScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  recordStagePass(item.id, "full", cleanScore);
  const result = recordMasterySuccess(item.id, cleanScore);
  playGentleChime();

  const hasLantern = Boolean(getLanternForItem(item.id));
  ui.fullComplete = true;
  ui.fullFailed = false;

  if (result.isFirstMastery || !hasLantern) {
    ui.lanternPickerItem = item;
    ui.modal = "lantern-picker";
    ui.recallOutcome = {
      title: `Mastered at ${cleanScore}%!`,
      message: `Added to Leitner Box ${result.leitnerBox} · next review in ${result.nextIntervalDays} day.`
    };
  } else {
    ui.recallOutcome = {
      title: `Bright and steady! (${cleanScore}% · Box ${result.leitnerBox})`,
      message: `Next review in ${result.nextIntervalDays} ${result.nextIntervalDays === 1 ? "day" : "days"}.`
    };
    showToast(`Moved to Box ${result.leitnerBox}`);
  }
  render();
}

/* =========================================================================
   Render Helpers
   ========================================================================= */

function renderHeader() {
  const profile = getActiveProfile();
  const theme = getTheme();
  const isLight = theme === "parchment";
  const themeIcon = isLight ? "☀️" : "🌙";
  const themeLabel = isLight ? "Light" : "Dark";
  const nextThemeLabel = isLight ? "Dark" : "Light";

  return `
    <header class="top-bar">
      <button type="button" class="brand" data-action="go-home" aria-label="Lantern Memory home">
        <span class="brand-mark">${renderLanternSvg("amber_classic_gold", { size: 32, lit: true, glow: true })}</span>
        <span>
          <span class="brand-title">Lantern Memory</span>
          <span class="brand-subtitle">Prayers &amp; Baltimore Catechism I</span>
        </span>
      </button>

      <div class="top-actions">
        <button type="button" class="pill-btn" data-action="open-profiles" aria-label="Profile: ${escapeHtml(profile.name)}. Switch child profile.">
          <span class="pill-label">Profile:</span>
          <span aria-hidden="true">${escapeHtml(profile.avatar)}</span>
          <span>${escapeHtml(profile.name)}</span>
          ${profile.isGuest ? `<span class="guest-tag">Untracked</span>` : ""}
        </button>

        <button type="button" class="pill-btn icon-only" data-action="open-settings" title="Audio &amp; Reading Settings" aria-label="Audio and reading settings">
          <span aria-hidden="true">⚙️</span>
        </button>

        <button type="button" class="pill-btn" data-action="toggle-theme" title="Switch to ${nextThemeLabel} theme" aria-label="Theme: ${themeLabel}. Switch to ${nextThemeLabel} theme.">
          <span class="pill-label">Theme:</span>
          <span aria-hidden="true">${themeIcon}</span>
          <span>${themeLabel}</span>
        </button>
      </div>
    </header>
  `;
}

function renderTabs() {
  const lanterns = getEarnedLanterns();
  return `
    <nav class="tab-nav" aria-label="Primary sections">
      <button type="button" class="tab-btn ${ui.tab === "prayers" ? "active" : ""}" data-action="switch-tab" data-tab="prayers">
        <span aria-hidden="true">🙏</span>
        <span>Prayers</span>
      </button>
      <button type="button" class="tab-btn ${ui.tab === "catechism" ? "active" : ""}" data-action="switch-tab" data-tab="catechism">
        <span aria-hidden="true">📖</span>
        <span>Catechism</span>
      </button>
      <button type="button" class="tab-btn ${ui.tab === "shelf" ? "active" : ""}" data-action="switch-tab" data-tab="shelf">
        <span aria-hidden="true">🏮</span>
        <span>Lantern Shelf</span>
        ${lanterns.length > 0 ? `<span class="tab-badge">${lanterns.length}</span>` : ""}
      </button>
    </nav>
  `;
}

function renderReviewBanner() {
  const dueIds = getDueReviewItemIds();
  if (dueIds.length === 0) return "";
  const sessionCount = Math.min(dueIds.length, MAX_DAILY_REVIEW_ITEMS);
  const label =
    dueIds.length > MAX_DAILY_REVIEW_ITEMS
      ? `${sessionCount} items ready for Today's Review (${dueIds.length} due · max ${MAX_DAILY_REVIEW_ITEMS}/day)`
      : sessionCount === 1
      ? "1 item ready for Today's Review"
      : `${sessionCount} items ready for Today's Review`;

  return `
    <section class="review-banner" aria-label="Today's Review">
      <div class="review-banner-info">
        <span style="font-size:1.6rem" aria-hidden="true">🕯️</span>
        <div>
          <h2 class="review-banner-title">${escapeHtml(label)}</h2>
          <p class="review-banner-sub">Keep your lit lanterns bright with a quick 50% word-fade review.</p>
        </div>
      </div>
      <button type="button" class="btn btn-primary" data-action="start-review">
        Start Review
      </button>
    </section>
  `;
}

function renderItemCard(item) {
  const progress = getItemProgress(item.id);
  const lantern = getLanternForItem(item.id);
  const phraseCount = getItemPhrases(item).length;
  const wordCount = item.text.trim().split(/\s+/).filter(Boolean).length;
  const isMastered = Boolean(progress.mastered || lantern);
  const tileLabel = wordCount <= 7 ? "Word Tiles" : "Phrase Tiles";

  return `
    <button type="button" class="item-card" data-action="open-item" data-item-id="${escapeHtml(item.id)}">
      <div class="item-card-top">
        <div>
          <h3 class="item-card-title">${escapeHtml(item.title)}</h3>
          <p class="item-card-prompt">${escapeHtml(item.prompt)}</p>
        </div>
        <div class="mini-lantern">
          ${
            lantern
              ? renderLanternSvg(lantern.variantId, { size: 34, lit: true, glow: true })
              : renderLanternSvg("ivory_classic_slate", { size: 30, lit: false, glow: false })
          }
        </div>
      </div>
      <div class="item-card-meta">
        <span class="chip ${isMastered ? "chip-success" : "chip-accent"}">
          ${escapeHtml(stageBadgeLabel(progress))}
        </span>
        <span class="chip">${wordCount} words</span>
        <span class="chip">${phraseCount} ${phraseCount === 1 ? "phrase" : "phrases"}</span>
        <span class="chip">${tileLabel}</span>
      </div>
    </button>
  `;
}

function renderPrayersView() {
  return `
    ${renderReviewBanner()}
    <div class="section-header">
      <div>
        <h1 class="section-title">Prayers</h1>
        <p class="section-subtitle">Pass each objective stage from Read &amp; Echo to Full Recall to light a lantern.</p>
      </div>
    </div>
    <div class="card-grid">
      ${PRAYERS.map(renderItemCard).join("")}
    </div>
  `;
}

function renderCatechismView() {
  if (ui.selectedLesson === null) {
    return `
      ${renderReviewBanner()}
      <div class="section-header">
        <div>
          <h1 class="section-title">Baltimore Catechism I</h1>
          <p class="section-subtitle">Select a lesson to practice with pass-to-unlock mastery stages.</p>
        </div>
      </div>
      <div class="card-grid">
        ${CATECHISM_LESSONS.map((lesson) => {
          const cached = getLoadedLesson(lesson.lesson);
          const itemIds = cached ? cached.items.map((i) => i.id) : null;
          const counts = getLessonMasteryCount(lesson.lesson, itemIds);
          const total = cached ? cached.items.length : lesson.itemCount;
          const pct = total > 0 ? Math.min(100, Math.round((counts.mastered / total) * 100)) : 0;

          return `
            <button type="button" class="item-card" data-action="open-lesson" data-lesson="${lesson.lesson}">
              <div class="item-card-top">
                <div>
                  <span class="practice-kicker">Lesson ${String(lesson.lesson).padStart(2, "0")}</span>
                  <h3 class="item-card-title">${escapeHtml(lesson.title)}</h3>
                  <p class="item-card-prompt">${total} Q&amp;A items · tap to load lesson</p>
                </div>
                <div class="mini-lantern">
                  ${renderLanternSvg("amber_chapel_gold", { size: 32, lit: counts.mastered > 0, glow: counts.mastered > 0 })}
                </div>
              </div>
              <div>
                <div class="item-card-meta" style="margin-bottom:8px;">
                  <span class="chip ${counts.mastered === total && total > 0 ? "chip-success" : "chip-accent"}">
                    ${counts.mastered}/${total} lanterns lit
                  </span>
                </div>
                <div class="progress-track" aria-hidden="true">
                  <div class="progress-fill" style="width:${pct}%"></div>
                </div>
              </div>
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  const lessonMeta = CATECHISM_LESSONS.find((l) => l.lesson === ui.selectedLesson);
  const backHeader = `
    <div class="back-row">
      <button type="button" class="btn btn-sm" data-action="close-lesson">← All Lessons</button>
      ${
        lessonMeta?.sourceUrl
          ? `<a class="btn btn-sm btn-ghost" href="${escapeHtml(lessonMeta.sourceUrl)}" target="_blank" rel="noopener noreferrer">CLAA Source ↗</a>`
          : ""
      }
    </div>
  `;

  if (ui.lessonLoading) {
    return `
      ${backHeader}
      <div class="state-panel">
        <p style="font-size:1.1rem;margin:0;">Loading Lesson ${String(ui.selectedLesson).padStart(2, "0")}…</p>
      </div>
    `;
  }

  if (ui.lessonError) {
    return `
      ${backHeader}
      <div class="state-panel error">
        <h2 style="margin:0 0 8px;font-family:var(--font-serif);">Couldn't Load Lesson</h2>
        <p style="margin:0 0 14px;">${escapeHtml(ui.lessonError)}</p>
        <button type="button" class="btn btn-primary" data-action="open-lesson" data-lesson="${ui.selectedLesson}">
          Try Again
        </button>
      </div>
    `;
  }

  const payload = getLoadedLesson(ui.selectedLesson);
  const items = payload?.items || [];
  const counts = getLessonMasteryCount(ui.selectedLesson, items.map((i) => i.id));

  return `
    ${renderReviewBanner()}
    ${backHeader}
    <div class="section-header">
      <div>
        <h1 class="section-title">${escapeHtml(payload?.title || lessonMeta?.title || `Lesson ${ui.selectedLesson}`)}</h1>
        <p class="section-subtitle">${counts.mastered}/${items.length} lanterns lit · Short answers use word tiles; longer answers use phrase tiles.</p>
      </div>
    </div>
    <div class="card-grid">
      ${items.map(renderItemCard).join("")}
    </div>
  `;
}

function renderLanternShelfView() {
  ensureShelfLessonsLoaded();
  const lanterns = getEarnedLanterns();
  const profile = getActiveProfile();

  if (lanterns.length === 0) {
    return `
      <div class="section-header">
        <div>
          <h1 class="section-title">${escapeHtml(profile.name)}'s Lantern Shelf</h1>
          <p class="section-subtitle">Master any prayer or catechism question to hang a glowing lantern here.</p>
        </div>
      </div>
      <div class="state-panel">
        <div style="margin-bottom:10px;">
          ${renderLanternSvg("ivory_classic_slate", { size: 74, lit: false, glow: false })}
        </div>
        <h2 style="margin:0 0 8px;font-family:var(--font-serif);color:var(--text);">Your shelf is ready to shine</h2>
        <p style="margin:0 0 18px;">Complete Stage 6 on any item to pick 1 of 3 custom lanterns.</p>
        <button type="button" class="btn btn-primary" data-action="switch-tab" data-tab="prayers">
          Start with a Prayer
        </button>
      </div>
    `;
  }

  const rows = [];
  for (let i = 0; i < lanterns.length; i += 4) {
    rows.push(lanterns.slice(i, i + 4));
  }

  return `
    <div class="section-header">
      <div>
        <h1 class="section-title">${escapeHtml(profile.name)}'s Lantern Shelf</h1>
        <p class="section-subtitle">${lanterns.length} ${lanterns.length === 1 ? "lantern" : "lanterns"} glowing · tap any lantern to review its passage.</p>
      </div>
    </div>

    ${rows
      .map(
        (row) => `
      <div class="shelf-row">
        <div class="shelf-rail" aria-hidden="true"></div>
        <div class="shelf-grid">
          ${row
            .map((entry) => {
              const item = getItemById(entry.itemId);
              const progress = getItemProgress(entry.itemId);
              const variant = parseLanternVariant(entry.variantId);
              const lessonNum = item?.lesson ?? findLessonForItemId(entry.itemId);
              const isCatechism = lessonNum !== null;
              const kicker = isCatechism
                ? `Lesson ${lessonNum}${item?.title ? ` · ${item.title}` : ""}`
                : "Prayer";
              const label = isCatechism
                ? item?.prompt || "Loading question…"
                : item?.title || entry.itemId;
              const box = progress.leitnerBox || 1;
              return `
                <button type="button" class="lantern-hook-card" data-action="open-shelf-item" data-item-id="${escapeHtml(entry.itemId)}">
                  <span class="lantern-sway">${renderLanternSvg(entry.variantId, { size: 84, lit: true, glow: true })}</span>
                  <span class="lantern-item-kicker">${escapeHtml(kicker)}</span>
                  <span class="lantern-item-name">${escapeHtml(label)}</span>
                  <span class="lantern-variant-name">${escapeHtml(variant.palette.label)} · Box ${box}</span>
                </button>
              `;
            })
            .join("")}
        </div>
      </div>
    `
      )
      .join("")}
  `;
}

/* =========================================================================
   Shared Practice UI Helpers
   ========================================================================= */

function renderAccuracyPill(
  totalItems,
  missedCount,
  { requirePerfect = false, passThreshold = null } = {}
) {
  const total = Math.max(0, Number(totalItems) || 0);
  const missed = Math.max(0, Math.min(total, Number(missedCount) || 0));
  const correct = Math.max(0, total - missed);
  const score = computeQuestionAccuracy(total, missed);
  const hasGate = passThreshold !== null || requirePerfect;

  if (hasGate) {
    const effective = getEffectivePassThreshold(total, {
      requirePerfect,
      passThreshold: passThreshold ?? 80
    });
    const passing = isAttemptPassing(total, missed, {
      requirePerfect,
      passThreshold: passThreshold ?? 80
    });
    const targetLabel = effective === 100 ? "Need 100%" : `Pass ≥ ${effective}%`;
    return `
      <span class="score-pill ${passing ? "" : "low"}" aria-live="polite" aria-label="Accuracy ${score} percent (${correct} of ${total})">
        <span>${score}% (${correct}/${total})</span>
        <span class="score-target">· ${targetLabel}</span>
      </span>
    `;
  }

  return `
    <span class="score-pill ${score < 80 ? "low" : ""}" aria-live="polite" aria-label="Accuracy ${score} percent (${correct} of ${total})">
      <span>${score}% (${correct}/${total})</span>
    </span>
  `;
}

function renderAutoAdvanceBanner(currentStageId, score = null) {
  const nextStage = getNextStage(ui.activeItem, currentStageId);
  if (!nextStage) return "";
  const currentMeta = getStageMeta(ui.activeItem, currentStageId);
  const nextMeta = getStageMeta(ui.activeItem, nextStage);

  return `
    <div class="stage-pass-banner" role="status" aria-live="polite">
      <div class="stage-pass-copy">
        <strong>✨ Stage ${currentMeta.index} Complete!${score !== null ? ` (${score}%)` : ""}</strong>
        <span>${escapeHtml(nextMeta.title)} is now unlocked and ready.</span>
      </div>
      <button type="button" class="btn btn-primary" data-action="next-stage">
        Continue to Stage ${nextMeta.index} →
      </button>
    </div>
  `;
}

function renderGlowMeter(stageId, isMastered) {
  const glow = getLanternGlowLevel(stageId, isMastered);
  return `
    <div class="glow-meter glow-level-${glow.level}" aria-label="Lantern Glow Meter: ${glow.level} of 6">
      <span class="glow-meter-lantern" style="opacity:${glow.opacity};">
        ${renderLanternSvg("amber_classic_gold", {
          size: 28,
          lit: true,
          glow: glow.level >= 2,
          glowOpacity: Math.min(0.85, 0.14 + glow.level * 0.11)
        })}
      </span>
      <div class="glow-meter-meta">
        <span class="glow-meter-label">Glow ${glow.level}/6</span>
        <div class="glow-meter-segments" aria-hidden="true">
          ${Array.from({ length: 6 }, (_, i) => `<span class="glow-seg ${i < glow.level ? "lit" : ""}"></span>`).join("")}
        </div>
      </div>
    </div>
  `;
}

/* =========================================================================
   Stage Content Renderers
   ========================================================================= */

function renderReadStage(item, phrases) {
  const speechOk = isSpeechSupported();
  const audio = getAudioSettings();
  const voices = getAvailableVoices();
  const completed = ui.readCompletedCount;
  const total = phrases.length;
  const allDone = completed >= total;

  return `
    <div class="fade-status-bar">
      <div class="controls-group">
        <button type="button" class="btn btn-sm" data-action="read-all" ${speechOk ? "" : "disabled"}>
          ${ui.isReadingAll ? "⏹ Stop Reading" : "🔊 Read All"}
        </button>
        <button type="button" class="btn btn-sm" data-action="toggle-echo">
          ${ui.echoActive ? "Exit Echo Mode" : "🗣️ Echo Mode"}
        </button>
        ${
          speechOk
            ? `
          <div class="voice-select-wrap">
            <label for="stage1-voice-select">Voice:</label>
            <select id="stage1-voice-select" class="select-control voice-select" data-action="select-voice" aria-label="Select reading voice">
              <option value="">System Default</option>
              ${voices
                .map(
                  (v) =>
                    `<option value="${escapeHtml(v.voiceURI)}" ${v.voiceURI === audio.voiceURI ? "selected" : ""}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`
                )
                .join("")}
            </select>
          </div>
        `
            : ""
        }
      </div>
      <span class="chip ${allDone ? "chip-success" : "chip-accent"}" aria-live="polite">
        ${completed} / ${total} ${total === 1 ? "phrase" : "phrases"}
      </span>
    </div>

    ${
      !speechOk
        ? `<p class="stage1-audio-note">Speech audio is unavailable in this browser — read each highlighted phrase aloud, then tap it.</p>`
        : ""
    }

    <div class="passage-surface phrase-card-list" aria-label="Read each phrase in order">
      ${phrases
        .map((phrase, idx) => {
          const isCompleted = idx < completed;
          const isActive = !allDone && idx === completed;
          const isSpeaking = ui.speakingPhraseIdx === idx;
          const stateCls = isCompleted
            ? "completed"
            : isActive
            ? "active"
            : "upcoming";
          return `
            <div class="phrase-card ${stateCls} ${isSpeaking ? "speaking" : ""}">
              <button
                type="button"
                class="phrase-card-btn"
                data-action="read-phrase-tap"
                data-phrase-idx="${idx}"
                aria-label="${isCompleted ? "Replay phrase" : isActive ? "Mark phrase read" : "Upcoming phrase"}: ${escapeHtml(phrase)}"
              >
                <span class="phrase-card-num" aria-hidden="true">${isCompleted ? "✓" : idx + 1}</span>
                <span class="phrase-card-text">${escapeHtml(phrase)}</span>
                ${
                  isActive
                    ? `<span class="phrase-card-cta">Tap or say aloud</span>`
                    : isCompleted
                    ? `<span class="phrase-card-cta done">Done</span>`
                    : ""
                }
              </button>
              ${
                isActive
                  ? `
                <div class="phrase-card-actions">
                  ${
                    speechOk
                      ? `<button type="button" class="btn btn-sm" data-action="read-phrase-hear" data-phrase-idx="${idx}">🔊 Hear</button>`
                      : ""
                  }
                  <button type="button" class="btn btn-sm btn-primary" data-action="read-phrase-said">
                    ✓ I said it
                  </button>
                </div>
              `
                  : ""
              }
            </div>
          `;
        })
        .join("")}
    </div>

    ${
      allDone
        ? renderAutoAdvanceBanner("read")
        : `<div class="gentle-feedback ${ui.readHint ? "" : "ok"}" aria-live="polite">
            ${escapeHtml(ui.readHint || "Tap the highlighted phrase card (or click “I said it”) after reading each phrase aloud.")}
          </div>`
    }
  `;
}

function renderBackwardStage(item, phrases) {
  const step = getBackwardChainStep(phrases, ui.chainStep);
  const speechOk = isSpeechSupported();
  const isComplete = ui.backwardComplete;
  const visiblePhrases = isComplete ? phrases : step.activePhrases;
  const completedInPass = isComplete ? visiblePhrases.length : ui.backwardPassProgress;

  return `
    <div class="fade-status-bar">
      <div class="controls-group">
        <button type="button" class="btn btn-sm" data-action="backward-read-pass" ${speechOk ? "" : "disabled"}>
          ${ui.isReadingAll ? "⏹ Stop Reading" : "🔊 Read Pass"}
        </button>
        <button type="button" class="btn btn-sm" data-action="backward-toggle-echo">
          ${ui.echoActive ? "Exit Echo Mode" : "🗣️ Echo Mode"}
        </button>
        <span style="font-weight:700;color:var(--accent-strong);">
          ${isComplete ? "All Passes Complete!" : `Pass ${step.stepNumber} of ${step.totalSteps}`}
        </span>
      </div>
      <span class="chip ${isComplete ? "chip-success" : "chip-accent"}" aria-live="polite">
        ${completedInPass} / ${visiblePhrases.length} ${visiblePhrases.length === 1 ? "phrase" : "phrases"}
      </span>
    </div>

    ${
      !speechOk
        ? `<p class="stage1-audio-note">Speech audio is unavailable in this browser — read each highlighted phrase aloud, then tap it.</p>`
        : ""
    }

    <div class="passage-surface phrase-card-list" aria-label="Backward chaining reading pass">
      ${
        !isComplete && step.leadInPhrases.length > 0
          ? `<div class="phrase-line dimmed" style="font-size:0.92rem;font-family:var(--font-sans);">(${step.leadInPhrases.length} earlier ${step.leadInPhrases.length === 1 ? "phrase" : "phrases"} coming next…)</div>`
          : ""
      }
      ${visiblePhrases
        .map((phrase, idx) => {
          const isCompleted = isComplete || idx < ui.backwardPassProgress;
          const isActive = !isComplete && idx === ui.backwardPassProgress;
          const isSpeaking = ui.speakingPhraseIdx === idx;
          const isNewLead = !isComplete && step.stepNumber > 1 && idx === 0;
          const stateCls = isCompleted
            ? "completed"
            : isActive
            ? "active"
            : "upcoming";
          return `
            <div class="phrase-card ${stateCls} ${isSpeaking ? "speaking" : ""}">
              <button
                type="button"
                class="phrase-card-btn"
                data-action="backward-phrase-tap"
                data-phrase-idx="${idx}"
                aria-label="${isCompleted ? "Replay phrase" : isActive ? "Mark phrase read" : "Upcoming phrase"}: ${escapeHtml(phrase)}"
              >
                <span class="phrase-card-num" aria-hidden="true">${isCompleted ? "✓" : idx + 1}</span>
                <span class="phrase-card-text">
                  ${isNewLead ? `<span class="phrase-card-new-tag">New</span>` : ""}
                  ${escapeHtml(phrase)}
                </span>
                ${
                  isActive
                    ? `<span class="phrase-card-cta">Tap or say aloud</span>`
                    : isCompleted
                    ? `<span class="phrase-card-cta done">Done</span>`
                    : ""
                }
              </button>
              ${
                isActive
                  ? `
                <div class="phrase-card-actions">
                  ${
                    speechOk
                      ? `<button type="button" class="btn btn-sm" data-action="backward-phrase-hear" data-phrase-idx="${idx}">🔊 Hear</button>`
                      : ""
                  }
                  <button type="button" class="btn btn-sm btn-primary" data-action="backward-phrase-said">
                    ✓ I said it
                  </button>
                </div>
              `
                  : ""
              }
            </div>
          `;
        })
        .join("")}
    </div>

    ${
      isComplete
        ? renderAutoAdvanceBanner("backward")
        : `<div class="gentle-feedback ${ui.backwardFeedback ? (ui.backwardFeedbackOk ? "ok" : "") : "ok"}" aria-live="polite">
            ${escapeHtml(ui.backwardFeedback || "Read the highlighted phrase aloud, then tap it (or “I said it”) to build back from the end.")}
          </div>`
    }

    <div class="action-row between">
      <button type="button" class="btn" data-action="prev-stage">← Back</button>
      ${isComplete ? `<button type="button" class="btn" data-action="backward-restart">Practice Again</button>` : ""}
    </div>
  `;
}

function renderTileStage(item) {
  const data = ui.scrambleData || buildScrambleTiles(item);
  ui.scrambleData = data;
  const tileById = new Map(data.scrambledTiles.map((t) => [t.id, t]));
  const bankTiles = data.scrambledTiles.filter((t) => !ui.placedTileIds.includes(t.id));
  const totalTiles = data.expectedTiles.length;
  const missedCount = ui.tileMissedSlots.size;
  const tileAccuracy = computeQuestionAccuracy(totalTiles, missedCount);
  const failedAttempt =
    ui.scrambleComplete && !isAttemptPassing(totalTiles, missedCount, { requirePerfect: true });

  return `
    <div class="fade-status-bar">
      <span class="chip chip-accent">
        ${
          data.mode === "words"
            ? `Word Tiles (${data.wordCount} words)`
            : `Phrase Tiles (${totalTiles} phrases)`
        }
      </span>
      ${renderAccuracyPill(totalTiles, missedCount, { requirePerfect: true })}
    </div>

    <p class="scramble-label">Your Passage</p>
    <div class="tile-zone ${ui.scrambleComplete && !failedAttempt ? "complete" : ""}" aria-label="Placed tiles">
      ${
        ui.placedTileIds.length === 0
          ? `<span style="color:var(--text-dim);align-self:center;">Tap the first tile below to begin building…</span>`
          : ui.placedTileIds
              .map((id) => {
                const tile = tileById.get(id);
                return `<button type="button" class="scramble-tile placed" data-action="unplace-tile" data-tile-id="${escapeHtml(id)}" title="Tap to return">${escapeHtml(tile?.text || "")}</button>`;
              })
              .join("")
      }
    </div>

    ${
      !ui.scrambleComplete
        ? `
      <p class="scramble-label">Tap Tiles in Order</p>
      <div class="tile-bank" aria-label="Available tiles">
        ${bankTiles
          .map((tile) => {
            const isWrong = ui.tileWrongIds.has(tile.id);
            return `
            <button
              type="button"
              class="scramble-tile ${isWrong ? "wrong-pick" : ""} ${ui.shakingTileId === tile.id ? "shake" : ""}"
              data-action="place-tile"
              data-tile-id="${escapeHtml(tile.id)}"
              ${isWrong ? "disabled aria-disabled=\"true\"" : ""}
            >
              ${escapeHtml(tile.text)}
            </button>
          `;
          })
          .join("")}
      </div>
    `
        : ""
    }

    ${
      ui.tilePassed
        ? renderAutoAdvanceBanner("tile", tileAccuracy)
        : failedAttempt
        ? `
      <div class="stage-retry-banner" role="status">
        <div>
          <strong>Almost there! (${tileAccuracy}%)</strong>
          <div style="font-size:0.9rem;color:var(--text-muted);">Tile Scramble requires 100% to unlock Stage 4: First-Letter Builder.</div>
        </div>
        <button type="button" class="btn btn-primary" data-action="reset-scramble">Try Again</button>
      </div>
    `
        : `<div class="gentle-feedback ${ui.scrambleFeedbackOk ? "ok" : ""}" aria-live="polite">${escapeHtml(ui.scrambleFeedback)}</div>`
    }

    <div class="action-row between">
      <button type="button" class="btn" data-action="prev-stage">← Back</button>
      <button type="button" class="btn" data-action="reset-scramble">Shuffle Again</button>
    </div>
  `;
}

function renderFirstLetterStage(item) {
  const session = ui.firstSession || createFirstLetterSession(item);
  ui.firstSession = session;
  const passThreshold = getPassThreshold();
  const totalSlots = session.slotIndices.length;
  const missedCount = ui.firstMissedSlots.size;
  const firstAccuracy = computeQuestionAccuracy(totalSlots, missedCount);
  const effectiveThreshold = getEffectivePassThreshold(totalSlots, { passThreshold });
  const activeWordIdx = session.slotIndices[ui.firstSlotIdx];
  const activeWord = activeWordIdx !== undefined ? session.words[activeWordIdx] : null;
  const activeLineIndex = !ui.firstComplete && activeWord ? activeWord.lineIndex : -1;
  const lines = Array.from({ length: session.lineCount }, (_, idx) =>
    session.words.filter((w) => w.lineIndex === idx)
  );
  const failedAttempt =
    ui.firstComplete && !isAttemptPassing(totalSlots, missedCount, { passThreshold });

  let inlineTrayHtml = "";
  if (activeLineIndex !== -1 && activeWord) {
    if (ui.firstMode === "pick") {
      inlineTrayHtml = `
        <div class="inline-tray-header">
          <span class="scramble-label" style="margin:0;">Choose the highlighted word:</span>
        </div>
        <div class="word-bank" aria-label="Word choices">
          ${ui.firstChoices
            .map((choice) => {
              const isWrong = ui.firstWrongChoiceIds.has(choice.id);
              return `
              <button
                type="button"
                class="word-bank-chip ${isWrong ? "wrong-pick" : ""} ${ui.firstShakingId === choice.id ? "shake" : ""}"
                data-action="first-pick"
                data-choice-id="${escapeHtml(choice.id)}"
                ${isWrong ? "disabled aria-disabled=\"true\"" : ""}
              >
                ${escapeHtml(choice.display)}
              </button>
            `;
            })
            .join("")}
        </div>
        ${
          ui.firstFeedback
            ? `<div class="gentle-feedback ${ui.firstFeedbackOk ? "ok" : ""}" aria-live="polite">${escapeHtml(ui.firstFeedback)}</div>`
            : ""
        }
      `;
    } else {
      inlineTrayHtml = `
        <div class="type-letter-bar">
          <label for="first-letter-input" class="type-letter-label">
            Type the first letter of the highlighted word:
          </label>
          <input
            id="first-letter-input"
            class="type-letter-input ${ui.firstShakingId === "type-input" ? "shake" : ""}"
            type="text"
            maxlength="1"
            autocomplete="off"
            autocapitalize="none"
            spellcheck="false"
            aria-label="First letter"
            placeholder="?"
          />
        </div>
        ${
          ui.firstFeedback
            ? `<div class="gentle-feedback ${ui.firstFeedbackOk ? "ok" : ""}" aria-live="polite">${escapeHtml(ui.firstFeedback)}</div>`
            : ""
        }
      `;
    }
  }

  return `
    <div class="fade-status-bar">
      <div class="controls-group">
        <div class="mode-toggle" role="group" aria-label="First-letter mode">
          <button type="button" class="mode-toggle-btn ${ui.firstMode === "pick" ? "active" : ""}" data-action="first-mode" data-mode="pick">
            Pick Word
          </button>
          <button type="button" class="mode-toggle-btn ${ui.firstMode === "type" ? "active" : ""}" data-action="first-mode" data-mode="type">
            Type First Letter
          </button>
        </div>
        <span class="chip">
          Word ${Math.min(ui.firstSlotIdx + 1, totalSlots)} of ${totalSlots}
        </span>
      </div>
      ${renderAccuracyPill(totalSlots, missedCount, { passThreshold })}
    </div>

    <div class="passage-surface" aria-label="First-letter word builder passage">
      ${lines
        .map((lineWords, lineIdx) => {
          const isActiveLine = Boolean(inlineTrayHtml) && lineIdx === activeLineIndex;
          return `
          <div class="phrase-line ${isActiveLine ? "active-line" : ""}">
            <div class="word-row">
              ${lineWords
                .map((w) => {
                  if (!w.hasLetters || w.isSingleLetter) {
                    return `<span class="fade-word-visible">${escapeHtml(w.raw)}</span>`;
                  }
                  const slotPos = session.slotIndices.indexOf(w.index);
                  if (ui.firstComplete || slotPos < ui.firstSlotIdx) {
                    return `<span class="first-word-slot locked">${escapeHtml(w.raw)}</span>`;
                  }
                  if (slotPos === ui.firstSlotIdx) {
                    const typeCue = `${w.leading}${"_".repeat(Math.max(1, (w.core || "").length))}${w.trailing}`;
                    return `<span class="first-word-slot active" aria-current="step">${escapeHtml(ui.firstMode === "type" ? typeCue : w.masked)}</span>`;
                  }
                  return `<span class="first-word-slot">${escapeHtml(w.masked)}</span>`;
                })
                .join("")}
            </div>
            ${isActiveLine ? `<div class="inline-bank-tray">${inlineTrayHtml}</div>` : ""}
          </div>
        `;
        })
        .join("")}
    </div>

    ${
      ui.firstPassed
        ? renderAutoAdvanceBanner("first", firstAccuracy)
        : failedAttempt
        ? `
      <div class="stage-retry-banner" role="status">
        <div>
          <strong>Keep practicing! (${firstAccuracy}%)</strong>
          <div style="font-size:0.9rem;color:var(--text-muted);">Score at least ${effectiveThreshold}% to unlock Stage 5: Word Fade.</div>
        </div>
        <button type="button" class="btn btn-primary" data-action="first-retry">Try Again</button>
      </div>
    `
        : ""
    }

    <div class="action-row between">
      <button type="button" class="btn" data-action="prev-stage">← Back</button>
      <button type="button" class="btn" data-action="first-retry">Restart Builder</button>
    </div>
  `;
}

function renderWordQuizPassage({
  session,
  hiddenSet,
  filledMap,
  activeBlankIdx,
  hintsMap = null,
  selectAction,
  ariaLabel,
  inlineTrayHtml = ""
}) {
  const lines = Array.from({ length: session.lineCount }, (_, idx) =>
    session.words.filter((w) => w.lineIndex === idx)
  );
  let activeLineIndex =
    activeBlankIdx !== null && session.words[activeBlankIdx]
      ? session.words[activeBlankIdx].lineIndex
      : -1;
  if (inlineTrayHtml && activeLineIndex === -1) {
    const firstUnfilled = [...hiddenSet]
      .sort((a, b) => a - b)
      .find((idx) => !filledMap[idx]);
    activeLineIndex =
      firstUnfilled !== undefined && session.words[firstUnfilled]
        ? session.words[firstUnfilled].lineIndex
        : 0;
  }

  return `
    <div class="passage-surface" aria-label="${escapeHtml(ariaLabel)}">
      ${lines
        .map((lineWords, lineIdx) => {
          const isActiveLine = Boolean(inlineTrayHtml) && lineIdx === activeLineIndex;
          return `
          <div class="phrase-line ${isActiveLine ? "active-line" : ""}">
            <div class="word-row">
              ${lineWords
                .map((w) => {
                  if (!hiddenSet.has(w.index)) {
                    return `<span class="fade-word-visible">${escapeHtml(w.raw)}</span>`;
                  }
                  if (filledMap[w.index]) {
                    return `<span class="blank-slot filled">${escapeHtml(w.raw)}</span>`;
                  }
                  const isActive = activeBlankIdx === w.index;
                  const hintLevel = hintsMap ? Number(hintsMap[w.index] || 0) : 0;
                  const slotLabel =
                    hintLevel >= 1 ? w.masked : `${w.leading}____${w.trailing}`;
                  return `
                    <button
                      type="button"
                      class="blank-slot ${isActive ? "active-blank" : ""} ${hintLevel === 1 ? "tap1" : ""}"
                      data-action="${escapeHtml(selectAction)}"
                      data-word-idx="${w.index}"
                      aria-label="${isActive ? "Active blank slot" : "Select blank slot"}${hintLevel === 1 ? `, hint ${escapeHtml(w.masked)}` : ""}"
                    >
                      ${escapeHtml(slotLabel)}
                    </button>
                  `;
                })
                .join("")}
            </div>
            ${isActiveLine ? `<div class="inline-bank-tray">${inlineTrayHtml}</div>` : ""}
          </div>
        `;
        })
        .join("")}
    </div>
  `;
}

function renderRollingWordBank({
  bankState,
  shakingBankId,
  wrongBankIds = null,
  pickAction,
  ariaLabel,
  headerRightHtml = ""
}) {
  const visible = bankState?.visible || [];
  const queued = bankState?.queue?.length || 0;
  const realRemaining = visible.filter((c) => !c.isDistractor).length + queued;
  const metaText = `Word Bank (${realRemaining} ${realRemaining === 1 ? "blank" : "blanks"} left)`;

  return `
    <div class="inline-tray-header">
      <span class="scramble-label word-bank-meta" style="margin:0;">${escapeHtml(metaText)}</span>
      ${headerRightHtml}
    </div>
    <div class="word-bank" aria-label="${escapeHtml(ariaLabel)}">
      ${visible
        .map((chip) => {
          const isWrong = wrongBankIds ? wrongBankIds.has(chip.id) : false;
          return `
          <button
            type="button"
            class="word-bank-chip ${isWrong ? "wrong-pick" : ""} ${shakingBankId === chip.id ? "shake" : ""}"
            data-action="${escapeHtml(pickAction)}"
            data-bank-id="${escapeHtml(chip.id)}"
            ${isWrong ? "disabled aria-disabled=\"true\"" : ""}
          >
            ${escapeHtml(chip.display)}
          </button>
        `;
        })
        .join("")}
    </div>
  `;
}

function renderWordFadeStage(item) {
  const session = ui.fadeSession || createFadeSession(item);
  ui.fadeSession = session;
  const hiddenSet = getHiddenIndicesForTier(session, ui.fadeTier);
  const totalBlanks = hiddenSet.size;
  const missedCount = ui.wordMissedSlots.size;
  const wordAccuracy = computeQuestionAccuracy(totalBlanks, missedCount);
  const passThreshold = getPassThreshold();
  const isFinalRound = ui.fadeTier === FADE_TIERS.length - 1;
  const effectiveThreshold = getEffectivePassThreshold(totalBlanks, { passThreshold });
  const activeWord =
    ui.wordActiveBlankIdx !== null ? session.words[ui.wordActiveBlankIdx] : null;
  const activeHintLevel = activeWord ? Number(ui.wordHints[activeWord.index] || 0) : 0;
  const failedFinalRound =
    ui.wordRoundComplete &&
    isFinalRound &&
    !isAttemptPassing(totalBlanks, missedCount, { passThreshold });

  const hintBtnHtml = activeWord
    ? `<button type="button" class="btn btn-sm" data-action="word-hint">
        ${
          activeHintLevel === 0
            ? "💡 Hint: First Letter"
            : "💡 Hint: Fill Word (counts as missed)"
        }
      </button>`
    : "";

  const inlineTrayHtml = !ui.wordRoundComplete
    ? `
      ${renderRollingWordBank({
        bankState: ui.wordBankState,
        shakingBankId: ui.wordShakingBankId,
        wrongBankIds: ui.wordWrongBankIds,
        pickAction: "word-pick-bank",
        ariaLabel: "Rolling word fade bank",
        headerRightHtml: hintBtnHtml
      })}
      ${
        ui.wordFeedback
          ? `<div class="gentle-feedback ${ui.wordFeedbackOk ? "ok" : ""}" aria-live="polite">${escapeHtml(ui.wordFeedback)}</div>`
          : ""
      }
    `
    : "";

  return `
    <div class="fade-status-bar">
      <div class="tier-dots" aria-label="Fade rounds">
        ${FADE_TIERS.map(
          (tier, idx) => `
            <span class="tier-dot ${idx < ui.fadeTier ? "done" : ""} ${idx === ui.fadeTier ? "active" : ""}">
              ${escapeHtml(tier.label)}
            </span>
          `
        ).join("")}
      </div>
      ${renderAccuracyPill(totalBlanks, missedCount, {
        passThreshold: isFinalRound ? passThreshold : null
      })}
    </div>

    ${renderWordQuizPassage({
      session,
      hiddenSet,
      filledMap: ui.wordFilled,
      activeBlankIdx: ui.wordActiveBlankIdx,
      hintsMap: ui.wordHints,
      selectAction: "word-select-blank",
      ariaLabel: "Word fade passage",
      inlineTrayHtml
    })}

    ${
      ui.wordRoundComplete
        ? ui.wordStagePassed
          ? renderAutoAdvanceBanner("word", wordAccuracy)
          : failedFinalRound
          ? `
        <div class="stage-retry-banner" role="status">
          <div>
            <strong>So close! (${wordAccuracy}% on 75% Fade)</strong>
            <div style="font-size:0.9rem;color:var(--text-muted);">Score at least ${effectiveThreshold}% on the 75% fade round to unlock Stage 6: Full Recall.</div>
          </div>
          <button type="button" class="btn btn-primary" data-action="word-retry-round">Retry 75% Fade</button>
        </div>
      `
          : `
        <div class="stage-pass-banner" role="status">
          <div class="stage-pass-copy">
            <strong>${escapeHtml(FADE_TIERS[ui.fadeTier].label)} Complete! (${wordAccuracy}%)</strong>
            <span>Ready for a bigger challenge?</span>
          </div>
          <button type="button" class="btn btn-primary" data-action="word-next-round">
            Continue to ${escapeHtml(FADE_TIERS[ui.fadeTier + 1].label)} →
          </button>
        </div>
      `
        : ""
    }

    <div class="action-row between">
      <button type="button" class="btn" data-action="prev-stage">← Back</button>
      <button type="button" class="btn" data-action="word-retry-round">Retry ${escapeHtml(FADE_TIERS[ui.fadeTier].label)}</button>
    </div>
  `;
}

function renderFullRecallStage(item, phrases) {
  const isCatechism = item.track === "catechism";
  const promptLabel = isCatechism ? "Question" : "Prayer";
  const promptText = isCatechism ? item.prompt : item.title;
  const passThreshold = getPassThreshold();
  if (!ui.fullSession) {
    setupFullRecallSolo(item);
  }
  const totalBlanks = ui.fullHiddenSet.size;
  const missedCount = ui.fullMissedSlots.size;
  const fullAccuracy = computeQuestionAccuracy(totalBlanks, missedCount);
  const effectiveThreshold = getEffectivePassThreshold(totalBlanks, { passThreshold });

  const modeBar = `
    <div class="fade-status-bar">
      <div class="mode-toggle" role="group" aria-label="Full recall mode">
        <button type="button" class="mode-toggle-btn ${ui.fullMode === "solo" ? "active" : ""}" data-action="full-mode" data-mode="solo">
          🎯 Solo Build
        </button>
        <button type="button" class="mode-toggle-btn ${ui.fullMode === "parent" ? "active" : ""}" data-action="full-mode" data-mode="parent">
          🛡️ Parent Gate
        </button>
      </div>
      ${ui.fullMode === "solo" ? renderAccuracyPill(totalBlanks, missedCount, { passThreshold }) : `<span class="chip chip-accent">Oral Check</span>`}
    </div>
  `;

  if (ui.recallOutcome) {
    const remainingReviewCount = ui.reviewQueue.filter((id) => id !== item.id).length;
    return `
      ${modeBar}
      <div class="recall-box">
        <div class="recall-prompt-label">${escapeHtml(promptLabel)}</div>
        <div class="recall-prompt">${escapeHtml(promptText)}</div>
        <div class="recall-answer">
          ${phrases.map((p) => `<div style="margin:6px 0;">${escapeHtml(p)}</div>`).join("")}
        </div>
      </div>
      <div class="stage-pass-banner" role="status" style="justify-content:center;text-align:center;">
        <div class="stage-pass-copy">
          <strong>${escapeHtml(ui.recallOutcome.title)}</strong>
          <span>${escapeHtml(ui.recallOutcome.message)}</span>
        </div>
        <div class="controls-group">
          ${
            ui.reviewMode
              ? `<button type="button" class="btn btn-primary" data-action="next-review">${
                  remainingReviewCount > 0 ? "Next Review Item →" : "Finish Review"
                }</button>`
              : `<button type="button" class="btn btn-primary" data-action="exit-practice">Done</button>`
          }
        </div>
      </div>
    `;
  }

  if (ui.fullMode === "parent") {
    return `
      ${modeBar}
      <div class="recall-box">
        <div class="recall-prompt-label">${escapeHtml(promptLabel)}</div>
        <div class="recall-prompt">${escapeHtml(promptText)}</div>

        ${
          !ui.recallRevealed
            ? `
          <div class="recall-hidden-hint">
            Have the child recite the full answer aloud while you listen. When finished, reveal to check.
          </div>
          <div style="margin-top:18px;">
            <button type="button" class="btn btn-primary" data-action="recall-check">
              Check Answer
            </button>
          </div>
        `
            : `
          <div class="recall-answer">
            ${phrases.map((p) => `<div style="margin:6px 0;">${escapeHtml(p)}</div>`).join("")}
          </div>
        `
        }
      </div>

      ${
        ui.recallRevealed
          ? `
        <div class="parent-gate-actions">
          <button
            type="button"
            id="parent-hold-btn"
            class="btn hold-verify-btn"
            aria-label="Parent: Hold for 2 seconds to verify and light lantern"
          >
            <span class="hold-verify-fill" aria-hidden="true"></span>
            <span class="hold-verify-label">Parent: Verify &amp; Light Lantern (Hold 2s)</span>
          </button>
          <p id="parent-hold-hint" class="parent-hold-hint" aria-live="polite">
            ${escapeHtml(ui.parentHoldHint || "Press and hold for 2 seconds to confirm oral mastery.")}
          </p>
          <div class="action-row center" style="gap:10px;margin-top:6px;">
            <button type="button" class="btn btn-soft-danger" data-action="recall-practice-review">
              Need More Practice (Keep in Review)
            </button>
            <button type="button" class="btn" data-action="recall-drop-word">
              Practice Stage 5 (Word Fade) Again
            </button>
          </div>
        </div>
      `
          : `
        <div class="action-row between">
          <button type="button" class="btn" data-action="prev-stage">← Back</button>
          <button type="button" class="btn btn-ghost" data-action="recall-check">Reveal Answer</button>
        </div>
      `
      }
    `;
  }

  // Solo Mode (Default): Unified Rolling Max-7 Word Bank (100% faded)
  if (!ui.fullSession) {
    setupFullRecallSolo(item);
  }

  const inlineTrayHtml =
    !ui.fullComplete && !ui.fullFailed
      ? `
        ${renderRollingWordBank({
          bankState: ui.fullBankState,
          shakingBankId: ui.fullShakingBankId,
          wrongBankIds: ui.fullWrongBankIds,
          pickAction: "full-pick-bank",
          ariaLabel: "Full recall rolling word bank"
        })}
        ${
          ui.fullFeedback
            ? `<div class="gentle-feedback ${ui.fullFeedbackOk ? "ok" : ""}" aria-live="polite">${escapeHtml(ui.fullFeedback)}</div>`
            : ""
        }
      `
      : "";

  return `
    ${modeBar}
    <div class="recall-box recall-box-compact">
      <div class="recall-prompt-label">${escapeHtml(promptLabel)}</div>
      <div class="recall-prompt">${escapeHtml(promptText)}</div>
    </div>

    ${renderWordQuizPassage({
      session: ui.fullSession,
      hiddenSet: ui.fullHiddenSet,
      filledMap: ui.fullFilled,
      activeBlankIdx: ui.fullActiveBlankIdx,
      hintsMap: null,
      selectAction: "full-select-blank",
      ariaLabel: "Full recall word blanks",
      inlineTrayHtml
    })}

    ${
      ui.fullFailed
        ? `
      <div class="stage-retry-banner" role="status">
        <div>
          <strong>Nice effort! (${fullAccuracy}%)</strong>
          <div style="font-size:0.9rem;color:var(--text-muted);">Score at least ${effectiveThreshold}% to earn mastery and light your lantern.</div>
        </div>
        <div class="controls-group">
          <button type="button" class="btn btn-primary" data-action="full-retry">Try Again</button>
          <button type="button" class="btn" data-action="recall-drop-word">Practice Word Fade</button>
        </div>
      </div>
    `
        : `
      <div class="action-row between">
        <button type="button" class="btn" data-action="prev-stage">← Back</button>
        <button type="button" class="btn" data-action="full-retry">Restart Build</button>
      </div>
    `
    }
  `;
}

function renderStageContent(item, stage) {
  const phrases = getItemPhrases(item);
  switch (stage) {
    case "read":
      return renderReadStage(item, phrases);
    case "backward":
      return renderBackwardStage(item, phrases);
    case "tile":
      return renderTileStage(item);
    case "first":
      return renderFirstLetterStage(item);
    case "word":
      return renderWordFadeStage(item);
    case "full":
    default:
      return renderFullRecallStage(item, phrases);
  }
}

function renderPracticeView() {
  const item = ui.activeItem;
  if (!item) return "";

  const progress = getItemProgress(item.id);
  const parentOverride = getParentOverride();
  const stages = getStagesForItem(item);
  const meta = getStageMeta(item, ui.activeStage);
  const nextStage = getNextStage(item, ui.activeStage);
  const trackLabel =
    item.track === "catechism"
      ? `Baltimore Catechism I · Lesson ${String(item.lesson).padStart(2, "0")} · ${item.title}`
      : `Prayers · ${item.title}`;

  return `
    <div class="back-row">
      <button type="button" class="btn btn-sm" data-action="exit-practice">← Back</button>
      <div class="parent-controls">
        ${
          parentOverride
            ? `
          <div class="jump-select-wrap">
            <label for="jump-stage-select">Jump:</label>
            <select id="jump-stage-select" class="select-control" data-action="jump-stage">
              ${stages
                .map((s) => {
                  const sm = getStageMeta(item, s);
                  return `<option value="${s}" ${s === ui.activeStage ? "selected" : ""}>${sm.index}. ${escapeHtml(sm.shortLabel)}</option>`;
                })
                .join("")}
            </select>
          </div>
          ${
            nextStage
              ? `<button type="button" class="btn btn-sm" data-action="parent-skip-stage">Skip Stage →</button>`
              : ""
          }
        `
            : ""
        }
        <button
          type="button"
          class="btn btn-sm parent-toggle-btn ${parentOverride ? "active" : ""}"
          data-action="toggle-parent-override"
          aria-pressed="${parentOverride}"
          title="Toggle Parent Override to unlock all stages"
        >
          ${parentOverride ? "🔓 Parent Override ON" : "🔒 Parent"}
        </button>
      </div>
    </div>

    <article class="practice-card">
      ${
        ui.reviewMode
          ? `<div class="review-mode-tag">🕯️ Today's Review (${ui.reviewQueue.length} remaining · 50% Fade)</div>`
          : ""
      }
      <div class="practice-header">
        <div>
          <div class="practice-kicker">${escapeHtml(trackLabel)}</div>
          <h1 class="practice-title">
            ${escapeHtml(item.track === "catechism" ? item.prompt : item.title)}
          </h1>
        </div>
        ${renderGlowMeter(ui.activeStage, progress.mastered)}
      </div>

      <div class="stepper-bar" role="tablist" aria-label="Mastery ladder stages">
        ${stages
          .map((s) => {
            const sm = getStageMeta(item, s);
            const unlocked = isStageUnlocked(progress, s, parentOverride);
            const bestScore = progress.scores?.[s];
            const hasScore = typeof bestScore === "number";
            const isActive = s === ui.activeStage;
            const cls = [
              "step-pill",
              isActive ? "active" : "",
              hasScore && !isActive ? "done" : "",
              !unlocked ? "locked" : ""
            ]
              .filter(Boolean)
              .join(" ");

            const badge = !unlocked
              ? `<span class="step-lock" aria-hidden="true">🔒</span>`
              : hasScore
              ? `<span class="step-badge">${s === "read" || s === "backward" ? "✓" : `${bestScore}%`}</span>`
              : "";

            return `
              <button
                type="button"
                class="${cls}"
                role="tab"
                aria-selected="${isActive}"
                aria-disabled="${!unlocked}"
                data-action="jump-stage-btn"
                data-stage="${s}"
              >
                <span class="step-num">${sm.index}. ${escapeHtml(sm.shortLabel)}</span>
                ${badge}
              </button>
            `;
          })
          .join("")}
      </div>

      <div class="stage-intro">
        <h2 class="stage-title">${ui.reviewMode && ui.activeStage === "full" ? "Daily Review (50% Fade)" : `Stage ${meta.index}: ${escapeHtml(meta.title)}`}</h2>
        <p class="stage-subtitle">${escapeHtml(
          ui.reviewMode && ui.activeStage === "full"
            ? "Fill in 50% of the words from the rolling bank to keep this lantern bright, or verify aloud with a parent."
            : meta.subtitle
        )}</p>
      </div>

      ${renderStageContent(item, ui.activeStage)}
    </article>
  `;
}

/* =========================================================================
   Modals
   ========================================================================= */

function renderModal() {
  if (!ui.modal) {
    modalRoot.innerHTML = "";
    return;
  }

  if (ui.modal === "lantern-picker" && ui.lanternPickerItem) {
    const item = ui.lanternPickerItem;
    const choices = getThreeLanternChoices(item.id);
    modalRoot.innerHTML = `
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="lantern-picker-title">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2 id="lantern-picker-title" class="modal-title">You mastered ${escapeHtml(item.title)}!</h2>
              <p class="modal-subtitle">Choose 1 of 3 lanterns to hang on your personal Lantern Shelf.</p>
            </div>
          </div>

          <div class="lantern-choice-grid">
            ${choices
              .map(
                (v) => `
                <button type="button" class="lantern-choice-btn" data-action="pick-lantern" data-variant-id="${escapeHtml(v.id)}">
                  ${renderLanternSvg(v.id, { size: 78, lit: true, glow: true })}
                  <span class="lantern-choice-label">${escapeHtml(v.palette.label)}</span>
                  <span class="lantern-choice-style">${escapeHtml(v.frame.label)} frame</span>
                </button>
              `
              )
              .join("")}
          </div>
        </div>
      </div>
    `;
    return;
  }

  if (ui.modal === "profiles") {
    const profiles = listProfiles();
    const active = getActiveProfile();
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="profiles-modal-title">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2 id="profiles-modal-title" class="modal-title">Child Profiles</h2>
              <p class="modal-subtitle">Switch, edit, or create profiles — or use untracked Guest Mode.</p>
            </div>
            <button type="button" class="btn btn-sm btn-ghost" data-action="close-modal" aria-label="Close">✕</button>
          </div>

          <div class="profile-list">
            ${profiles
              .map((p) => {
                if (ui.editingProfileId === p.id) {
                  return `
                  <div class="profile-row editing">
                    <form id="edit-profile-form" class="profile-edit-form">
                      <div class="field-group">
                        <label for="edit-profile-name" class="field-label">Profile name</label>
                        <input
                          id="edit-profile-name"
                          class="text-input"
                          type="text"
                          maxlength="32"
                          value="${escapeHtml(ui.editProfileName)}"
                          required
                        />
                      </div>
                      <div class="field-group">
                        <span class="field-label">Choose an emblem</span>
                        <div class="avatar-picker">
                          ${AVATAR_CHOICES.map(
                            (av) => `
                            <button type="button" class="avatar-opt ${ui.editProfileAvatar === av ? "selected" : ""}" data-action="select-edit-avatar" data-avatar="${escapeHtml(av)}">
                              ${escapeHtml(av)}
                            </button>
                          `
                          ).join("")}
                        </div>
                      </div>
                      <div class="action-row between">
                        <button type="button" class="btn btn-sm btn-ghost" data-action="cancel-edit-profile">Cancel</button>
                        <button type="submit" class="btn btn-sm btn-primary">Save Changes</button>
                      </div>
                    </form>
                  </div>
                `;
                }
                return `
                <div class="profile-row ${active.id === p.id ? "active" : ""}">
                  <button type="button" class="profile-select-btn" data-action="switch-profile" data-profile-id="${escapeHtml(p.id)}">
                    <span class="profile-avatar" aria-hidden="true">${escapeHtml(p.avatar)}</span>
                    <span>
                      <span class="profile-name">${escapeHtml(p.name)}</span>
                      <span class="profile-meta">${p.lanternCount} ${p.lanternCount === 1 ? "lantern" : "lanterns"}${active.id === p.id ? " · Active" : ""}</span>
                    </span>
                  </button>
                  <div class="profile-row-actions">
                    <button type="button" class="btn btn-sm btn-ghost" data-action="start-edit-profile" data-profile-id="${escapeHtml(p.id)}" aria-label="Edit ${escapeHtml(p.name)}">
                      Edit
                    </button>
                    <button type="button" class="btn btn-sm btn-ghost" data-action="delete-profile" data-profile-id="${escapeHtml(p.id)}" aria-label="Delete ${escapeHtml(p.name)}">
                      Delete
                    </button>
                  </div>
                </div>
              `;
              })
              .join("")}

            <div class="profile-row ${isGuestMode() ? "active" : ""}">
              <button type="button" class="profile-select-btn" data-action="switch-profile" data-profile-id="guest">
                <span class="profile-avatar" aria-hidden="true">🌿</span>
                <span>
                  <span class="profile-name">Guest Mode</span>
                  <span class="profile-meta">Untracked session · progress is not saved</span>
                </span>
              </button>
            </div>
          </div>

          <form id="new-profile-form" style="border-top:1px solid var(--border);padding-top:16px;">
            <div class="field-group">
              <label for="new-profile-name" class="field-label">Add a new profile</label>
              <input id="new-profile-name" class="text-input" type="text" maxlength="32" value="${escapeHtml(ui.newProfileName)}" placeholder="Child's name (e.g., Clare)" required />
            </div>
            <div class="field-group">
              <span class="field-label">Choose an emblem</span>
              <div class="avatar-picker">
                ${AVATAR_CHOICES.map(
                  (av) => `
                  <button type="button" class="avatar-opt ${ui.newProfileAvatar === av ? "selected" : ""}" data-action="select-avatar" data-avatar="${escapeHtml(av)}">
                    ${escapeHtml(av)}
                  </button>
                `
                ).join("")}
              </div>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;">Create Profile</button>
          </form>
        </div>
      </div>
    `;
    return;
  }

  if (ui.modal === "settings") {
    const audio = getAudioSettings();
    const voices = getAvailableVoices();
    const threshold = getPassThreshold();
    const parentOverride = getParentOverride();
    const speechOk = isSpeechSupported();

    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2 id="settings-modal-title" class="modal-title">Reading &amp; Practice Settings</h2>
              <p class="modal-subtitle">Voice, calm pace, passing threshold, and parent override.</p>
            </div>
            <button type="button" class="btn btn-sm btn-ghost" data-action="close-modal" aria-label="Close">✕</button>
          </div>

          <div class="field-group">
            <label for="voice-select" class="field-label">Reading Voice (${voices.length} available)</label>
            <select id="voice-select" class="select-control" style="width:100%;" ${speechOk ? "" : "disabled"}>
              <option value="">System Default Voice</option>
              ${voices
                .map(
                  (v) =>
                    `<option value="${escapeHtml(v.voiceURI)}" ${v.voiceURI === audio.voiceURI ? "selected" : ""}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`
                )
                .join("")}
            </select>
            ${
              !speechOk
                ? `<p style="font-size:0.82rem;color:var(--text-muted);margin:6px 0 0;">Speech synthesis is unavailable in this browser.</p>`
                : ""
            }
          </div>

          <div class="field-group">
            <label for="rate-range" class="field-label">
              <span>Calm Reading Rate</span>
              <span id="rate-value">${audio.rate.toFixed(2)}×</span>
            </label>
            <input id="rate-range" class="range-input" type="range" min="0.60" max="1.20" step="0.02" value="${audio.rate}" />
          </div>

          <div class="field-group">
            <label for="threshold-range" class="field-label">
              <span>Passing Accuracy Threshold</span>
              <span id="threshold-value">${threshold}%</span>
            </label>
            <input id="threshold-range" class="range-input" type="range" min="50" max="100" step="5" value="${threshold}" />
          </div>

          <div class="field-group">
            <label class="toggle-row" for="parent-override-checkbox">
              <span>
                <strong>Parent Override</strong>
                <span class="toggle-sub">Unlock all stages and show Jump / Skip controls.</span>
              </span>
              <input id="parent-override-checkbox" type="checkbox" ${parentOverride ? "checked" : ""} />
            </label>
          </div>

          <div class="action-row between">
            <button type="button" class="btn" data-action="test-voice" ${speechOk ? "" : "disabled"}>
              🔊 Test Voice
            </button>
            <button type="button" class="btn btn-primary" data-action="close-modal">Done</button>
          </div>
        </div>
      </div>
    `;
  }
}

/* =========================================================================
   Main Render
   ========================================================================= */

function render() {
  let bodyHtml = "";
  if (ui.view === "practice") {
    bodyHtml = renderPracticeView();
  } else {
    bodyHtml = `
      ${renderTabs()}
      <main>
        ${
          ui.tab === "prayers"
            ? renderPrayersView()
            : ui.tab === "catechism"
            ? renderCatechismView()
            : renderLanternShelfView()
        }
      </main>
    `;
  }

  appEl.innerHTML = `${renderHeader()}${bodyHtml}`;
  renderModal();

  if (
    ui.view === "practice" &&
    ui.activeStage === "first" &&
    ui.firstMode === "type" &&
    !ui.firstComplete
  ) {
    const input = document.getElementById("first-letter-input");
    if (input) input.focus();
  }
}

/* =========================================================================
   Stage Advancement Helpers
   ========================================================================= */

function advanceReadPhrase() {
  const item = ui.activeItem;
  if (!item) return;
  const phrases = getItemPhrases(item);
  if (ui.readCompletedCount >= phrases.length) return;

  stopSpeech();
  ui.readCompletedCount += 1;
  ui.readHint = "";

  if (ui.readCompletedCount >= phrases.length) {
    ui.readPassed = true;
    ui.echoActive = false;
    recordStagePass(item.id, "read", 100);
    playGentleChime();
    render();
    return;
  }

  render();
  if (ui.echoActive && phrases[ui.readCompletedCount]) {
    speakText(phrases[ui.readCompletedCount]);
  }
}

function advanceBackwardPhrase() {
  const item = ui.activeItem;
  if (!item || ui.backwardComplete) return;
  const phrases = getItemPhrases(item);
  const step = getBackwardChainStep(phrases, ui.chainStep);

  stopSpeech();
  ui.isReadingAll = false;
  ui.speakingPhraseIdx = -1;
  ui.backwardPassProgress += 1;

  if (ui.backwardPassProgress < step.activePhrases.length) {
    ui.backwardFeedback = "";
    ui.backwardFeedbackOk = true;
    render();
    if (ui.echoActive && step.activePhrases[ui.backwardPassProgress]) {
      speakText(step.activePhrases[ui.backwardPassProgress]);
    }
    return;
  }

  if (ui.chainStep < phrases.length) {
    const finishedPass = ui.chainStep;
    ui.chainStep += 1;
    ui.backwardPassProgress = 0;
    ui.backwardFeedback = `Pass ${finishedPass} done! Now add the phrase before it.`;
    ui.backwardFeedbackOk = true;
    render();
    if (ui.echoActive) {
      const nextStep = getBackwardChainStep(phrases, ui.chainStep);
      if (nextStep.activePhrases[0]) speakText(nextStep.activePhrases[0]);
    }
    return;
  }

  ui.backwardComplete = true;
  ui.echoActive = false;
  ui.backwardFeedback = "";
  ui.backwardFeedbackOk = true;
  recordStagePass(item.id, "backward", 100);
  playGentleChime();
  render();
}

function advanceFirstLetterSlot() {
  const session = ui.firstSession;
  if (!session) return;
  ui.firstSlotIdx += 1;
  ui.firstShakingId = null;
  ui.firstWrongChoiceIds.clear();

  if (ui.firstSlotIdx >= session.slotIndices.length) {
    ui.firstComplete = true;
    const totalSlots = session.slotIndices.length;
    const missedCount = ui.firstMissedSlots.size;
    const accuracy = computeQuestionAccuracy(totalSlots, missedCount);
    if (isAttemptPassing(totalSlots, missedCount, { passThreshold: getPassThreshold() })) {
      ui.firstPassed = true;
      recordStagePass(ui.activeItem.id, "first", accuracy);
      playGentleChime();
    } else {
      ui.firstPassed = false;
    }
    render();
    return;
  }

  const nextWordIdx = session.slotIndices[ui.firstSlotIdx];
  ui.firstChoices = buildFirstLetterChoices(
    session,
    nextWordIdx,
    getContextItemsFor(ui.activeItem)
  );
  ui.firstFeedback = "Locked in! Keep going.";
  ui.firstFeedbackOk = true;
  render();
}

function checkWordRoundCompletion() {
  const nextIdx = findNextUnfilledBlankIndex();
  ui.wordActiveBlankIdx = nextIdx;
  if (nextIdx !== null) {
    ensureBlankInVisibleBank(
      ui.wordBankState,
      nextIdx,
      ui.fadeSession?.words?.[nextIdx]?.normalized
    );
    return;
  }

  ui.wordRoundComplete = true;
  const isFinalRound = ui.fadeTier === FADE_TIERS.length - 1;
  const hiddenSet = getHiddenIndicesForTier(ui.fadeSession, ui.fadeTier);
  const totalBlanks = hiddenSet.size;
  const missedCount = ui.wordMissedSlots.size;
  const accuracy = computeQuestionAccuracy(totalBlanks, missedCount);

  if (
    isFinalRound &&
    isAttemptPassing(totalBlanks, missedCount, { passThreshold: getPassThreshold() })
  ) {
    ui.wordStagePassed = true;
    recordStagePass(ui.activeItem.id, "word", accuracy);
    playGentleChime();
  } else if (!isFinalRound) {
    playGentleChime();
  }
}

function startParentHold() {
  if (ui.parentHoldActive || ui.recallOutcome) return;
  const btnEl = document.getElementById("parent-hold-btn");
  const fillEl = btnEl?.querySelector(".hold-verify-fill");
  if (!btnEl || !fillEl) return;

  ui.parentHoldActive = true;
  ui.parentHoldStart = performance.now();
  ui.parentHoldHint = "Keep holding…";
  const hintEl = document.getElementById("parent-hold-hint");
  if (hintEl) hintEl.textContent = ui.parentHoldHint;
  btnEl.classList.add("holding");

  const tick = (now) => {
    if (!ui.parentHoldActive) return;
    const elapsed = now - ui.parentHoldStart;
    const pct = Math.min(100, (elapsed / PARENT_HOLD_MS) * 100);
    fillEl.style.width = `${pct}%`;

    if (elapsed >= PARENT_HOLD_MS) {
      ui.parentHoldActive = false;
      ui.parentHoldRaf = null;
      completeFullRecallMastery(ui.activeItem, 100);
      return;
    }
    ui.parentHoldRaf = requestAnimationFrame(tick);
  };

  ui.parentHoldRaf = requestAnimationFrame(tick);
}

/* =========================================================================
   Event Handling (Delegated)
   ========================================================================= */

function handleAction(action, el) {
  switch (action) {
    case "go-home":
      stopSpeech();
      cancelParentHold(false);
      ui.view = "list";
      ui.tab = "prayers";
      render();
      break;

    case "switch-tab":
      stopSpeech();
      cancelParentHold(false);
      ui.view = "list";
      ui.tab = el.dataset.tab || "prayers";
      if (ui.tab === "shelf") ensureShelfLessonsLoaded();
      render();
      break;

    case "toggle-theme": {
      const next = getTheme() === "parchment" ? "evening" : "parchment";
      setTheme(next);
      applyTheme(next);
      render();
      break;
    }

    case "toggle-parent-override": {
      const next = !getParentOverride();
      setParentOverride(next);
      showToast(next ? "Parent Override enabled — all stages unlocked" : "Parent Override off — pass-to-unlock active");
      render();
      break;
    }

    case "parent-skip-stage": {
      const next = getNextStage(ui.activeItem, ui.activeStage);
      if (next) changeStage(next, { bypassLock: true });
      break;
    }

    case "open-profiles":
      ui.editingProfileId = null;
      ui.modal = "profiles";
      renderModal();
      break;

    case "open-settings":
      ui.editingProfileId = null;
      ui.modal = "settings";
      renderModal();
      break;

    case "close-modal":
      ui.editingProfileId = null;
      ui.modal = null;
      renderModal();
      break;

    case "open-item": {
      const item = getItemById(el.dataset.itemId);
      openPractice(item);
      break;
    }

    case "open-shelf-item": {
      const id = el.dataset.itemId;
      resolveItemById(id)
        .then((item) => {
          if (item) openPractice(item, "full", { reviewMode: false });
          else showToast("Item not found.");
        })
        .catch((err) => showToast(err?.message || "Could not load item."));
      break;
    }

    case "open-lesson":
      openLesson(Number(el.dataset.lesson));
      break;

    case "close-lesson":
      ui.selectedLesson = null;
      ui.lessonError = "";
      render();
      break;

    case "start-review":
      startTodaysReview();
      break;

    case "exit-practice":
      exitPractice();
      break;

    case "jump-stage-btn":
      changeStage(el.dataset.stage);
      break;

    case "next-stage": {
      const next = getNextStage(ui.activeItem, ui.activeStage);
      if (next) changeStage(next);
      break;
    }

    case "prev-stage": {
      const prev = getPreviousStage(ui.activeItem, ui.activeStage);
      if (prev) changeStage(prev);
      break;
    }

    /* ----- Stage 1: Read & Echo ----- */
    case "read-all": {
      if (ui.isReadingAll) {
        stopSpeech();
        ui.isReadingAll = false;
        ui.speakingPhraseIdx = -1;
        render();
        break;
      }
      ui.echoActive = false;
      ui.isReadingAll = true;
      ui.speakingPhraseIdx = -1;
      const phrases = getItemPhrases(ui.activeItem);
      render();
      speakPhrasesSequence(phrases, {
        onPhraseStart: (idx) => {
          ui.speakingPhraseIdx = idx;
          render();
        },
        onPhraseEnd: () => {
          ui.speakingPhraseIdx = -1;
        },
        onComplete: () => {
          ui.isReadingAll = false;
          ui.speakingPhraseIdx = -1;
          render();
        }
      });
      break;
    }

    case "toggle-echo": {
      stopSpeech();
      ui.isReadingAll = false;
      ui.speakingPhraseIdx = -1;
      ui.echoActive = !ui.echoActive;
      render();
      if (ui.echoActive) {
        const phrases = getItemPhrases(ui.activeItem);
        const activeIdx = Math.min(ui.readCompletedCount, phrases.length - 1);
        if (phrases[activeIdx]) speakText(phrases[activeIdx]);
      }
      break;
    }

    case "read-phrase-hear": {
      const idx = Number(el.dataset.phraseIdx);
      const phrases = getItemPhrases(ui.activeItem);
      if (phrases[idx]) speakText(phrases[idx]);
      break;
    }

    case "read-phrase-tap": {
      const idx = Number(el.dataset.phraseIdx);
      const phrases = getItemPhrases(ui.activeItem);
      if (idx < ui.readCompletedCount) {
        if (phrases[idx]) speakText(phrases[idx]);
      } else if (idx === ui.readCompletedCount) {
        advanceReadPhrase();
      } else {
        ui.readHint = "Please read the highlighted phrase first!";
        render();
      }
      break;
    }

    case "read-phrase-said":
      advanceReadPhrase();
      break;

    /* ----- Stage 2: Backward Chaining (Reading Passes) ----- */
    case "backward-read-pass": {
      if (ui.isReadingAll) {
        stopSpeech();
        ui.isReadingAll = false;
        ui.speakingPhraseIdx = -1;
        render();
        break;
      }
      ui.echoActive = false;
      ui.isReadingAll = true;
      ui.speakingPhraseIdx = -1;
      const phrases = getItemPhrases(ui.activeItem);
      const step = getBackwardChainStep(phrases, ui.chainStep);
      const activeList = ui.backwardComplete ? phrases : step.activePhrases;
      render();
      speakPhrasesSequence(activeList, {
        onPhraseStart: (idx) => {
          ui.speakingPhraseIdx = idx;
          render();
        },
        onPhraseEnd: () => {
          ui.speakingPhraseIdx = -1;
        },
        onComplete: () => {
          ui.isReadingAll = false;
          ui.speakingPhraseIdx = -1;
          render();
        }
      });
      break;
    }

    case "backward-toggle-echo": {
      stopSpeech();
      ui.isReadingAll = false;
      ui.speakingPhraseIdx = -1;
      ui.echoActive = !ui.echoActive;
      render();
      if (ui.echoActive && !ui.backwardComplete) {
        const phrases = getItemPhrases(ui.activeItem);
        const step = getBackwardChainStep(phrases, ui.chainStep);
        const activeIdx = Math.min(ui.backwardPassProgress, step.activePhrases.length - 1);
        if (step.activePhrases[activeIdx]) speakText(step.activePhrases[activeIdx]);
      }
      break;
    }

    case "backward-phrase-hear": {
      const idx = Number(el.dataset.phraseIdx);
      const phrases = getItemPhrases(ui.activeItem);
      const step = getBackwardChainStep(phrases, ui.chainStep);
      const list = ui.backwardComplete ? phrases : step.activePhrases;
      if (list[idx]) speakText(list[idx]);
      break;
    }

    case "backward-phrase-tap": {
      const idx = Number(el.dataset.phraseIdx);
      const phrases = getItemPhrases(ui.activeItem);
      const step = getBackwardChainStep(phrases, ui.chainStep);
      const list = ui.backwardComplete ? phrases : step.activePhrases;
      if (ui.backwardComplete || idx < ui.backwardPassProgress) {
        if (list[idx]) speakText(list[idx]);
      } else if (idx === ui.backwardPassProgress) {
        advanceBackwardPhrase();
      } else {
        ui.backwardFeedback = "Please read the highlighted phrase first!";
        ui.backwardFeedbackOk = false;
        render();
      }
      break;
    }

    case "backward-phrase-said":
      advanceBackwardPhrase();
      break;

    case "backward-restart":
      initStageState(ui.activeItem, "backward");
      render();
      break;

    /* ----- Stage 3: Tile Scramble ----- */
    case "place-tile": {
      if (ui.scrambleComplete) break;
      const tileId = el.dataset.tileId;
      if (ui.tileWrongIds.has(tileId)) break;
      const data = ui.scrambleData;
      const tile = data.scrambledTiles.find((t) => t.id === tileId);
      if (!tile) break;

      const slotPos = ui.placedTileIds.length;
      const expected = data.expectedTiles[slotPos];
      if (normalizeTileText(tile.text) === normalizeTileText(expected)) {
        ui.placedTileIds.push(tileId);
        ui.shakingTileId = null;
        ui.tileWrongIds.clear();
        if (ui.placedTileIds.length === data.expectedTiles.length) {
          ui.scrambleComplete = true;
          const totalTiles = data.expectedTiles.length;
          const missedCount = ui.tileMissedSlots.size;
          const accuracy = computeQuestionAccuracy(totalTiles, missedCount);
          if (isAttemptPassing(totalTiles, missedCount, { requirePerfect: true })) {
            ui.tilePassed = true;
            ui.scrambleFeedback = "Wonderful! Every tile is in its right place.";
            ui.scrambleFeedbackOk = true;
            recordStagePass(ui.activeItem.id, "tile", accuracy);
            playGentleChime();
          } else {
            ui.tilePassed = false;
            ui.scrambleFeedback = "";
            ui.scrambleFeedbackOk = false;
          }
        } else {
          ui.scrambleFeedback = "Nice! Keep going.";
          ui.scrambleFeedbackOk = true;
        }
        render();
      } else {
        ui.tileMissedSlots.add(slotPos);
        ui.tileWrongIds.add(tileId);
        ui.shakingTileId = tileId;
        ui.scrambleFeedback = "Not quite yet — try what comes next!";
        ui.scrambleFeedbackOk = false;
        render();
        setTimeout(() => {
          if (ui.shakingTileId === tileId) {
            ui.shakingTileId = null;
            if (ui.view === "practice" && ui.activeStage === "tile") render();
          }
        }, 420);
      }
      break;
    }

    case "unplace-tile": {
      if (ui.tilePassed) break;
      const tileId = el.dataset.tileId;
      const idx = ui.placedTileIds.indexOf(tileId);
      if (idx !== -1) {
        ui.placedTileIds.splice(idx, 1);
        ui.tileWrongIds.clear();
        ui.scrambleComplete = false;
        ui.scrambleFeedback = "Tile returned to the bank.";
        ui.scrambleFeedbackOk = false;
        render();
      }
      break;
    }

    case "reset-scramble":
      ui.scrambleData = buildScrambleTiles(ui.activeItem);
      ui.placedTileIds = [];
      ui.tileMissedSlots = new Set();
      ui.tileWrongIds = new Set();
      ui.scrambleFeedback = "";
      ui.scrambleFeedbackOk = false;
      ui.shakingTileId = null;
      ui.scrambleComplete = false;
      ui.tilePassed = false;
      render();
      break;

    /* ----- Stage 4: First-Letter Word Builder ----- */
    case "first-mode": {
      const nextMode = el.dataset.mode === "type" ? "type" : "pick";
      ui.firstMode = nextMode;
      ui.firstWrongChoiceIds.clear();
      ui.firstFeedback = "";
      ui.firstFeedbackOk = false;
      render();
      break;
    }

    case "first-pick": {
      if (ui.firstComplete) break;
      const choiceId = el.dataset.choiceId;
      if (ui.firstWrongChoiceIds.has(choiceId)) break;
      const choice = ui.firstChoices.find((c) => c.id === choiceId);
      if (!choice) break;

      if (choice.isCorrect) {
        advanceFirstLetterSlot();
      } else {
        const activeWordIdx = ui.firstSession?.slotIndices?.[ui.firstSlotIdx];
        if (activeWordIdx !== undefined) {
          ui.firstMissedSlots.add(activeWordIdx);
        }
        ui.firstWrongChoiceIds.add(choiceId);
        ui.firstShakingId = choiceId;
        ui.firstFeedback = "Try another word!";
        ui.firstFeedbackOk = false;
        render();
        setTimeout(() => {
          if (ui.firstShakingId === choiceId) {
            ui.firstShakingId = null;
            if (ui.view === "practice" && ui.activeStage === "first") render();
          }
        }, 420);
      }
      break;
    }

    case "first-retry":
      initStageState(ui.activeItem, "first");
      render();
      break;

    /* ----- Stage 5: Word Fade ----- */
    case "word-select-blank": {
      const idx = Number(el.dataset.wordIdx);
      if (ui.wordFilled[idx]) break;
      ui.wordActiveBlankIdx = idx;
      ui.wordWrongBankIds.clear();
      ensureBlankInVisibleBank(
        ui.wordBankState,
        idx,
        ui.fadeSession?.words?.[idx]?.normalized
      );
      ui.wordFeedback = "";
      render();
      break;
    }

    case "word-hint": {
      if (ui.wordRoundComplete || ui.wordActiveBlankIdx === null) break;
      const activeIdx = ui.wordActiveBlankIdx;
      const activeWord = ui.fadeSession?.words?.[activeIdx];
      if (!activeWord || ui.wordFilled[activeIdx]) break;

      const currentLevel = Number(ui.wordHints[activeIdx] || 0);
      const res = applyWordHint(currentLevel);
      ui.wordHints[activeIdx] = res.hintLevel;

      if (res.autoFilled) {
        if (res.countsAsMissed) {
          ui.wordMissedSlots.add(activeIdx);
        }
        ui.wordFilled[activeIdx] = true;
        ui.wordWrongBankIds.clear();
        consumeBankChipForWord(ui.wordBankState, activeIdx, activeWord.normalized);
        ui.wordFeedback = `Filled "${activeWord.core || activeWord.raw}" (counts as missed).`;
        ui.wordFeedbackOk = false;
        checkWordRoundCompletion();
      } else {
        ui.wordFeedback = `First letter revealed: ${activeWord.masked}`;
        ui.wordFeedbackOk = true;
      }
      render();
      break;
    }

    case "word-pick-bank": {
      if (ui.wordRoundComplete) break;
      const bankId = el.dataset.bankId;
      if (ui.wordWrongBankIds.has(bankId)) break;
      const chip = ui.wordBankState?.visible?.find((c) => c.id === bankId);
      if (!chip) break;

      if (ui.wordActiveBlankIdx === null) {
        ui.wordActiveBlankIdx = findNextUnfilledBlankIndex();
      }
      const activeWord = ui.fadeSession?.words?.[ui.wordActiveBlankIdx];
      if (!activeWord) break;

      if (!chip.isDistractor && chip.normalized === activeWord.normalized) {
        consumeBankChip(ui.wordBankState, chip.id, activeWord.index);
        ui.wordFilled[activeWord.index] = true;
        ui.wordWrongBankIds.clear();
        ui.wordShakingBankId = null;
        ui.wordFeedback = "Nice match!";
        ui.wordFeedbackOk = true;
        checkWordRoundCompletion();
        render();
      } else {
        ui.wordMissedSlots.add(activeWord.index);
        ui.wordWrongBankIds.add(bankId);
        ui.wordShakingBankId = bankId;
        ui.wordFeedback = "Not that blank — try another word!";
        ui.wordFeedbackOk = false;
        render();
        setTimeout(() => {
          if (ui.wordShakingBankId === bankId) {
            ui.wordShakingBankId = null;
            if (ui.view === "practice" && ui.activeStage === "word") render();
          }
        }, 420);
      }
      break;
    }

    case "word-retry-round":
      setupWordFadeRound(ui.activeItem, ui.fadeTier);
      render();
      break;

    case "word-next-round":
      if (ui.fadeTier + 1 < FADE_TIERS.length) {
        setupWordFadeRound(ui.activeItem, ui.fadeTier + 1);
        render();
      }
      break;

    /* ----- Stage 6: Full Recall ----- */
    case "full-mode": {
      cancelParentHold(false);
      ui.fullMode = el.dataset.mode === "parent" ? "parent" : "solo";
      ui.recallRevealed = false;
      ui.parentHoldHint = "";
      ui.fullFeedback = "";
      ui.fullFeedbackOk = false;
      render();
      break;
    }

    case "full-select-blank": {
      const idx = Number(el.dataset.wordIdx);
      if (ui.fullFilled[idx]) break;
      ui.fullActiveBlankIdx = idx;
      ui.fullWrongBankIds.clear();
      ensureBlankInVisibleBank(
        ui.fullBankState,
        idx,
        ui.fullSession?.words?.[idx]?.normalized
      );
      ui.fullFeedback = "";
      render();
      break;
    }

    case "full-pick-bank": {
      if (ui.fullComplete || ui.fullFailed) break;
      const bankId = el.dataset.bankId;
      if (ui.fullWrongBankIds.has(bankId)) break;
      const chip = ui.fullBankState?.visible?.find((c) => c.id === bankId);
      if (!chip) break;

      if (ui.fullActiveBlankIdx === null) {
        ui.fullActiveBlankIdx = findNextUnfilledBlank(ui.fullHiddenSet, ui.fullFilled);
      }
      const activeWord = ui.fullSession?.words?.[ui.fullActiveBlankIdx];
      if (!activeWord) break;

      if (!chip.isDistractor && chip.normalized === activeWord.normalized) {
        consumeBankChip(ui.fullBankState, chip.id, activeWord.index);
        ui.fullFilled[activeWord.index] = true;
        ui.fullWrongBankIds.clear();
        ui.fullShakingBankId = null;

        const nextIdx = findNextUnfilledBlank(ui.fullHiddenSet, ui.fullFilled);
        ui.fullActiveBlankIdx = nextIdx;
        if (nextIdx !== null) {
          ensureBlankInVisibleBank(
            ui.fullBankState,
            nextIdx,
            ui.fullSession?.words?.[nextIdx]?.normalized
          );
          ui.fullFeedback = "Nice match!";
          ui.fullFeedbackOk = true;
          render();
        } else {
          const totalBlanks = ui.fullHiddenSet.size;
          const missedCount = ui.fullMissedSlots.size;
          const accuracy = computeQuestionAccuracy(totalBlanks, missedCount);
          if (isAttemptPassing(totalBlanks, missedCount, { passThreshold: getPassThreshold() })) {
            completeFullRecallMastery(ui.activeItem, accuracy);
          } else {
            ui.fullComplete = true;
            ui.fullFailed = true;
            render();
          }
        }
      } else {
        ui.fullMissedSlots.add(activeWord.index);
        ui.fullWrongBankIds.add(bankId);
        ui.fullShakingBankId = bankId;
        ui.fullFeedback = "Not that blank — try another word!";
        ui.fullFeedbackOk = false;
        render();
        setTimeout(() => {
          if (ui.fullShakingBankId === bankId) {
            ui.fullShakingBankId = null;
            if (ui.view === "practice" && ui.activeStage === "full") render();
          }
        }, 420);
      }
      break;
    }

    case "full-retry":
      setupFullRecallSolo(ui.activeItem);
      render();
      break;

    case "recall-check":
      ui.recallRevealed = true;
      render();
      break;

    case "recall-practice-review":
      cancelParentHold(false);
      recordNeedsPractice(ui.activeItem.id, false);
      ui.recallOutcome = {
        title: "Saved for Today's Review",
        message: "We'll keep this gentle and ready in Box 1."
      };
      showToast("Kept in Today's Review");
      render();
      break;

    case "recall-drop-word":
      cancelParentHold(false);
      recordNeedsPractice(ui.activeItem.id, true);
      showToast("Let's refresh with Stage 5: Word Fade.");
      changeStage("word", { bypassLock: true });
      break;

    case "next-review":
      advanceReviewQueueOrExit();
      break;

    /* ----- Lantern Picker ----- */
    case "pick-lantern": {
      const variantId = el.dataset.variantId;
      if (ui.lanternPickerItem && variantId) {
        awardLantern(ui.lanternPickerItem.id, variantId);
        const variant = parseLanternVariant(variantId);
        showToast(`Hung ${variant.palette.label} lantern on your shelf!`);
      }
      ui.modal = null;
      ui.lanternPickerItem = null;
      render();
      break;
    }

    /* ----- Profiles & Settings Modals ----- */
    case "switch-profile": {
      switchProfile(el.dataset.profileId);
      ui.editingProfileId = null;
      ui.modal = null;
      ui.view = "list";
      showToast(`Switched to ${getActiveProfile().name}`);
      render();
      break;
    }

    case "start-edit-profile": {
      const targetId = el.dataset.profileId;
      const profile = listProfiles().find((p) => p.id === targetId);
      if (!profile) break;
      const newInput = document.getElementById("new-profile-name");
      if (newInput) ui.newProfileName = newInput.value;
      ui.editingProfileId = profile.id;
      ui.editProfileName = profile.name;
      ui.editProfileAvatar = profile.avatar;
      renderModal();
      const editInput = document.getElementById("edit-profile-name");
      if (editInput) {
        editInput.focus();
        editInput.select();
      }
      break;
    }

    case "cancel-edit-profile":
      ui.editingProfileId = null;
      renderModal();
      break;

    case "select-edit-avatar": {
      const editInput = document.getElementById("edit-profile-name");
      if (editInput) ui.editProfileName = editInput.value;
      ui.editProfileAvatar = el.dataset.avatar || AVATAR_CHOICES[0];
      renderModal();
      break;
    }

    case "delete-profile": {
      const targetId = el.dataset.profileId;
      if (ui.editingProfileId === targetId) ui.editingProfileId = null;
      deleteProfile(targetId);
      showToast("Profile removed");
      render();
      break;
    }

    case "select-avatar": {
      const newInput = document.getElementById("new-profile-name");
      if (newInput) ui.newProfileName = newInput.value;
      ui.newProfileAvatar = el.dataset.avatar || AVATAR_CHOICES[0];
      renderModal();
      break;
    }

    case "test-voice":
      speakText("Peace be with you. Let us learn together by lantern light.");
      break;

    default:
      break;
  }
}

appEl.addEventListener("click", (evt) => {
  const el = evt.target.closest("[data-action]");
  if (!el) return;
  handleAction(el.dataset.action, el);
});

appEl.addEventListener("change", (evt) => {
  const el = evt.target;
  if (el.dataset.action === "jump-stage") {
    changeStage(el.value, { bypassLock: getParentOverride() });
  } else if (el.dataset.action === "select-voice") {
    const uri = el.value;
    setVoice(uri);
    setAudioSettings({ voiceURI: uri });
    showToast("Voice updated");
  }
});

appEl.addEventListener("input", (evt) => {
  if (evt.target.id !== "first-letter-input") return;
  if (ui.firstComplete || ui.firstMode !== "type") return;
  const val = String(evt.target.value || "").trim();
  if (!val) return;
  const typedChar = val.charAt(0).toLowerCase();
  evt.target.value = "";

  const activeWordIdx = ui.firstSession?.slotIndices?.[ui.firstSlotIdx];
  const activeWord = ui.firstSession?.words?.[activeWordIdx];
  if (!activeWord) return;

  if (typedChar === activeWord.firstLetter) {
    advanceFirstLetterSlot();
  } else {
    ui.firstMissedSlots.add(activeWord.index);
    ui.firstShakingId = "type-input";
    ui.firstFeedback = `Not "${typedChar.toUpperCase()}" — try again!`;
    ui.firstFeedbackOk = false;
    render();
    setTimeout(() => {
      if (ui.firstShakingId === "type-input") {
        ui.firstShakingId = null;
        if (ui.view === "practice" && ui.activeStage === "first" && ui.firstMode === "type") {
          const input = document.getElementById("first-letter-input");
          if (input) input.classList.remove("shake");
        }
      }
    }, 420);
  }
});

// Parent Gate 2-second hold pointer & keyboard events
appEl.addEventListener("pointerdown", (evt) => {
  const btn = evt.target.closest("#parent-hold-btn");
  if (!btn) return;
  evt.preventDefault();
  startParentHold();
});

appEl.addEventListener("pointerup", () => {
  if (ui.parentHoldActive) cancelParentHold(true);
});

appEl.addEventListener("pointercancel", () => {
  if (ui.parentHoldActive) cancelParentHold(true);
});

appEl.addEventListener("pointerout", (evt) => {
  if (!ui.parentHoldActive) return;
  const btn = evt.target.closest("#parent-hold-btn");
  if (btn && !btn.contains(evt.relatedTarget)) {
    cancelParentHold(true);
  }
});

appEl.addEventListener("keydown", (evt) => {
  const btn = evt.target.closest("#parent-hold-btn");
  if (!btn || evt.repeat) return;
  if (evt.key === " " || evt.key === "Enter") {
    evt.preventDefault();
    startParentHold();
  }
});

appEl.addEventListener("keyup", (evt) => {
  if (!ui.parentHoldActive) return;
  if (evt.key === " " || evt.key === "Enter") {
    cancelParentHold(true);
  }
});

modalRoot.addEventListener("click", (evt) => {
  if (evt.target.dataset.action === "modal-backdrop") {
    if (ui.modal !== "lantern-picker") {
      ui.editingProfileId = null;
      ui.modal = null;
      renderModal();
    }
    return;
  }
  const el = evt.target.closest("[data-action]");
  if (!el) return;
  handleAction(el.dataset.action, el);
});

modalRoot.addEventListener("submit", (evt) => {
  if (evt.target.id === "edit-profile-form") {
    evt.preventDefault();
    const input = document.getElementById("edit-profile-name");
    try {
      const updated = updateProfile(ui.editingProfileId, {
        name: input?.value || "",
        avatar: ui.editProfileAvatar
      });
      ui.editingProfileId = null;
      showToast(`Updated profile "${updated.name}"`);
      render();
    } catch (err) {
      showToast(err?.message || "Could not update profile.");
    }
    return;
  }
  if (evt.target.id === "new-profile-form") {
    evt.preventDefault();
    const input = document.getElementById("new-profile-name");
    try {
      const profile = createProfile(input?.value || "", ui.newProfileAvatar);
      ui.newProfileName = "";
      ui.modal = null;
      ui.view = "list";
      showToast(`Welcome, ${profile.name}!`);
      render();
    } catch (err) {
      showToast(err?.message || "Could not create profile.");
    }
  }
});

modalRoot.addEventListener("change", (evt) => {
  if (evt.target.id === "voice-select") {
    const uri = evt.target.value;
    setVoice(uri);
    setAudioSettings({ voiceURI: uri });
  } else if (evt.target.id === "parent-override-checkbox") {
    setParentOverride(evt.target.checked);
    render();
  }
});

modalRoot.addEventListener("input", (evt) => {
  if (evt.target.id === "rate-range") {
    const rate = Number(evt.target.value);
    setRate(rate);
    setAudioSettings({ rate });
    const readout = document.getElementById("rate-value");
    if (readout) readout.textContent = `${rate.toFixed(2)}×`;
  } else if (evt.target.id === "threshold-range") {
    const pct = setPassThreshold(evt.target.value);
    const readout = document.getElementById("threshold-value");
    if (readout) readout.textContent = `${pct}%`;
  }
});

/* =========================================================================
   Bootstrap
   ========================================================================= */

function init() {
  applyTheme(getTheme());
  const audio = getAudioSettings();
  setVoice(audio.voiceURI);
  setRate(audio.rate);

  onVoicesChanged(() => {
    if (ui.modal === "settings") {
      renderModal();
    } else if (ui.view === "practice" && ui.activeStage === "read") {
      render();
    }
  });

  render();
}

window.__LANTERN_BOX_DAYS__ = BOX_INTERVAL_DAYS;
window.__LANTERN_STAGE_ORDER__ = STAGE_ORDER;

init();
