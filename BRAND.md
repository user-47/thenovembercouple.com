# The November Couple — brand guidelines

The website and all content (Instagram posts and carousels, Reels covers, YouTube thumbnails, Pinterest pins) share one system. The code tokens live in `app/globals.css`; this file is the human version.

**Feel:** warm, premium, real. Espresso and ivory with a champagne gloss, frosted glass and soft rounded corners. Real photos, never stock.

---

## 1. Logo

| File | Use |
|---|---|
| `public/brand/tnc-emblem.svg` | Main emblem on ivory or white |
| `public/brand/tnc-emblem-light.svg` | On photos and espresso backgrounds |
| `public/brand/tnc-icon.svg` | Small sizes (favicon, avatars, watermark): ring and TNC only |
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
| Antique Bronze | `#9B8064` | Lines and icons |
| Bronze text | `#7A6049` | Small accent text on ivory (passes contrast) |
| White | `#FFFFFF` | Text on photos and espresso |

**Proportions:** about 60% ivory, 30% espresso or photography, 10% champagne. Champagne is an accent: use one gloss button or one accent bar per view, not more.

**Contrast:** espresso on ivory, or white on espresso/photo overlays. Never champagne text on ivory (too faint), and never white text on raw photos without an espresso overlay.

## 3. Typography

| Role | Font | Style |
|---|---|---|
| Poster titles (hero, thumbnails, cover cards) | **Outfit Bold 700**, UPPERCASE | Tight leading (0.95), tracking −1% |
| Headings | **Outfit SemiBold 600**, Title Case | Tracking −2% |
| Subtitles, taglines | Outfit Medium 500 | Sentence or Title Case |
| Body | **DM Sans Regular 400** | 16–18 px on web, generous line height |
| Eyebrows / labels | DM Sans Medium 500, UPPERCASE | Letter-spacing 0.24em, small |

Both are free on Google Fonts. Highlight words in headings with colour (bronze/champagne), not italics.

## 4. Shape and materials

- **Corners:** cards and photos 20 px · large panels and bands 32 px · buttons, inputs and chips fully rounded (pill).
- **Champagne gloss** (primary button, key highlights): vertical gradient `#ECDCC2 → #C7AD8C → #A98D6B`, a thin white highlight along the top edge and a soft warm shadow. Espresso text.
- **Frosted glass on photos:** white at 10% opacity, 18 px blur, 1 px white border at 28%. Use for chips, icon circles and the "Follow Us" pill over images.
- **Frosted glass on ivory:** ivory at 72%, 20 px blur, white border. Use for the header bar and floating panels.
- **Sheen on photo cards:** a faint diagonal white gradient (26% → 0) over the top-left third, plus a hairline inner border.
- **Accent rule:** a 48 × 3 px rounded bar in a champagne-to-bronze gradient under titles.
- **Shadows:** soft and low: `0 30px 60px -36px rgba(33,26,22,.45)`. No hard drop shadows.

## 5. Photography

- Real moments from your own trips, homes and meals. Warm, natural colour; night shots welcome.
- Text over photos always sits on an espresso gradient: darkest behind the text (80–90%), fading to clear over the subject.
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
