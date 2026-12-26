import { Box, ButtonBase, Paper, Typography } from "@mui/material";
import { ShieldCheck } from "lucide-react";
import { STATUS } from "../../components/StatusBadge";
import { fonts, palette } from "../../theme";

// A brief, always-visible summary. The full detail opens in the evidence drawer and the share check.
export function ClaimsPanel({ claims, stale, onSelect }) {
  const counts = claims.reduce((acc, c) => ({ ...acc, [c.status]: (acc[c.status] ?? 0) + 1 }), {});
  return (
    <Paper sx={{ p: 2, px: 2.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.5, mb: claims.length ? 1.5 : 0 }}>
        <ShieldCheck size={17} color={palette.lime} />
        <Typography variant="h6" sx={{ fontSize: 15 }}>
          Claim check
        </Typography>
        {claims.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No factual claims found in this post.
          </Typography>
        )}
        {Object.entries(STATUS).map(([key, meta]) =>
          counts[key] ? (
            <Typography key={key} variant="caption" sx={{ display: "flex", alignItems: "center", gap: 0.75, fontFamily: fonts.mono }}>
              <Box component="span" sx={{ width: 8, height: 8, borderRadius: "2px", bgcolor: meta.color }} />
              {counts[key]} {meta.label.toLowerCase()}
            </Typography>
          ) : null,
        )}
        {stale && (
          <Typography variant="caption" sx={{ color: palette.amber, ml: "auto" }}>
            Post changed. Re-verify.
          </Typography>
        )}
      </Box>

      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexWrap: "wrap", gap: 1, opacity: stale ? 0.55 : 1 }}>
        {claims.map((claim) => (
          <li key={claim.id} style={{ maxWidth: "100%", minWidth: 0 }}>
            <ButtonBase
              onClick={() => onSelect(claim)}
              sx={{
                maxWidth: "100%",
                display: "flex",
                alignItems: "center",
                gap: 1,
                px: 1.5,
                py: 0.75,
                borderRadius: 5,
                border: `1px solid ${palette.border}`,
                bgcolor: "rgba(255,255,255,0.03)",
                fontSize: 13,
                "&:hover": { bgcolor: "rgba(255,255,255,0.07)" },
                "&.Mui-focusVisible": { outline: `2px solid ${palette.purple}` },
              }}
            >
              <Box component="span" sx={{ width: 8, height: 8, flex: "none", borderRadius: "50%", bgcolor: STATUS[claim.status]?.color ?? palette.border }} />
              <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {claim.text}
              </Box>
            </ButtonBase>
          </li>
        ))}
      </Box>
    </Paper>
  );
}
