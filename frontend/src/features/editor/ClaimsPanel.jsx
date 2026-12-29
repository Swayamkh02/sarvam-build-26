import { useState } from "react";
import { Box, ButtonBase, IconButton, Paper, Popover, Typography } from "@mui/material";
import { Info, ShieldCheck } from "lucide-react";
import { STATUS } from "../../components/StatusBadge";
import { fonts, palette } from "../../theme";

// A brief, always-visible summary. The full detail opens in the evidence drawer and the share check.
function ClaimCheckInfo() {
  const [anchor, setAnchor] = useState(null);
  return (
    <>
      <IconButton size="small" aria-label="What is the claim check?" onClick={(e) => setAnchor(e.currentTarget)} sx={{ p: 0.25 }}>
        <Info size={15} />
      </IconButton>
      <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { p: 2, maxWidth: 340 } } }}>
        <Typography sx={{ fontWeight: 700, mb: 0.75 }}>What is the claim check?</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
          Every factual statement in your post is matched to your commits and pull requests, so you never post something your repo can't back
          up. Numbers are checked by code; everything else is judged by Sarvam Prism.
        </Typography>
        <Box component="ul" sx={{ m: 0, pl: 2.25, display: "grid", gap: 0.5 }}>
          {Object.entries(STATUS).map(([key, meta]) => (
            <Typography component="li" key={key} variant="body2">
              <b style={{ color: meta.color }}>{meta.label}</b>:{" "}
              {{
                verified: "the repo clearly backs it.",
                partial: "partly backed. Check the wording.",
                contradicted: "the repo says otherwise. Fix it.",
                unsupported: "nothing in the repo shows it. It may still be true.",
                user_stated: "from your own words, so it can't be checked against code.",
              }[key]}
            </Typography>
          ))}
        </Box>
      </Popover>
    </>
  );
}

export function ClaimsPanel({ claims, stale, onSelect }) {
  const counts = claims.reduce((acc, c) => ({ ...acc, [c.status]: (acc[c.status] ?? 0) + 1 }), {});
  return (
    <Paper sx={{ p: 2, px: 2.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.5, mb: claims.length ? 1.5 : 0 }}>
        <ShieldCheck size={17} color={palette.lime} />
        <Typography variant="h6" sx={{ fontSize: 15 }}>
          Claim check
        </Typography>
        <ClaimCheckInfo />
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
