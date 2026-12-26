import { fonts, palette } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";
import { CARD_FORMATS } from "./formats";

export const CARD_SIZE = 1080;

const METRIC_LABELS = {
  commits: "commits",
  prs: "PRs merged",
  additions: "lines added",
  deletions: "lines removed",
  active_days: "active days",
  files_changed: "files changed",
};

export function MascotDropCard({ fields, metrics = [], allVerified, mascotConfig = {}, cardRef, format = "square" }) {
  const {
    mascot = "byte",
    animation = "celebrate",
    frameIndex = 0,
    size = 200,
  } = mascotConfig;

  const formatConfig = CARD_FORMATS[format] || CARD_FORMATS.square;
  const isStory = format === "story";
  const isPortrait = format === "portrait";

  return (
    <div
      ref={cardRef}
      style={{
        width: formatConfig.width,
        height: formatConfig.height,
        boxSizing: "border-box",
        padding: isStory ? "80px 56px" : isPortrait ? "68px 52px" : 64,
        background: `radial-gradient(${isStory ? "1200px 900px" : "1000px 700px"} at 50% 30%, rgba(152,117,255,0.4), transparent 70%), radial-gradient(${isStory ? "1000px 800px" : "800px 500px"} at 50% 90%, rgba(255,118,183,0.3), transparent 70%), #120D22`,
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
          inset: isStory ? "32px 24px" : 24,
          border: `4px dashed ${palette.purple}`,
          borderRadius: isStory ? 28 : 24,
          pointerEvents: "none",
        }}
      />

      {/* Header Banner */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          padding: isStory ? "12px 32px" : "10px 28px",
          background: "rgba(255, 118, 183, 0.15)",
          border: `2px solid ${palette.pink}`,
          borderRadius: 999,
          zIndex: 2,
        }}
      >
        <span style={{ fontFamily: fonts.pixel, fontSize: 16, color: palette.pink }}>★</span>
        <span style={{ fontFamily: fonts.pixel, fontSize: isStory ? 16 : 14, color: palette.pink, letterSpacing: 2 }}>
          {isStory ? "INSTAGRAM STORY SHOWCASE" : "DEVDROP MASCOT SHOWCASE"}
        </span>
        <span style={{ fontFamily: fonts.pixel, fontSize: 16, color: palette.pink }}>★</span>
      </div>

      {/* Centerpiece: Large Animated Mascot */}
      <div
        style={{
          marginTop: isStory ? 60 : 36,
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
            size={isStory ? size * 1.25 : size}
            renderMode="svg"
          />
        </div>

        {/* Arcade Speech Bubble */}
        <div
          style={{
            marginTop: isStory ? 28 : 20,
            padding: isStory ? "18px 36px" : "14px 28px",
            background: palette.canvas,
            color: palette.ink,
            borderRadius: 16,
            maxWidth: isStory ? 760 : 680,
            boxShadow: `0 8px 24px rgba(0,0,0,0.4)`,
            position: "relative",
          }}
        >
          <div
            style={{
              fontSize: isStory ? 30 : 26,
              fontWeight: 700,
              lineHeight: 1.3,
            }}
          >
            "{fields.bullets[0] || "Just shipped our latest release! Every commit checks out."}"
          </div>
        </div>
      </div>

      {/* Project Title & Subtitle */}
      <div style={{ marginTop: isStory ? 48 : 28, zIndex: 2, width: "100%" }}>
        <div
          style={{
            fontSize: isStory ? 80 : 72,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
            color: "#FFFFFF",
          }}
        >
          {fields.title}
        </div>
        <div style={{ marginTop: 10, fontSize: isStory ? 32 : 28, color: palette.lime, fontWeight: 600 }}>
          {fields.subtitle}
        </div>
      </div>

      <div style={{ flex: 1 }} />

      {/* Metrics Row */}
      {metrics.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: 20,
            width: "100%",
            marginBottom: isStory ? 36 : 24,
            zIndex: 2,
            ...(isStory ? { flexDirection: "column" } : {}),
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.name}
              style={{
                flex: 1,
                padding: isStory ? "20px 28px" : "16px 20px",
                background: "rgba(255, 255, 255, 0.06)",
                border: `2px solid ${palette.purple}`,
                borderRadius: 14,
                display: isStory ? "flex" : "block",
                alignItems: isStory ? "center" : undefined,
                justifyContent: isStory ? "space-between" : undefined,
              }}
            >
              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: isStory ? 44 : 46,
                  fontWeight: 700,
                  color: palette.lime,
                  lineHeight: 1,
                }}
              >
                {m.value}
              </div>
              <div style={{ fontSize: isStory ? 22 : 18, color: palette.textMuted, marginTop: isStory ? 0 : 4 }}>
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
