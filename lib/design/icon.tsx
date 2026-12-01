import { mark } from "./mark";
import { palette } from "./tokens";

/**
 * The compact TNC mark (ring + monogram) in its light colourway — champagne ring, ivory letters —
 * on an espresso ground so it reads on light and dark browser tabs alike. Colours come from the
 * design tokens; the shapes from lib/design/mark.ts.
 */
const parts = () => ({ paths: mark.paths, r: mark.ring.r, stroke: mark.ring.stroke });

/** JSX for next/og ImageResponse. `shape` "disc" for favicons, "square" for the iOS home-screen icon. */
export function LightMark({ size, shape }: { size: number; shape: "disc" | "square" }) {
  const { paths, r, stroke } = parts();
  // On the square app icon the mark sits inset; iOS rounds the corners itself.
  const inset = shape === "square" ? 0.78 : 1;
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: palette.espresso,
        borderRadius: shape === "disc" ? "50%" : 0,
      }}
    >
      <svg width={size * inset} height={size * inset} viewBox="0 0 400 400">
        <circle cx="200" cy="200" r={r} fill="none" stroke={palette.champagne} strokeWidth={stroke} />
        {paths.map((d, i) => (
          <path key={i} d={d} fill={palette.ivory} />
        ))}
      </svg>
    </div>
  );
}

/** The same mark as an SVG string (crisp at any size in modern browsers). */
export function lightMarkSvg() {
  const { paths, r, stroke } = parts();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><title>The November Couple</title><circle cx="200" cy="200" r="200" fill="${palette.espresso}"/><circle cx="200" cy="200" r="${r}" fill="none" stroke="${palette.champagne}" stroke-width="${stroke}"/>${paths
    .map((d) => `<path fill="${palette.ivory}" d="${d}"/>`)
    .join("")}</svg>`;
}
