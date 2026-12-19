// Lantern Memory — Main Application Controller & Programmatic SVG Lantern Generator.

import {
  PRAYERS,
  CATECHISM_LESSONS,
  CATECHISM_SOURCE_INDEX,
  loadCatechismLesson,
  getLoadedLesson,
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
  switchProfile,
  deleteProfile,
  getTheme,
  setTheme,
  getAudioSettings,
  setAudioSettings,
  getPassThreshold,
  setPassThreshold,
  getItemProgress,
  setItemStage,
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
  speakPhrasesSequence
} from "./audio.js";

import {
  STAGE_META,
  FADE_TIERS,
  isPrayerIconsStage,
  getStageMeta,
  getStagesForItem,
  getNextStage,
  getPreviousStage,
  getItemPhrases,
  tokenizePhraseWithAnchors,
  maskPhraseFirstLetters,
  tokenizePhraseWords,
  createFadeSession,
  getHiddenIndicesForTier,
  applyBlankTap,
  getBackwardChainStep,
  buildScrambleTiles,
  normalizeTileText
} from "./engine.js";

/* =========================================================================
   Programmatic SVG Lantern Generator
   ========================================================================= */

const LANTERN_PALETTES = [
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
  { id: "plum", label: "Cloister Plum", glassTop: "#f0cde8", glassBottom: "#9a4f8b", glow: "#c983ba", flame: "#fff2fc" }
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

/**
 * Deterministically select 3 slightly different colored lanterns for an item.
 */
function getThreeLanternChoices(itemId) {
  const h = hashString(String(itemId || "lantern"));
  const basePalette = h % LANTERN_PALETTES.length;
  const baseFrame = (h >>> 4) % LANTERN_FRAMES.length;
  const baseMetal = (h >>> 8) % LANTERN_METALS.length;

  return [0, 1, 2].map((offset) => {
    const palette = LANTERN_PALETTES[(basePalette + offset) % LANTERN_PALETTES.length];
    const frame = LANTERN_FRAMES[(baseFrame + offset) % LANTERN_FRAMES.length];
    const metal = LANTERN_METALS[(baseMetal + offset) % LANTERN_METALS.length];
    return parseLanternVariant(makeVariantId(palette.id, frame.id, metal.id));
  });
}

let svgCounter = 0;

function renderLanternSvg(variantId, { size = 84, lit = true, glow = true } = {}) {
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
          <stop offset="0%" stop-color="${palette.glow}" stop-opacity="0.48"/>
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

const ui = {
  tab: "prayers", // "prayers" | "catechism" | "shelf"
  view: "list",   // "list" | "practice"
  selectedLesson: null,
  lessonLoading: false,
  lessonError: "",

  // Active Practice Item
  activeItem: null,
  activeStage: "1",
  reviewMode: false,
  reviewQueue: [],
  returnTo: null, // { tab, selectedLesson }

  // Stage 1: Read & Echo
  speakingPhraseIdx: -1,
  isReadingAll: false,
  echoActive: false,
  echoIndex: 0,

  // Shared self-check state for hidden-word stages (1.5, 2, 3)
  stageChecked: false,

  // Progressive Icons stage (Prayer Stage 2 & Catechism Stage 1.5)
  iconStep: 0, // 0 = Spot Phrases, 1 = Icons + Words, 2 = Recall with Icons
  iconScore: 100,
  iconSlots: {}, // key -> { taps }

  // Stage 1.5: Anchor Icons
  revealedAnchors: {}, // key -> true

  // Stage 2: First Letters / Prayer Memory Palace Icons
  peekedWords: {}, // key -> true
  showIconCues: false,

  // Stage 3: Progressive Word Fade
  fadeSession: null,
  fadeTier: 0,
  fadeScore: 100,
  fadeSlots: {}, // wordIndex -> { taps }

  // Stage 4: Backward Chain
  chainStep: 1,
  chainShowPreview: false,

  // Stage 5: Tile Scramble
  scrambleData: null,
  placedTileIds: [],
  scrambleFeedback: "",
  scrambleFeedbackOk: false,
  shakingTileId: null,
  scrambleComplete: false,

  // Stage 6: Full Recall
  recallRevealed: false,
  recallOutcome: null, // null | { type, message }

  // Modals
  modal: null, // null | "profiles" | "settings" | "lantern-picker"
  lanternPickerItem: null,
  newProfileAvatar: AVATAR_CHOICES[0]
};

let toastTimer = null;
const anchorTimers = new Map();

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

function stageBadgeLabel(progress) {
  if (!progress) return "Stage 1";
  if (progress.mastered || progress.stage === "mastered") {
    const box = progress.leitnerBox || 1;
    return `Mastered · Box ${box}`;
  }
  const meta = STAGE_META[progress.stage] || STAGE_META["1"];
  return `Stage ${meta.shortLabel}`;
}

function clearAnchorTimers() {
  for (const timer of anchorTimers.values()) {
    clearTimeout(timer);
  }
  anchorTimers.clear();
}

function initStageState(item, stage) {
  stopSpeech();
  clearAnchorTimers();

  ui.activeItem = item;
  ui.activeStage = stage;
  ui.speakingPhraseIdx = -1;
  ui.isReadingAll = false;
  ui.echoActive = false;
  ui.echoIndex = 0;
  ui.revealedAnchors = {};
  ui.peekedWords = {};
  ui.showIconCues = false;
  ui.iconStep = 0;
  ui.iconScore = 100;
  ui.iconSlots = {};
  ui.stageChecked = false;
  ui.recallRevealed = false;
  ui.recallOutcome = null;

  if (stage === "3") {
    ui.fadeSession = createFadeSession(item);
    ui.fadeTier = 0;
    ui.fadeScore = 100;
    ui.fadeSlots = {};
  } else if (stage === "4") {
    ui.chainStep = 1;
    ui.chainShowPreview = false;
  } else if (stage === "5") {
    ui.scrambleData = buildScrambleTiles(item);
    ui.placedTileIds = [];
    ui.scrambleFeedback = "";
    ui.scrambleFeedbackOk = false;
    ui.shakingTileId = null;
    ui.scrambleComplete = false;
  }
}

/* =========================================================================
   Navigation & Actions
   ========================================================================= */

function openPractice(item, stageOverride = null, { reviewMode = false } = {}) {
  if (!item) return;
  const stages = getStagesForItem(item);
  const progress = getItemProgress(item.id);
  let targetStage = stageOverride;

  if (!targetStage) {
    if (progress.stage === "mastered") {
      targetStage = "6";
    } else if (stages.includes(progress.stage)) {
      targetStage = progress.stage;
    } else {
      targetStage = stages[0];
    }
  }
  if (!stages.includes(targetStage)) {
    targetStage = stages[0];
  }

  if (ui.view !== "practice") {
    ui.returnTo = { tab: ui.tab, selectedLesson: ui.selectedLesson };
  }
  ui.reviewMode = reviewMode;
  ui.view = "practice";
  initStageState(item, targetStage);
  if (!reviewMode && targetStage !== "6" && progress.stage !== "mastered") {
    setItemStage(item.id, targetStage);
  }
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function exitPractice() {
  stopSpeech();
  clearAnchorTimers();
  ui.view = "list";
  ui.activeItem = null;
  ui.reviewMode = false;
  if (ui.returnTo) {
    ui.tab = ui.returnTo.tab;
    ui.selectedLesson = ui.returnTo.selectedLesson;
  }
  render();
}

function changeStage(nextStage) {
  if (!ui.activeItem) return;
  const stages = getStagesForItem(ui.activeItem);
  if (!stages.includes(nextStage)) return;
  const progress = getItemProgress(ui.activeItem.id);
  initStageState(ui.activeItem, nextStage);
  if (!progress.mastered) {
    setItemStage(ui.activeItem.id, nextStage);
  }
  render();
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
  ui.reviewQueue = [...dueIds];
  const firstId = ui.reviewQueue[0];
  try {
    const item = await resolveItemById(firstId);
    if (!item) {
      showToast("Could not find the next review item.");
      return;
    }
    openPractice(item, "6", { reviewMode: true });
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
      openPractice(nextItem, "6", { reviewMode: true });
    } else {
      exitPractice();
    }
  } catch {
    exitPractice();
  }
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
          <span aria-hidden="true">🔊</span>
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
  const label =
    dueIds.length === 1
      ? "1 item ready for Today's Review"
      : `${dueIds.length} items ready for Today's Review`;

  return `
    <section class="review-banner" aria-label="Today's Review">
      <div class="review-banner-info">
        <span style="font-size:1.6rem" aria-hidden="true">🕯️</span>
        <div>
          <h2 class="review-banner-title">${escapeHtml(label)}</h2>
          <p class="review-banner-sub">Keep your lit lanterns bright with a quick Stage 6 recall.</p>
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
  const hasIcons = Array.isArray(item.anchorIcons) && item.anchorIcons.length > 0;
  const isMastered = Boolean(progress.mastered || lantern);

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
        <span class="chip">${phraseCount} phrases</span>
        ${hasIcons ? `<span class="chip">Icons</span>` : ""}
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
        <p class="section-subtitle">Choose a prayer to walk through the gentle 6-stage mastery ladder.</p>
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
          <p class="section-subtitle">Classical Liberal Arts Academy (THL-111) lessons loaded on demand.</p>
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
      <div class="info-note">
        More THL-111 lessons can be added without changing app code: run
        <code>python scripts/import_catechism.py --url &lt;lesson-url&gt; --lesson 2</code>
        to generate <code>data/lessons/lesson-02.json</code>, then register its summary in
        <code>CATECHISM_LESSONS</code> inside <code>js/data.js</code>.
        Course index: <a href="${escapeHtml(CATECHISM_SOURCE_INDEX)}" target="_blank" rel="noopener noreferrer">CLAA THL-111</a>.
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

  // Group into cozy hanging shelves of 4 lanterns each.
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
              const label = item ? item.title : entry.itemId;
              const box = progress.leitnerBox || 1;
              return `
                <button type="button" class="lantern-hook-card" data-action="open-shelf-item" data-item-id="${escapeHtml(entry.itemId)}">
                  <span class="lantern-sway">${renderLanternSvg(entry.variantId, { size: 84, lit: true, glow: true })}</span>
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
   Practice View (5-Stage Mastery Ladder)
   ========================================================================= */

function renderSelfCheckPrompt({ gotItLabel = "✨ I Got It!" } = {}) {
  return `
    <div class="self-check-card" role="region" aria-label="Self check">
      <div class="self-check-copy">
        <strong>How did you do?</strong>
        <span>Compare what you recited with the full passage above.</span>
      </div>
      <div class="controls-group">
        <button type="button" class="btn btn-success" data-action="stage-got-it">
          ${escapeHtml(gotItLabel)}
        </button>
        <button type="button" class="btn btn-soft-danger" data-action="stage-try-again">
          ↺ Need to Try Again
        </button>
      </div>
    </div>
  `;
}

function renderProgressiveIconsStage(item, phrases) {
  const stepLabels = ["1. Spot Phrases", "2. Icons + Words", "3. Recall"];
  const step = Math.max(0, Math.min(2, ui.iconStep));
  const threshold = getPassThreshold();
  const passing = ui.iconScore >= threshold;

  const bodyHtml = phrases
    .map((phrase, lineIdx) => {
      const segs = tokenizePhraseWithAnchors(phrase, item.anchorIcons || []);
      const lineHtml = segs
        .map((seg, segIdx) => {
          if (seg.type === "text") {
            return escapeHtml(seg.value);
          }
          if (ui.stageChecked) {
            return `<span class="icon-checked-phrase"><span class="icon-inline-badge" aria-hidden="true">${escapeHtml(seg.emoji)}</span>${escapeHtml(seg.phrase)}</span>`;
          }
          if (step === 0) {
            return `<span class="icon-phrase-box">${escapeHtml(seg.phrase)}</span>`;
          }
          if (step === 1) {
            return `<span class="icon-bridge-chip"><span class="icon-bridge-emoji" aria-hidden="true">${escapeHtml(seg.emoji)}</span><span class="icon-bridge-text">${escapeHtml(seg.phrase)}</span></span>`;
          }
          const key = `${lineIdx}-${segIdx}`;
          const slot = ui.iconSlots[key] || { taps: 0 };
          if (slot.taps === 0) {
            return `<button type="button" class="icon-practice-slot" data-action="tap-icon-slot" data-icon-key="${key}" aria-label="Icon hint. Tap once for first letters (-1%), twice for full phrase (-10% total)."><span class="icon-slot-emoji" aria-hidden="true">${escapeHtml(seg.emoji)}</span></button>`;
          }
          if (slot.taps === 1) {
            const hint = maskPhraseFirstLetters(seg.phrase);
            return `<button type="button" class="icon-practice-slot tap1" data-action="tap-icon-slot" data-icon-key="${key}" aria-label="First-letter hint shown. Tap again for full phrase (-10% total, -9% more)."><span class="icon-slot-emoji" aria-hidden="true">${escapeHtml(seg.emoji)}</span><span class="icon-slot-hint">${escapeHtml(hint)}</span></button>`;
          }
          return `<button type="button" class="icon-practice-slot tap2" data-action="tap-icon-slot" data-icon-key="${key}" aria-label="Full phrase revealed: ${escapeHtml(seg.phrase)}"><span class="icon-slot-emoji" aria-hidden="true">${escapeHtml(seg.emoji)}</span><span class="icon-slot-hint">${escapeHtml(seg.phrase)}</span></button>`;
        })
        .join("");
      return `<div class="phrase-line">${lineHtml}</div>`;
    })
    .join("");

  const topBar = `
    <div class="fade-status-bar">
      <div class="tier-dots" aria-label="Icon stage steps">
        ${stepLabels
          .map(
            (label, idx) => `
              <span class="tier-dot ${idx < step ? "done" : ""} ${idx === step ? "active" : ""}">
                ${escapeHtml(label)}
              </span>
            `
          )
          .join("")}
      </div>
      ${
        step === 2
          ? `<div class="score-pill ${passing ? "" : "low"}" aria-live="polite">Score: ${ui.iconScore}% · Pass: ${threshold}%</div>`
          : ""
      }
    </div>
  `;

  if (ui.stageChecked) {
    return `
      ${topBar}
      <div class="passage-surface" aria-label="Full passage with icons">
        ${bodyHtml}
      </div>
      ${renderSelfCheckPrompt()}
    `;
  }

  if (step === 0) {
    return `
      ${topBar}
      <div class="passage-surface" aria-label="Key phrases highlighted">
        ${bodyHtml}
      </div>
      <div class="gentle-feedback ok">Read through the passage and notice each boxed phrase that will become an icon.</div>
      <div class="action-row between">
        <button type="button" class="btn" data-action="prev-stage">← Back</button>
        <button type="button" class="btn btn-primary" data-action="icon-next-step">Add Icons →</button>
      </div>
    `;
  }

  if (step === 1) {
    return `
      ${topBar}
      <div class="passage-surface" aria-label="Icons paired with phrases">
        ${bodyHtml}
      </div>
      <div class="gentle-feedback ok">Picture how each icon matches the words underneath it, then hide the words to practice!</div>
      <div class="action-row between">
        <button type="button" class="btn" data-action="icon-prev-step">← Back to Phrases</button>
        <button type="button" class="btn btn-primary" data-action="icon-next-step">Hide Words (Start Recall) →</button>
      </div>
    `;
  }

  return `
    ${topBar}
    <div class="passage-surface" aria-label="Recall passage with inline icons">
      ${bodyHtml}
    </div>
    ${
      !passing
        ? `<div class="gentle-feedback">Your score dipped below ${threshold}%. Take a calm breath and retry, or check the full text to review.</div>`
        : `<div class="gentle-feedback ok">Say the full passage using the icons. Tap an icon once for first letters (-1%), or twice for the full phrase (-10% total).</div>`
    }
    <div class="action-row between">
      <div class="controls-group">
        <button type="button" class="btn" data-action="icon-prev-step">← Icons + Words</button>
        <button type="button" class="btn" data-action="icon-retry">Retry Recall</button>
      </div>
      <button type="button" class="btn btn-primary" data-action="stage-check">✓ Check Full Text</button>
    </div>
  `;
}

function renderStageContent(item, stage) {
  const phrases = getItemPhrases(item);

  if (stage === "1") {
    const speechOk = isSpeechSupported();
    const audio = getAudioSettings();
    const voices = getAvailableVoices();
    return `
      <div class="stage1-audio-bar">
        <div class="controls-group">
          <button type="button" class="btn" data-action="read-all" ${speechOk ? "" : "disabled"}>
            ${ui.isReadingAll ? "⏹ Stop Reading" : "🔊 Read All"}
          </button>
          <button type="button" class="btn" data-action="toggle-echo">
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
        ${
          !speechOk
            ? `<p class="stage1-audio-note">Your browser does not support Web Speech audio, so read each line aloud gently at your own pace.</p>`
            : ""
        }
      </div>

      ${
        ui.echoActive
          ? `
        <div class="echo-prompt-box">
          <div>
            <strong>Echo Mode (${ui.echoIndex + 1} of ${phrases.length})</strong>
            <div style="font-size:0.9rem;color:var(--text-muted);">Listen, repeat the highlighted line aloud, then tap Next.</div>
          </div>
          <div class="controls-group">
            <button type="button" class="btn btn-sm" data-action="echo-repeat">Repeat Line</button>
            <button type="button" class="btn btn-sm btn-primary" data-action="echo-next">
              ${ui.echoIndex + 1 < phrases.length ? "Next Phrase →" : "Finish Echo"}
            </button>
          </div>
        </div>
      `
          : ""
      }

      <div class="passage-surface" aria-label="Passage text">
        ${phrases
          .map((phrase, idx) => {
            const isSpeaking = ui.speakingPhraseIdx === idx;
            const isEcho = ui.echoActive && ui.echoIndex === idx;
            return `<div class="phrase-line ${isSpeaking ? "speaking" : ""} ${isEcho ? "echo-active" : ""}">${escapeHtml(phrase)}</div>`;
          })
          .join("")}
      </div>

      <div class="action-row" style="justify-content:flex-end;">
        <button type="button" class="btn btn-primary" data-action="next-stage">
          Continue →
        </button>
      </div>
    `;
  }

  if (stage === "1.5") {
    return renderProgressiveIconsStage(item, phrases);
  }

  if (stage === "2" && isPrayerIconsStage(item)) {
    return renderProgressiveIconsStage(item, phrases);
  }

  if (stage === "2") {
    return `
      <div class="passage-surface" aria-label="First-letter scaffolding">
        ${phrases
          .map((phrase, lineIdx) => {
            if (ui.stageChecked) {
              return `<div class="phrase-line">${escapeHtml(phrase)}</div>`;
            }
            const words = tokenizePhraseWords(phrase);
            return `
              <div class="phrase-line">
                <div class="word-row">
                  ${words
                    .map((w, wIdx) => {
                      if (!w.hasLetters) return `<span>${escapeHtml(w.raw)}</span>`;
                      const key = `${lineIdx}-${wIdx}`;
                      const peeked = Boolean(ui.peekedWords[key]);
                      return `<button type="button" class="scaffold-word ${peeked ? "peeked" : ""}" data-action="peek-word" data-word-key="${key}" aria-label="${peeked ? escapeHtml(w.raw) : "Peek at word"}">${escapeHtml(peeked ? w.raw : w.masked)}</button>`;
                    })
                    .join("")}
                </div>
              </div>
            `;
          })
          .join("")}
      </div>

      ${
        ui.stageChecked
          ? renderSelfCheckPrompt()
          : `
        <div class="action-row between">
          <div class="controls-group">
            <button type="button" class="btn" data-action="prev-stage">← Back</button>
            <button type="button" class="btn" data-action="reset-peeks">Hide All Peeks</button>
          </div>
          <button type="button" class="btn btn-primary" data-action="stage-check">✓ Check Full Text</button>
        </div>
      `
      }
    `;
  }

  if (stage === "3") {
    const session = ui.fadeSession || createFadeSession(item);
    ui.fadeSession = session;
    const hiddenSet = getHiddenIndicesForTier(session, ui.fadeTier);
    const threshold = getPassThreshold();
    const passing = ui.fadeScore >= threshold;

    const lines = Array.from({ length: session.lineCount }, (_, idx) =>
      session.words.filter((w) => w.lineIndex === idx)
    );

    const hasMoreTiers = ui.fadeTier + 1 < FADE_TIERS.length;

    return `
      <div class="fade-status-bar">
        <div class="tier-dots" aria-label="Fade progress">
          ${FADE_TIERS.map(
            (tier, idx) => `
              <span class="tier-dot ${idx < ui.fadeTier ? "done" : ""} ${idx === ui.fadeTier ? "active" : ""}">
                ${escapeHtml(tier.label)}
              </span>
            `
          ).join("")}
        </div>
        <div class="score-pill ${passing ? "" : "low"}" aria-live="polite">
          Score: ${ui.fadeScore}% · Pass: ${threshold}%
        </div>
      </div>

      <div class="passage-surface" aria-label="Progressive word fade">
        ${lines
          .map(
            (lineWords) => `
            <div class="phrase-line">
              <div class="word-row">
                ${lineWords
                  .map((w) => {
                    if (ui.stageChecked || !hiddenSet.has(w.index)) {
                      return `<span class="fade-word-visible">${escapeHtml(w.raw)}</span>`;
                    }
                    const slot = ui.fadeSlots[w.index] || { taps: 0 };
                    if (slot.taps === 0) {
                      return `<button type="button" class="blank-slot" data-action="tap-blank" data-word-idx="${w.index}" aria-label="Hidden word. Tap once for first letter (-1%), twice for full word (-10% total).">____</button>`;
                    }
                    if (slot.taps === 1) {
                      return `<button type="button" class="blank-slot tap1" data-action="tap-blank" data-word-idx="${w.index}" aria-label="First letter hint shown. Tap again for full word (-10% total, -9% more).">${escapeHtml(w.masked)}</button>`;
                    }
                    return `<button type="button" class="blank-slot tap2" data-action="tap-blank" data-word-idx="${w.index}" aria-label="Word revealed">${escapeHtml(w.raw)}</button>`;
                  })
                  .join("")}
              </div>
            </div>
          `
          )
          .join("")}
      </div>

      ${
        ui.stageChecked
          ? renderSelfCheckPrompt({
              gotItLabel: hasMoreTiers
                ? `✨ I Got It! (${FADE_TIERS[ui.fadeTier + 1].label})`
                : "✨ I Got It!"
            })
          : `
        ${
          !passing
            ? `<div class="gentle-feedback">Your score dipped below ${threshold}%. Take a calm breath and retry this round, or ask a parent to jump ahead.</div>`
            : `<div class="gentle-feedback ok">Great recall! Tap a blank once for its first letter (-1%), or twice for the whole word (-10% total).</div>`
        }

        <div class="action-row between">
          <div class="controls-group">
            <button type="button" class="btn" data-action="prev-stage">← Back</button>
            <button type="button" class="btn" data-action="fade-retry">Retry ${escapeHtml(FADE_TIERS[ui.fadeTier].label)}</button>
          </div>
          <div class="controls-group">
            <button type="button" class="btn btn-primary" data-action="stage-check">✓ Check Full Text</button>
          </div>
        </div>
      `
      }
    `;
  }

  if (stage === "4") {
    const chain = getBackwardChainStep(phrases, ui.chainStep);
    const speechOk = isSpeechSupported();

    return `
      <div class="fade-status-bar">
        <span style="font-weight:700;color:var(--accent-strong);">
          Step ${chain.stepNumber} of ${chain.totalSteps} · Building from the end
        </span>
        <button type="button" class="btn btn-sm" data-action="chain-toggle-preview">
          ${ui.chainShowPreview ? "Hide Earlier Lines" : "Peek Earlier Lines"}
        </button>
      </div>

      <div class="passage-surface" aria-label="Backward chaining phrases">
        ${
          ui.chainShowPreview
            ? chain.leadInPhrases
                .map((p) => `<div class="phrase-line dimmed">${escapeHtml(p)}</div>`)
                .join("")
            : chain.leadInPhrases.length > 0
            ? `<div class="phrase-line dimmed" style="font-size:0.95rem;font-family:var(--font-sans);">(${chain.leadInPhrases.length} earlier ${chain.leadInPhrases.length === 1 ? "phrase" : "phrases"} coming next…)</div>`
            : ""
        }
        ${chain.activePhrases
          .map((p) => `<div class="phrase-line chain-active">${escapeHtml(p)}</div>`)
          .join("")}
      </div>

      <div class="action-row between">
        <div class="controls-group">
          <button type="button" class="btn" data-action="prev-stage">← Back</button>
          <button type="button" class="btn" data-action="chain-read" ${speechOk ? "" : "disabled"}>🔊 Read Active</button>
          ${
            ui.chainStep > 1
              ? `<button type="button" class="btn" data-action="chain-prev">Shorter</button>`
              : ""
          }
        </div>
        ${
          ui.chainStep < chain.totalSteps
            ? `<button type="button" class="btn btn-primary" data-action="chain-next">Add Previous Phrase →</button>`
            : `<button type="button" class="btn btn-primary" data-action="next-stage">Continue →</button>`
        }
      </div>
    `;
  }

  if (stage === "5") {
    const data = ui.scrambleData || buildScrambleTiles(item);
    ui.scrambleData = data;
    const tileById = new Map(data.scrambledTiles.map((t) => [t.id, t]));
    const bankTiles = data.scrambledTiles.filter((t) => !ui.placedTileIds.includes(t.id));

    return `
      <div class="chip chip-accent" style="margin-bottom:14px;">
        ${
          data.mode === "words"
            ? `Word Tiles (${data.wordCount} words)`
            : `Phrase Tiles (${data.expectedTiles.length} meaningful phrases)`
        }
      </div>

      <p class="scramble-label">Your Passage</p>
      <div class="tile-zone ${ui.scrambleComplete ? "complete" : ""}" aria-label="Placed tiles">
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

      <p class="scramble-label">Tap Tiles in Order</p>
      <div class="tile-bank" aria-label="Available tiles">
        ${bankTiles
          .map(
            (tile) => `
            <button type="button" class="scramble-tile ${ui.shakingTileId === tile.id ? "shake" : ""}" data-action="place-tile" data-tile-id="${escapeHtml(tile.id)}">
              ${escapeHtml(tile.text)}
            </button>
          `
          )
          .join("")}
      </div>

      <div class="gentle-feedback ${ui.scrambleFeedbackOk ? "ok" : ""}" aria-live="polite">
        ${escapeHtml(ui.scrambleFeedback)}
      </div>

      <div class="action-row between">
        <div class="controls-group">
          <button type="button" class="btn" data-action="prev-stage">← Back</button>
          <button type="button" class="btn" data-action="reset-scramble">Shuffle Again</button>
        </div>
        <button type="button" class="btn btn-primary" data-action="next-stage">
          ${ui.scrambleComplete ? "Continue to Full Recall →" : "Continue →"}
        </button>
      </div>
    `;
  }

  // Stage 6: Full Recall (Honor System)
  const isCatechism = item.track === "catechism";
  const promptLabel = isCatechism ? "Question" : "Prayer";
  const promptText = isCatechism ? item.prompt : item.title;

  return `
    <div class="recall-box">
      <div class="recall-prompt-label">${escapeHtml(promptLabel)}</div>
      <div class="recall-prompt">${escapeHtml(promptText)}</div>

      ${
        !ui.recallRevealed
          ? `
        <div class="recall-hidden-hint">
          Say the full answer aloud from memory. When you're ready, tap below to check.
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
      ui.recallOutcome
        ? `
      <div class="echo-prompt-box" style="justify-content:center;text-align:center;">
        <div>
          <strong>${escapeHtml(ui.recallOutcome.title)}</strong>
          <div style="font-size:0.9rem;color:var(--text-muted);">${escapeHtml(ui.recallOutcome.message)}</div>
        </div>
        <div class="controls-group">
          ${
            ui.reviewMode && ui.reviewQueue.length > 0
              ? `<button type="button" class="btn btn-primary" data-action="next-review">Next Review Item →</button>`
              : `<button type="button" class="btn btn-primary" data-action="exit-practice">Done</button>`
          }
        </div>
      </div>
    `
        : ui.recallRevealed
        ? `
      <div class="action-row center" style="gap:12px;">
        <button type="button" class="btn btn-success" data-action="recall-mastered">
          ✨ I Remembered It!
        </button>
        <button type="button" class="btn btn-soft-danger" data-action="recall-practice-review">
          Need More Practice (Keep in Review)
        </button>
        <button type="button" class="btn" data-action="recall-drop-stage3">
          Practice Stage 3 Again
        </button>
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

function renderPracticeView() {
  const item = ui.activeItem;
  if (!item) return "";

  const stages = getStagesForItem(item);
  const currentIdx = stages.indexOf(ui.activeStage);
  const meta = getStageMeta(item, ui.activeStage);
  const trackLabel =
    item.track === "catechism"
      ? `Baltimore Catechism I · Lesson ${String(item.lesson).padStart(2, "0")} · ${item.title}`
      : `Prayers · ${item.title}`;

  return `
    <div class="back-row">
      <button type="button" class="btn btn-sm" data-action="exit-practice">← Back</button>
      <div class="jump-select-wrap">
        <label for="jump-stage-select">Jump Ahead:</label>
        <select id="jump-stage-select" class="select-control" data-action="jump-stage">
          ${stages
            .map((s) => {
              const sm = getStageMeta(item, s);
              return `<option value="${s}" ${s === ui.activeStage ? "selected" : ""}>Stage ${sm.shortLabel}: ${escapeHtml(sm.title)}</option>`;
            })
            .join("")}
        </select>
      </div>
    </div>

    <article class="practice-card">
      ${
        ui.reviewMode
          ? `<div class="review-mode-tag">🕯️ Today's Review (${ui.reviewQueue.length} remaining)</div>`
          : ""
      }
      <div class="practice-header">
        <div>
          <div class="practice-kicker">${escapeHtml(trackLabel)}</div>
          <h1 class="practice-title">
            ${escapeHtml(item.track === "catechism" ? item.prompt : item.title)}
          </h1>
        </div>
      </div>

      <div class="stepper-bar" role="tablist" aria-label="Mastery ladder stages">
        ${stages
          .map((s, idx) => {
            const sm = getStageMeta(item, s);
            const cls = idx < currentIdx ? "done" : s === ui.activeStage ? "active" : "";
            return `
              <button type="button" class="step-pill ${cls}" role="tab" aria-selected="${s === ui.activeStage}" data-action="jump-stage-btn" data-stage="${s}">
                <span class="step-num">${escapeHtml(sm.shortLabel)}</span>
                <span>${escapeHtml(sm.title.split(" ")[0])}</span>
              </button>
            `;
          })
          .join("")}
      </div>

      <div class="stage-intro">
        <h2 class="stage-title">Stage ${escapeHtml(meta.shortLabel)}: ${escapeHtml(meta.title)}</h2>
        <p class="stage-subtitle">${escapeHtml(meta.subtitle)}</p>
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
              <p class="modal-subtitle">Switch profiles or use untracked Guest Mode.</p>
            </div>
            <button type="button" class="btn btn-sm btn-ghost" data-action="close-modal" aria-label="Close">✕</button>
          </div>

          <div class="profile-list">
            ${profiles
              .map(
                (p) => `
                <div class="profile-row ${active.id === p.id ? "active" : ""}">
                  <button type="button" class="profile-select-btn" data-action="switch-profile" data-profile-id="${escapeHtml(p.id)}">
                    <span class="profile-avatar" aria-hidden="true">${escapeHtml(p.avatar)}</span>
                    <span>
                      <span class="profile-name">${escapeHtml(p.name)}</span>
                      <span class="profile-meta">${p.lanternCount} ${p.lanternCount === 1 ? "lantern" : "lanterns"}${active.id === p.id ? " · Active" : ""}</span>
                    </span>
                  </button>
                  <button type="button" class="btn btn-sm btn-ghost" data-action="delete-profile" data-profile-id="${escapeHtml(p.id)}" aria-label="Delete ${escapeHtml(p.name)}">
                    Delete
                  </button>
                </div>
              `
              )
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
              <input id="new-profile-name" class="text-input" type="text" maxlength="32" placeholder="Child's name (e.g., Clare)" required />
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
    const speechOk = isSpeechSupported();

    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-action="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2 id="settings-modal-title" class="modal-title">Reading &amp; Practice Settings</h2>
              <p class="modal-subtitle">Voice and calm pace are saved across sessions.</p>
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
              <span>Stage 3 Passing Score</span>
              <span id="threshold-value">${threshold}%</span>
            </label>
            <input id="threshold-range" class="range-input" type="range" min="50" max="100" step="5" value="${threshold}" />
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
}

/* =========================================================================
   Event Handling (Delegated)
   ========================================================================= */

function handleAction(action, el) {
  switch (action) {
    case "go-home":
      stopSpeech();
      clearAnchorTimers();
      ui.view = "list";
      ui.tab = "prayers";
      render();
      break;

    case "switch-tab":
      stopSpeech();
      ui.view = "list";
      ui.tab = el.dataset.tab || "prayers";
      render();
      break;

    case "toggle-theme": {
      const next = getTheme() === "parchment" ? "evening" : "parchment";
      setTheme(next);
      applyTheme(next);
      render();
      break;
    }

    case "open-profiles":
      ui.modal = "profiles";
      renderModal();
      break;

    case "open-settings":
      ui.modal = "settings";
      renderModal();
      break;

    case "close-modal":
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
          if (item) openPractice(item, "6", { reviewMode: false });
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
      ui.echoIndex = 0;
      render();
      if (ui.echoActive) {
        const phrases = getItemPhrases(ui.activeItem);
        if (phrases[0]) speakText(phrases[0]);
      }
      break;
    }

    case "echo-repeat": {
      const phrases = getItemPhrases(ui.activeItem);
      if (phrases[ui.echoIndex]) speakText(phrases[ui.echoIndex]);
      break;
    }

    case "echo-next": {
      const phrases = getItemPhrases(ui.activeItem);
      if (ui.echoIndex + 1 < phrases.length) {
        ui.echoIndex += 1;
        render();
        speakText(phrases[ui.echoIndex]);
      } else {
        stopSpeech();
        ui.echoActive = false;
        ui.echoIndex = 0;
        showToast("Echo complete! Ready for the next stage.");
        render();
      }
      break;
    }

    /* ----- Stage 1.5: Anchor Icons ----- */
    case "tap-anchor": {
      const key = el.dataset.anchorKey;
      if (!key) break;
      const prevTimer = anchorTimers.get(key);
      if (prevTimer) {
        clearTimeout(prevTimer);
        anchorTimers.delete(key);
      }
      if (ui.revealedAnchors[key]) {
        delete ui.revealedAnchors[key];
      } else {
        ui.revealedAnchors[key] = true;
        const timer = setTimeout(() => {
          delete ui.revealedAnchors[key];
          anchorTimers.delete(key);
          if (ui.view === "practice" && ui.activeStage === "1.5") render();
        }, 2600);
        anchorTimers.set(key, timer);
      }
      render();
      break;
    }

    /* ----- Stage 2: First Letters ----- */
    case "peek-word": {
      const key = el.dataset.wordKey;
      if (!key) break;
      if (ui.peekedWords[key]) delete ui.peekedWords[key];
      else ui.peekedWords[key] = true;
      render();
      break;
    }

    case "reset-peeks":
      ui.peekedWords = {};
      render();
      break;

    case "toggle-icon-cues":
      ui.showIconCues = !ui.showIconCues;
      render();
      break;

    /* ----- Shared Check Full Text Prompt (Stages 1.5, 2, 3) ----- */
    case "stage-check":
      clearAnchorTimers();
      ui.stageChecked = true;
      render();
      break;

    case "stage-got-it":
      ui.stageChecked = false;
      if (ui.activeStage === "3" && ui.fadeTier + 1 < FADE_TIERS.length) {
        ui.fadeTier += 1;
        ui.fadeSlots = {};
        ui.fadeScore = 100;
        render();
      } else {
        const next = getNextStage(ui.activeItem, ui.activeStage);
        if (next) changeStage(next);
      }
      break;

    /* ----- Progressive Icons Stage (Prayer Stage 2 & Catechism Stage 1.5) ----- */
    case "icon-next-step":
      ui.iconStep = Math.min(2, ui.iconStep + 1);
      ui.iconSlots = {};
      ui.iconScore = 100;
      ui.stageChecked = false;
      render();
      break;

    case "icon-prev-step":
      ui.iconStep = Math.max(0, ui.iconStep - 1);
      ui.stageChecked = false;
      render();
      break;

    case "icon-retry":
      ui.iconSlots = {};
      ui.iconScore = 100;
      ui.stageChecked = false;
      render();
      break;

    case "tap-icon-slot": {
      const key = el.dataset.iconKey;
      if (!key) break;
      const currentSlot = ui.iconSlots[key] || { taps: 0 };
      const res = applyBlankTap(currentSlot, ui.iconScore);
      ui.iconSlots[key] = { taps: res.taps };
      ui.iconScore = res.score;
      render();
      break;
    }

    case "stage-try-again":
      clearAnchorTimers();
      ui.stageChecked = false;
      ui.revealedAnchors = {};
      ui.peekedWords = {};
      ui.iconSlots = {};
      ui.iconScore = 100;
      if (ui.activeStage === "3") {
        ui.fadeSlots = {};
        ui.fadeScore = 100;
      }
      render();
      break;

    /* ----- Stage 3: Word Fade ----- */
    case "tap-blank": {
      const idx = Number(el.dataset.wordIdx);
      const currentSlot = ui.fadeSlots[idx] || { taps: 0 };
      const res = applyBlankTap(currentSlot, ui.fadeScore);
      ui.fadeSlots[idx] = { taps: res.taps };
      ui.fadeScore = res.score;
      render();
      break;
    }

    case "fade-retry":
      ui.stageChecked = false;
      ui.fadeSlots = {};
      ui.fadeScore = 100;
      render();
      break;

    case "fade-next-tier":
      if (ui.fadeTier + 1 < FADE_TIERS.length) {
        ui.stageChecked = false;
        ui.fadeTier += 1;
        ui.fadeSlots = {};
        ui.fadeScore = 100;
        render();
      }
      break;

    /* ----- Stage 3B: Backward Chain ----- */
    case "chain-toggle-preview":
      ui.chainShowPreview = !ui.chainShowPreview;
      render();
      break;

    case "chain-read": {
      const chain = getBackwardChainStep(getItemPhrases(ui.activeItem), ui.chainStep);
      speakText(chain.activePhrases.join(" "));
      break;
    }

    case "chain-prev":
      ui.chainStep = Math.max(1, ui.chainStep - 1);
      render();
      break;

    case "chain-next": {
      const total = getItemPhrases(ui.activeItem).length;
      ui.chainStep = Math.min(total, ui.chainStep + 1);
      render();
      break;
    }

    /* ----- Stage 4: Tile Scramble ----- */
    case "place-tile": {
      if (ui.scrambleComplete) break;
      const tileId = el.dataset.tileId;
      const data = ui.scrambleData;
      const tile = data.scrambledTiles.find((t) => t.id === tileId);
      if (!tile) break;

      const expected = data.expectedTiles[ui.placedTileIds.length];
      if (normalizeTileText(tile.text) === normalizeTileText(expected)) {
        ui.placedTileIds.push(tileId);
        ui.shakingTileId = null;
        if (ui.placedTileIds.length === data.expectedTiles.length) {
          ui.scrambleComplete = true;
          ui.scrambleFeedback = "Wonderful! Every tile is in its right place.";
          ui.scrambleFeedbackOk = true;
        } else {
          ui.scrambleFeedback = "Nice! Keep going.";
          ui.scrambleFeedbackOk = true;
        }
        render();
      } else {
        ui.shakingTileId = tileId;
        ui.scrambleFeedback = "Not quite yet — try listening for what comes next!";
        ui.scrambleFeedbackOk = false;
        render();
        setTimeout(() => {
          if (ui.shakingTileId === tileId) {
            ui.shakingTileId = null;
            if (ui.view === "practice" && ui.activeStage === "5") render();
          }
        }, 420);
      }
      break;
    }

    case "unplace-tile": {
      const tileId = el.dataset.tileId;
      const idx = ui.placedTileIds.indexOf(tileId);
      if (idx !== -1) {
        ui.placedTileIds.splice(idx, 1);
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
      ui.scrambleFeedback = "";
      ui.scrambleFeedbackOk = false;
      ui.shakingTileId = null;
      ui.scrambleComplete = false;
      render();
      break;

    /* ----- Stage 5: Full Recall ----- */
    case "recall-check":
      ui.recallRevealed = true;
      render();
      break;

    case "recall-mastered": {
      const result = recordMasterySuccess(ui.activeItem.id);
      const hasLantern = Boolean(getLanternForItem(ui.activeItem.id));
      if (result.isFirstMastery || !hasLantern) {
        ui.lanternPickerItem = ui.activeItem;
        ui.modal = "lantern-picker";
        ui.recallOutcome = {
          title: "Mastered!",
          message: `Added to Leitner Box ${result.leitnerBox} · next review in ${result.nextIntervalDays} day.`
        };
        render();
      } else {
        ui.recallOutcome = {
          title: `Bright and steady! (Box ${result.leitnerBox})`,
          message: `Next review in ${result.nextIntervalDays} ${result.nextIntervalDays === 1 ? "day" : "days"}.`
        };
        showToast(`Moved to Box ${result.leitnerBox}`);
        render();
      }
      break;
    }

    case "recall-practice-review":
      recordNeedsPractice(ui.activeItem.id, false);
      ui.recallOutcome = {
        title: "Saved for Today's Review",
        message: "We'll keep this gentle and ready in Box 1."
      };
      showToast("Kept in Today's Review");
      render();
      break;

    case "recall-drop-stage3":
      recordNeedsPractice(ui.activeItem.id, true);
      showToast("Let's refresh with Stage 3 Word Fade.");
      changeStage("3");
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
      ui.modal = null;
      ui.view = "list";
      showToast(`Switched to ${getActiveProfile().name}`);
      render();
      break;
    }

    case "delete-profile": {
      const targetId = el.dataset.profileId;
      deleteProfile(targetId);
      showToast("Profile removed");
      render();
      break;
    }

    case "select-avatar":
      ui.newProfileAvatar = el.dataset.avatar || AVATAR_CHOICES[0];
      renderModal();
      break;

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
    changeStage(el.value);
  } else if (el.dataset.action === "select-voice") {
    const uri = el.value;
    setVoice(uri);
    setAudioSettings({ voiceURI: uri });
    showToast("Voice updated");
  }
});

modalRoot.addEventListener("click", (evt) => {
  if (evt.target.dataset.action === "modal-backdrop") {
    if (ui.modal !== "lantern-picker") {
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
  if (evt.target.id === "new-profile-form") {
    evt.preventDefault();
    const input = document.getElementById("new-profile-name");
    try {
      const profile = createProfile(input?.value || "", ui.newProfileAvatar);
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
    } else if (ui.view === "practice" && ui.activeStage === "1") {
      render();
    }
  });

  render();
}

// Keep reference used for debugging/inspection if helpful.
window.__LANTERN_BOX_DAYS__ = BOX_INTERVAL_DAYS;

init();
