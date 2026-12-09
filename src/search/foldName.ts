/**
 * Letters that Unicode treats as letters of their own rather than as a base
 * letter with an accent, so NFD leaves them alone. Spelt the way someone
 * without the letter on their keyboard would type them.
 */
const SPELLED_OUT: Record<string, string> = {
  ł: "l",
  ø: "o",
  đ: "d",
  ð: "d",
  ı: "i",
  ß: "ss",
  æ: "ae",
  œ: "oe",
  þ: "th",
};

const SPELLED_OUT_LETTER = new RegExp(
  `[${Object.keys(SPELLED_OUT).join("")}]`,
  "g",
);

/**
 * A name reduced to what Place Search compares: lower case, without accents,
 * so "lwow" finds Lwów and "lodz" finds Łódź.
 */
export function foldName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .replace(SPELLED_OUT_LETTER, (letter) => SPELLED_OUT[letter] ?? letter);
}
