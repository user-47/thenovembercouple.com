/**
 * Content pillars. Each one is a collection page at /<slug>; journal posts join one
 * with `pillar: <slug>` in their frontmatter. `image` is the cover used on the homepage
 * card and the collection page; put photos in public/images/.
 */
export const pillars = [
  {
    slug: "travel",
    title: "Travel",
    cardTitle: "Travel Guides & Tips",
    featureTitle: "Travel",
    featureTagline: "Trips, itineraries and what we’d book again.",
    icon: "plane",
    description: "The trips we take, the things we learn and the details we wish we’d known before going.",
    image: "/images/library/img-1293.jpg" as string | undefined,
    imageAlt: "Searchlights over Tokyo at night from the Shibuya Sky rooftop" as string | undefined,
    imagePosition: "50% 60%" as string | undefined,
  },
  {
    slug: "luxury-homes",
    title: "Luxury Homes",
    cardTitle: "Luxury Living",
    featureTitle: "Luxury Home Tours",
    featureTagline: "Homes we love and ideas to borrow.",
    icon: "home",
    description: "Homes we love looking at, design details worth noticing and ideas to take away.",
    image: "/images/library/img-1124.jpg" as string | undefined,
    imageAlt: "The gold-tiled facade of a LOEWE boutique in Tokyo" as string | undefined,
    imagePosition: "50% 40%" as string | undefined,
  },
  {
    slug: "food-and-dining",
    title: "Food & Dining",
    cardTitle: "Food & Dining",
    featureTitle: "Restaurants",
    featureTagline: "Where we ate and what we thought.",
    icon: "dining",
    description: "From a quick bite to a proper dinner out, here’s where we’ve eaten and what we thought.",
    image: "/images/library/img-1163.jpg" as string | undefined,
    imageAlt: "Soufflé pancakes with whipped cream in Tokyo" as string | undefined,
    imagePosition: "50% 55%" as string | undefined,
  },
  {
    slug: "parenting-and-family",
    title: "Parenting & Family",
    cardTitle: "Parenting & Family",
    featureTitle: "Parenting",
    featureTagline: "Getting out and figuring it out as a family of four.",
    icon: "family",
    description: "Getting out, staying in and figuring things out as a family of four.",
    image: "/images/library/img-0593.jpg" as string | undefined,
    imageAlt: "The two of us at Tokyo Disneyland" as string | undefined,
    imagePosition: "50% 55%" as string | undefined,
  },
  {
    slug: "lifestyle",
    title: "Lifestyle & Home",
    cardTitle: "Home & Lifestyle",
    featureTitle: "Lifestyle & Home Decor",
    featureTagline: "Everyday finds and making home feel like home.",
    icon: "sofa",
    description: "A bit of everyday life, the things we love and ideas for making home feel like home.",
    image: "/images/library/img-1393.jpg" as string | undefined,
    imageAlt: "A planted courtyard with bamboo and greenery" as string | undefined,
    imagePosition: "50% 50%" as string | undefined,
  },
] as const;

export type Pillar = (typeof pillars)[number];
export type PillarSlug = Pillar["slug"];

export const getPillar = (slug: string) => pillars.find((p) => p.slug === slug);

/** Display orders used on the homepage. */
export const featureOrder: PillarSlug[] = ["travel", "food-and-dining", "luxury-homes", "parenting-and-family", "lifestyle"];
export const exploreOrder: PillarSlug[] = ["travel", "food-and-dining", "lifestyle", "parenting-and-family", "luxury-homes"];
export const pillarsIn = (order: PillarSlug[]) => order.map((slug) => pillars.find((p) => p.slug === slug)!);
