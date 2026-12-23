/** Words that join two hosts ("Aziza va Mirjalol"); also used to split names in the templates. */
export const joinerWords = ["va", "и", "and", "&", "+"] as const;
const connectors = new Set<string>([...joinerWords, "-", "—"]);

/**
 * Up to two initials for a seal, taken from the hosts line:
 * "Aziz & Malika" → ["A", "M"], "Азиз и Малика" → ["А", "М"], "Madina" → ["M"].
 */
export function initialsOf(value: string): string[] {
  const letters = value
    .split(/[\s,&+]+/u)
    .map((part) => part.trim())
    .filter((part) => part && !connectors.has(part.toLowerCase()))
    .map((part) => Array.from(part)[0]!.toLocaleUpperCase());
  if (letters.length === 0) return [];
  return letters.length === 1 ? [letters[0]!] : [letters[0]!, letters[letters.length - 1]!];
}

/** Seal text for the envelope: "A·M", "M" or a star when there is no name. */
export function sealText(value: string): string {
  const letters = initialsOf(value);
  return letters.length ? letters.join("·") : "✦";
}
