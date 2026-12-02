import { describe, expect, it } from "vitest";
import { linkLabel, orderedLinks, withAffiliate } from "./affiliates";
import type { ActivityLink } from "./schema";

const official: ActivityLink = { label: "Official tickets", url: "https://example.com/official", kind: "official" };
const klook: ActivityLink = { label: "Klook", url: "https://example.com/klook", kind: "affiliate", partner: "klook" };
const gyg: ActivityLink = { label: "GetYourGuide", url: "https://example.com/gyg", kind: "affiliate", partner: "getyourguide" };

describe("orderedLinks", () => {
  it("puts affiliate links first and keeps each link's original index", () => {
    expect(orderedLinks([official, klook, gyg])).toEqual([
      { link: klook, index: 1 },
      { link: gyg, index: 2 },
      { link: official, index: 0 },
    ]);
  });

  it("falls back to the official link when there is no affiliate", () => {
    expect(orderedLinks([official])).toEqual([{ link: official, index: 0 }]);
  });
});

describe("linkLabel", () => {
  it("labels affiliate links as a booking action", () => {
    expect(linkLabel(klook)).toBe("Book on Klook");
    expect(linkLabel(official)).toBe("Official tickets");
  });
});

describe("withAffiliate", () => {
  const page = "https://www.klook.com/en-US/activity/25300-teamlab-planets-toyosu-tokyo-ticket";

  it("wraps Klook pages in Klook's affiliate redirect", () => {
    expect(withAffiliate(page, "klook", { AFFILIATE_KLOOK_AID: "123" })).toBe(
      "https://affiliate.klook.com/redirect?aid=123&k_site=https%3A%2F%2Fwww.klook.com%2Fen-US%2Factivity%2F25300-teamlab-planets-toyosu-tokyo-ticket",
    );
  });

  it("adds a query parameter for other partners", () => {
    expect(withAffiliate("https://www.getyourguide.com/s/?q=kyoto", "getyourguide", { AFFILIATE_GYG_PARTNER_ID: "ABC" })).toBe(
      "https://www.getyourguide.com/s/?q=kyoto&partner_id=ABC",
    );
  });

  it("leaves the link alone when no ID is set", () => {
    expect(withAffiliate(page, "klook", {})).toBe(page);
  });
});
