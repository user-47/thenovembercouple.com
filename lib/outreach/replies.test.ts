import { describe, expect, it } from "vitest";
import { buildKnown, matchIncoming, normId, parseReferences } from "./replies";

const known = buildKnown(
  [
    { id: "lead-a", domain: "brand-a.com", contact_email: "partners@brand-a.com" },
    { id: "lead-b", domain: "brand-b.ca", contact_email: "pr@agency-b.com" },
    { id: "lead-c", domain: "smallshop.ca", contact_email: "smallshop@gmail.com" },
  ],
  [
    { lead_id: "lead-a", message_id: "<abc-1@thenovembercouple.com>" },
    { lead_id: "lead-b", message_id: "<def-2@thenovembercouple.com>" },
  ],
);

describe("matchIncoming", () => {
  it("matches a reply by In-Reply-To or References", () => {
    expect(matchIncoming({ from: "someone@else.com", inReplyTo: "<ABC-1@thenovembercouple.com>" }, known)).toEqual({ leadId: "lead-a", kind: "reply" });
    expect(matchIncoming({ from: "someone@else.com", references: parseReferences("<x@y> <def-2@thenovembercouple.com>") }, known)).toEqual({ leadId: "lead-b", kind: "reply" });
  });

  it("matches by the contact's address, then by brand or contact domain", () => {
    expect(matchIncoming({ from: "Partners@Brand-A.com" }, known)).toEqual({ leadId: "lead-a", kind: "reply" });
    expect(matchIncoming({ from: "marketing@brand-a.com" }, known)).toEqual({ leadId: "lead-a", kind: "reply" });
    expect(matchIncoming({ from: "someone@agency-b.com" }, known)).toEqual({ leadId: "lead-b", kind: "reply" });
    expect(matchIncoming({ from: "smallshop@gmail.com" }, known)).toEqual({ leadId: "lead-c", kind: "reply" });
  });

  it("never matches on a shared mailbox domain", () => {
    expect(matchIncoming({ from: "stranger@gmail.com" }, known)).toBeNull();
  });

  it("treats mailer-daemon messages quoting our Message-ID as bounces", () => {
    const raw = "Delivery failed...\r\nMessage-ID: <abc-1@thenovembercouple.com>\r\n";
    expect(matchIncoming({ from: "MAILER-DAEMON@mx.zoho.com", raw }, known)).toEqual({ leadId: "lead-a", kind: "bounce" });
    expect(matchIncoming({ from: "mailer-daemon@mx.zoho.com", raw: "something else" }, known)).toBeNull();
  });

  it("ignores unrelated mail", () => {
    expect(matchIncoming({ from: "news@shop.com" }, known)).toBeNull();
  });
});

describe("ids", () => {
  it("normalizes angle brackets and case", () => {
    expect(normId(" <A@B> ")).toBe("a@b");
    expect(parseReferences(undefined)).toEqual([]);
  });
});
