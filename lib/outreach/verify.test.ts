import { describe, expect, it } from "vitest";
import { isPrivateAddress, normalizePageText, pageContainsEmail } from "./verify";
import { domainOf, isEmail } from "./schema";

describe("pageContainsEmail", () => {
  it("finds a plain address, in any case", () => {
    expect(pageContainsEmail('<a href="mailto:Partners@Brand.com">Partners@Brand.com</a>', "partners@brand.com")).toBe(true);
  });

  it("finds addresses hidden with entities, %40 and [at]/(dot)", () => {
    expect(pageContainsEmail("press&#64;brand.com", "press@brand.com")).toBe(true);
    expect(pageContainsEmail("press&#x40;brand.com", "press@brand.com")).toBe(true);
    expect(pageContainsEmail("press&commat;brand&period;com", "press@brand.com")).toBe(true);
    expect(pageContainsEmail('<a href="mailto:press%40brand.com">', "press@brand.com")).toBe(true);
    expect(pageContainsEmail("press [at] brand (dot) com", "press@brand.com")).toBe(true);
  });

  it("doesn't match an address that isn't on the page", () => {
    expect(pageContainsEmail("Contact pr@brand.com", "partnerships@brand.com")).toBe(false);
    expect(pageContainsEmail("hello@otherbrand.com", "hello@brand.com")).toBe(false);
  });

  it("normalizes to lowercase", () => {
    expect(normalizePageText("A&#64;B.COM")).toBe("a@b.com");
  });
});

describe("isPrivateAddress", () => {
  it("blocks loopback, private and link-local ranges", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
  });

  it("allows public addresses", () => {
    for (const ip of ["8.8.8.8", "172.32.0.1", "151.101.1.69", "2606:4700::1111"]) expect(isPrivateAddress(ip), ip).toBe(false);
  });
});

describe("domainOf and isEmail", () => {
  it("reduces a website to its bare domain", () => {
    expect(domainOf("https://www.Example.com/about")).toBe("example.com");
    expect(domainOf("shop.example.ca")).toBe("shop.example.ca");
    expect(domainOf("not a url")).toBeNull();
    expect(domainOf("ftp://example.com")).toBeNull();
    expect(domainOf("localhost")).toBeNull();
  });

  it("accepts real addresses only", () => {
    expect(isEmail("partners@brand.co.uk")).toBe(true);
    expect(isEmail(" press@brand.com ")).toBe(true);
    expect(isEmail("press@brand")).toBe(false);
    expect(isEmail("press brand.com")).toBe(false);
    expect(isEmail("<press@brand.com>")).toBe(false);
  });
});
