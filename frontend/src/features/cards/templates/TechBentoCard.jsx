import { fonts, palette } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";
import { CARD_FORMATS } from "./formats";

export const CARD_SIZE = 1080;

const METRIC_LABELS = {
  commits: "Commits",
  prs: "PRs Merged",
  additions: "Lines Added",
  deletions: "Lines Removed",
  active_days: "Active Days",
  files_changed: "Files Changed",
};

export function TechBentoCard({ fields, metrics = [], allVerified, mascotConfig = {}, cardRef, format = "square" }) {
  const {
    mascot = "stack",
    animation = "celebrate",
    frameIndex = 0,
    size = 140,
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
        padding: isStory ? "72px 56px" : isPortrait ? "60px 48px" : 56,
        background: "#141024",
        color: palette.text,
        fontFamily: fonts.ui,
        display: "flex",
        flexDirection: "column",
        gap: isStory ? 24 : 20,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Top Bento Section (In story mode, split into stacked cards or 2x1) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isStory ? "1fr" : "1.4fr 1fr",
          gap: 20,
          flex: isStory ? "none" : "1.2",
        }}
      >
        {/* Bento Tile 1: Title & Hero Info */}
        <div
          style={{
            background: "linear-gradient(135deg, rgba(152,117,255,0.22), rgba(33,27,54,0.9))",
            border: `2px solid ${palette.purple}`,
            borderRadius: 20,
            padding: isStory ? 44 : 36,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 8px 30px rgba(0,0,0,0.3)",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 14px",
                borderRadius: 999,
                background: "rgba(152, 117, 255, 0.2)",
                fontFamily: fonts.pixel,
                fontSize: 12,
                color: palette.purple,
                marginBottom: 16,
              }}
            >
              {isStory ? "▼ INSTAGRAM STORY BENTO" : "▼ BENTO DEVDROP"}
            </div>
            <div
              style={{
                fontSize: isStory ? 68 : 58,
                fontWeight: 800,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
                color: "#FFFFFF",
              }}
            >
              {fields.title}
            </div>
            <div style={{ marginTop: 10, fontSize: isStory ? 28 : 24, color: palette.pink, fontWeight: 600 }}>
              {fields.subtitle}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 20 }}>
            {fields.tags.map((tag) => (
              <span
                key={tag}
                style={{
                  fontFamily: fonts.mono,
                  fontSize: 18,
                  padding: "6px 14px",
                  borderRadius: 8,
                  background: palette.surfaceHigh,
                  color: palette.blue,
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
            background: "linear-gradient(135deg, rgba(199,243,107,0.15), rgba(33,27,54,0.9))",
            border: `2px solid ${palette.lime}`,
            borderRadius: 20,
            padding: isStory ? 36 : 30,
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
              padding: "8px 18px",
              background: palette.surfaceHigh,
              border: `1px solid ${palette.lime}`,
              borderRadius: 10,
              fontSize: 16,
              fontWeight: 600,
              color: palette.lime,
              marginBottom: 16,
              textAlign: "center",
            }}
          >
            Verified & Shipped!
          </div>

          <PixelCanvasRenderer
            mascot={mascot}
            animation={animation}
            frameIndex={frameIndex}
            size={isStory ? size * 1.15 : size}
            renderMode="svg"
          />

          <div
            style={{
              marginTop: 12,
              fontFamily: fonts.pixel,
              fontSize: 10,
              color: palette.textMuted,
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
            gap: isStory ? 16 : 20,
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.name}
              style={{
                background: "rgba(255, 255, 255, 0.04)",
                border: `1px solid rgba(255, 255, 255, 0.1)`,
                borderRadius: 16,
                padding: isStory ? "20px 28px" : "20px 24px",
                display: "flex",
                flexDirection: isStory ? "row" : "column",
                alignItems: isStory ? "center" : undefined,
                justifyContent: isStory ? "space-between" : "center",
              }}
            >
              <div
                style={{
                  fontFamily: fonts.mono,
                  fontSize: isStory ? 44 : 48,
                  fontWeight: 700,
                  color: palette.lime,
                  lineHeight: 1,
                }}
              >
                {m.value}
              </div>
              <div style={{ fontSize: isStory ? 22 : 18, color: palette.textMuted, marginTop: isStory ? 0 : 6, fontWeight: 500 }}>
                {METRIC_LABELS[m.name] || m.name}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Bento Row: Highlights & Verification */}
      <div
        style={{
          background: "rgba(255, 255, 255, 0.04)",
          border: `1px solid ${palette.border}`,
          borderRadius: 20,
          padding: isStory ? 40 : 32,
          flex: isStory ? "none" : "1",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "grid", gap: isStory ? 20 : 14 }}>
          {fields.bullets.filter(Boolean).map((bullet, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                fontSize: isStory ? 28 : 26,
                lineHeight: 1.3,
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  background: palette.pink,
                  flex: "none",
                }}
              />
              <span style={{ color: palette.text }}>{bullet}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 16,
            borderTop: `1px solid ${palette.border}`,
            marginTop: 20,
          }}
        >
          <span style={{ fontFamily: fonts.mono, fontSize: 18, color: palette.textMuted }}>
            devdrop.app · tech-bento
          </span>
          {allVerified && (
            <span
              style={{
                fontFamily: fonts.mono,
                fontSize: 18,
                color: palette.lime,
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
