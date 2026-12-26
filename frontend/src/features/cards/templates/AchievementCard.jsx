import { fonts, palette } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";
import { CARD_FORMATS } from "./formats";

export const CARD_SIZE = 1080;

const METRIC_LABELS = {
  commits: "Commits Logged",
  prs: "PRs Merged",
  additions: "Lines Added",
  deletions: "Lines Pruned",
  active_days: "Day Streak",
  files_changed: "Files Shipped",
};

export function AchievementCard({ fields, metrics = [], allVerified, mascotConfig = {}, cardRef, format = "square" }) {
  const {
    mascot = "byte",
    animation = "celebrate",
    frameIndex = 0,
    size = 140,
    placement = "bottom-right",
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
        padding: isStory ? "84px 64px" : isPortrait ? "68px 56px" : 64,
        background: `radial-gradient(${isStory ? "1100px 900px" : "900px 600px"} at 100% 0%, rgba(199,243,107,0.22), transparent 60%), radial-gradient(${isStory ? "1000px 800px" : "800px 500px"} at 0% 100%, rgba(152,117,255,0.35), transparent 60%), #130F20`,
        color: palette.text,
        fontFamily: fonts.ui,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Outer Cyber Grid Frame */}
      <div
        style={{
          position: "absolute",
          inset: isStory ? "32px 24px" : 20,
          border: `3px solid rgba(199, 243, 107, 0.45)`,
          borderRadius: isStory ? 24 : 16,
          boxShadow: `inset 0 0 40px rgba(152,117,255,0.15)`,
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
            padding: "10px 24px",
            background: "rgba(199, 243, 107, 0.15)",
            border: `2px solid ${palette.lime}`,
            borderRadius: 999,
          }}
        >
          <span style={{ fontFamily: fonts.pixel, fontSize: 18, color: palette.lime }}>★</span>
          <span style={{ fontFamily: fonts.pixel, fontSize: 16, color: palette.lime, letterSpacing: 2 }}>
            {isStory ? "INSTAGRAM STORY // PRO SHIPPER" : "ACHIEVEMENT UNLOCKED // PRO SHIPPER"}
          </span>
        </div>
        <div style={{ fontFamily: fonts.mono, fontSize: 20, color: palette.textMuted }}>
          LEVEL 99 · DEVDROP
        </div>
      </div>

      {/* Title & Subtitle */}
      <div style={{ marginTop: isStory ? 64 : 40, zIndex: 2 }}>
        <div
          style={{
            fontSize: isStory ? 84 : 72,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            background: `linear-gradient(135deg, #FFFFFF, ${palette.lime})`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          {fields.title}
        </div>
        <div style={{ marginTop: 14, fontSize: isStory ? 34 : 30, color: palette.pink, fontWeight: 600 }}>
          {fields.subtitle}
        </div>
      </div>

      {/* Highlight Bullet Points */}
      <div style={{ marginTop: isStory ? 48 : 32, display: "grid", gap: isStory ? 24 : 16, zIndex: 2 }}>
        {fields.bullets.filter(Boolean).map((bullet, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: isStory ? "18px 26px" : "14px 22px",
              background: "rgba(255, 255, 255, 0.04)",
              borderRadius: 14,
              border: "1px solid rgba(255, 255, 255, 0.08)",
              fontSize: isStory ? 32 : 28,
              lineHeight: 1.3,
            }}
          >
            <span
              style={{
                width: 26,
                height: 26,
                borderRadius: "50%",
                background: palette.lime,
                color: palette.ink,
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
            gap: 20,
            marginBottom: isStory ? 44 : 28,
            zIndex: 2,
            ...(isStory ? { flexDirection: "column" } : {}),
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.name}
              style={{
                flex: 1,
                padding: isStory ? "20px 28px" : "20px 24px",
                background: "linear-gradient(180deg, rgba(152,117,255,0.18), rgba(33,27,54,0.8))",
                border: `2px solid ${palette.purple}`,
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
                  fontSize: isStory ? 48 : 50,
                  fontWeight: 700,
                  color: palette.lime,
                  lineHeight: 1,
                }}
              >
                {m.value}
              </div>
              <div
                style={{
                  fontSize: isStory ? 24 : 20,
                  color: palette.textMuted,
                  marginTop: isStory ? 0 : 8,
                  fontWeight: 500,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                }}
              >
                {METRIC_LABELS[m.name] || m.name}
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
              fontSize: 22,
              fontWeight: 600,
              padding: "8px 20px",
              borderRadius: 999,
              background: "rgba(101, 199, 255, 0.15)",
              color: palette.blue,
              border: "1px solid rgba(101, 199, 255, 0.3)",
            }}
          >
            #{tag}
          </span>
        ))}
        <span style={{ flex: 1 }} />
        {allVerified && (
          <span
            style={{
              fontFamily: fonts.mono,
              fontSize: 20,
              color: palette.lime,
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
            ? { top: isStory ? 100 : 72, right: isStory ? 72 : 72 }
            : placement === "bottom-left"
            ? { bottom: isStory ? 140 : 100, left: 60 }
            : placement === "center"
            ? { top: "50%", right: 80, transform: "translateY(-50%)" }
            : { bottom: isStory ? 140 : 100, right: 60 }),
          zIndex: 4,
          filter: "drop-shadow(0 12px 28px rgba(0,0,0,0.6))",
        }}
      >
        <PixelCanvasRenderer
          mascot={mascot}
          animation={animation}
          frameIndex={frameIndex}
          size={isStory && placement === "bottom-right" ? size * 1.15 : size}
          renderMode="svg"
        />
      </div>
    </div>
  );
}
