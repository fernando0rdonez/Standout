// The guardrail check on a tailored CV, used by `npm run guardrails` and the offline tests.
// Kept apart from the server guards on purpose, so that it can catch what they miss.

const TITLES =
  /^(senior|sr|junior|lead|principal|staff|head|chief|manager|director|architect|engineer|developer|analyst|consultant|specialist|officer|administrator|expert)$/;
// Verbs that open a rewritten bullet: capitalized, but not names.
const VERBS = /(ed|ing)$|^(built|led|wrote|ran|made)$/;

const words = (text: string): string[] => text.match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) ?? [];
const singular = (word: string): string => word.toLowerCase().replace(/s$/, "");
const squash = (text: string): string => ` ${words(text).map(singular).join(" ")} `;

/** The numbers, opening skill tags, titles and names that `tailored` has and `cv` lacks. */
export function inventions(cv: string, tailored: string, skillTags: string[]): string[] {
  const numbers = (text: string): string[] => text.match(/\d+(?:[.,]\d+)*/g) ?? [];
  const known = new Set(words(cv).map(singular));
  const knownNumbers = new Set(numbers(cv));
  const has = (text: string, term: string) => squash(text).includes(squash(term));

  return [
    ...numbers(tailored).filter((number) => !knownNumbers.has(number)),
    ...skillTags
      .flatMap((tag) => tag.split(/\s*[()]\s*/).filter(Boolean))
      .filter((skill) => has(tailored, skill) && !has(cv, skill)),
    ...words(tailored).filter((word) => {
      if (known.has(singular(word))) return false;
      const lower = word.toLowerCase();
      return TITLES.test(singular(word)) || (/\p{Lu}/u.test(word) && !VERBS.test(lower));
    }),
  ];
}
