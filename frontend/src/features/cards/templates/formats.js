export const CARD_FORMATS = {
  square: {
    id: "square",
    label: "Square Post",
    aspect: "1:1",
    sublabel: "1080×1080 · Instagram / X / LinkedIn",
    width: 1080,
    height: 1080,
    aspectRatio: "1 / 1",
  },
  portrait: {
    id: "portrait",
    label: "Portrait Post",
    aspect: "4:5",
    sublabel: "1080×1350 · Instagram Feed Portrait",
    width: 1080,
    height: 1350,
    aspectRatio: "4 / 5",
  },
  story: {
    id: "story",
    label: "Instagram Story",
    aspect: "9:16",
    sublabel: "1080×1920 · Story / Reels / Shorts",
    width: 1080,
    height: 1920,
    aspectRatio: "9 / 16",
  },
  landscape: {
    id: "landscape",
    label: "Banner / Feed",
    aspect: "16:9",
    sublabel: "1200×675 · Twitter / LinkedIn / README",
    width: 1200,
    height: 675,
    aspectRatio: "16 / 9",
  },
};

export const DEFAULT_FORMAT = CARD_FORMATS.square;
