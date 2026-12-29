import { fonts } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";
import { CARD_FORMATS } from "./formats";
import { CARD_THEMES } from "./themes";

const METRIC_LABELS = {
  commits: "Commits",
  prs: "PRs Merged",
  additions: "Lines Added",
  deletions: "Lines Removed",
  active_days: "Active Days",
  files_changed: "Files Changed",
};

export function TechBentoCard({
  fields,
  metrics = [],
  allVerified,
  mascotConfig = {},
  cardRef,
  format = "square",
  theme = "emerald_matrix",
  options = {},
}) {
  const {
    mascot = "stack",
    animation = "celebrate",
    frameIndex = 0,
    size = 140,
  } = mascotConfig;

  const {
    badgeText,
    speechBubbleText,
    author,
    verifiedStamp = true,
  } = options;

  const t = CARD_THEMES[theme] || CARD_THEMES.emerald_matrix;
  const formatConfig = CARD_FORMATS[format] || CARD_FORMATS.square;
  const isStory = format === "story";
  const isPortrait = format === "portrait";
  const isLandscape = format === "landscape";

  const headerBadge = badgeText || (isStory ? "▼ INSTAGRAM STORY BENTO" : isLandscape ? "▼ BENTO RELEASE" : "▼ BENTO DEVDROP");
  const speechText = speechBubbleText || "Verified & Shipped!";

  return (
    <div
      ref={cardRef}
      style={{
        width: formatConfig.width,
        height: formatConfig.height,
        boxSizing: "border-box",
        padding: isStory ? "72px 56px" : isLandscape ? "32px 48px" : isPortrait ? "60px 48px" : 56,
        background: t.bg,
        color: t.textColor,
        fontFamily: fonts.ui,
        display: "flex",
        flexDirection: "column",
        gap: isStory ? 24 : isLandscape ? 14 : 20,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Top Bento Section */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isStory ? "1fr" : isLandscape ? "1.6fr 1fr" : "1.4fr 1fr",
          gap: isLandscape ? 14 : 20,
          flex: isStory ? "none" : isLandscape ? "1" : "1.2",
        }}
      >
        {/* Bento Tile 1: Title & Hero Info */}
        <div
          style={{
            background: `linear-gradient(135deg, ${t.primary}22, ${t.cardBg})`,
            border: `2px solid ${t.primary}`,
            borderRadius: 20,
            padding: isStory ? 44 : isLandscape ? 24 : 36,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 8px 30px rgba(0,0,0,0.3)",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: isLandscape ? 8 : 16 }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "6px 14px",
                  borderRadius: 999,
                  background: `${t.primary}20`,
                  fontFamily: fonts.pixel,
                  fontSize: isLandscape ? 10 : 12,
                  color: t.primary,
                }}
              >
                {headerBadge}
              </div>

              {author?.enabled && author.handle && (
                <div style={{ fontFamily: fonts.mono, fontSize: isLandscape ? 14 : 16, color: t.textMuted }}>
                  {author.handle.startsWith("@") ? author.handle : `@${author.handle}`}
                </div>
              )}
            </div>

            <div
              style={{
                fontSize: isStory ? 68 : isLandscape ? 44 : 58,
                fontWeight: 800,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
                color: t.textColor,
              }}
            >
              {fields.title}
            </div>
            <div style={{ marginTop: 6, fontSize: isStory ? 28 : isLandscape ? 20 : 24, color: t.secondary, fontWeight: 600 }}>
              {fields.subtitle}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: isLandscape ? 12 : 20 }}>
            {fields.tags.map((tag) => (
              <span
                key={tag}
                style={{
                  fontFamily: fonts.mono,
                  fontSize: isLandscape ? 15 : 18,
                  padding: isLandscape ? "4px 10px" : "6px 14px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.06)",
                  color: t.highlight,
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Bento Tile 2: Live Animated Mascot Box */}
        <div
          style={{
            background: `linear-gradient(135deg, ${t.accent}15, ${t.cardBg})`,
            border: `2px solid ${t.accent}`,
            borderRadius: 20,
            padding: isStory ? 36 : isLandscape ? 16 : 30,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            boxShadow: "0 8px 30px rgba(0,0,0,0.3)",
          }}
        >
          {/* Speech dialogue chip */}
          <div
            style={{
              padding: isLandscape ? "4px 12px" : "8px 18px",
              background: "rgba(0,0,0,0.4)",
              border: `1px solid ${t.accent}`,
              borderRadius: 10,
              fontSize: isLandscape ? 13 : 16,
              fontWeight: 600,
              color: t.accent,
              marginBottom: isLandscape ? 8 : 16,
              textAlign: "center",
              maxWidth: 240,
            }}
          >
            {speechText}
          </div>

          <PixelCanvasRenderer
            mascot={mascot}
            animation={animation}
            frameIndex={frameIndex}
            size={isLandscape ? size * 0.75 : isStory ? size * 1.15 : size}
            renderMode="svg"
          />

          <div
            style={{
              marginTop: 10,
              fontFamily: fonts.pixel,
              fontSize: 10,
              color: t.textMuted,
            }}
          >
            {mascot.toUpperCase()} · READY
          </div>
        </div>
      </div>

      {/* Middle Bento Row: Metrics Trio */}
      {metrics.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isStory ? "1fr" : "repeat(3, 1fr)",
            gap: isStory ? 16 : isLandscape ? 12 : 20,
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.name || m.label}
              style={{
                background: "rgba(255, 255, 255, 0.04)",
                border: `1px solid rgba(255, 255, 255, 0.1)`,
                borderRadius: 16,
                padding: isStory ? "20px 28px" : isLandscape ? "10px 14px" : "18px 22px",
                display: "flex",
                flexDirection: isStory ? "row" : "column",
                alignItems: isStory ? "center" : undefined,
                justifyContent: isStory ? "space-between" : "center",
              }}
            >
              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: isStory ? 44 : isLandscape ? 32 : 44,
                  fontWeight: 700,
                  color: t.accent,
                  lineHeight: 1,
                }}
              >
                {m.value}
              </div>
              <div style={{ fontSize: isStory ? 22 : isLandscape ? 14 : 17, color: t.textMuted, marginTop: isStory ? 0 : 4, fontWeight: 500 }}>
                {m.label || METRIC_LABELS[m.name] || m.name}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Bento Row: Highlights & Verification */}
      <div
        style={{
          background: "rgba(255, 255, 255, 0.04)",
          border: `1px solid ${t.border}`,
          borderRadius: 20,
          padding: isStory ? 40 : isLandscape ? 18 : 32,
          flex: isStory ? "none" : "1",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "grid", gap: isStory ? 20 : isLandscape ? 8 : 14 }}>
          {fields.bullets.filter(Boolean).slice(0, isLandscape ? 2 : 3).map((bullet, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                fontSize: isStory ? 28 : isLandscape ? 18 : 26,
                lineHeight: 1.3,
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  background: t.secondary,
                  flex: "none",
                }}
              />
              <span style={{ color: t.textColor }}>{bullet}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: isLandscape ? 8 : 16,
            borderTop: `1px solid ${t.border}`,
            marginTop: isLandscape ? 8 : 16,
          }}
        >
          <span style={{ fontFamily: fonts.mono, fontSize: isLandscape ? 14 : 18, color: t.textMuted }}>
            devdrop.app · tech-bento
          </span>
          {verifiedStamp && allVerified && (
            <span
              style={{
                fontFamily: fonts.mono,
                fontSize: isLandscape ? 14 : 18,
                color: t.accent,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              ✓ Claims 100% matched to PRs & commits
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
