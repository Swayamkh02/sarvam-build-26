import { fonts } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";
import { CARD_FORMATS } from "./formats";
import { CARD_THEMES } from "./themes";

const METRIC_LABELS = {
  commits: "commits",
  prs: "pull requests",
  additions: "insertions(+)",
  deletions: "deletions(-)",
  active_days: "days active",
  files_changed: "files changed",
};

export function BuildSpotlightCard({
  fields,
  metrics = [],
  allVerified,
  mascotConfig = {},
  cardRef,
  format = "square",
  theme = "midnight_nebula",
  options = {},
}) {
  const {
    mascot = "patch",
    animation = "thinking",
    frameIndex = 0,
    size = 140,
    placement = "bottom-right",
  } = mascotConfig;

  const {
    badgeText,
    author,
    backgroundPattern = "grid",
    verifiedStamp = true,
  } = options;

  const t = CARD_THEMES[theme] || CARD_THEMES.midnight_nebula;
  const formatConfig = CARD_FORMATS[format] || CARD_FORMATS.square;
  const isStory = format === "story";
  const isPortrait = format === "portrait";
  const isLandscape = format === "landscape";

  const headerBadge = badgeText || (isStory ? "STORY SPOTLIGHT" : isLandscape ? "SPOTLIGHT // RELEASE" : "BUILD SPOTLIGHT");

  return (
    <div
      ref={cardRef}
      style={{
        width: formatConfig.width,
        height: formatConfig.height,
        boxSizing: "border-box",
        padding: isStory ? "72px 56px" : isLandscape ? "36px 48px" : isPortrait ? "60px 48px" : 56,
        background: t.bg,
        color: t.textColor,
        fontFamily: fonts.mono,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background Code Grid Accent */}
      {backgroundPattern !== "none" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.12,
            backgroundImage: `linear-gradient(${t.primary} 1px, transparent 1px), linear-gradient(90deg, ${t.primary} 1px, transparent 1px)`,
            backgroundSize: "32px 32px",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Terminal Window Chrome Top Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: isStory ? "20px 28px" : isLandscape ? "10px 18px" : "16px 24px",
          background: "rgba(255, 255, 255, 0.05)",
          borderRadius: "14px 14px 0 0",
          border: `1px solid ${t.border}`,
          borderBottom: "none",
          zIndex: 2,
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#FF5F56" }} />
          <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#FFBD2E" }} />
          <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#27C93F" }} />
        </div>
        <div style={{ marginLeft: 16, fontSize: isStory ? 20 : isLandscape ? 15 : 18, color: t.textMuted }}>
          spotlight ~ {fields.title.toLowerCase().replace(/\s+/g, "-")} — {isStory ? "story" : "main"} (git)
        </div>
        <div style={{ flex: 1 }} />

        {author?.enabled && author.handle && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginRight: 12 }}>
            <span style={{ fontSize: 14, color: t.primary }}>{author.handle.startsWith("@") ? author.handle : `@${author.handle}`}</span>
          </div>
        )}

        <div
          style={{
            fontFamily: fonts.pixel,
            fontSize: isStory ? 14 : isLandscape ? 10 : 12,
            color: t.accent,
            padding: "4px 12px",
            background: `${t.accent}20`,
            borderRadius: 6,
          }}
        >
          {headerBadge}
        </div>
      </div>

      {/* Terminal Body */}
      <div
        style={{
          flex: 1,
          padding: isStory ? 52 : isLandscape ? 28 : 44,
          background: t.cardBg,
          borderRadius: "0 0 14px 14px",
          border: `1px solid ${t.border}`,
          backdropFilter: "blur(12px)",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          zIndex: 2,
        }}
      >
        {/* Repo Header */}
        <div>
          <div style={{ color: t.primary, fontSize: isStory ? 28 : isLandscape ? 18 : 24, fontWeight: 600 }}>$ git log --spotlight</div>
          <div
            style={{
              fontFamily: fonts.ui,
              fontSize: isStory ? 76 : isLandscape ? 50 : 68,
              fontWeight: 800,
              lineHeight: 1.1,
              marginTop: 8,
              letterSpacing: "-0.02em",
              color: t.textColor,
            }}
          >
            {fields.title}
          </div>
          <div style={{ fontSize: isStory ? 32 : isLandscape ? 20 : 28, color: t.secondary, marginTop: 6 }}>
            // {fields.subtitle}
          </div>
        </div>

        {/* Commit / Diff Highlights Box */}
        <div
          style={{
            marginTop: isStory ? 44 : isLandscape ? 18 : 32,
            display: "grid",
            gap: isStory ? 22 : isLandscape ? 10 : 16,
            background: "rgba(0, 0, 0, 0.35)",
            padding: isStory ? "28px 32px" : isLandscape ? "14px 20px" : "24px 28px",
            borderRadius: 14,
            border: "1px solid rgba(255, 255, 255, 0.06)",
          }}
        >
          {fields.bullets.filter(Boolean).slice(0, isLandscape ? 2 : 3).map((bullet, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 16,
                fontSize: isStory ? 30 : isLandscape ? 20 : 26,
                lineHeight: 1.35,
              }}
            >
              <span style={{ color: t.accent, flex: "none" }}>{`0${i + 1} >`}</span>
              <span style={{ color: t.textColor }}>{bullet}</span>
            </div>
          ))}
        </div>

        <div style={{ flex: 1 }} />

        {/* Metrics Row */}
        {metrics.length > 0 && (
          <div
            style={{
              display: "flex",
              gap: 16,
              marginBottom: isStory ? 36 : isLandscape ? 14 : 28,
              ...(isStory ? { flexDirection: "column" } : {}),
            }}
          >
            {metrics.map((m) => (
              <div
                key={m.name || m.label}
                style={{
                  flex: 1,
                  padding: isStory ? "18px 24px" : isLandscape ? "10px 14px" : "16px 20px",
                  background: `${t.primary}15`,
                  border: `1px solid ${t.primary}`,
                  borderRadius: 10,
                  display: isStory ? "flex" : "block",
                  alignItems: isStory ? "center" : undefined,
                  justifyContent: isStory ? "space-between" : undefined,
                }}
              >
                <div style={{ fontSize: isStory ? 42 : isLandscape ? 32 : 44, fontWeight: 700, color: t.primary }}>{m.value}</div>
                <div style={{ fontSize: isStory ? 20 : isLandscape ? 14 : 18, color: t.textMuted, marginTop: isStory ? 0 : 4 }}>
                  {m.label || METRIC_LABELS[m.name] || m.name}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Status Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            paddingTop: isLandscape ? 10 : 16,
            borderTop: `1px solid ${t.border}`,
          }}
        >
          {fields.tags.map((tag) => (
            <span
              key={tag}
              style={{
                fontSize: isLandscape ? 16 : 20,
                padding: isLandscape ? "4px 12px" : "6px 16px",
                borderRadius: 6,
                background: "rgba(255, 255, 255, 0.08)",
                color: t.accent,
              }}
            >
              #{tag}
            </span>
          ))}
          <span style={{ flex: 1 }} />
          {verifiedStamp && allVerified && (
            <span style={{ fontSize: isStory ? 20 : isLandscape ? 15 : 18, color: t.accent }}>
              [PASS] git verify-tree: 100% matched
            </span>
          )}
        </div>
      </div>

      {/* Mascot Placement */}
      <div
        style={{
          position: "absolute",
          ...(placement === "top-right"
            ? { top: isStory ? 100 : isLandscape ? 40 : 90, right: 90 }
            : placement === "bottom-left"
            ? { bottom: isStory ? 140 : isLandscape ? 80 : 120, left: 80 }
            : placement === "center"
            ? { top: "50%", right: isLandscape ? 60 : 90, transform: "translateY(-50%)" }
            : { bottom: isStory ? 140 : isLandscape ? 70 : 110, right: isLandscape ? 60 : 80 }),
          zIndex: 4,
          filter: "drop-shadow(0 8px 24px rgba(0,0,0,0.5))",
        }}
      >
        <PixelCanvasRenderer
          mascot={mascot}
          animation={animation}
          frameIndex={frameIndex}
          size={isLandscape ? size * 0.85 : isStory && placement === "bottom-right" ? size * 1.1 : size}
          renderMode="svg"
        />
      </div>
    </div>
  );
}
