import { describe, expect, it } from "vitest";
import { cleanDraft, draftProblems, emptyDraft, parseBody, parseInline } from "./newsletter";

describe("parseInline", () => {
  it("finds bold and links", () => {
    expect(parseInline("Read **this** and [the planner](https://thenovembercouple.com/trips).")).toEqual([
      { t: "text", v: "Read " },
      { t: "bold", v: "this" },
      { t: "text", v: " and " },
      { t: "link", v: "the planner", href: "https://thenovembercouple.com/trips" },
      { t: "text", v: "." },
    ]);
  });
  it("leaves non-http links as text", () => {
    expect(parseInline("[x](javascript:alert(1))")).toEqual([{ t: "text", v: "[x](javascript:alert(1))" }]);
  });
});

describe("parseBody", () => {
  it("splits headings, paragraphs and bullets", () => {
    const b = parseBody("Hi friends,\nline two\n\n## Japan\n- Suica\n- Cash\n\nBye");
    expect(b.map((x) => x.t)).toEqual(["p", "h", "ul", "p"]);
    expect(b[0]).toMatchObject({ t: "p", lines: [[{ v: "Hi friends," }], [{ v: "line two" }]] });
    expect(b[2]).toMatchObject({ t: "ul", items: [[{ v: "Suica" }], [{ v: "Cash" }]] });
  });
  it("treats a paragraph with some non-bullet lines as text", () => {
    expect(parseBody("- one\nnot a bullet")[0].t).toBe("p");
  });
});

describe("drafts", () => {
  it("needs a subject and body, and a real link for the button", () => {
    expect(draftProblems(emptyDraft)).toHaveLength(2);
    expect(draftProblems({ ...emptyDraft, subject: "Hi", body: "Hello", buttonLabel: "Go", buttonUrl: "example.com" })).toHaveLength(1);
    expect(draftProblems({ ...emptyDraft, subject: "Hi", body: "Hello", buttonLabel: "Go", buttonUrl: "https://example.com" })).toHaveLength(0);
  });
  it("only accepts library images", () => {
    expect(cleanDraft({ subject: "a", image: "https://evil.example/x.png" })?.image).toBeNull();
    expect(cleanDraft({ subject: "a", image: "/images/library/img-1.jpg" })?.image).toBe("/images/library/img-1.jpg");
  });
});
