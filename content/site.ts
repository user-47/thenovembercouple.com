export const site = {
  name: "The November Couple",
  shortName: "TNC",
  tagline: "Travel. Live. Explore. Together.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://thenovembercouple.com",
  description:
    "Olumide and Tosin share travel, good food, beautiful homes and family life, with trip planners and practical details to help you plan your own.",
  couple: "Olumide and Tosin",
  homeBase: "Calgary",
  kidsAges: "Ages 3 & 5",
  /**
   * The contact address, reversed and base64-encoded so it never appears as plain text in the
   * HTML or the JS bundle. <ProtectedEmail> decodes it in the browser. Server code uses
   * `contactEmail` from lib/server/contact.ts instead.
   * Re-encode with: node -e "console.log(Buffer.from('you@example.com'.split('').reverse().join('')).toString('base64'))"
   */
  contactEmailEncoded: "bW9jLmVscHVvY3JlYm1ldm9uZWh0QG9sbGVo",
  instagram: "https://www.instagram.com/thenovembercouple/",
  instagramHandle: "@thenovembercouple",
  youtube: "https://www.youtube.com/@TheNovemberCouple",
  /** Add other profiles here as they're confirmed; only listed ones render. */
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/thenovembercouple/", icon: "instagram" },
    { label: "YouTube", href: "https://www.youtube.com/@TheNovemberCouple", icon: "youtube" },
  ] as const,
  /** Primary navigation (desktop). The mobile menu adds every pillar. */
  nav: [
    { href: "/", label: "Home" },
    { href: "/travel", label: "Travel" },
    { href: "/lifestyle", label: "Lifestyle" },
    { href: "/about", label: "About" },
    { href: "/work-with-us", label: "Work with us" },
  ],
  /** Work with us has its own band at the top of the footer. */
  footerNav: [
    { href: "/travel", label: "Travel" },
    { href: "/lifestyle", label: "Lifestyle" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ],
};
