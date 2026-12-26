import { fonts, palette } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";
import { CARD_FORMATS } from "./formats";

export const CARD_SIZE = 1080;

const METRIC_LABELS = {
  commits: "commits logged",
  prs: "PRs closed",
  additions: "lines coded",
  deletions: "lines removed",
  active_days: "days of build",
  files_changed: "files changed",
};

export function DevDiaryCard({ fields, metrics = [], allVerified, mascotConfig = {}, cardRef, format = "square" }) {
  const {
    mascot = "byte",
    animation = "idle",
    frameIndex = 0,
    size = 130,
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
        padding: isStory ? "84px 64px" : isPortrait ? "72px 56px" : 68,
        background: `radial-gradient(${isStory ? "1200px 900px" : "1000px 700px"} at 0% 0%, #2B1C47, #130F20)`,
        color: palette.text,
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
          top: isStory ? 36 : 32,
          left: isStory ? 28 : 32,
          right: isStory ? 28 : 32,
          bottom: isStory ? 36 : 32,
          border: `1px solid rgba(255, 118, 183, 0.25)`,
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
          borderBottom: `2px solid ${palette.pink}`,
          paddingBottom: 20,
          zIndex: 2,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontFamily: fonts.pixel, fontSize: 18, color: palette.pink }}>✦ DEV DIARY</span>
          <span style={{ color: palette.textMuted, fontSize: 22 }}>|</span>
          <span style={{ fontFamily: fonts.mono, fontSize: 18, color: palette.textMuted }}>ISSUE #026</span>
        </div>
        <div
          style={{
            fontFamily: fonts.mono,
            fontSize: 18,
            padding: "4px 16px",
            background: "rgba(255, 118, 183, 0.15)",
            color: palette.pink,
            borderRadius: 999,
          }}
        >
          {isStory ? "INSTAGRAM STORY" : "DEC 2026 EDITION"}
        </div>
      </div>

      {/* Title & Story Tagline */}
      <div style={{ marginTop: isStory ? 60 : 36, zIndex: 2 }}>
        <div
          style={{
            fontSize: isStory ? 84 : 74,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            color: "#FFF5FA",
          }}
        >
          {fields.title}
        </div>
        <div style={{ marginTop: 14, fontSize: isStory ? 34 : 30, color: palette.lime, fontWeight: 500, fontStyle: "italic" }}>
          "{fields.subtitle}"
        </div>
      </div>

      {/* Narrative Quotation / Voice Context Box */}
      <div
        style={{
          marginTop: isStory ? 44 : 28,
          padding: isStory ? "28px 36px" : "22px 28px",
          background: "rgba(255, 255, 255, 0.04)",
          borderLeft: `4px solid ${palette.pink}`,
          borderRadius: "0 12px 12px 0",
          zIndex: 2,
        }}
      >
        <div style={{ fontSize: isStory ? 32 : 28, lineHeight: 1.35, color: palette.text, fontStyle: "normal" }}>
          {fields.bullets[0] || "Shipped new architectural enhancements with verified commit trails."}
        </div>
      </div>

      {/* Numbered Highlights List */}
      <div style={{ marginTop: isStory ? 40 : 24, display: "grid", gap: isStory ? 20 : 14, zIndex: 2 }}>
        {fields.bullets.slice(1).filter(Boolean).map((bullet, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 16,
              fontSize: isStory ? 30 : 26,
              lineHeight: 1.3,
            }}
          >
            <span
              style={{
                fontFamily: fonts.mono,
                fontSize: 20,
                color: palette.pink,
                fontWeight: 700,
                flex: "none",
                marginTop: 2,
              }}
            >
              [0{i + 2}]
            </span>
            <span style={{ color: palette.textMuted }}>{bullet}</span>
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
            padding: isStory ? "20px 28px" : "18px 24px",
            background: "rgba(0,0,0,0.3)",
            borderRadius: 14,
            border: `1px solid ${palette.border}`,
            marginBottom: isStory ? 40 : 28,
            zIndex: 2,
            ...(isStory ? { flexDirection: "column" } : {}),
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.name}
              style={{
                flex: 1,
                display: isStory ? "flex" : "block",
                alignItems: isStory ? "center" : undefined,
                justifyContent: isStory ? "space-between" : undefined,
              }}
            >
              <span style={{ fontFamily: fonts.mono, fontSize: isStory ? 44 : 42, fontWeight: 700, color: palette.pink }}>
                {m.value}
              </span>
              <span style={{ fontSize: isStory ? 22 : 18, color: palette.textMuted, marginLeft: isStory ? 0 : 10 }}>
                {METRIC_LABELS[m.name] || m.name}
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
              fontSize: 20,
              padding: "6px 18px",
              borderRadius: 6,
              background: "rgba(255, 118, 183, 0.12)",
              color: palette.pink,
            }}
          >
            #{tag}
          </span>
        ))}
        <span style={{ flex: 1 }} />
        {allVerified && (
          <span style={{ fontSize: 18, color: palette.textMuted }}>
            Signed & verified against repository logs
          </span>
        )}
      </div>

      {/* Mascot in Stamp / Polaroid Frame */}
      <div
        style={{
          position: "absolute",
          ...(placement === "top-right"
            ? { top: isStory ? 100 : 80, right: isStory ? 60 : 70 }
            : placement === "bottom-left"
            ? { bottom: isStory ? 140 : 120, left: 70 }
            : placement === "center"
            ? { top: "50%", right: 70, transform: "translateY(-50%)" }
            : { bottom: isStory ? 140 : 100, right: 60 }),
          padding: 12,
          background: "rgba(255, 255, 255, 0.08)",
          border: `2px solid ${palette.pink}`,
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
          size={isStory && placement === "bottom-right" ? size * 1.1 : size}
          renderMode="svg"
        />
        <div style={{ fontFamily: fonts.pixel, fontSize: 8, color: palette.pink, marginTop: 8 }}>
          VERIFIED
        </div>
      </div>
    </div>
  );
}
