import { describe, expect, it } from "vitest";
import { carouselDefaults, changeKind, makeSlide, numberRange, slideNumber, type CarouselDraft, type Slide } from "./templates/carousel";

const carousel = (n: number, extra: Partial<CarouselDraft> = {}): CarouselDraft => ({
  ...carouselDefaults,
  slides: Array.from({ length: n }, (_, j) => ({ ...makeSlide(j === 0 ? "cover" : j === n - 1 ? "end" : "text"), id: `s${j}` })),
  ...extra,
});

describe("slide numbering", () => {
  it("numbers every slide by default", () => {
    const c = carousel(5);
    expect([0, 1, 4].map((i) => slideNumber(c, i))).toEqual(["1 / 5", "2 / 5", "5 / 5"]);
  });

  it("starts and ends where chosen, counting only those slides", () => {
    const c = carousel(6, { numberStart: "s1", numberEnd: "s4" });
    expect(c.slides.map((_, i) => slideNumber(c, i))).toEqual([null, "1 / 4", "2 / 4", "3 / 4", "4 / 4", null]);
  });

  it("falls back to every slide if the chosen slides are gone or out of order", () => {
    expect(numberRange(carousel(4, { numberStart: "missing" }))).toEqual({ first: 0, last: 3 });
    expect(numberRange(carousel(4, { numberStart: "s3", numberEnd: "s1" }))).toEqual({ first: 0, last: 3 });
  });

  it("shows nothing when numbers are off or only one slide is in range", () => {
    expect(slideNumber(carousel(4, { numbers: false }), 1)).toBeNull();
    expect(slideNumber(carousel(4, { numberStart: "s2", numberEnd: "s2" }), 2)).toBeNull();
  });
});

describe("changing a slide's type", () => {
  const text: Slide = { id: "t", kind: "text", d: { ...(makeSlide("text").d as Extract<Slide, { kind: "text" }>["d"]), eyebrow: "Tip 01", heading: "Book the bullet train early", body: "Seats sell out." } };

  it("keeps the id and carries the words over", () => {
    const photo = changeKind(text, "photo");
    expect(photo.id).toBe("t");
    expect(photo.kind).toBe("photo");
    if (photo.kind !== "photo") throw new Error();
    expect(photo.d.label).toBe("Tip 01");
    expect(photo.d.caption).toBe("Book the bullet train early");
    expect(photo.d.photo).not.toBeNull();
  });

  it("restores the slide exactly when switched back", () => {
    const back = changeKind(changeKind(text, "photo"), "text");
    expect(back.kind).toBe("text");
    expect(back.d).toEqual(text.d);
  });
});
