import { Box, Drawer, IconButton, LinearProgress, Link, Typography } from "@mui/material";
import { ExternalLink, GitCommitHorizontal, GitPullRequest, Quote, X } from "lucide-react";
import { StatusBadge, STATUS } from "../../components/StatusBadge";
import { fonts, palette } from "../../theme";

const KIND_ICON = { commit: GitCommitHorizontal, pr: GitPullRequest, user: Quote };
const KIND_LABEL = { commit: "Commit", pr: "Pull request", user: "Your words" };

function Section({ title, children }) {
  return (
    <Box sx={{ mt: 3 }}>
      <Typography sx={{ fontFamily: fonts.pixel, fontSize: 9, color: palette.textMuted, mb: 1.25 }}>{title}</Typography>
      {children}
    </Box>
  );
}

function FactCard({ fact }) {
  const Icon = KIND_ICON[fact.kind];
  return (
    <Box sx={{ p: 1.5, borderRadius: 2, border: `1px solid ${palette.border}`, bgcolor: "rgba(255,255,255,0.03)" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.75, color: palette.textMuted }}>
        <Icon size={14} />
        <Typography variant="caption" sx={{ fontFamily: fonts.mono }}>
          {KIND_LABEL[fact.kind]}
          {fact.ref ? ` ${fact.ref}` : ""}
          {fact.date ? ` · ${new Date(fact.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}` : ""}
        </Typography>
        {fact.url && (
          <Link href={fact.url} target="_blank" rel="noreferrer" aria-label="Open on GitHub" sx={{ ml: "auto", display: "flex", color: palette.blue }}>
            <ExternalLink size={14} />
          </Link>
        )}
      </Box>
      <Typography sx={{ fontSize: 14 }}>{fact.text}</Typography>
    </Box>
  );
}

export function EvidenceDrawer({ claim, facts, stats, onClose }) {
  const evidence = claim ? claim.fact_ids.map((id) => facts.find((f) => f.id === id)).filter(Boolean) : [];
  const metricValue = claim?.metric ? stats[claim.metric.name] : null;

  return (
    <Drawer anchor="right" open={!!claim} onClose={onClose} PaperProps={{ sx: { width: { xs: "100%", sm: 440 }, p: 3, bgcolor: palette.bg } }}>
      {claim && (
        <>
          <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
            <StatusBadge status={claim.status} size="medium" />
            <IconButton aria-label="Close evidence" onClick={onClose} sx={{ ml: "auto" }}>
              <X size={18} />
            </IconButton>
          </Box>

          <Typography variant="h6" sx={{ lineHeight: 1.35 }}>{claim.text}</Typography>
          {claim.detail && (
            <Typography color="text.secondary" sx={{ mt: 1 }}>{claim.detail}</Typography>
          )}

          {claim.confidence != null && (
            <Section title="MODEL CONFIDENCE">
              <LinearProgress
                variant="determinate"
                value={claim.confidence * 100}
                sx={{ height: 8, borderRadius: 4, bgcolor: palette.surfaceHigh, "& .MuiLinearProgress-bar": { bgcolor: STATUS[claim.status]?.color } }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, display: "block" }}>
                {Math.round(claim.confidence * 100)}% that the evidence below supports this claim (Sarvam Prism).
              </Typography>
            </Section>
          )}

          {claim.metric && (
            <Section title="CHECKED BY CODE">
              <Box sx={{ p: 1.5, borderRadius: 2, border: `1px solid ${palette.border}`, fontFamily: fonts.mono, fontSize: 14 }}>
                <div>You wrote: {claim.metric.name.replace("_", " ")} = {claim.metric.value}</div>
                <div>Repo data: {claim.metric.name.replace("_", " ")} = {metricValue ?? "not available"}</div>
              </Box>
            </Section>
          )}

          {!claim.metric && (
            <Section title="EVIDENCE">
              {evidence.length ? (
                <Box sx={{ display: "grid", gap: 1.25 }}>
                  {evidence.map((fact) => <FactCard key={fact.id} fact={fact} />)}
                </Box>
              ) : (
                <Typography color="text.secondary">
                  No commit or pull request backs this claim. Remove it, or add context in your voice note.
                </Typography>
              )}
            </Section>
          )}
        </>
      )}
    </Drawer>
  );
}
