/**
 * One person's week in Memos, written the way the product is used: short memos with #tags typed
 * inline and no title field (a Markdown heading is optional). The wording follows the sample memos
 * on the official demo's Explore feed (https://demo.usememos.com/explore, checked 2026-12-26),
 * retold as a single private timeline. Two short memos lead so several memos show before scrolling.
 * Dates are relative to the viewer's local day in this personal example timeline.
 */
export interface HomeMemo {
  id: string;
  kind: "note" | "sponsors";
  daysAgo: number;
  /** An optional Markdown heading, rendered bold like the product's `##` headings. */
  heading?: string;
  /** Optional `**Label:** text` paragraphs. */
  lines?: { label: string; text: string }[];
  quote?: string;
  /** The memo's main paragraph, with inline #tags as typed. */
  text: string;
  tasks?: { text: string; done: boolean }[];
  code?: string;
  link?: { label: string; href: string };
  /** Memos this one links to, listed under it as "Referencing". */
  referencing?: { id: string; label: string }[];
  location?: string;
  reactions?: { emoji: string; count: number }[];
}

/** Matches inline tags as the product parses them, including nested `parent/child` tags. */
export const INLINE_TAG_PATTERN = /(#[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*)/u;

export function memoTags(memo: Pick<HomeMemo, "text">) {
  // Splitting on a capturing pattern puts every matched tag at an odd index.
  return memo.text
    .split(INLINE_TAG_PATTERN)
    .filter((_, index) => index % 2 === 1)
    .map((part) => part.slice(1));
}

export const HOME_MEMOS: HomeMemo[] = [
  {
    id: "quote",
    kind: "note",
    daysAgo: 0,
    quote: "“We tell ourselves stories in order to live.” — Joan Didion",
    text: "Been thinking about this all morning. #books",
  },
  {
    id: "noodles",
    kind: "note",
    daysAgo: 0,
    text: "Miso noodles for one, the late-night version. #cooking",
    tasks: [
      { text: "Vegetable stock, 500 ml", done: true },
      { text: "Miso paste", done: true },
      { text: "Noodles", done: false },
      { text: "Eggs", done: false },
      { text: "Spring onions", done: false },
    ],
  },
  {
    id: "weekly",
    kind: "note",
    daysAgo: 1,
    heading: "This week",
    lines: [
      { label: "Shipped:", text: "the sync rewrite. The startup delay is finally gone." },
      { label: "Next week:", text: "a first version of the digest script. A text file is enough for now." },
    ],
    text: "The branch diff command is in the linked memo below. I have already needed it twice. #weekly",
    referencing: [
      { id: "sync", label: "The sync rewrite is out" },
      { id: "git", label: "Compare one file across branches" },
    ],
    reactions: [{ emoji: "✅", count: 1 }],
  },
  {
    id: "sync",
    kind: "note",
    daysAgo: 2,
    text: "The sync rewrite is out. It now loads the local cache before checking the server, so I can start reading straight away. #dev/til",
    reactions: [{ emoji: "🚀", count: 1 }],
  },
  {
    id: "hike",
    kind: "note",
    daysAgo: 2,
    text: "Point Reyes, from memory. The sky was still pink when we reached the car. Next time: bring a warmer layer and stay another half hour. #travel/hikes",
    location: "Point Reyes, California",
  },
  {
    id: "git",
    kind: "note",
    daysAgo: 3,
    text: "Compare one file across branches without switching branches. #dev/til #dev/git",
    code: "git diff main..feature -- path/to/file.go",
    reactions: [{ emoji: "💡", count: 1 }],
  },
  {
    id: "sponsors",
    kind: "sponsors",
    daysAgo: 3,
    text: "Memos stays open source with help from these sponsors.",
  },
  {
    id: "bookmark",
    kind: "note",
    daysAgo: 4,
    text: "Saved for the weekend: SQLite’s filesystem comparison. #dev/reading",
    link: { label: "SQLite: 35% faster than the filesystem", href: "https://sqlite.org/fasterthanfs.html" },
    reactions: [{ emoji: "👀", count: 1 }],
  },
];

/** Parent tag counts include nested tags, once per memo, as in the product. */
export const HOME_TAGS = [
  ...new Set(
    HOME_MEMOS.flatMap((memo) =>
      memoTags(memo).flatMap((tag) => {
        const parts = tag.split("/");
        return parts.map((_, index) => parts.slice(0, index + 1).join("/"));
      }),
    ),
  ),
]
  .map((tag) => ({
    tag,
    count: HOME_MEMOS.filter((memo) => memoTags(memo).some((value) => value === tag || value.startsWith(`${tag}/`))).length,
  }))
  .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

export function buildHomeCalendar(today: Date) {
  const year = today.getFullYear();
  const month = today.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((first.getDay() + daysInMonth) / 7) * 7;
  // Calendar-day arithmetic, not 24-hour subtraction, also works across DST.
  const dayKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const activity = new Map<string, number>();
  for (const memo of HOME_MEMOS) {
    const key = dayKey(new Date(year, month, today.getDate() - memo.daysAgo));
    activity.set(key, (activity.get(key) ?? 0) + 1);
  }
  return {
    label: new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(today),
    days: Array.from({ length: cellCount }, (_, index) => {
      const date = new Date(year, month, index - first.getDay() + 1);
      const key = dayKey(date);
      const outside = date.getMonth() !== month;
      return { key, label: date.getDate(), outside, today: key === dayKey(today), count: outside ? 0 : (activity.get(key) ?? 0) };
    }),
  };
}
