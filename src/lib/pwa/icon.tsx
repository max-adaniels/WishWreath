import { ImageResponse } from "next/og";

const PINE = "#1f4d3a";
const CREAM = "#fbf6ee";
const CRANBERRY = "#a8323f";

/**
 * The app icon: a cream wreath on pine green with a cranberry bow.
 * "maskable" icons are full-bleed with the artwork kept inside the central safe area,
 * because phones crop them into circles or squircles.
 */
export function renderIcon(size: number, opts: { maskable?: boolean } = {}) {
  const art = size * (opts.maskable ? 0.56 : 0.66);
  const ring = art * 0.15;
  const bow = art * 0.4;
  const loopW = bow * 0.95;
  const loopH = bow * 0.56;
  const cx = art / 2;
  const cy = art * 0.93;

  return new ImageResponse(
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: PINE,
        borderRadius: opts.maskable ? 0 : size * 0.22,
      }}
    >
      <div
        style={{
          position: "relative",
          width: art,
          height: art,
          display: "flex",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: art,
            height: art,
            borderRadius: art,
            border: `${ring}px solid ${CREAM}`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: cx - loopW * 0.98,
            top: cy - loopH / 2,
            width: loopW,
            height: loopH,
            borderRadius: loopH,
            background: CRANBERRY,
            border: `${Math.max(1, size * 0.012)}px solid ${PINE}`,
            transform: "rotate(-22deg)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: cx - loopW * 0.02,
            top: cy - loopH / 2,
            width: loopW,
            height: loopH,
            borderRadius: loopH,
            background: CRANBERRY,
            border: `${Math.max(1, size * 0.012)}px solid ${PINE}`,
            transform: "rotate(22deg)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: cx - bow * 0.22,
            top: cy - bow * 0.22,
            width: bow * 0.44,
            height: bow * 0.44,
            borderRadius: bow,
            background: CRANBERRY,
            border: `${Math.max(1, size * 0.012)}px solid ${PINE}`,
          }}
        />
      </div>
    </div>,
    { width: size, height: size },
  );
}
