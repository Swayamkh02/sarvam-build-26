import { fonts } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";
import { CARD_FORMATS } from "./formats";
import { CARD_THEMES } from "./themes";

const METRIC_LABELS = {
  commits: "commits logged",
  prs: "PRs closed",
  additions: "lines coded",
  deletions: "lines removed",
  active_days: "days of build",
  files_changed: "files changed",
};

export function DevDiaryCard({
  fields,
  metrics = [],
  allVerified,
  mascotConfig = {},
  cardRef,
  format = "square",
  theme = "sakura_vapor",
  options = {},
}) {
  const {
    mascot = "byte",
    animation = "idle",
    frameIndex = 0,
    size = 130,
    placement = "bottom-right",
  } = mascotConfig;

  const {
    badgeText,
    author,
    backgroundPattern = "mesh",
    verifiedStamp = true,
  } = options;

  const t = CARD_THEMES[theme] || CARD_THEMES.sakura_vapor;
  const formatConfig = CARD_FORMATS[format] || CARD_FORMATS.square;
  const isStory = format === "story";
  const isPortrait = format === "portrait";
  const isLandscape = format === "landscape";

  const headerBadge = badgeText || (isStory ? "INSTAGRAM STORY" : isLandscape ? "DEV DIARY // ISSUE #026" : "DEC 2026 EDITION");

  return (
    <div
      ref={cardRef}
      style={{
        width: formatConfig.width,
        height: formatConfig.height,
        boxSizing: "border-box",
        padding: isStory ? "84px 64px" : isLandscape ? "36px 48px" : isPortrait ? "72px 56px" : 68,
        background: t.bgGradient,
        color: t.textColor,
        fontFamily: fonts.ui,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Decorative Editorial Border */}
      <div
        style={{
          position: "absolute",
          top: isStory ? 36 : isLandscape ? 20 : 32,
          left: isStory ? 28 : isLandscape ? 24 : 32,
          right: isStory ? 28 : isLandscape ? 24 : 32,
          bottom: isStory ? 36 : isLandscape ? 20 : 32,
          border: `1px solid ${t.border}`,
          borderRadius: isStory ? 20 : 8,
          pointerEvents: "none",
        }}
      />

      {/* Header Stamp Line */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: `2px solid ${t.secondary}`,
          paddingBottom: isLandscape ? 12 : 20,
          zIndex: 2,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontFamily: fonts.pixel, fontSize: isLandscape ? 14 : 18, color: t.secondary }}>✦ DEV DIARY</span>
          <span style={{ color: t.textMuted, fontSize: isLandscape ? 16 : 22 }}>|</span>
          <span style={{ fontFamily: fonts.mono, fontSize: isLandscape ? 14 : 18, color: t.textMuted }}>ISSUE #026</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {author?.enabled && author.handle && (
            <span style={{ fontFamily: fonts.mono, fontSize: isLandscape ? 14 : 16, color: t.primary }}>
              {author.handle.startsWith("@") ? author.handle : `@${author.handle}`}
            </span>
          )}
          <div
            style={{
              fontFamily: fonts.mono,
              fontSize: isLandscape ? 14 : 18,
              padding: isLandscape ? "2px 12px" : "4px 16px",
              background: `${t.secondary}20`,
              color: t.secondary,
              borderRadius: 999,
            }}
          >
            {headerBadge}
          </div>
        </div>
      </div>

      {/* Title & Story Tagline */}
      <div style={{ marginTop: isStory ? 60 : isLandscape ? 18 : 36, zIndex: 2 }}>
        <div
          style={{
            fontSize: isStory ? 84 : isLandscape ? 52 : 74,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            color: t.textColor,
          }}
        >
          {fields.title}
        </div>
        <div style={{ marginTop: 10, fontSize: isStory ? 34 : isLandscape ? 22 : 30, color: t.accent, fontWeight: 500, fontStyle: "italic" }}>
          "{fields.subtitle}"
        </div>
      </div>

      {/* Narrative Quotation / Voice Context Box */}
      <div
        style={{
          marginTop: isStory ? 44 : isLandscape ? 14 : 28,
          padding: isStory ? "28px 36px" : isLandscape ? "14px 20px" : "22px 28px",
          background: "rgba(255, 255, 255, 0.04)",
          borderLeft: `4px solid ${t.secondary}`,
          borderRadius: "0 12px 12px 0",
          zIndex: 2,
        }}
      >
        <div style={{ fontSize: isStory ? 32 : isLandscape ? 20 : 28, lineHeight: 1.35, color: t.textColor, fontStyle: "normal" }}>
          {fields.bullets[0] || "Shipped new architectural enhancements with verified commit trails."}
        </div>
      </div>

      {/* Numbered Highlights List */}
      <div style={{ marginTop: isStory ? 40 : isLandscape ? 12 : 24, display: "grid", gap: isStory ? 20 : isLandscape ? 8 : 14, zIndex: 2 }}>
        {fields.bullets.slice(1).filter(Boolean).slice(0, isLandscape ? 1 : 2).map((bullet, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 16,
              fontSize: isStory ? 30 : isLandscape ? 20 : 26,
              lineHeight: 1.3,
            }}
          >
            <span
              style={{
                fontFamily: fonts.mono,
                fontSize: 20,
                color: t.secondary,
                fontWeight: 700,
                flex: "none",
                marginTop: 2,
              }}
            >
              [0{i + 2}]
            </span>
            <span style={{ color: t.textMuted }}>{bullet}</span>
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      {/* Stats Ribbon */}
      {metrics.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: 20,
            padding: isStory ? "20px 28px" : isLandscape ? "10px 18px" : "18px 24px",
            background: "rgba(0,0,0,0.3)",
            borderRadius: 14,
            border: `1px solid ${t.border}`,
            marginBottom: isStory ? 40 : isLandscape ? 14 : 28,
            zIndex: 2,
            ...(isStory ? { flexDirection: "column" } : {}),
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.name || m.label}
              style={{
                flex: 1,
                display: isStory ? "flex" : "block",
                alignItems: isStory ? "center" : undefined,
                justifyContent: isStory ? "space-between" : undefined,
              }}
            >
              <span style={{ fontFamily: fonts.mono, fontSize: isStory ? 44 : isLandscape ? 30 : 42, fontWeight: 700, color: t.secondary }}>
                {m.value}
              </span>
              <span style={{ fontSize: isStory ? 22 : isLandscape ? 15 : 18, color: t.textMuted, marginLeft: isStory ? 0 : 10 }}>
                {m.label || METRIC_LABELS[m.name] || m.name}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Footer Tags & Claim note */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", zIndex: 2 }}>
        {fields.tags.map((tag) => (
          <span
            key={tag}
            style={{
              fontFamily: fonts.mono,
              fontSize: isLandscape ? 16 : 20,
              padding: isLandscape ? "4px 12px" : "6px 18px",
              borderRadius: 6,
              background: `${t.secondary}20`,
              color: t.secondary,
            }}
          >
            #{tag}
          </span>
        ))}
        <span style={{ flex: 1 }} />
        {verifiedStamp && allVerified && (
          <span style={{ fontSize: isLandscape ? 15 : 18, color: t.textMuted }}>
            Signed & verified against repository logs
          </span>
        )}
      </div>

      {/* Mascot in Stamp / Polaroid Frame */}
      <div
        style={{
          position: "absolute",
          ...(placement === "top-right"
            ? { top: isStory ? 100 : isLandscape ? 36 : 80, right: isStory ? 60 : isLandscape ? 50 : 70 }
            : placement === "bottom-left"
            ? { bottom: isStory ? 140 : isLandscape ? 70 : 120, left: 70 }
            : placement === "center"
            ? { top: "50%", right: isLandscape ? 50 : 70, transform: "translateY(-50%)" }
            : { bottom: isStory ? 140 : isLandscape ? 70 : 100, right: isLandscape ? 50 : 60 }),
          padding: 10,
          background: "rgba(255, 255, 255, 0.08)",
          border: `2px solid ${t.secondary}`,
          borderRadius: 14,
          boxShadow: `0 12px 32px rgba(0,0,0,0.5)`,
          zIndex: 4,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <PixelCanvasRenderer
          mascot={mascot}
          animation={animation}
          frameIndex={frameIndex}
          size={isLandscape ? size * 0.75 : isStory && placement === "bottom-right" ? size * 1.1 : size}
          renderMode="svg"
        />
        <div style={{ fontFamily: fonts.pixel, fontSize: 8, color: t.secondary, marginTop: 6 }}>
          VERIFIED
        </div>
      </div>
    </div>
  );
}
