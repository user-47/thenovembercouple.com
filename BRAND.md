# The November Couple — brand guidelines

The website and all content (Instagram posts and carousels, Reels covers, YouTube thumbnails, Pinterest pins) share one system. This file is the human version; the values themselves live in one place in code (see [Design system in code](#9-design-system-in-code)).

**Feel:** warm, premium, real. Espresso and ivory with a champagne gloss, frosted glass and soft rounded corners. Real photos, never stock.

---

## 1. Logo

| File | Use |
|---|---|
| `public/brand/tnc-emblem.svg` | Main emblem on ivory or white |
| `public/brand/tnc-emblem-light.svg` | On photos and espresso backgrounds |
| `public/brand/tnc-icon.svg` | Small sizes (avatars, watermark, compact header logo): ring and TNC only |
| Favicon and iPhone home-screen icon | The compact mark in its light colourway (champagne ring, ivory TNC) on an espresso disc/square, so it reads on light and dark tabs. Generated from the tokens by `app/icon.tsx`, `app/apple-icon.tsx` and `app/favicon.svg/` |
| `public/brand/tnc-emblem.png` | Emails and tools that can't take SVG |

- Don't redraw, recolour, stretch or add effects to the emblem.
- Clear space: at least the height of the "T" in TNC on every side.
- Minimum size: full emblem 64 px; below that use the icon.
- On content, place the emblem in a corner at about 8–10% of the canvas width, using the light version on photos.

## 2. Colour

| Token | Hex | Role |
|---|---|---|
| Deep Espresso | `#211A16` | Text, dark panels, footer, photo overlays |
| Warm Ivory | `#F3EDE3` | Page and card background |
| Lifted Ivory | `#F9F6F0` | Raised surfaces |
| Soft Taupe | `#D9CBB9` | Supporting surfaces, gradients |
| Champagne | `#C7AD8C` | The accent: buttons, rules, highlights |
| Champagne highlight | `#ECDCC2` | Top of the gloss gradient |
| Champagne shade | `#A98D6B` | Bottom of the gloss gradient |
| Antique Bronze | `#9B8064` | Lines, rules and icons only — too light for text |
| Bronze (text) | `#6B523E` | Accent text, links, eyebrows (passes AA on ivory, paper, white and taupe) |
| Stone | `#5C4E43` | Secondary text |
| Rule | `#DDD1C1` | Hairlines |
| White | `#FFFFFF` | Text on photos and espresso |

**Proportions:** about 60% ivory, 30% espresso or photography, 10% champagne. Champagne is an accent: use one gloss button or one accent bar per view, not more.

**Contrast (WCAG AA — 4.5:1 for normal text, 3:1 for large text):**

| Text | On | Ratio |
|---|---|---|
| Espresso | Ivory / paper / white / taupe | 11–17:1 |
| Stone, bronze | Ivory / paper / white / taupe | ≥ 4.5:1 |
| Espresso faded (`/70` minimum) | Ivory / paper / white | ≥ 4.5:1 |
| White, champagne | Espresso | 8–17:1 |
| White faded (`/70` minimum) | Espresso | ≥ 4.5:1 |
| Espresso | Champagne gloss (every stop) | ≥ 4.5:1 |
| White | Any photo, behind an espresso scrim of ≥ 0.66 (or smoked glass) | ≥ 4.5:1 even on a white sky |

- Never champagne, antique bronze or taupe text on light backgrounds.
- Don't fade text below 70% opacity. For quieter text use Stone instead.
- Never put white text on a photo without a scrim. The hero, cards and studio templates all use the scrim tokens.

## 3. Typography

| Role | Font | Style |
|---|---|---|
| Poster titles (hero, thumbnails, cover cards) | **Outfit Bold 700**, UPPERCASE | Tight leading (0.95), tracking −1% |
| Headings | **Outfit SemiBold 600**, Title Case | Tracking −2% |
| Subtitles, taglines | Outfit Medium 500 | Sentence or Title Case |
| Body | **DM Sans Regular 400** | 16–18 px on web, generous line height |
| Eyebrows / labels | DM Sans Medium 500, UPPERCASE | Letter-spacing 0.24em, small |

Both are free on Google Fonts. Highlight words in headings with colour (bronze/champagne), not italics.

**Studio typefaces (social graphics only).** The studio's carousels and cards can switch the heading typeface for variety; body text stays DM Sans and the website stays on Outfit + DM Sans. The sets are defined in `lib/studio/fonts.ts`:

| Set | Headings | Use for |
|---|---|---|
| Signature (default) | Outfit | Everything, unless there's a reason not to |
| Editorial | Fraunces | Story-led posts, food, home |
| Elegant | Cormorant Garamond | Quiet, luxe moments; keep titles short |
| Clean | DM Sans | Dense tips and lists |
| Modern | Montserrat | Bold, punchy titles |
| Classic | Playfair Display | Elegant headlines, travel stories |
| Statement | DM Serif Display | Big, short headlines (one weight only) |

## 4. Shape and materials

- **Corners:** cards and photos 20 px · large panels and bands 32 px · buttons, inputs and chips fully rounded (pill).
- **Champagne gloss** (primary button, key highlights): vertical gradient `#ECDCC2 → #C7AD8C → #A98D6B`, a thin white highlight along the top edge and a soft warm shadow. Espresso text.
- **Smoked glass on photos:** espresso at 60%, 18 px blur, 1 px white border at 24%. Use for chips, icon circles and the "Follow Us" pill over images; white text on it stays readable on any photo.
- **Frosted glass on ivory:** paper at 78%, 20 px blur, white border. Use for the floating header bar.
- **Sheet:** solid paper with a glass edge and soft shadow, over a dimmed page. Use for menus and dialogs, where busy content behind must never show through text.
- **Photo scrims:** espresso gradients behind text on photos — 0.78 at the darkest point behind text, 0.6 behind the navigation, 0.66 as a flat wash for whole cards on photos.
- **Sheen on photo cards:** a faint diagonal white gradient (26% → 0) over the top-left third, plus a hairline inner border.
- **Accent rule:** a 48 × 3 px rounded bar in a champagne-to-bronze gradient under titles.
- **Shadows:** soft and low: `0 30px 60px -36px rgba(33,26,22,.45)`. No hard drop shadows.

## 5. Photography

- Real moments from your own trips, homes and meals. Warm, natural colour; night shots welcome.
- Text over photos always sits on an espresso scrim: darkest behind the text (≥ 0.66–0.78), fading to clear over the subject. The studio measures every line against the actual photo and warns "Hard to read" when it falls short.
- Keep faces and key subjects out of the text zone and the platform UI zones (see below).
- Captions name the place plainly ("Asakusa, Tokyo").

## 6. Icons

Thin line icons (1.3–1.5 px stroke at 24 px), rounded ends, espresso on ivory or white on photos. Set them in a glossy ivory tile (rounded square) on light backgrounds, or a frosted glass circle on photos. Pillar icons: plane (Travel), fork and knife (Food & Dining), house (Luxury Homes), family (Parenting), sofa (Lifestyle & Home).

## 7. Voice

Warm, real and specific, matching the Instagram account. Talk like you do on camera: "we", short sentences, practical detail. Avoid clichés and anything twee. Never claim partnerships, reviews or details that didn't happen.

Taglines in use: **Travel. Live. Explore. Together.** · "Life is better experienced together."

## 8. Content templates

| Format | Size | Layout |
|---|---|---|
| Instagram post / carousel cover | 1080 × 1350 | Full-bleed photo, espresso gradient from the bottom, Outfit Bold caps title (2–5 words), accent rule, small eyebrow above, light emblem bottom-right |
| Carousel inner slide | 1080 × 1350 | Ivory background, 64 px margins, eyebrow + Outfit SemiBold heading + DM Sans body, slide number as a glass chip, photo in a 20 px rounded frame |
| Carousel final slide | 1080 × 1350 | Espresso background, "Save this for later" or the CTA, champagne gloss pill, emblem centred |
| Reel / Story cover | 1080 × 1920 | Keep text inside the middle 1080 × 1350 (top 250 px and bottom 340 px are covered by the app) |
| YouTube thumbnail | 1280 × 720 | Photo right two-thirds, espresso gradient from the left, Outfit Bold caps title at 3–4 words, maximum 2 lines; one champagne glass chip (e.g. "JAPAN") optional; keep the bottom-right corner clear (duration badge) |
| Pinterest pin | 1000 × 1500 | Photo top 60%, ivory panel below with a 32 px rounded top edge, Outfit SemiBold title, URL in DM Sans small |

Always check: one champagne accent, title readable at thumbnail size, emblem present but small, real photo.

## 9. Design system in code

**One source of truth: `lib/design/tokens.ts`.** Colours, contrast roles, fonts, corner radii, shadows, gloss, glass and photo scrims are all defined there. Everything else reads from it:

| Where | How it gets the tokens |
|---|---|
| Website | `app/layout.tsx` injects them as CSS variables; `app/globals.css` maps them to Tailwind (`bg-linen`, `text-bronze`, `rounded-card`, `shadow-soft`, `scrim-bottom`, `glass-dark`, `btn-gloss`…) |
| TNC Studio (carousels, thumbnails, cards) | `lib/studio/draw.ts` imports the tokens directly, so exported PNGs follow the same palette, gloss, glass and scrims |
| Emails | `emails/Layout.tsx` imports the palette and font names |
| Fonts | `app/fonts.ts`, the one place to swap a typeface; everything refers to `--font-display-face` / `--font-body-face` |

**To change the design:** edit `lib/design/tokens.ts`, then run `npm test`. `lib/design/tokens.test.ts` checks every approved text/background pairing above. If a new colour breaks contrast, the test fails before it ships.

**Rules for new code:**
- No raw colours (`#hex`, `rgba(…)`) outside `lib/design/`. Use Tailwind token classes, the CSS variables, or the studio helpers `shade()` / `light()` / `COLORS`.
- Corners: `rounded-card` (20 px), `rounded-sheet` (24 px), `rounded-panel` (32 px), `rounded-hero` (44 px), `rounded-full` for pills.
- Elevation: `shadow-tile`, `shadow-card`, `shadow-soft`.
- Materials: `glass` (light bar), `glass-sheet` (menus and dialogs), `glass-dark` (on photos), `tile` (icon tiles), `sheen` (photo cards), `accent-rule`, `btn-gloss` / `btn-primary` / `btn-outline`.
- Text on photos: wrap the photo with a scrim (`scrim-top`, `scrim-left`, `scrim-bottom`, `scrim-panel`, `scrim-wash`) and give the text `on-photo`.

The favicons and iPhone icon are built from the tokens automatically. The link-preview image `public/brand/og-default.png` is an exported file; regenerate it if the brand colours change.
