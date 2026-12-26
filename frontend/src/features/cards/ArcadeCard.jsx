import { fonts, palette } from "../../theme";
import { CARD_FORMATS } from "./templates/formats";

export const CARD_SIZE = 1080;

const METRIC_LABELS = {
  commits: "commits",
  prs: "PRs merged",
  additions: "lines added",
  deletions: "lines removed",
  active_days: "active days",
  files_changed: "files changed",
};

export function metricLabel(name) {
  return METRIC_LABELS[name] ?? name;
}

// "Arcade" template: fixed 1080x1080 HTML/CSS, never AI-rendered text.
// Rendered at full size; the preview scales it with a parent transform.
export function ArcadeCard({ fields, metrics = [], allVerified, cardRef, format = "square" }) {
  const formatConfig = CARD_FORMATS[format] || CARD_FORMATS.square;
  const isStory = format === "story";

  return (
    <div
      ref={cardRef}
      style={{
        width: formatConfig.width,
        height: formatConfig.height,
        boxSizing: "border-box",
        padding: isStory ? "80px 60px" : 72,
        background: `radial-gradient(900px 600px at 100% 0%, rgba(152,117,255,0.35), transparent 60%), radial-gradient(700px 500px at 0% 100%, rgba(255,118,183,0.22), transparent 60%), ${palette.bg}`,
        color: palette.text,
        fontFamily: fonts.ui,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: isStory ? "32px 24px" : 24,
          border: `4px solid ${palette.lime}`,
          borderRadius: isStory ? 20 : 8,
          opacity: 0.9,
          pointerEvents: "none",
        }}
      />

      <div style={{ fontFamily: fonts.pixel, fontSize: 24, color: palette.lime, letterSpacing: 2 }}>
        {isStory ? "▼ DEVDROP INSTAGRAM STORY" : "▼ DEVDROP"}
      </div>

      <div
        style={{
          marginTop: isStory ? 52 : 64,
          fontSize: isStory ? 84 : 92,
          fontWeight: 800,
          lineHeight: 1.02,
          letterSpacing: "-0.03em",
        }}
      >
        {fields.title}
      </div>
      <div style={{ marginTop: 20, fontSize: isStory ? 32 : 36, color: palette.pink, fontWeight: 600 }}>
        {fields.subtitle}
      </div>

      <div style={{ marginTop: isStory ? 44 : 56, display: "grid", gap: isStory ? 22 : 26 }}>
        {fields.bullets.filter(Boolean).map((bullet, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              gap: 24,
              alignItems: "flex-start",
              fontSize: isStory ? 32 : 38,
              lineHeight: 1.25,
            }}
          >
            <span
              style={{
                width: 20,
                height: 20,
                marginTop: 14,
                flex: "none",
                background: palette.lime,
                boxShadow: `6px 6px 0 ${palette.purple}`,
              }}
            />
            <span>{bullet}</span>
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      {metrics.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: 20,
            marginBottom: isStory ? 36 : 36,
            ...(isStory ? { flexDirection: "column" } : {}),
          }}
        >
          {metrics.map((m) => (
            <div
              key={m.name}
              style={{
                flex: 1,
                padding: isStory ? "18px 24px" : "20px 24px",
                background: "rgba(255,255,255,0.07)",
                border: `2px solid ${palette.purple}`,
                borderRadius: 12,
                display: isStory ? "flex" : "block",
                alignItems: isStory ? "center" : undefined,
                justifyContent: isStory ? "space-between" : undefined,
              }}
            >
              <div style={{ fontFamily: fonts.mono, fontSize: isStory ? 46 : 56, fontWeight: 500, color: palette.lime }}>
                {m.value}
              </div>
              <div style={{ fontSize: isStory ? 22 : 24, color: palette.textMuted, marginTop: isStory ? 0 : 4 }}>
                {metricLabel(m.name)}
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        {fields.tags.map((tag) => (
          <span
            key={tag}
            style={{
              fontFamily: fonts.mono,
              fontSize: 26,
              padding: "6px 18px",
              borderRadius: 999,
              background: palette.surfaceHigh,
              color: palette.blue,
            }}
          >
            #{tag}
          </span>
        ))}
        <span style={{ flex: 1 }} />
        {allVerified && (
          <span style={{ fontSize: 22, color: palette.textMuted }}>
            claims verified against commits
          </span>
        )}
      </div>
    </div>
  );
}
