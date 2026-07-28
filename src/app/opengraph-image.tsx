import { ImageResponse } from "next/og";

import { BRAND, GLYPH_DOT, GLYPH_PATH } from "@/lib/brand";

export const alt =
  "PnL Trak — a trading journal for desktop and mobile with an AI analyst";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Social share card. Rendered on the near-black brand surface so the mark and
// wordmark read the same way they do in the dark app theme.
export default function OpenGraphImage() {
  const green = BRAND.greenDark;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0d0e11",
          color: BRAND.inkDark,
          padding: 96,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div
            style={{
              display: "flex",
              width: 120,
              height: 120,
              borderRadius: 30,
              background: "#16171b",
              border: "1px solid rgba(255,255,255,0.08)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="86" height="86" viewBox="0 0 24 24" fill="none">
              <path
                d={GLYPH_PATH}
                stroke={green}
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={GLYPH_DOT.cx} cy={GLYPH_DOT.cy} r={GLYPH_DOT.r} fill={green} />
            </svg>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: 92,
              fontWeight: 800,
              letterSpacing: "-0.03em",
            }}
          >
            <span>PNL</span>
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                background: green,
                margin: "0 24px",
              }}
            />
            <span>TRAK</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 56,
              fontWeight: 600,
              letterSpacing: "-0.02em",
            }}
          >
            Know your edge.
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 14,
              fontSize: 30,
              color: "#a1a1aa",
              maxWidth: 860,
            }}
          >
            A trading journal for desktop and mobile, with an AI analyst that
            speaks your trading language.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
