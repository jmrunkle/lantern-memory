// Lightweight seed data and on-demand sharded lesson loader.

export const PRAYERS = [
  {
    id: "prayer-glory-be",
    track: "prayers",
    lesson: null,
    title: "Glory Be",
    prompt: "Glory Be to the Father",
    text: "Glory be to the Father, and to the Son, and to the Holy Spirit. As it was in the beginning, is now, and ever shall be, world without end. Amen.",
    phrases: [
      "Glory be to the Father,",
      "and to the Son,",
      "and to the Holy Spirit.",
      "As it was in the beginning,",
      "is now, and ever shall be,",
      "world without end. Amen."
    ],
    anchorIcons: [
      { phrase: "to the Father", emoji: "☀️", cue: "Father" },
      { phrase: "to the Son", emoji: "✝️", cue: "Son" },
      { phrase: "Holy Spirit", emoji: "🕊️", cue: "Holy Spirit" },
      { phrase: "in the beginning", emoji: "🌅", cue: "Beginning" },
      { phrase: "is now, and ever shall be", emoji: "⏳", cue: "Now & Ever" },
      { phrase: "world without end", emoji: "🌍", cue: "World Without End" }
    ]
  },
  {
    id: "prayer-hail-mary",
    track: "prayers",
    lesson: null,
    title: "Hail Mary",
    prompt: "The Angelic Salutation",
    text: "Hail Mary, full of grace, the Lord is with thee. Blessed art thou amongst women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.",
    phrases: [
      "Hail Mary, full of grace,",
      "the Lord is with thee.",
      "Blessed art thou amongst women,",
      "and blessed is the fruit of thy womb, Jesus.",
      "Holy Mary, Mother of God,",
      "pray for us sinners,",
      "now and at the hour of our death. Amen."
    ],
    anchorIcons: [
      { phrase: "full of grace", emoji: "✨", cue: "Full of Grace" },
      { phrase: "Lord is with thee", emoji: "🕊️", cue: "Lord With Thee" },
      { phrase: "amongst women", emoji: "🌹", cue: "Blessed" },
      { phrase: "fruit of thy womb, Jesus", emoji: "👶", cue: "Jesus" },
      { phrase: "Mother of God", emoji: "👑", cue: "Mother of God" },
      { phrase: "pray for us", emoji: "🙏", cue: "Pray for Us" },
      { phrase: "hour of our death", emoji: "🕯️", cue: "Our Death" }
    ]
  },
  {
    id: "prayer-our-father",
    track: "prayers",
    lesson: null,
    title: "Our Father",
    prompt: "The Lord's Prayer",
    text: "Our Father, who art in heaven, hallowed be Thy name; Thy kingdom come; Thy will be done on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.",
    phrases: [
      "Our Father, who art in heaven,",
      "hallowed be Thy name;",
      "Thy kingdom come;",
      "Thy will be done on earth as it is in heaven.",
      "Give us this day our daily bread;",
      "and forgive us our trespasses as we forgive those who trespass against us;",
      "and lead us not into temptation, but deliver us from evil. Amen."
    ],
    anchorIcons: [
      { phrase: "in heaven", emoji: "☁️", cue: "In Heaven" },
      { phrase: "Thy name", emoji: "✨", cue: "Thy Name" },
      { phrase: "Thy kingdom", emoji: "👑", cue: "Kingdom" },
      { phrase: "on earth", emoji: "🌍", cue: "On Earth" },
      { phrase: "daily bread", emoji: "🍞", cue: "Daily Bread" },
      { phrase: "forgive us", emoji: "🤝", cue: "Forgive" },
      { phrase: "deliver us from evil", emoji: "🛡️", cue: "Deliver From Evil" }
    ]
  }
];

export const CATECHISM_SOURCE_INDEX =
  "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/";

export const CATECHISM_LESSONS = [
  {
    lesson: 1,
    title: "The Lord's Prayer",
    slug: "baltimore-catechism-i-lesson-01-the-lords-prayer",
    sourceUrl:
      "https://classicalliberalarts.com/thl-111-baltimore-catechism-i/baltimore-catechism-i-lesson-01-the-lords-prayer/",
    file: "data/lessons/lesson-01.json",
    itemCount: 8
  }
];

const lessonCache = new Map();
const itemCache = new Map();

for (const prayer of PRAYERS) {
  itemCache.set(prayer.id, prayer);
}

/**
 * Fetch and cache a sharded catechism lesson JSON file on demand.
 */
export async function loadCatechismLesson(lessonNumber) {
  const num = Number(lessonNumber);
  if (lessonCache.has(num)) {
    return lessonCache.get(num);
  }

  const meta = CATECHISM_LESSONS.find((l) => l.lesson === num);
  const padded = String(num).padStart(2, "0");
  const filePath = meta?.file || `data/lessons/lesson-${padded}.json`;

  let response;
  try {
    response = await fetch(`./${filePath}`, { cache: "no-cache" });
  } catch (networkErr) {
    throw new Error(
      `Could not fetch ${filePath}. If you opened index.html directly via file://, run a local server (e.g. "python -m http.server 8000") so fetch() can load lesson files.`
    );
  }

  if (!response.ok) {
    throw new Error(
      `Failed to load Lesson ${padded} (${response.status} ${response.statusText}) from ${filePath}.`
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Lesson file ${filePath} contains invalid JSON.`);
  }

  if (!data || !Array.isArray(data.items)) {
    throw new Error(`Lesson file ${filePath} is missing an "items" array.`);
  }

  lessonCache.set(num, data);
  for (const item of data.items) {
    itemCache.set(item.id, item);
  }
  return data;
}

/**
 * Return a lesson payload synchronously if already cached.
 */
export function getLoadedLesson(lessonNumber) {
  return lessonCache.get(Number(lessonNumber)) || null;
}

/**
 * Parse a catechism item id (e.g. "bc1-l01-q04") to its lesson number.
 */
export function findLessonForItemId(itemId) {
  if (typeof itemId !== "string") return null;
  const match = itemId.match(/^bc\d+-l(\d+)-/i);
  return match ? Number(match[1]) : null;
}

/**
 * Retrieve a prayer or already-loaded catechism item by ID.
 */
export function getItemById(itemId) {
  return itemCache.get(itemId) || null;
}

/**
 * Retrieve an item by ID, fetching its sharded lesson file if needed.
 */
export async function resolveItemById(itemId) {
  const existing = getItemById(itemId);
  if (existing) return existing;

  const lessonNum = findLessonForItemId(itemId);
  if (lessonNum !== null) {
    await loadCatechismLesson(lessonNum);
    return getItemById(itemId);
  }
  return null;
}
