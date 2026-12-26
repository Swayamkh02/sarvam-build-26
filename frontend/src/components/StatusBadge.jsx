import { Chip } from "@mui/material";
import { BadgeCheck, CircleHelp, CircleSlash, Mic, TriangleAlert } from "lucide-react";
import { palette } from "../theme";

export const STATUS = {
  verified: { label: "Verified", color: palette.lime, text: palette.ink, Icon: BadgeCheck },
  partial: { label: "Partly supported", color: palette.amber, text: palette.ink, Icon: TriangleAlert },
  contradicted: { label: "Contradicted", color: "#FF6B7A", text: palette.ink, Icon: CircleSlash },
  unsupported: { label: "Unsupported", color: palette.pink, text: palette.ink, Icon: CircleHelp },
  user_stated: { label: "Your word", color: palette.blue, text: palette.ink, Icon: Mic },
};

export function StatusBadge({ status, size = "small" }) {
  const meta = STATUS[status];
  if (!meta) return null;
  const { Icon } = meta;
  return (
    <Chip
      size={size}
      icon={<Icon size={14} color={meta.text} />}
      label={meta.label}
      sx={{ bgcolor: meta.color, color: meta.text, fontWeight: 600, "& .MuiChip-icon": { ml: 0.75 } }}
    />
  );
}
