import { fonts } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";
import { CARD_FORMATS } from "./formats";
import { CARD_THEMES } from "./themes";

const METRIC_LABELS = {
  commits: "Commits Logged",
  prs: "PRs Merged",
  additions: "Lines Added",
  deletions: "Lines Pruned",
  active_days: "Day Streak",
  files_changed: "Files Shipped",
};

export function AchievementCard({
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
    size = 140,
    placement = "bottom-right",
  } = mascotConfig;

  const {
    badgeText,
    author,
    backgroundPattern = "mesh",
    verifiedStamp = true,
  } = options;

  const t = CARD_THEMES[theme] || CARD_THEMES.cyber_neon;
  const formatConfig = CARD_FORMATS[format] || CARD_FORMATS.square;
  const isStory = format === "story";
  const isPortrait = format === "portrait";
  const isLandscape = format === "landscape";

  const headerBadge = badgeText || (isStory ? "INSTAGRAM STORY // PRO SHIPPER" : isLandscape ? "PRO SHIPPER // RELEASE" : "ACHIEVEMENT UNLOCKED // PRO SHIPPER");

  return (
    <div
      ref={cardRef}
      style={{
        width: formatConfig.width,
        height: formatConfig.height,
        boxSizing: "border-box",
        padding: isStory ? "84px 64px" : isLandscape ? "44px 56px" : isPortrait ? "68px 56px" : 64,
        background: t.bgGradient,
        color: t.textColor,
        fontFamily: fonts.ui,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background Pattern Layer */}
      {backgroundPattern === "grid" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.14,
            backgroundImage: `linear-gradient(${t.primary} 1px, transparent 1px), linear-gradient(90deg, ${t.primary} 1px, transparent 1px)`,
            backgroundSize: "32px 32px",
            pointerEvents: "none",
          }}
        />
      )}
      {backgroundPattern === "dots" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.16,
            backgroundImage: `radial-gradient(${t.accent} 1.5px, transparent 1.5px)`,
            backgroundSize: "24px 24px",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Outer Cyber Frame */}
      <div
        style={{
          position: "absolute",
          inset: isStory ? "32px 24px" : isLandscape ? "20px 24px" : 20,
          border: `3px solid ${t.border}`,
          borderRadius: isStory ? 24 : 16,
          boxShadow: `inset 0 0 40px ${t.primary}22`,
          pointerEvents: "none",
        }}
      />

      {/* Achievement Header Banner */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 2 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            padding: isLandscape ? "6px 18px" : "10px 24px",
            background: `${t.accent}20`,
            border: `2px solid ${t.accent}`,
            borderRadius: 999,
          }}
        >
          <span style={{ fontFamily: fonts.pixel, fontSize: isLandscape ? 14 : 18, color: t.accent }}>★</span>
          <span style={{ fontFamily: fonts.pixel, fontSize: isLandscape ? 13 : 16, color: t.accent, letterSpacing: 2 }}>
            {headerBadge}
          </span>
        </div>

        {author?.enabled && author.handle ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {author.avatarUrl ? (
              <img
                src={author.avatarUrl}
                alt={author.handle}
                style={{ width: 36, height: 36, borderRadius: "50%", border: `2px solid ${t.primary}` }}
              />
            ) : (
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: t.primary,
                  color: "#000",
                  fontFamily: fonts.mono,
                  fontWeight: 700,
                  fontSize: 16,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {author.name ? author.name[0].toUpperCase() : "@"}
              </div>
            )}
            <div style={{ fontFamily: fonts.mono, fontSize: 18, color: t.textMuted }}>
              {author.handle.startsWith("@") ? author.handle : `@${author.handle}`}
            </div>
          </div>
        ) : (
          <div style={{ fontFamily: fonts.mono, fontSize: isLandscape ? 16 : 20, color: t.textMuted }}>
            LEVEL 99 · DEVDROP
          </div>
        )}
      </div>

      {/* Title & Subtitle */}
      <div style={{ marginTop: isStory ? 64 : isLandscape ? 20 : 36, zIndex: 2 }}>
        <div
          style={{
            fontSize: isStory ? 84 : isLandscape ? 56 : 72,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            background: `linear-gradient(135deg, ${t.textColor}, ${t.accent})`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          {fields.title}
        </div>
        <div style={{ marginTop: 10, fontSize: isStory ? 34 : isLandscape ? 24 : 30, color: t.secondary, fontWeight: 600 }}>
          {fields.subtitle}
        </div>
      </div>

      {/* Highlight Bullet Points */}
      <div style={{ marginTop: isStory ? 48 : isLandscape ? 20 : 30, display: "grid", gap: isStory ? 24 : isLandscape ? 12 : 16, zIndex: 2 }}>
        {fields.bullets.filter(Boolean).slice(0, isLandscape ? 2 : 3).map((bullet, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: isStory ? "18px 26px" : isLandscape ? "10px 18px" : "14px 22px",
              background: "rgba(255, 255, 255, 0.04)",
              borderRadius: 14,
              border: "1px solid rgba(255, 255, 255, 0.08)",
              fontSize: isStory ? 32 : isLandscape ? 22 : 28,
              lineHeight: 1.3,
            }}
          >
            <span
              style={{
                width: 26,
                height: 26,
                borderRadius: "50%",
                background: t.accent,
                color: "#000",
                display: "grid",
                placeItems: "center",
                fontFamily: fonts.mono,
                fontSize: 15,
                fontWeight: 700,
                flex: "none",
              }}
            >
              ✓
            </span>
            <span>{bullet}</span>
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      {/* Big Metric Showcase Grid */}
      {metrics.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: 16,
            marginBottom: isStory ? 44 : isLandscape ? 18 : 28,
            zIndex: 2,
            ...(isStory ? { flexDirection: "column" } : {}),
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.name || m.label}
              style={{
                flex: 1,
                padding: isStory ? "20px 28px" : isLandscape ? "14px 18px" : "18px 22px",
                background: `linear-gradient(180deg, ${t.primary}25, ${t.cardBg})`,
                border: `2px solid ${t.primary}`,
                borderRadius: 16,
                boxShadow: `0 8px 30px rgba(0,0,0,0.3)`,
                display: isStory ? "flex" : "block",
                alignItems: isStory ? "center" : undefined,
                justifyContent: isStory ? "space-between" : undefined,
              }}
            >
              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: isStory ? 48 : isLandscape ? 38 : 48,
                  fontWeight: 700,
                  color: t.accent,
                  lineHeight: 1,
                }}
              >
                {m.value}
              </div>
              <div
                style={{
                  fontSize: isStory ? 24 : isLandscape ? 16 : 18,
                  color: t.textMuted,
                  marginTop: isStory ? 0 : 6,
                  fontWeight: 500,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                }}
              >
                {m.label || METRIC_LABELS[m.name] || m.name}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer Tags & Verification Stamp */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", zIndex: 2 }}>
        {fields.tags.map((tag) => (
          <span
            key={tag}
            style={{
              fontFamily: fonts.mono,
              fontSize: isLandscape ? 18 : 22,
              fontWeight: 600,
              padding: isLandscape ? "4px 14px" : "8px 20px",
              borderRadius: 999,
              background: `${t.highlight}20`,
              color: t.highlight,
              border: `1px solid ${t.highlight}40`,
            }}
          >
            #{tag}
          </span>
        ))}
        <span style={{ flex: 1 }} />
        {verifiedStamp && allVerified && (
          <span
            style={{
              fontFamily: fonts.mono,
              fontSize: isLandscape ? 16 : 20,
              color: t.accent,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            ● ALL CLAIMS VERIFIED ON GIT
          </span>
        )}
      </div>

      {/* Configurable Mascot Overlay */}
      <div
        style={{
          position: "absolute",
          ...(placement === "top-right"
            ? { top: isStory ? 100 : isLandscape ? 40 : 72, right: isStory ? 72 : isLandscape ? 60 : 72 }
            : placement === "bottom-left"
            ? { bottom: isStory ? 140 : isLandscape ? 80 : 100, left: 60 }
            : placement === "center"
            ? { top: "50%", right: isLandscape ? 60 : 80, transform: "translateY(-50%)" }
            : { bottom: isStory ? 140 : isLandscape ? 80 : 100, right: 60 }),
          zIndex: 4,
          filter: "drop-shadow(0 12px 28px rgba(0,0,0,0.6))",
        }}
      >
        <PixelCanvasRenderer
          mascot={mascot}
          animation={animation}
          frameIndex={frameIndex}
          size={isLandscape ? size * 0.85 : isStory && placement === "bottom-right" ? size * 1.15 : size}
          renderMode="svg"
        />
      </div>
    </div>
  );
}
