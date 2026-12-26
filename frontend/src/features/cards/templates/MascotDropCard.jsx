import { fonts, palette } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";

export const CARD_SIZE = 1080;

const METRIC_LABELS = {
  commits: "commits",
  prs: "PRs merged",
  additions: "lines added",
  deletions: "lines removed",
  active_days: "active days",
  files_changed: "files changed",
};

export function MascotDropCard({ fields, metrics = [], allVerified, mascotConfig = {}, cardRef }) {
  const {
    mascot = "byte",
    animation = "celebrate",
    frameIndex = 0,
    size = 200,
  } = mascotConfig;

  return (
    <div
      ref={cardRef}
      style={{
        width: CARD_SIZE,
        height: CARD_SIZE,
        boxSizing: "border-box",
        padding: 64,
        background: `radial-gradient(1000px 700px at 50% 30%, rgba(152,117,255,0.4), transparent 70%), radial-gradient(800px 500px at 50% 90%, rgba(255,118,183,0.3), transparent 70%), #120D22`,
        color: palette.text,
        fontFamily: fonts.ui,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* 8-bit Arcade Pattern Borders */}
      <div
        style={{
          position: "absolute",
          inset: 24,
          border: `4px dashed ${palette.purple}`,
          borderRadius: 24,
          pointerEvents: "none",
        }}
      />

      {/* Header Banner */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          padding: "10px 28px",
          background: "rgba(255, 118, 183, 0.15)",
          border: `2px solid ${palette.pink}`,
          borderRadius: 999,
          zIndex: 2,
        }}
      >
        <span style={{ fontFamily: fonts.pixel, fontSize: 16, color: palette.pink }}>★</span>
        <span style={{ fontFamily: fonts.pixel, fontSize: 14, color: palette.pink, letterSpacing: 2 }}>
          DEVDROP MASCOT SHOWCASE
        </span>
        <span style={{ fontFamily: fonts.pixel, fontSize: 16, color: palette.pink }}>★</span>
      </div>

      {/* Centerpiece: Large Animated Mascot */}
      <div
        style={{
          marginTop: 36,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          zIndex: 3,
        }}
      >
        <div style={{ filter: "drop-shadow(0 16px 36px rgba(0,0,0,0.7))" }}>
          <PixelCanvasRenderer
            mascot={mascot}
            animation={animation}
            frameIndex={frameIndex}
            size={size}
            renderMode="svg"
          />
        </div>

        {/* Arcade Speech Bubble */}
        <div
          style={{
            marginTop: 20,
            padding: "14px 28px",
            background: palette.canvas,
            color: palette.ink,
            borderRadius: 16,
            maxWidth: 680,
            boxShadow: `0 8px 24px rgba(0,0,0,0.4)`,
            position: "relative",
          }}
        >
          <div
            style={{
              fontSize: 26,
              fontWeight: 700,
              lineHeight: 1.3,
            }}
          >
            "{fields.bullets[0] || "Just shipped our latest release! Every commit checks out."}"
          </div>
        </div>
      </div>

      {/* Project Title & Subtitle */}
      <div style={{ marginTop: 28, zIndex: 2, width: "100%" }}>
        <div
          style={{
            fontSize: 72,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
            color: "#FFFFFF",
          }}
        >
          {fields.title}
        </div>
        <div style={{ marginTop: 8, fontSize: 28, color: palette.lime, fontWeight: 600 }}>
          {fields.subtitle}
        </div>
      </div>

      <div style={{ flex: 1 }} />

      {/* Metrics Row */}
      {metrics.length > 0 && (
        <div style={{ display: "flex", gap: 20, width: "100%", marginBottom: 24, zIndex: 2 }}>
          {metrics.map((m) => (
            <div
              key={m.name}
              style={{
                flex: 1,
                padding: "16px 20px",
                background: "rgba(255, 255, 255, 0.06)",
                border: `2px solid ${palette.purple}`,
                borderRadius: 14,
              }}
            >
              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 46,
                  fontWeight: 700,
                  color: palette.lime,
                  lineHeight: 1,
                }}
              >
                {m.value}
              </div>
              <div style={{ fontSize: 18, color: palette.textMuted, marginTop: 4 }}>
                {METRIC_LABELS[m.name] || m.name}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tags & Footer Status */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          flexWrap: "wrap",
          zIndex: 2,
        }}
      >
        {fields.tags.map((tag) => (
          <span
            key={tag}
            style={{
              fontFamily: fonts.mono,
              fontSize: 20,
              padding: "6px 18px",
              borderRadius: 999,
              background: palette.surfaceHigh,
              color: palette.blue,
            }}
          >
            #{tag}
          </span>
        ))}
      </div>
    </div>
  );
}
