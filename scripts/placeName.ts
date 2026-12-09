/** OHM tags of a place node. */
export type PlaceTags = Record<string, string | undefined>;

/** Letters outside Latin script; digits, spaces and punctuation are neutral. */
const NON_LATIN_LETTER = /(?![\p{Script=Latin}])\p{L}/u;

export function isLatinScript(text: string): boolean {
  return !NON_LATIN_LETTER.test(text);
}

/** Russian Cyrillic in a simplified BGN/PCGN romanisation. */
const CYRILLIC: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "shch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

/**
 * Ukrainian in the Ukrainian national romanisation. Only Ukrainian has the
 * letters і, ї, є and ґ, which is how a Ukrainian name is told apart.
 */
const UKRAINIAN: Record<string, string> = {
  ...CYRILLIC,
  г: "h",
  ґ: "g",
  е: "e",
  є: "ye",
  и: "y",
  і: "i",
  ї: "yi",
  й: "y",
  х: "kh",
  щ: "shch",
  ь: "",
};

const UKRAINIAN_ONLY = /[іїєґ]/iu;

/** Modern Greek in a simplified ELOT 743 romanisation, accents removed first. */
const GREEK: Record<string, string> = {
  α: "a",
  β: "v",
  γ: "g",
  δ: "d",
  ε: "e",
  ζ: "z",
  η: "i",
  θ: "th",
  ι: "i",
  κ: "k",
  λ: "l",
  μ: "m",
  ν: "n",
  ξ: "x",
  ο: "o",
  π: "p",
  ρ: "r",
  σ: "s",
  ς: "s",
  τ: "t",
  υ: "y",
  φ: "f",
  χ: "ch",
  ψ: "ps",
  ω: "o",
};

const GREEK_LETTER = /\p{Script=Greek}/u;

function tableFor(text: string): Record<string, string> {
  if (GREEK_LETTER.test(text)) {
    return GREEK;
  }
  return UKRAINIAN_ONLY.test(text) ? UKRAINIAN : CYRILLIC;
}

/** Romanises letter by letter, keeping a capital where the source has one. */
function romanise(text: string, table: Record<string, string>): string {
  // Greek accents are combining marks once decomposed; Cyrillic й and ё
  // must stay whole, so only marks on Greek letters are dropped.
  const bare = text
    .normalize("NFD")
    .replace(/(\p{Script=Greek})\p{M}+/gu, "$1")
    .normalize("NFC");
  return [...bare]
    .map((letter) => {
      const lower = letter.toLowerCase();
      const roman = table[lower];
      if (roman === undefined) {
        return letter;
      }
      return letter === lower
        ? roman
        : roman.charAt(0).toUpperCase() + roman.slice(1);
    })
    .join("");
}

/**
 * The name a place is labelled with: its native name, so long as English
 * readers can read it, otherwise its English name, otherwise its native name
 * romanised.
 */
export function readableName(tags: PlaceTags): string {
  const native = tags.name ?? "";
  if (isLatinScript(native)) {
    return native;
  }
  return tags["name:en"] ?? romanise(native, tableFor(native));
}
