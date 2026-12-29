import { AchievementCard } from "./AchievementCard";
import { BuildSpotlightCard } from "./BuildSpotlightCard";
import { DevDiaryCard } from "./DevDiaryCard";
import { MascotDropCard } from "./MascotDropCard";
import { TechBentoCard } from "./TechBentoCard";
import { ArcadeCard } from "../ArcadeCard";
import { CARD_FORMATS, DEFAULT_FORMAT } from "./formats";
import { CARD_THEMES, DEFAULT_THEME } from "./themes";

export const TEMPLATES = [
  {
    id: "achievement",
    name: "Achievement Drop",
    description: "High-impact cyber neon layout with huge stat highlights and level badges.",
    component: AchievementCard,
    defaultMascot: "byte",
    defaultAnimation: "celebrate",
    defaultSize: 140,
    defaultPlacement: "bottom-right",
  },
  {
    id: "spotlight",
    name: "Build Spotlight",
    description: "Dark IDE / terminal glassmorphism with git log styling and diff breakdown.",
    component: BuildSpotlightCard,
    defaultMascot: "patch",
    defaultAnimation: "thinking",
    defaultSize: 140,
    defaultPlacement: "bottom-right",
  },
  {
    id: "diary",
    name: "Dev Diary",
    description: "Editorial journal format with edition stamp, quote block, and polaroid frame.",
    component: DevDiaryCard,
    defaultMascot: "byte",
    defaultAnimation: "idle",
    defaultSize: 130,
    defaultPlacement: "bottom-right",
  },
  {
    id: "bento",
    name: "Tech Bento",
    description: "Modular bento-grid cards organizing code stats, tech stack, and mascot.",
    component: TechBentoCard,
    defaultMascot: "stack",
    defaultAnimation: "celebrate",
    defaultSize: 140,
    defaultPlacement: "inline",
  },
  {
    id: "mascot_drop",
    name: "Mascot Drop",
    description: "Character-first showstopper featuring a giant animated mascot and arcade dialogue.",
    component: MascotDropCard,
    defaultMascot: "byte",
    defaultAnimation: "celebrate",
    defaultSize: 200,
    defaultPlacement: "center",
  },
];

export {
  AchievementCard,
  BuildSpotlightCard,
  DevDiaryCard,
  TechBentoCard,
  MascotDropCard,
  ArcadeCard,
  CARD_FORMATS,
  DEFAULT_FORMAT,
  CARD_THEMES,
  DEFAULT_THEME,
};
