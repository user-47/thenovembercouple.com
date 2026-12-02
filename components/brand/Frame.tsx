import Image from "next/image";
import { Icon } from "@/components/ui/Icon";

/** Placeholder backgrounds — .tone-0…3 in globals.css, derived from the palette. */
const tones = ["tone-0", "tone-1", "tone-2", "tone-3"];

/**
 * Photo frame. Shows the real photo when `src` is set; until then, a clearly labelled
 * placeholder describing the shot that belongs here.
 */
export function Frame({
  src,
  alt,
  label,
  sublabel,
  seed = 0,
  className = "",
  sizes = "(max-width: 768px) 100vw, 33vw",
  priority = false,
  quiet = false,
  bare = false,
  position,
  credit,
}: {
  src?: string;
  alt: string;
  /** What photo belongs here, e.g. "Japan — hero". */
  label?: string;
  sublabel?: string;
  seed?: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** Hide the caption, for small frames or ones overlaid with their own text. */
  quiet?: boolean;
  /** Tone only, no icon or caption: for frames with their own overlaid text and placeholder tag. */
  bare?: boolean;
  /** CSS object-position for the photo's crop, e.g. "50% 60%". */
  position?: string;
  /** Photographer and licence for photos that aren't ours, shown small in the corner. */
  credit?: { author: string; license: string };
}) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
          style={position ? { objectPosition: position } : undefined}
        />
      ) : (
        <div
          role="img"
          aria-label={`Photo placeholder: ${alt}`}
          className={`absolute inset-0 ${tones[seed % tones.length]}`}
        >
          {!bare && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-ink/70">
              <Icon name="image" className="h-7 w-7" strokeWidth={1.1} />
              {!quiet && (
                <>
                  <span className="eyebrow text-[0.58rem]">
                    Photo placeholder
                  </span>
                  {label && (
                    <span className="max-w-[80%] text-balance text-center text-xs text-ink/70">
                      {label}
                    </span>
                  )}
                  {sublabel && (
                    <span className="text-[0.7rem] text-ink/70">
                      {sublabel}
                    </span>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
      {src && credit && (
        <span className="absolute bottom-0 right-0 max-w-full truncate bg-ink/70 px-2 py-0.5 text-[0.6rem] text-white">
          Photo: {credit.author} · {credit.license}
        </span>
      )}
    </div>
  );
}
