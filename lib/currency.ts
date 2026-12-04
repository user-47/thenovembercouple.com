/**
 * Ticket prices are stored in the destination's own currency (as the official sites list them)
 * and shown to readers in US and Canadian dollars.
 *
 * Mid-market rates, checked on 3 December 2026. Update them (and RATES_AS_OF) now and then;
 * every price on the site converts from here.
 */
export const RATES_AS_OF = "3 December 2026";

const RATES: Record<string, { usd: number; cad: number }> = {
  // US$1 = ¥160.85, US$1 = CA$1.427
  JPY: { usd: 1 / 160.85, cad: 1.427 / 160.85 },
};

const whole = (n: number) => Math.max(1, Math.round(n)).toLocaleString("en-US");

/** True when we can convert this currency, so pages can say the dollar figures are approximate. */
export const canConvert = (currency: string) => currency in RATES;

/** "US$49 / CA$70", or the local figure if we have no rate for this currency. */
export function dollars(amount: number, currency: string, symbol: string): string {
  const r = RATES[currency];
  if (!r) return `${symbol}${amount.toLocaleString("en-US")}`;
  return `US$${whole(amount * r.usd)} / CA$${whole(amount * r.cad)}`;
}

/** "US$49–77 / CA$70–110" */
function dollarRange(lo: number, hi: number, currency: string, symbol: string): string {
  const r = RATES[currency];
  if (!r) return `${symbol}${lo.toLocaleString("en-US")}–${symbol}${hi.toLocaleString("en-US")}`;
  return `US$${whole(lo * r.usd)}–${whole(hi * r.usd)} / CA$${whole(lo * r.cad)}–${whole(hi * r.cad)}`;
}

/**
 * Converts local amounts written into free text, such as a price note:
 * "¥7,900–¥12,400" becomes "US$49–77 / CA$70–110", and "¥3,400" becomes "US$21 / CA$30".
 */
export function convertText(text: string, currency: string, symbol: string): string {
  if (!canConvert(currency)) return text;
  const s = symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const num = (v: string) => Number(v.replace(/,/g, ""));
  return text
    .replace(new RegExp(`${s}([\\d,]+)\\s*[–-]\\s*${s}?([\\d,]+)`, "g"), (_, a, b) => dollarRange(num(a), num(b), currency, symbol))
    .replace(new RegExp(`${s}([\\d,]+)`, "g"), (_, a) => dollars(num(a), currency, symbol));
}
