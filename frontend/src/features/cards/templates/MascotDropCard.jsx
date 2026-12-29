import { fonts } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";
import { CARD_FORMATS } from "./formats";
import { CARD_THEMES } from "./themes";

const METRIC_LABELS = {
  commits: "commits",
  prs: "PRs merged",
  additions: "lines added",
  deletions: "lines removed",
  active_days: "active days",
  files_changed: "files changed",
};

export function MascotDropCard({
  fields,
  metrics = [],
  allVerified,
  mascotConfig = {},
  cardRef,
  format = "square",
  theme = "cyber_neon",
  options = {},
}) {
  const {
    mascot = "byte",
    animation = "celebrate",
    frameIndex = 0,
    size = 200,
  } = mascotConfig;

  const {
    badgeText,
    speechBubbleText,
    author,
    backgroundPattern = "mesh",
  } = options;

  const t = CARD_THEMES[theme] || CARD_THEMES.cyber_neon;
  const formatConfig = CARD_FORMATS[format] || CARD_FORMATS.square;
  const isStory = format === "story";
  const isPortrait = format === "portrait";
  const isLandscape = format === "landscape";

  const headerBadge = badgeText || (isStory ? "INSTAGRAM STORY SHOWCASE" : isLandscape ? "MASCOT SHOWCASE // RELEASE" : "DEVDROP MASCOT SHOWCASE");
  const speechText = speechBubbleText || (fields.bullets[0] || "Just shipped our latest release! Every commit checks out.");

  return (
    <div
      ref={cardRef}
      style={{
        width: formatConfig.width,
        height: formatConfig.height,
        boxSizing: "border-box",
        padding: isStory ? "80px 56px" : isLandscape ? "36px 48px" : isPortrait ? "68px 52px" : 64,
        background: t.bgGradient,
        color: t.textColor,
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
          inset: isStory ? "32px 24px" : isLandscape ? "18px 24px" : 24,
          border: `4px dashed ${t.primary}`,
          borderRadius: isStory ? 28 : isLandscape ? 16 : 24,
          pointerEvents: "none",
        }}
      />

      {/* Header Banner */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          padding: isStory ? "12px 32px" : isLandscape ? "6px 20px" : "10px 28px",
          background: `${t.secondary}20`,
          border: `2px solid ${t.secondary}`,
          borderRadius: 999,
          zIndex: 2,
        }}
      >
        <span style={{ fontFamily: fonts.pixel, fontSize: isLandscape ? 12 : 16, color: t.secondary }}>★</span>
        <span style={{ fontFamily: fonts.pixel, fontSize: isStory ? 16 : isLandscape ? 12 : 14, color: t.secondary, letterSpacing: 2 }}>
          {headerBadge}
        </span>
        <span style={{ fontFamily: fonts.pixel, fontSize: isLandscape ? 12 : 16, color: t.secondary }}>★</span>
      </div>

      {/* Centerpiece: Large Animated Mascot */}
      <div
        style={{
          marginTop: isStory ? 60 : isLandscape ? 16 : 32,
          display: "flex",
          flexDirection: isLandscape ? "row" : "column",
          alignItems: "center",
          gap: isLandscape ? 24 : 0,
          zIndex: 3,
        }}
      >
        <div style={{ filter: "drop-shadow(0 16px 36px rgba(0,0,0,0.7))" }}>
          <PixelCanvasRenderer
            mascot={mascot}
            animation={animation}
            frameIndex={frameIndex}
            size={isLandscape ? size * 0.65 : isStory ? size * 1.25 : size}
            renderMode="svg"
          />
        </div>

        {/* Arcade Speech Bubble */}
        <div
          style={{
            marginTop: isLandscape ? 0 : isStory ? 28 : 20,
            padding: isStory ? "18px 36px" : isLandscape ? "10px 20px" : "14px 28px",
            background: "#FFFFFF",
            color: "#120D22",
            borderRadius: 16,
            maxWidth: isStory ? 760 : isLandscape ? 560 : 680,
            boxShadow: `0 8px 24px rgba(0,0,0,0.4)`,
            position: "relative",
          }}
        >
          <div
            style={{
              fontSize: isStory ? 30 : isLandscape ? 20 : 26,
              fontWeight: 700,
              lineHeight: 1.3,
            }}
          >
            "{speechText}"
          </div>
        </div>
      </div>

      {/* Project Title & Subtitle */}
      <div style={{ marginTop: isStory ? 48 : isLandscape ? 16 : 24, zIndex: 2, width: "100%" }}>
        <div
          style={{
            fontSize: isStory ? 80 : isLandscape ? 48 : 72,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            color: t.textColor,
          }}
        >
          {fields.title}
        </div>
        <div style={{ marginTop: 8, fontSize: isStory ? 32 : isLandscape ? 20 : 28, color: t.accent, fontWeight: 600 }}>
          {fields.subtitle}
        </div>
      </div>

      <div style={{ flex: 1 }} />

      {/* Metrics Row */}
      {metrics.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: 16,
            width: "100%",
            marginBottom: isStory ? 36 : isLandscape ? 12 : 24,
            zIndex: 2,
            ...(isStory ? { flexDirection: "column" } : {}),
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.name || m.label}
              style={{
                flex: 1,
                padding: isStory ? "20px 28px" : isLandscape ? "8px 14px" : "16px 20px",
                background: "rgba(255, 255, 255, 0.06)",
                border: `2px solid ${t.primary}`,
                borderRadius: 14,
                display: isStory ? "flex" : "block",
                alignItems: isStory ? "center" : undefined,
                justifyContent: isStory ? "space-between" : undefined,
              }}
            >
              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: isStory ? 44 : isLandscape ? 30 : 46,
                  fontWeight: 700,
                  color: t.accent,
                  lineHeight: 1,
                }}
              >
                {m.value}
              </div>
              <div style={{ fontSize: isStory ? 22 : isLandscape ? 14 : 18, color: t.textMuted, marginTop: isStory ? 0 : 4 }}>
                {m.label || METRIC_LABELS[m.name] || m.name}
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
              fontSize: isLandscape ? 16 : 20,
              padding: isLandscape ? "4px 14px" : "6px 18px",
              borderRadius: 999,
              background: "rgba(255,255,255,0.08)",
              color: t.highlight,
            }}
          >
            #{tag}
          </span>
        ))}

        {author?.enabled && author.handle && (
          <span style={{ fontFamily: fonts.mono, fontSize: isLandscape ? 16 : 18, color: t.textMuted, marginLeft: 12 }}>
            by {author.handle.startsWith("@") ? author.handle : `@${author.handle}`}
          </span>
        )}
      </div>
    </div>
  );
}
