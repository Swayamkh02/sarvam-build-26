import { Box, Typography } from "@mui/material";
import {
  BarChart2,
  Bookmark,
  Globe,
  Heart,
  MessageCircle,
  MessageSquare,
  Repeat2,
  Send,
  Share,
  ThumbsUp,
} from "lucide-react";
import { fonts, palette } from "../../theme";

export const X_LIMIT = 280;

export function charCount(text) {
  return [...text].length;
}

function Avatar({ name, round = true, size = 44 }) {
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        flex: "none",
        borderRadius: round ? "50%" : 1,
        background: `linear-gradient(135deg, ${palette.purple}, ${palette.pink})`,
        color: "#fff",
        display: "grid",
        placeItems: "center",
        fontWeight: 700,
      }}
    >
      {name?.[0]?.toUpperCase() ?? "D"}
    </Box>
  );
}

function XPost({ text, author }) {
  const chars = [...text];
  const within = chars.slice(0, X_LIMIT).join("");
  const overflow = chars.slice(X_LIMIT).join("");
  const muted = "#71767B";
  return (
    <Box sx={{ bgcolor: "#000", color: "#E7E9EA", border: "1px solid #2F3336", borderRadius: 3, p: 2, fontFamily: fonts.ui }}>
      <Box sx={{ display: "flex", gap: 1.5 }}>
        <Avatar name={author} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.75 }}>
            <Typography noWrap sx={{ fontWeight: 700, fontSize: 15 }}>
              {author}
            </Typography>
            <Typography noWrap sx={{ color: muted, fontSize: 15 }}>
              @{author} · now
            </Typography>
            <Typography sx={{ ml: "auto", fontWeight: 800, fontSize: 18 }} aria-hidden>
              X
            </Typography>
          </Box>
          <Typography sx={{ whiteSpace: "pre-wrap", fontSize: 15, lineHeight: 1.45, wordBreak: "break-word", mt: 0.25 }}>
            {within}
            {overflow && (
              <Box component="span" sx={{ bgcolor: "rgba(244,33,46,0.35)", borderRadius: 0.5 }}>
                {overflow}
              </Box>
            )}
          </Typography>
          {overflow && (
            <Typography variant="caption" sx={{ color: "#F4212E", fontWeight: 600, display: "block", mt: 1 }}>
              {chars.length - X_LIMIT} characters over the limit. X won't let you post this as is.
            </Typography>
          )}
          <Box aria-hidden sx={{ display: "flex", justifyContent: "space-between", mt: 1.75, color: muted, maxWidth: 380 }}>
            {[MessageCircle, Repeat2, Heart, BarChart2, Bookmark, Share].map((Icon, i) => (
              <Icon key={i} size={17} />
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

function LinkedInPost({ text, author }) {
  const muted = "rgba(0,0,0,0.6)";
  return (
    <Box sx={{ bgcolor: "#fff", color: "rgba(0,0,0,0.9)", border: "1px solid #E0DFDC", borderRadius: 2, fontFamily: fonts.ui }}>
      <Box sx={{ display: "flex", gap: 1.25, p: 2, pb: 1.5 }}>
        <Avatar name={author} size={48} />
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 600, fontSize: 14 }}>
            {author}
          </Typography>
          <Typography noWrap sx={{ color: muted, fontSize: 12 }}>
            Building in public
          </Typography>
          <Typography sx={{ color: muted, fontSize: 12, display: "flex", alignItems: "center", gap: 0.5 }}>
            now · <Globe size={11} />
          </Typography>
        </Box>
      </Box>
      <Typography sx={{ whiteSpace: "pre-wrap", fontSize: 14, lineHeight: 1.5, wordBreak: "break-word", px: 2, pb: 2 }}>{text}</Typography>
      <Box aria-hidden sx={{ display: "flex", justifyContent: "space-around", borderTop: "1px solid #E0DFDC", py: 1, color: muted }}>
        {[
          [ThumbsUp, "Like"],
          [MessageSquare, "Comment"],
          [Repeat2, "Repost"],
          [Send, "Send"],
        ].map(([Icon, label]) => (
          <Box key={label} sx={{ display: "flex", alignItems: "center", gap: 0.75, fontSize: 13, fontWeight: 600 }}>
            <Icon size={17} /> {label}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// A visual mock of how the post will look. Not an embed.
export function PostPreview({ platform, text, author }) {
  const name = author ?? "you";
  return platform === "x" ? <XPost text={text} author={name} /> : <LinkedInPost text={text} author={name} />;
}
