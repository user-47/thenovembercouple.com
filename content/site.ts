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
  contactEmail: "hello@thenovembercouple.com",
  /**
   * Postal address printed at the bottom of every newsletter. Canada's anti-spam law (CASL)
   * requires one in commercial email; a PO box or mailbox service is fine. Newsletters
   * can't go to the list until this is filled in (test sends still work).
   */
  mailingAddress: "",
  instagram: "https://www.instagram.com/thenovembercouple/",
  instagramHandle: "@thenovembercouple",
  youtube: "https://www.youtube.com/@TheNovemberCouple",
  /** Add other profiles here as they're confirmed; only listed ones render. */
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/thenovembercouple/", icon: "instagram" },
    { label: "YouTube", href: "https://www.youtube.com/@TheNovemberCouple", icon: "youtube" },
  ] as const,
  /** Primary navigation (desktop). The mobile menu adds every pillar and Work with us. */
  nav: [
    { href: "/", label: "Home" },
    { href: "/travel", label: "Travel" },
    { href: "/lifestyle", label: "Lifestyle" },
    { href: "/about", label: "About" },
  ],
  /** Work with us has its own band at the top of the footer. */
  footerNav: [
    { href: "/travel", label: "Travel" },
    { href: "/lifestyle", label: "Lifestyle" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ],
};
