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
    featureTagline: "New places. Real experiences.",
    icon: "plane",
    description: "Destination stories, itineraries, recommendations and the travel tips we wish we’d had before we left.",
    image: "/images/library/img-1293.jpg" as string | undefined,
    imageAlt: "Searchlights over Tokyo at night from the Shibuya Sky rooftop" as string | undefined,
    imagePosition: "50% 60%" as string | undefined,
  },
  {
    slug: "luxury-homes",
    title: "Luxury Homes",
    cardTitle: "Luxury Living",
    featureTitle: "Luxury Home Tours",
    featureTagline: "Beautiful spaces. Inspired living.",
    icon: "home",
    description: "Beautiful homes, architectural details, interiors and property tours — spaces worth exploring.",
    image: "/images/library/img-1124.jpg" as string | undefined,
    imageAlt: "The gold-tiled facade of a LOEWE boutique in Tokyo" as string | undefined,
    imagePosition: "50% 40%" as string | undefined,
  },
  {
    slug: "food-and-dining",
    title: "Food & Dining",
    cardTitle: "Food & Dining",
    featureTitle: "Restaurants",
    featureTagline: "Great food. Good vibes.",
    icon: "dining",
    description: "Restaurant discoveries, dining experiences and the meals worth travelling for.",
    image: "/images/library/img-1163.jpg" as string | undefined,
    imageAlt: "Soufflé pancakes with whipped cream in Tokyo" as string | undefined,
    imagePosition: "50% 55%" as string | undefined,
  },
  {
    slug: "parenting-and-family",
    title: "Parenting & Family",
    cardTitle: "Parenting & Family",
    featureTitle: "Parenting",
    featureTagline: "Raising happy, curious kids.",
    icon: "family",
    description: "Family experiences, activities and the real moments of raising two little ones.",
    image: "/images/library/img-0593.jpg" as string | undefined,
    imageAlt: "The two of us at Tokyo Disneyland" as string | undefined,
    imagePosition: "50% 55%" as string | undefined,
  },
  {
    slug: "lifestyle",
    title: "Lifestyle & Home",
    cardTitle: "Home & Lifestyle",
    featureTitle: "Lifestyle & Home Decor",
    featureTagline: "A stylish, comfortable life.",
    icon: "sofa",
    description: "Home decor, DIY projects, furniture, storage and the everyday finds that make life easier.",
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
