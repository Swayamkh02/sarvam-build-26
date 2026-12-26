import { Box, Typography } from "@mui/material";
import { fonts, palette } from "../../theme";
import { MASCOTS } from "../mascot/engine/constants";
import { PixelMascot } from "../mascot/PixelMascot";
import { useMascotEvents } from "../mascot/useMascotEvents";

const IDLE_LINE = "Paste a repo and I'll turn your commits into a post.";

// The mascot lives in the page here (the floating companion is hidden on this screen).
// It reflects whatever the mascot event bus is currently saying.
export function HeroMascot() {
  const { mascot, animation, message } = useMascotEvents();
  const info = MASCOTS[mascot] ?? MASCOTS.byte;

  return (
    <Box
      sx={{
        position: "relative",
        width: { xs: "100%", md: 300 },
        flex: "none",
        borderRadius: 4,
        overflow: "hidden",
        border: `1px solid ${palette.border}`,
        backgroundColor: palette.surface,
        backgroundImage: `radial-gradient(circle at 50% 35%, ${info.color}33, transparent 62%), linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)`,
        backgroundSize: "auto, 24px 24px, 24px 24px",
        p: 2.5,
        textAlign: "center",
      }}
    >
      <Typography sx={{ fontFamily: fonts.pixel, fontSize: 9, color: info.color, mb: 1 }}>
        {info.name.toUpperCase()} · {info.role.split(" & ")[0].toUpperCase()}
      </Typography>
      <Box sx={{ display: "grid", placeItems: "center", minHeight: 150 }}>
        <PixelMascot mascot={mascot} animation={animation} size={136} />
      </Box>
      <Typography
        role="status"
        component="div"
        sx={{
          mt: 1,
          px: 1.5,
          py: 1,
          borderRadius: 2,
          bgcolor: "rgba(0,0,0,0.28)",
          border: `1px dashed ${info.color}88`,
          fontSize: 13,
          lineHeight: 1.4,
          minHeight: 56,
          display: "grid",
          alignItems: "center",
        }}
      >
        {message || IDLE_LINE}
      </Typography>
    </Box>
  );
}
