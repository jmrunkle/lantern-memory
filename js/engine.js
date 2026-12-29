// Pure logic for the Objective 6-Stage Mastery Ladder.

export const STAGE_ORDER = ["read", "backward", "tile", "first", "word", "full"];

export const STAGE_META = {
  read: {
    id: "read",
    index: 1,
    shortLabel: "Read",
    title: "Read & Echo",
    subtitle: "Listen gently and tap through every phrase aloud to unlock Backward Chaining."
  },
  backward: {
    id: "backward",
    index: 2,
    shortLabel: "Backward",
    title: "Backward Chaining",
    subtitle: "Read aloud in passes, adding one earlier phrase each time until you read the whole passage."
  },
  tile: {
    id: "tile",
    index: 3,
    shortLabel: "Tile",
    title: "Tile Scramble",
    subtitle: "Tap the tiles in order to rebuild the passage (100% accuracy required)."
  },
  first: {
    id: "first",
    index: 4,
    shortLabel: "First",
    title: "First-Letter Word Builder",
    subtitle: "Complete each word from its first-letter cue."
  },
  word: {
    id: "word",
    index: 5,
    shortLabel: "Word",
    title: "Word Fade",
    subtitle: "Fill missing words from the rolling word bank across 25%, 50%, and 75% fade rounds."
  },
  full: {
    id: "full",
    index: 6,
    shortLabel: "Full",
    title: "Full Recall",
    subtitle: "Rebuild the passage from the rolling word bank, or verify aloud with a parent."
  }
};

export const MAX_WORD_BANK_SIZE = 7;
export const MAX_DAILY_REVIEW_ITEMS = 5;
export const DAILY_REVIEW_FADE_RATIO = 0.5;

export const FADE_TIERS = [
  { label: "25% Fade", ratio: 0.25 },
  { label: "50% Fade", ratio: 0.5 },
  { label: "75% Fade", ratio: 0.75 }
];

/* ---------- Question-Based Evaluation Helpers ---------- */

export function getEffectivePassThreshold(
  totalItems,
  { requirePerfect = false, passThreshold = 80 } = {}
) {
  const total = Number(totalItems) || 0;
  if (requirePerfect || total < 5) return 100;
  const clamped = Math.max(50, Math.min(100, Math.round(Number(passThreshold) || 80)));
  return clamped;
}

export function computeQuestionAccuracy(totalItems, missedCount) {
  const total = Number(totalItems) || 0;
  if (total <= 0) return 100;
  const missed = Math.max(0, Math.min(total, Number(missedCount) || 0));
  return Math.round(((total - missed) / total) * 100);
}

export function isAttemptPassing(
  totalItems,
  missedCount,
  { requirePerfect = false, passThreshold = 80 } = {}
) {
  const total = Number(totalItems) || 0;
  if (total <= 0) return true;
  const missed = Math.max(0, Math.min(total, Number(missedCount) || 0));
  if (requirePerfect || total < 5) {
    return missed === 0;
  }
  const threshold = getEffectivePassThreshold(total, { requirePerfect: false, passThreshold });
  return (total - missed) / total + 1e-9 >= threshold / 100;
}

const FALLBACK_WORDS_BY_LETTER = {
  a: ["all", "always", "angels", "amen", "almighty", "another"],
  b: ["blessed", "body", "bread", "before", "believe", "beauty"],
  c: ["christ", "church", "creator", "come", "charity", "cross"],
  d: ["day", "daily", "dead", "deliver", "divine", "deed"],
  e: ["earth", "ever", "evil", "eternal", "every", "end"],
  f: ["father", "faith", "forgive", "forever", "from", "full"],
  g: ["god", "grace", "glory", "good", "ghost", "give"],
  h: ["heaven", "holy", "heart", "hope", "hallowed", "help"],
  i: ["into", "image", "infinite", "in", "is", "it"],
  j: ["jesus", "judge", "joy", "justice", "just", "john"],
  k: ["kingdom", "know", "keep", "kind", "king", "keys"],
  l: ["lord", "love", "life", "light", "lead", "living"],
  m: ["mary", "mercy", "man", "made", "must", "mother"],
  n: ["name", "now", "not", "next", "neighbor", "nature"],
  o: ["our", "one", "only", "of", "on", "obey"],
  p: ["pray", "peace", "pardon", "power", "penance", "people"],
  q: ["quiet", "queen", "quick", "question", "quality", "quest"],
  r: ["resolve", "redeemer", "right", "rest", "receive", "reign"],
  s: ["son", "spirit", "soul", "sins", "saints", "serve"],
  t: ["thy", "thee", "the", "truth", "third", "thanks"],
  u: ["us", "under", "unity", "unto", "upon", "up"],
  v: ["virgin", "virtue", "very", "voice", "victory", "vision"],
  w: ["will", "world", "word", "worship", "who", "with"],
  x: ["exalt", "except", "exist", "extend", "example", "extra"],
  y: ["yes", "you", "your", "year", "yield", "youth"],
  z: ["zeal", "zion", "zero", "zone", "zealous", "zenith"]
};

export function getStageMeta(item, stageId) {
  return STAGE_META[stageId] || STAGE_META.read;
}

export function getStagesForItem() {
  return [...STAGE_ORDER];
}

export function getStageIndex(stageId) {
  if (stageId === "mastered") return STAGE_ORDER.length;
  const idx = STAGE_ORDER.indexOf(stageId);
  return idx === -1 ? 0 : idx;
}

export function getNextStage(item, currentStage) {
  const stages = getStagesForItem(item);
  const idx = stages.indexOf(currentStage);
  if (idx === -1) return stages[0];
  if (idx + 1 < stages.length) return stages[idx + 1];
  return null;
}

export function getPreviousStage(item, currentStage) {
  const stages = getStagesForItem(item);
  const idx = stages.indexOf(currentStage);
  if (idx <= 0) return null;
  return stages[idx - 1];
}

export function isStageUnlocked(progress, stageId, parentOverride = false) {
  if (parentOverride) return true;
  if (stageId === "read") return true;
  const targetIdx = STAGE_ORDER.indexOf(stageId);
  if (targetIdx === -1) return false;
  if (
    progress?.mastered ||
    progress?.stage === "mastered" ||
    progress?.unlockedStage === "mastered"
  ) {
    return true;
  }
  const unlockedId = progress?.unlockedStage || progress?.stage || "read";
  const unlockedIdx = STAGE_ORDER.indexOf(unlockedId);
  return targetIdx <= (unlockedIdx === -1 ? 0 : unlockedIdx);
}

export function getLanternGlowLevel(stageId, isPassedOrMastered = false) {
  if (isPassedOrMastered || stageId === "mastered") {
    return { level: 6, pct: 100, opacity: 1 };
  }
  const idx = STAGE_ORDER.indexOf(stageId);
  const level = idx === -1 ? 1 : idx + 1;
  const pct = Math.round((level / STAGE_ORDER.length) * 100);
  const opacity = Math.round((0.28 + ((level - 1) / (STAGE_ORDER.length - 1)) * 0.72) * 100) / 100;
  return { level, pct, opacity };
}

/* ---------- Helpers ---------- */

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getItemPhrases(item) {
  if (Array.isArray(item?.phrases) && item.phrases.length > 0) {
    return item.phrases.map((p) => String(p).trim()).filter(Boolean);
  }
  const cleaned = String(item?.text || "").trim();
  return cleaned ? [cleaned] : [];
}

export function normalizeTileText(str) {
  return String(str || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function splitWordPunctuation(raw) {
  const source = String(raw || "");
  const match = source.match(
    /^([^A-Za-z0-9]*)([A-Za-z0-9][A-Za-z0-9'’-]*)([^A-Za-z0-9]*)$/
  );
  if (!match) {
    const fallbackMatch = source.match(/^([^A-Za-z0-9]*)([A-Za-z0-9])([^A-Za-z0-9]*)$/);
    if (!fallbackMatch) {
      return {
        leading: "",
        core: source,
        trailing: "",
        firstLetter: "",
        normalized: ""
      };
    }
    const [, leading, core, trailing] = fallbackMatch;
    return {
      leading,
      core,
      trailing,
      firstLetter: core.toLowerCase(),
      normalized: core.toLowerCase()
    };
  }
  const [, leading, core, trailing] = match;
  return {
    leading,
    core,
    trailing,
    firstLetter: core.charAt(0).toLowerCase(),
    normalized: core.toLowerCase()
  };
}

export function matchFirstLetterCase(word, referenceWord) {
  const w = String(word || "");
  const ref = String(referenceWord || "");
  if (!w) return "";
  const refFirst = ref.charAt(0);
  const isRefUpper = refFirst && refFirst === refFirst.toUpperCase() && refFirst !== refFirst.toLowerCase();
  if (isRefUpper) {
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  }
  return w.toLowerCase();
}

/**
 * Replaces letters after the first letter with underscores while preserving
 * leading/trailing punctuation (e.g., "Our" -> "O__", "Father," -> "F_____,").
 */
export function maskWordFirstLetter(token) {
  const raw = String(token || "");
  const match = raw.match(/^([^A-Za-z0-9]*)([A-Za-z0-9])([A-Za-z0-9'’-]*)([^A-Za-z0-9]*)$/);
  if (!match) return raw;
  const [, leading, first, rest, trailing] = match;
  const maskedRest = rest.replace(/[A-Za-z0-9'’-]/g, "_");
  return `${leading}${first}${maskedRest}${trailing}`;
}

export function firstLetterHint(token) {
  return maskWordFirstLetter(token);
}

export function maskPhraseFirstLetters(phrase) {
  return String(phrase || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(maskWordFirstLetter)
    .join(" ");
}

export function tokenizePhraseWords(phrase) {
  const tokens = String(phrase || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return tokens.map((raw) => {
    const parts = splitWordPunctuation(raw);
    return {
      raw,
      leading: parts.leading,
      core: parts.core,
      trailing: parts.trailing,
      firstLetter: parts.firstLetter,
      normalized: parts.normalized,
      masked: maskWordFirstLetter(raw),
      hasLetters: /[A-Za-z0-9]/.test(raw)
    };
  });
}

/* ---------- Stage 2: Backward Chaining ---------- */

export function getBackwardChainStep(phrases, stepIndex) {
  const list = Array.isArray(phrases) ? phrases.filter(Boolean) : [];
  const totalSteps = Math.max(1, list.length);
  const stepNumber = Math.max(1, Math.min(totalSteps, Number(stepIndex) || 1));
  const targetIndex = Math.max(0, list.length - stepNumber);

  return {
    leadInPhrases: list.slice(0, targetIndex),
    targetPhrase: list[targetIndex] || "",
    targetIndex,
    lockedSuffixPhrases: list.slice(targetIndex + 1),
    activePhrases: list.slice(targetIndex),
    stepNumber,
    totalSteps
  };
}

/* ---------- Stage 3: Tile Scramble ---------- */

export function countWords(text) {
  const cleaned = String(text || "").trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

function capPhrasesAtSeven(phrases) {
  const list = [...phrases];
  while (list.length > 7) {
    let bestIdx = 0;
    let bestLen = Infinity;
    for (let i = 0; i < list.length - 1; i += 1) {
      const combinedLen = list[i].length + list[i + 1].length;
      if (combinedLen < bestLen) {
        bestLen = combinedLen;
        bestIdx = i;
      }
    }
    list.splice(bestIdx, 2, `${list[bestIdx]} ${list[bestIdx + 1]}`);
  }
  return list;
}

export function buildScrambleTiles(item) {
  const text = String(item?.text || "").trim();
  const wordCount = countWords(text);
  let mode = "words";
  let expectedTiles = [];

  if (wordCount <= 7) {
    mode = "words";
    expectedTiles = text.split(/\s+/).filter(Boolean);
  } else {
    mode = "phrases";
    const basePhrases = getItemPhrases(item);
    expectedTiles = capPhrasesAtSeven(basePhrases);
  }

  let scrambled = expectedTiles.map((label, idx) => ({
    id: `tile-${idx}`,
    text: label
  }));

  if (scrambled.length > 1) {
    let attempts = 0;
    do {
      scrambled = shuffleArray(scrambled);
      attempts += 1;
    } while (
      attempts < 10 &&
      scrambled.every((t, i) => t.text === expectedTiles[i])
    );

    if (scrambled.every((t, i) => t.text === expectedTiles[i])) {
      scrambled = [...scrambled.slice(1), scrambled[0]];
    }
  }

  return {
    mode,
    wordCount,
    expectedTiles,
    scrambledTiles: scrambled
  };
}

/* ---------- Stage 4: First-Letter Word Builder ---------- */

export function createFirstLetterSession(item) {
  const phrases = getItemPhrases(item);
  const words = [];
  const slotIndices = [];

  phrases.forEach((phrase, lineIndex) => {
    const tokens = tokenizePhraseWords(phrase);
    tokens.forEach((tok) => {
      const idx = words.length;
      const isSingleLetter = tok.hasLetters && (tok.core || "").length <= 1;
      words.push({
        index: idx,
        lineIndex,
        raw: tok.raw,
        leading: tok.leading,
        core: tok.core,
        trailing: tok.trailing,
        masked: tok.masked,
        firstLetter: tok.firstLetter,
        normalized: tok.normalized,
        hasLetters: tok.hasLetters,
        isSingleLetter
      });
      if (tok.hasLetters && !isSingleLetter) {
        slotIndices.push(idx);
      }
    });
  });

  return {
    lineCount: phrases.length,
    words,
    slotIndices
  };
}

export function buildFirstLetterChoices(session, wordIndex, contextItems = []) {
  const target = session?.words?.[wordIndex];
  if (!target || !target.hasLetters) return [];

  const targetDisplay = target.core || target.raw;
  const targetNorm = target.normalized || targetDisplay.toLowerCase();
  const targetLetter = target.firstLetter || targetNorm.charAt(0);
  const usedNorms = new Set([targetNorm]);
  const distractors = [];
  const wanted = 3; // 1 correct + 3 distractors = 4 choices

  const tryAdd = (candidate) => {
    if (distractors.length >= wanted) return;
    const rawCore = splitWordPunctuation(candidate).core || String(candidate || "").trim();
    if (!rawCore || !/[A-Za-z0-9]/.test(rawCore)) return;
    const norm = rawCore.toLowerCase();
    if (usedNorms.has(norm)) return;
    usedNorms.add(norm);
    distractors.push(matchFirstLetterCase(rawCore, targetDisplay));
  };

  // 1. Same-item words starting with the same first letter
  const sameItemSameLetter = (session.words || [])
    .filter((w) => w.hasLetters && w.firstLetter === targetLetter && w.normalized !== targetNorm)
    .map((w) => w.core);
  shuffleArray(sameItemSameLetter).forEach(tryAdd);

  // 2. Context-item words starting with the same first letter
  if (distractors.length < wanted && Array.isArray(contextItems)) {
    const contextSameLetter = [];
    for (const other of contextItems) {
      for (const p of getItemPhrases(other)) {
        for (const tok of tokenizePhraseWords(p)) {
          if (tok.hasLetters && tok.firstLetter === targetLetter && tok.normalized !== targetNorm) {
            contextSameLetter.push(tok.core);
          }
        }
      }
    }
    shuffleArray(contextSameLetter).forEach(tryAdd);
  }

  // 3. Built-in fallback words starting with the same first letter
  if (distractors.length < wanted) {
    const fallbacks = FALLBACK_WORDS_BY_LETTER[targetLetter] || [];
    shuffleArray(fallbacks).forEach(tryAdd);
  }

  // 4. Other words from the same item or context items
  if (distractors.length < wanted) {
    const otherSameItem = (session.words || [])
      .filter((w) => w.hasLetters && w.normalized !== targetNorm)
      .map((w) => w.core);
    shuffleArray(otherSameItem).forEach(tryAdd);
  }
  if (distractors.length < wanted && Array.isArray(contextItems)) {
    const otherContext = [];
    for (const other of contextItems) {
      for (const p of getItemPhrases(other)) {
        for (const tok of tokenizePhraseWords(p)) {
          if (tok.hasLetters && tok.normalized !== targetNorm) {
            otherContext.push(tok.core);
          }
        }
      }
    }
    shuffleArray(otherContext).forEach(tryAdd);
  }

  // Final safety fallback
  if (distractors.length < 2) {
    shuffleArray(FALLBACK_WORDS_BY_LETTER.g).forEach(tryAdd);
    shuffleArray(FALLBACK_WORDS_BY_LETTER.l).forEach(tryAdd);
  }

  const rawChoices = [
    {
      id: `fl-correct-${wordIndex}`,
      display: targetDisplay,
      normalized: targetNorm,
      isCorrect: true
    },
    ...distractors.slice(0, wanted).map((display, idx) => ({
      id: `fl-dist-${wordIndex}-${idx}`,
      display,
      normalized: display.toLowerCase(),
      isCorrect: false
    }))
  ];

  return shuffleArray(rawChoices);
}

/* ---------- Stage 5: Word Fade (Scrambled Blank-Word Quiz) ---------- */

export function createFadeSession(item) {
  const phrases = getItemPhrases(item);
  const words = [];
  const selectableIndices = [];

  phrases.forEach((phrase, lineIndex) => {
    const tokens = tokenizePhraseWords(phrase);
    tokens.forEach((tok) => {
      const idx = words.length;
      words.push({
        index: idx,
        lineIndex,
        raw: tok.raw,
        leading: tok.leading,
        core: tok.core,
        trailing: tok.trailing,
        masked: tok.masked,
        hasLetters: tok.hasLetters,
        normalized: tok.normalized
      });
      if (tok.hasLetters) {
        selectableIndices.push(idx);
      }
    });
  });

  const shuffledOrder = shuffleArray(selectableIndices);

  return {
    lineCount: phrases.length,
    words,
    selectableIndices,
    shuffledOrder,
    tiers: FADE_TIERS
  };
}

export function getHiddenIndicesForRatio(session, ratio) {
  const total = session?.shuffledOrder?.length || 0;
  if (total === 0) return new Set();
  const safeRatio = Math.max(0, Math.min(1, Number(ratio) || 0));
  if (safeRatio <= 0) return new Set();
  const count = Math.min(total, Math.max(1, Math.round(total * safeRatio)));
  return new Set(session.shuffledOrder.slice(0, count));
}

export function getHiddenIndicesForTier(session, tierIndex) {
  const clamped = Math.max(0, Math.min(FADE_TIERS.length - 1, Number(tierIndex) || 0));
  return getHiddenIndicesForRatio(session, FADE_TIERS[clamped].ratio);
}

function buildBankDistractorPool(session, hiddenSet, contextItems = []) {
  const excludedNorms = new Set();
  for (const idx of hiddenSet) {
    const w = session?.words?.[idx];
    if (!w) continue;
    const norm = w.normalized || (w.core || w.raw || "").toLowerCase();
    if (norm) excludedNorms.add(norm);
  }

  const seenNorms = new Set(excludedNorms);
  const pool = [];

  const tryAdd = (display, normHint = null) => {
    const rawCore = splitWordPunctuation(display).core || String(display || "").trim();
    if (!rawCore || !/[A-Za-z0-9]/.test(rawCore)) return;
    const norm = (normHint || rawCore).toLowerCase();
    if (seenNorms.has(norm)) return;
    seenNorms.add(norm);
    pool.push({
      display: rawCore.toLowerCase(),
      normalized: norm
    });
  };

  // 1. Words from other answers in the same lesson/track
  if (Array.isArray(contextItems)) {
    const contextWords = [];
    for (const other of contextItems) {
      for (const phrase of getItemPhrases(other)) {
        for (const tok of tokenizePhraseWords(phrase)) {
          if (tok.hasLetters) contextWords.push(tok);
        }
      }
    }
    for (const tok of shuffleArray(contextWords)) {
      tryAdd(tok.core, tok.normalized);
    }
  }

  // 2. Unfaded words from the same passage
  const unfaded = (session?.words || []).filter((w) => w.hasLetters && !hiddenSet.has(w.index));
  for (const w of shuffleArray(unfaded)) {
    tryAdd(w.core || w.raw, w.normalized);
  }

  // 3. Built-in fallback words across all letters
  const fallbackWords = [];
  for (const list of Object.values(FALLBACK_WORDS_BY_LETTER)) {
    fallbackWords.push(...list);
  }
  for (const word of shuffleArray(fallbackWords)) {
    tryAdd(word, word.toLowerCase());
  }

  return pool;
}

function takeNextDistractorChip(bankState) {
  if (!bankState || !Array.isArray(bankState.distractorPool)) return null;
  const visibleNorms = new Set(bankState.visible.map((c) => c.normalized));

  let idx = bankState.distractorPool.findIndex((d) => !visibleNorms.has(d.normalized));
  if (idx === -1) {
    // Pool exhausted; synthesize a safe fallback not currently visible.
    const extras = Object.values(FALLBACK_WORDS_BY_LETTER).flat();
    const candidate = extras.find((w) => !visibleNorms.has(w.toLowerCase()));
    if (!candidate) return null;
    const chip = {
      id: `bank-dist-${bankState.nextDistractorId}`,
      wordIndex: null,
      display: candidate.toLowerCase(),
      normalized: candidate.toLowerCase(),
      isDistractor: true
    };
    bankState.nextDistractorId += 1;
    return chip;
  }

  const [picked] = bankState.distractorPool.splice(idx, 1);
  const chip = {
    id: `bank-dist-${bankState.nextDistractorId}`,
    wordIndex: null,
    display: picked.display,
    normalized: picked.normalized,
    isDistractor: true
  };
  bankState.nextDistractorId += 1;
  return chip;
}

function fillVisibleUniqueFromQueue(bankState) {
  while (bankState.visible.length < bankState.maxVisible) {
    const visibleNorms = new Set(bankState.visible.map((c) => c.normalized));
    const qIdx = bankState.queue.findIndex((c) => !visibleNorms.has(c.normalized));
    if (qIdx === -1) break;
    const [nextChip] = bankState.queue.splice(qIdx, 1);
    bankState.visible.push(nextChip);
  }
}

function padVisibleWithDistractors(bankState) {
  const hasRealRemaining =
    bankState.visible.some((c) => !c.isDistractor) || bankState.queue.length > 0;
  if (!hasRealRemaining) return;
  while (bankState.visible.length < bankState.maxVisible) {
    const dist = takeNextDistractorChip(bankState);
    if (!dist) break;
    bankState.visible.push(dist);
  }
}

export function createRollingWordBank(
  session,
  hiddenSet,
  maxVisible = MAX_WORD_BANK_SIZE,
  contextItems = []
) {
  const cap = Math.max(1, Number(maxVisible) || MAX_WORD_BANK_SIZE);
  const ordered = [...hiddenSet].sort((a, b) => a - b);
  const allChips = [];

  for (const idx of ordered) {
    const w = session?.words?.[idx];
    if (!w) continue;
    allChips.push({
      id: `bank-${w.index}`,
      wordIndex: w.index,
      display: w.core || w.raw,
      normalized: w.normalized || (w.core || w.raw).toLowerCase(),
      isDistractor: false
    });
  }

  const bankState = {
    visible: [],
    queue: allChips,
    distractorPool: buildBankDistractorPool(session, hiddenSet, contextItems),
    nextDistractorId: 1,
    maxVisible: cap
  };

  fillVisibleUniqueFromQueue(bankState);
  padVisibleWithDistractors(bankState);
  bankState.visible = shuffleArray(bankState.visible);
  return bankState;
}

export function ensureBlankInVisibleBank(
  bankState,
  targetWordIndex,
  targetNormalized = null
) {
  if (!bankState || !Array.isArray(bankState.visible) || !Array.isArray(bankState.queue)) {
    return bankState;
  }
  const hasVisibleMatch = bankState.visible.some(
    (c) =>
      !c.isDistractor &&
      (c.wordIndex === targetWordIndex ||
        (targetNormalized && c.normalized === targetNormalized))
  );
  if (hasVisibleMatch) {
    return bankState;
  }

  let qIdx = bankState.queue.findIndex((c) => c.wordIndex === targetWordIndex);
  if (qIdx === -1 && targetNormalized) {
    qIdx = bankState.queue.findIndex((c) => c.normalized === targetNormalized);
  }
  if (qIdx === -1) return bankState;

  const [targetChip] = bankState.queue.splice(qIdx, 1);
  if (bankState.visible.length >= bankState.maxVisible) {
    // Prefer evicting a distractor chip when available.
    const distIdx = bankState.visible.findIndex((c) => c.isDistractor);
    if (distIdx !== -1) {
      bankState.visible.splice(distIdx, 1);
    } else {
      // Otherwise evict the furthest-future real word back to queue.
      let maxIdx = 0;
      for (let i = 1; i < bankState.visible.length; i += 1) {
        if (bankState.visible[i].wordIndex > bankState.visible[maxIdx].wordIndex) {
          maxIdx = i;
        }
      }
      const [displaced] = bankState.visible.splice(maxIdx, 1);
      bankState.queue.push(displaced);
      bankState.queue.sort((a, b) => a.wordIndex - b.wordIndex);
    }
  }

  bankState.visible.push(targetChip);
  return bankState;
}

export function consumeBankChip(bankState, chipId, activeWordIndex) {
  if (!bankState || !Array.isArray(bankState.visible) || !Array.isArray(bankState.queue)) {
    return false;
  }
  const vIdx = bankState.visible.findIndex((c) => c.id === chipId);
  if (vIdx === -1) return false;

  const tapped = bankState.visible[vIdx];
  if (tapped.isDistractor) return false;

  if (tapped.wordIndex !== activeWordIndex) {
    // Preserve 1-to-1 wordIndex bijection when duplicate words are tapped out of order.
    const otherVisible = bankState.visible.find(
      (c, i) => i !== vIdx && !c.isDistractor && c.wordIndex === activeWordIndex
    );
    if (otherVisible) {
      otherVisible.wordIndex = tapped.wordIndex;
    } else {
      const otherQueued = bankState.queue.find((c) => c.wordIndex === activeWordIndex);
      if (otherQueued) {
        otherQueued.wordIndex = tapped.wordIndex;
        bankState.queue.sort((a, b) => a.wordIndex - b.wordIndex);
      }
    }
  }

  // Drop tapped chip from its current position so any refill (including a duplicate copy)
  // is appended at the end of the visible list.
  bankState.visible.splice(vIdx, 1);

  const hasRealRemaining =
    bankState.visible.some((c) => !c.isDistractor) || bankState.queue.length > 0;
  if (hasRealRemaining) {
    fillVisibleUniqueFromQueue(bankState);
    padVisibleWithDistractors(bankState);
  } else {
    bankState.visible = [];
  }
  return true;
}

export function consumeBankChipForWord(bankState, wordIndex, normalized) {
  if (!bankState || !Array.isArray(bankState.visible) || !Array.isArray(bankState.queue)) {
    return false;
  }
  let visibleChip = bankState.visible.find(
    (c) => !c.isDistractor && c.wordIndex === wordIndex
  );
  if (!visibleChip && normalized) {
    visibleChip = bankState.visible.find(
      (c) => !c.isDistractor && c.normalized === normalized
    );
  }
  if (visibleChip) {
    return consumeBankChip(bankState, visibleChip.id, wordIndex);
  }

  let qIdx = bankState.queue.findIndex((c) => c.wordIndex === wordIndex);
  if (qIdx === -1 && normalized) {
    qIdx = bankState.queue.findIndex((c) => c.normalized === normalized);
  }
  if (qIdx === -1) return false;

  const [removed] = bankState.queue.splice(qIdx, 1);
  if (removed.wordIndex !== wordIndex) {
    const otherVisible = bankState.visible.find(
      (c) => !c.isDistractor && c.wordIndex === wordIndex
    );
    if (otherVisible) {
      otherVisible.wordIndex = removed.wordIndex;
    } else {
      const otherQueued = bankState.queue.find((c) => c.wordIndex === wordIndex);
      if (otherQueued) {
        otherQueued.wordIndex = removed.wordIndex;
        bankState.queue.sort((a, b) => a.wordIndex - b.wordIndex);
      }
    }
  }
  return true;
}

export function applyWordHint(hintLevel) {
  const level = Number(hintLevel || 0);

  if (level === 0) {
    return {
      hintLevel: 1,
      autoFilled: false,
      countsAsMissed: false
    };
  }
  if (level === 1) {
    return {
      hintLevel: 2,
      autoFilled: true,
      countsAsMissed: true
    };
  }
  return {
    hintLevel: level,
    autoFilled: false,
    countsAsMissed: false
  };
}

export function applyBlankTap(slotState) {
  const taps = Number(slotState?.taps || 0);
  const res = applyWordHint(taps);
  return {
    taps: res.hintLevel,
    autoFilled: res.autoFilled,
    countsAsMissed: res.countsAsMissed
  };
}
