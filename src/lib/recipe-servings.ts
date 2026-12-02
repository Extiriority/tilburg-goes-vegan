const fractions: Record<string, number> = { '¼': .25, '½': .5, '¾': .75, '⅓': 1/3, '⅔': 2/3, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875 };
const number = String.raw`(?:\d+\s+\d+\s*\/\s*\d+|\d+\s*\/\s*\d+|\d*\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:[.,]\d+)?)`;
const amount = new RegExp(`^(${number})(?:\\s*(?:[–—-]|tot|to)\\s*(${number}))?`);

function value(raw: string): number | null {
  raw = raw.trim();
  const glyph = raw.at(-1)!;
  if (glyph in fractions) return Number(raw.slice(0, -1).trim() || 0) + fractions[glyph];
  if (raw.includes('/')) {
    const match = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(raw);
    if (!match || Number(match[3]) === 0) return null;
    return Number(match[1] || 0) + Number(match[2]) / Number(match[3]);
  }
  // "1.000"/"1,000" could be a decimal or a thousands separator: don't guess.
  if (/^[1-9]\d{0,2}[.,]\d{3}$/.test(raw)) return null;
  const result = Number(raw.replace(',', '.'));
  return Number.isFinite(result) ? result : null;
}

export function validServings(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= 1000;
}

/** Scale amounts, never package sizes, temperatures or arbitrary numbers in recipe prose. */
export function scaleRecipeQuantity(quantity: string, base: number, servings: number, locale: 'nl' | 'en') {
  const unchanged = (needsReview = false) => ({ quantity, needsReview });
  if (!validServings(base) || !validServings(servings) || base === servings) return unchanged();
  const format = (n: number) => new Intl.NumberFormat(locale === 'nl' ? 'nl-NL' : 'en-GB', { maximumSignificantDigits: 4, useGrouping: false }).format(n * servings / base);
  const prefix = /^(?:(ca\.?|ongeveer|about|approx\.?)\s+)?/i.exec(quantity.trim())![0];
  const rest = quantity.trim().slice(prefix.length), match = amount.exec(rest);
  if (!match) return unchanged(/[\d¼½¾⅓⅔⅛⅜⅝⅞]/.test(quantity));
  const low = value(match[1]), high = match[2] ? value(match[2]) : null;
  if (low === null || (match[2] && high === null)) return unchanged(true);
  let suffix = rest.slice(match[0].length);
  if (suffix.includes('%')) return unchanged(true);
  // An approximate ingredient count belongs to the amount, not the package size.
  const count = new RegExp(`^([^\\d()]*?)\\(\\s*((?:ca\\.?|ongeveer|about|approx\\.?)\\s*)?(${number})(?:\\s*[–—-]\\s*(${number}))?\\s+(stronken|stuks|pieces|heads|bollen|bulbs)\\s*\\)$`, 'i').exec(suffix);
  if (count) {
    const a = value(count[3]), b = count[4] ? value(count[4]) : null;
    if (a === null || (count[4] && b === null)) return unchanged(true);
    suffix = `${count[1]}(${count[2] || ''}${format(a)}${b === null ? '' : '–' + format(b)} ${count[5]})`;
  } else if (/\d/.test(suffix)) {
    // Scale "4 × 15 g" or "4 bottles of 330 ml" as a count; keep 15/330 unchanged.
    const pack = /^\s*(?:(?:flesjes?|flessen|bottles?|blikjes?|blikken|cans?|pakjes?|pakken|packets?|zakjes?|sachets?|jars?|potten)\s+(?:van|of|à|a|x|×)\s*|[x×]\s*)\d+(?:[.,]\d+)?\s*(?:kg|g|mg|ml|cl|l)\s*$/i;
    if (!pack.test(suffix)) return unchanged(true);
  }
  return { quantity: prefix + format(low) + (high === null ? '' : '–' + format(high)) + suffix, needsReview: false };
}
