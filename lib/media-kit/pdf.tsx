/** @jsxRuntime automatic */
import { readFileSync } from "node:fs";
import path from "node:path";
import { Circle, Document, Font, Image, Page, Path, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import mediaKit from "@/content/media-kit.json";
import { formatYmd } from "@/lib/dates";
import { mark } from "@/lib/design/mark";
import { palette } from "@/lib/design/tokens";

/**
 * The media kit as a PDF, drawn from content/media-kit.json in the brand's fonts and colours.
 * Attached to outreach emails and served publicly at /media-kit.pdf. Edit the JSON and the PDF
 * follows. Fonts are WOFF files in this folder (react-pdf can't read woff2); the cover photo
 * comes from the photo library.
 */

const root = process.cwd();
/** Fonts and the photo are passed as bytes: react-pdf reads a Windows path ("E:\\…") as a URL. */
const font = (f: string) => `data:font/woff;base64,${readFileSync(path.join(root, "lib/media-kit/fonts", f)).toString("base64")}`;
export const COVER_PHOTO = "public/images/library/img-1421.jpg";

let registered = false;
function registerFonts() {
  if (registered) return;
  Font.register({ family: "Outfit", fonts: [{ src: font("outfit-latin-400-normal.woff"), fontWeight: 400 }, { src: font("outfit-latin-600-normal.woff"), fontWeight: 600 }] });
  Font.register({
    family: "DM Sans",
    fonts: [{ src: font("dm-sans-latin-400-normal.woff"), fontWeight: 400 }, { src: font("dm-sans-latin-500-normal.woff"), fontWeight: 500 }, { src: font("dm-sans-latin-600-normal.woff"), fontWeight: 600 }],
  });
  // Keep words whole; the default splits them with hyphens.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}

const s = StyleSheet.create({
  page: { backgroundColor: palette.ivory, fontFamily: "DM Sans", fontSize: 10, color: palette.espresso, paddingBottom: 86 },
  hero: { height: 186, position: "relative", backgroundColor: palette.espresso },
  heroImg: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, objectFit: "cover", opacity: 0.55 },
  heroText: { position: "absolute", left: 44, right: 44, bottom: 30 },
  eyebrow: { fontFamily: "DM Sans", fontWeight: 600, fontSize: 7.5, letterSpacing: 2, textTransform: "uppercase" },
  heroTitle: { fontFamily: "Outfit", fontWeight: 600, fontSize: 34, color: palette.white, marginTop: 8 },
  heroSub: { color: palette.champagneHi, fontSize: 11, marginTop: 6 },
  body: { paddingHorizontal: 44 },
  statement: { fontSize: 11.5, lineHeight: 1.5, marginTop: 20, color: palette.espresso },
  stats: { flexDirection: "row", marginTop: 16, borderTop: `1 solid ${palette.rule}`, borderBottom: `1 solid ${palette.rule}` },
  stat: { flex: 1, paddingVertical: 10, alignItems: "center" },
  statValue: { fontFamily: "Outfit", fontWeight: 600, fontSize: 20 },
  statLabel: { fontSize: 7, letterSpacing: 1.4, textTransform: "uppercase", color: palette.stone, marginTop: 4 },
  h2: { fontFamily: "Outfit", fontWeight: 600, fontSize: 16, marginTop: 18, marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 },
  card: { width: "33.333%", paddingHorizontal: 5, marginBottom: 10, flexDirection: "column" },
  cardInner: { backgroundColor: palette.paper, borderRadius: 6, paddingVertical: 9, paddingHorizontal: 11, flexGrow: 1 },
  num: { fontFamily: "Outfit", fontSize: 12, color: palette.bronze },
  cardTitle: { fontFamily: "Outfit", fontWeight: 600, fontSize: 12, marginTop: 3 },
  cardBody: { fontSize: 8.8, lineHeight: 1.45, color: palette.stone, marginTop: 4 },
  note: { fontSize: 9, lineHeight: 1.5, color: palette.stone, marginTop: 2 },
  // Contact band pinned to the bottom of every page, so it's never pushed off by a longer kit.
  band: { position: "absolute", bottom: 0, left: 0, right: 0, height: 74, backgroundColor: palette.espresso, paddingHorizontal: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  contactTitle: { fontFamily: "Outfit", fontWeight: 600, fontSize: 14, color: palette.white },
  contactLine: { color: palette.champagneHi, fontSize: 9.5, marginTop: 3 },
  updated: { color: palette.taupe, fontSize: 7.5, marginTop: 6 },
});

interface Kit {
  updated: string;
  statement: string;
  stats: { label: string; value: string | null }[];
  audience: { topCountries: string[]; ageRange: string | null; gender: string | null };
  services: { title: string; body: string }[];
  partners: { name: string }[];
  caseStudies: { brand: string; brief: string; deliverables: string; results: string }[];
  servicesNote: string;
}

function Mark({ size }: { size: number }) {
  return (
    <Svg viewBox="0 0 400 400" width={size} height={size}>
      <Circle cx={200} cy={200} r={mark.ring.r} fill="none" stroke={palette.champagne} strokeWidth={mark.ring.stroke} />
      {mark.paths.map((d) => (
        <Path key={d.slice(0, 12)} d={d} fill={palette.white} />
      ))}
    </Svg>
  );
}

function MediaKitDoc({ contactEmail, siteUrl }: { contactEmail?: string; siteUrl: string }) {
  const kit = mediaKit as unknown as Kit;
  const stats = kit.stats.filter((x): x is { label: string; value: string } => Boolean(x.value));
  const aud = [kit.audience.ageRange && `Audience ${kit.audience.ageRange}`, kit.audience.gender, kit.audience.topCountries.length ? `Top countries: ${kit.audience.topCountries.join(", ")}` : null].filter(Boolean);
  const site = siteUrl.replace(/^https?:\/\//, "");

  return (
    <Document title="The November Couple · Media kit" author="The November Couple" subject="Media kit">
      <Page size="LETTER" style={s.page}>
        <View style={s.hero}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf images have no alt text */}
          <Image src={{ data: readFileSync(path.join(root, COVER_PHOTO)), format: "jpg" }} style={s.heroImg} />
          <View style={{ position: "absolute", top: 30, right: 44 }}>
            <Mark size={46} />
          </View>
          <View style={s.heroText}>
            <Text style={[s.eyebrow, { color: palette.champagne }]}>Media kit · @thenovembercouple</Text>
            <Text style={s.heroTitle}>The November Couple</Text>
            <Text style={s.heroSub}>A Calgary family of four · travel, food, home and family life</Text>
          </View>
        </View>

        <View style={s.body}>
          <Text style={s.statement}>{kit.statement}</Text>

          {stats.length > 0 && (
            <View style={s.stats} wrap={false}>
              {stats.map((x) => (
                <View key={x.label} style={s.stat}>
                  <Text style={s.statValue}>{x.value}</Text>
                  <Text style={s.statLabel}>{x.label}</Text>
                </View>
              ))}
            </View>
          )}
          {aud.length > 0 && <Text style={[s.note, { marginTop: 6, textAlign: "center" }]}>{aud.join(" · ")}</Text>}

          {kit.partners.length > 0 && (
            <View wrap={false} style={{ marginTop: 12, flexDirection: "row", alignItems: "baseline" }}>
              <Text style={[s.eyebrow, { color: palette.bronze, marginRight: 10 }]}>Brands we’ve worked with</Text>
              <Text style={[s.note, { flex: 1 }]}>{kit.partners.map((p) => p.name).join(" · ")}</Text>
            </View>
          )}

          <Text style={s.h2}>Ways to work with us</Text>
          <View style={s.grid}>
            {kit.services.map((x, i) => (
              <View key={x.title} style={s.card} wrap={false}>
                <View style={s.cardInner}>
                  <Text style={s.num}>{String(i + 1).padStart(2, "0")}</Text>
                  <Text style={s.cardTitle}>{x.title}</Text>
                  <Text style={s.cardBody}>{x.body}</Text>
                </View>
              </View>
            ))}
          </View>
          <Text style={s.note}>{kit.servicesNote}</Text>


          {kit.caseStudies.map((c) => (
            <View key={c.brand} wrap={false} style={{ marginTop: 14 }}>
              <Text style={s.cardTitle}>{c.brand}</Text>
              <Text style={s.cardBody}>{c.brief}</Text>
              <Text style={s.cardBody}>Deliverables: {c.deliverables}</Text>
              <Text style={s.cardBody}>Results: {c.results}</Text>
            </View>
          ))}

        </View>

        <View style={s.band} fixed>
          <View>
            <Text style={s.contactTitle}>Let’s create something together</Text>
            <Text style={s.contactLine}>{[contactEmail, `${site}/work-with-us`].filter(Boolean).join("   ·   ")}</Text>
            <Text style={s.updated}>Updated {formatYmd(kit.updated, { weekday: false, year: true })}</Text>
          </View>
          <Mark size={40} />
        </View>
      </Page>
    </Document>
  );
}

/**
 * Renders the media kit. `contactEmail` is printed only in the copy attached to emails; the
 * public download leaves it out (the site keeps the address away from scrapers).
 */
export async function renderMediaKit(opts: { contactEmail?: string; siteUrl: string }): Promise<Buffer> {
  registerFonts();
  return renderToBuffer(<MediaKitDoc {...opts} />);
}

export const MEDIA_KIT_FILENAME = "The-November-Couple-Media-Kit.pdf";
