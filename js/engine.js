// Pure logic for the 5-Stage Mastery Ladder.

export const STAGE_META = {
  "1": {
    id: "1",
    shortLabel: "1",
    title: "Read & Echo",
    subtitle: "Listen gently and echo each phrase aloud."
  },
  "1.5": {
    id: "1.5",
    shortLabel: "1.5",
    title: "Anchor Icons",
    subtitle: "Spot the key phrases, pair them with icons, then recall them from the icons alone."
  },
  "2": {
    id: "2",
    shortLabel: "2",
    title: "First Letters",
    subtitle: "Say the passage using the first letter of each word."
  },
  "3": {
    id: "3",
    shortLabel: "3",
    title: "Word Fade",
    subtitle: "Fill missing words from memory. Tap once for a letter (-1%), twice for the word (-10% total)."
  },
  "4": {
    id: "4",
    shortLabel: "4",
    title: "Backward Chain",
    subtitle: "Master the ending first, then build backward to the beginning."
  },
  "5": {
    id: "5",
    shortLabel: "5",
    title: "Tile Scramble",
    subtitle: "Tap the tiles in order to rebuild the passage."
  },
  "6": {
    id: "6",
    shortLabel: "6",
    title: "Full Recall",
    subtitle: "Recite from memory, then check your answer."
  }
};

export const FADE_TIERS = [
  { label: "25% Hidden", ratio: 0.25 },
  { label: "50% Hidden", ratio: 0.5 },
  { label: "75% Hidden", ratio: 0.75 }
];

export function isPrayerIconsStage(item) {
  return (
    item?.track === "prayers" &&
    Array.isArray(item?.anchorIcons) &&
    item.anchorIcons.length > 0
  );
}

export function getStageMeta(item, stageId) {
  if (stageId === "2" && isPrayerIconsStage(item)) {
    return {
      id: "2",
      shortLabel: "2",
      title: "Icons",
      subtitle:
        "Spot the key phrases, pair them with icons, then recall them from the icons alone."
    };
  }
  return STAGE_META[stageId] || STAGE_META["1"];
}

export function getStagesForItem(item) {
  const stages = ["1"];
  if (
    !isPrayerIconsStage(item) &&
    Array.isArray(item?.anchorIcons) &&
    item.anchorIcons.length > 0
  ) {
    stages.push("1.5");
  }
  stages.push("2", "3");
  if (Array.isArray(item?.phrases) && item.phrases.length >= 2) {
    stages.push("4");
  }
  stages.push("5", "6");
  return stages;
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

/* ---------- Helpers ---------- */

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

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
  return String(item?.text || "")
    .trim()
    .split(/\s+/)
    .length
    ? [String(item.text).trim()]
    : [];
}

/* ---------- Stage 1.5: Anchor Icons ---------- */

export function tokenizePhraseWithAnchors(phrase, anchorIcons = []) {
  const source = String(phrase || "");
  if (!source || !Array.isArray(anchorIcons) || anchorIcons.length === 0) {
    return [{ type: "text", value: source }];
  }

  // Sort longest phrase first so overlapping anchor keys match properly.
  const valid = anchorIcons
    .filter((a) => a && typeof a.phrase === "string" && a.phrase.trim() && a.emoji)
    .sort((a, b) => b.phrase.length - a.phrase.length);

  if (valid.length === 0) {
    return [{ type: "text", value: source }];
  }

  const pattern = new RegExp(
    `(${valid.map((a) => escapeRegExp(a.phrase.trim())).join("|")})`,
    "gi"
  );

  const segments = [];
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(source)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        value: source.slice(lastIndex, match.index)
      });
    }
    const matchedText = match[0];
    const meta = valid.find(
      (a) => a.phrase.trim().toLowerCase() === matchedText.toLowerCase()
    );
    segments.push({
      type: "anchor",
      phrase: matchedText,
      emoji: meta?.emoji || "✨"
    });
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < source.length) {
    segments.push({
      type: "text",
      value: source.slice(lastIndex)
    });
  }

  return segments;
}

/* ---------- Stage 2: First-Letter Scaffolding ---------- */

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

/**
 * Return just the first letter hint with surrounding punctuation preserved for Stage 3A Tap 1.
 */
export function firstLetterHint(token) {
  return maskWordFirstLetter(token);
}

/**
 * Masks every word in a phrase to its first letter while preserving spacing
 * and punctuation (e.g., "daily bread" -> "d____ b____").
 */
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

  return tokens.map((raw) => ({
    raw,
    masked: maskWordFirstLetter(raw),
    hasLetters: /[A-Za-z0-9]/.test(raw)
  }));
}

/* ---------- Stage 3A: Smart Erasures (Progressive Word Fade) ---------- */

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
        masked: tok.masked,
        hasLetters: tok.hasLetters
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

export function getHiddenIndicesForTier(session, tierIndex) {
  const clamped = Math.max(0, Math.min(FADE_TIERS.length - 1, Number(tierIndex) || 0));
  const ratio = FADE_TIERS[clamped].ratio;
  const total = session.shuffledOrder.length;
  if (total === 0) return new Set();
  const count = Math.min(total, Math.max(1, Math.round(total * ratio)));
  return new Set(session.shuffledOrder.slice(0, count));
}

export function applyBlankTap(slotState, currentScore) {
  const taps = Number(slotState?.taps || 0);
  const safeScore = Number.isFinite(Number(currentScore)) ? Number(currentScore) : 100;

  if (taps === 0) {
    return {
      taps: 1,
      penalty: 1,
      score: Math.max(0, safeScore - 1)
    };
  }
  if (taps === 1) {
    return {
      taps: 2,
      penalty: 9,
      score: Math.max(0, safeScore - 9)
    };
  }
  return {
    taps,
    penalty: 0,
    score: Math.max(0, safeScore)
  };
}

/* ---------- Stage 3B: Backward Chaining ---------- */

export function getBackwardChainStep(phrases, stepIndex) {
  const list = Array.isArray(phrases) ? phrases.filter(Boolean) : [];
  const totalSteps = Math.max(1, list.length);
  const stepNumber = Math.max(1, Math.min(totalSteps, Number(stepIndex) || 1));
  const splitIdx = Math.max(0, list.length - stepNumber);

  return {
    leadInPhrases: list.slice(0, splitIdx),
    activePhrases: list.slice(splitIdx),
    stepNumber,
    totalSteps
  };
}

/* ---------- Stage 4: Tile Scramble ---------- */

export function countWords(text) {
  const cleaned = String(text || "").trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function normalizeTileText(str) {
  return String(str || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function capPhrasesAtSeven(phrases) {
  const list = [...phrases];
  while (list.length > 7) {
    // Merge the shortest adjacent pair to keep tile lengths balanced.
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

    // Final guarantee if random shuffles somehow returned original order.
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
