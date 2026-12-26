import { fonts, palette } from "../../../theme";
import { PixelCanvasRenderer } from "../../mascot/engine/PixelCanvasRenderer";

export const CARD_SIZE = 1080;

const METRIC_LABELS = {
  commits: "commits",
  prs: "pull requests",
  additions: "insertions(+)",
  deletions: "deletions(-)",
  active_days: "days active",
  files_changed: "files changed",
};

export function BuildSpotlightCard({ fields, metrics = [], allVerified, mascotConfig = {}, cardRef }) {
  const {
    mascot = "patch",
    animation = "thinking",
    frameIndex = 0,
    size = 140,
    placement = "bottom-right",
  } = mascotConfig;

  return (
    <div
      ref={cardRef}
      style={{
        width: CARD_SIZE,
        height: CARD_SIZE,
        boxSizing: "border-box",
        padding: 56,
        background: "#0E0C18",
        color: palette.text,
        fontFamily: fonts.mono,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background Code Grid Accent */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.12,
          backgroundImage: `linear-gradient(rgba(101,199,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(101,199,255,0.2) 1px, transparent 1px)`,
          backgroundSize: "32px 32px",
          pointerEvents: "none",
        }}
      />

      {/* Terminal Window Chrome Top Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "16px 24px",
          background: "rgba(255, 255, 255, 0.05)",
          borderRadius: "14px 14px 0 0",
          border: `1px solid ${palette.border}`,
          borderBottom: "none",
          zIndex: 2,
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#FF5F56" }} />
          <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#FFBD2E" }} />
          <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#27C93F" }} />
        </div>
        <div style={{ marginLeft: 16, fontSize: 18, color: palette.textMuted }}>
          spotlight ~ {fields.title.toLowerCase().replace(/\s+/g, "-")} — main (git)
        </div>
        <div style={{ flex: 1 }} />
        <div
          style={{
            fontFamily: fonts.pixel,
            fontSize: 12,
            color: palette.lime,
            padding: "4px 12px",
            background: "rgba(199, 243, 107, 0.15)",
            borderRadius: 6,
          }}
        >
          BUILD SPOTLIGHT
        </div>
      </div>

      {/* Terminal Body */}
      <div
        style={{
          flex: 1,
          padding: 44,
          background: "rgba(23, 19, 38, 0.9)",
          borderRadius: "0 0 14px 14px",
          border: `1px solid ${palette.border}`,
          backdropFilter: "blur(12px)",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          zIndex: 2,
        }}
      >
        {/* Repo Header */}
        <div>
          <div style={{ color: palette.blue, fontSize: 24, fontWeight: 600 }}>$ git log --spotlight</div>
          <div
            style={{
              fontFamily: fonts.ui,
              fontSize: 68,
              fontWeight: 800,
              lineHeight: 1.1,
              marginTop: 12,
              letterSpacing: "-0.02em",
              color: "#FFFFFF",
            }}
          >
            {fields.title}
          </div>
          <div style={{ fontSize: 28, color: palette.pink, marginTop: 8 }}>
            // {fields.subtitle}
          </div>
        </div>

        {/* Commit / Diff Highlights Box */}
        <div
          style={{
            marginTop: 32,
            display: "grid",
            gap: 16,
            background: "rgba(0, 0, 0, 0.35)",
            padding: "24px 28px",
            borderRadius: 12,
            border: "1px solid rgba(255, 255, 255, 0.06)",
          }}
        >
          {fields.bullets.filter(Boolean).map((bullet, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 16,
                fontSize: 26,
                lineHeight: 1.35,
              }}
            >
              <span style={{ color: palette.lime, flex: "none" }}>{`0${i + 1} >`}</span>
              <span style={{ color: palette.text }}>{bullet}</span>
            </div>
          ))}
        </div>

        <div style={{ flex: 1 }} />

        {/* Metrics Row */}
        {metrics.length > 0 && (
          <div style={{ display: "flex", gap: 16, marginBottom: 28 }}>
            {metrics.map((m) => (
              <div
                key={m.name}
                style={{
                  flex: 1,
                  padding: "16px 20px",
                  background: "rgba(101, 199, 255, 0.08)",
                  border: `1px solid ${palette.blue}`,
                  borderRadius: 10,
                }}
              >
                <div style={{ fontSize: 44, fontWeight: 700, color: palette.blue }}>{m.value}</div>
                <div style={{ fontSize: 18, color: palette.textMuted, marginTop: 4 }}>
                  {METRIC_LABELS[m.name] || m.name}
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
            paddingTop: 16,
            borderTop: `1px solid ${palette.border}`,
          }}
        >
          {fields.tags.map((tag) => (
            <span
              key={tag}
              style={{
                fontSize: 20,
                padding: "6px 16px",
                borderRadius: 6,
                background: "rgba(255, 255, 255, 0.08)",
                color: palette.lime,
              }}
            >
              #{tag}
            </span>
          ))}
          <span style={{ flex: 1 }} />
          {allVerified && (
            <span style={{ fontSize: 18, color: palette.lime }}>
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
            ? { top: 90, right: 90 }
            : placement === "bottom-left"
            ? { bottom: 120, left: 80 }
            : placement === "center"
            ? { top: "50%", right: 90, transform: "translateY(-50%)" }
            : { bottom: 110, right: 80 }),
          zIndex: 4,
          filter: "drop-shadow(0 8px 24px rgba(0,0,0,0.5))",
        }}
      >
        <PixelCanvasRenderer
          mascot={mascot}
          animation={animation}
          frameIndex={frameIndex}
          size={size}
          renderMode="svg"
        />
      </div>
    </div>
  );
}
