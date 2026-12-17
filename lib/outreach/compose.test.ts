import { afterEach, describe, expect, it } from "vitest";
import { composeEmail, dailyLimit, DEFAULT_DAILY_LIMIT, followUpDue, followUpSubject, footerText, startOfUtcDay } from "./compose";

const info = { siteUrl: "https://thenovembercouple.com", mailingAddress: "PO Box 1, Calgary AB", optoutUrl: "https://thenovembercouple.com/api/outreach/optout?t=abc" };

describe("composeEmail", () => {
  it("adds the CASL footer: sender, mailing address and an opt-out link", () => {
    const { text, html } = composeEmail("Hi team,\n\nHello.\n\nOlumide & Tosin", info);
    for (const out of [text, html]) {
      expect(out).toContain("The November Couple");
      expect(out).toContain("PO Box 1, Calgary AB");
      expect(out).toContain(info.optoutUrl);
      expect(out).toContain("thenovembercouple.com/work-with-us");
    }
    expect(text.startsWith("Hi team,\n\nHello.")).toBe(true);
    expect(footerText(info)).toContain("opt out");
  });

  it("escapes the body in HTML and keeps paragraphs", () => {
    const { html } = composeEmail("Fish & chips <b>\n\nSecond", info);
    expect(html).toContain("Fish &amp; chips &lt;b&gt;");
    expect(html.match(/<p /g)).toHaveLength(2);
  });
});

describe("follow-ups", () => {
  it("threads under the intro's subject", () => {
    expect(followUpSubject("Family trip idea")).toBe("Re: Family trip idea");
    expect(followUpSubject("RE: Already a reply")).toBe("RE: Already a reply");
  });

  it("is due 5 and 12 days later, moved off weekends", () => {
    const tue = new Date("2026-12-15T16:00:00Z"); // Tuesday
    expect(followUpDue(tue, "followup1").toISOString()).toBe("2026-12-21T16:00:00.000Z"); // Sun → Mon
    expect(followUpDue(tue, "followup2").toISOString()).toBe("2026-12-28T16:00:00.000Z"); // Sun → Mon
    const mon = new Date("2026-12-14T16:00:00Z");
    expect(followUpDue(mon, "followup1").toISOString()).toBe("2026-12-21T16:00:00.000Z"); // Sat → Mon
    const wed = new Date("2026-12-16T16:00:00Z");
    expect(followUpDue(wed, "followup1").toISOString()).toBe("2026-12-21T16:00:00.000Z"); // Mon stays
  });
});

describe("daily limit", () => {
  afterEach(() => {
    delete process.env.OUTREACH_DAILY_LIMIT;
  });

  it("defaults, and reads a positive whole number from the environment", () => {
    expect(dailyLimit()).toBe(DEFAULT_DAILY_LIMIT);
    process.env.OUTREACH_DAILY_LIMIT = "8";
    expect(dailyLimit()).toBe(8);
    process.env.OUTREACH_DAILY_LIMIT = "-3";
    expect(dailyLimit()).toBe(DEFAULT_DAILY_LIMIT);
    process.env.OUTREACH_DAILY_LIMIT = "nope";
    expect(dailyLimit()).toBe(DEFAULT_DAILY_LIMIT);
  });

  it("counts from midnight UTC", () => {
    expect(startOfUtcDay(new Date("2026-12-16T23:59:00Z")).toISOString()).toBe("2026-12-16T00:00:00.000Z");
  });
});
