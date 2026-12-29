// Flat, platform-coloured buttons so it's obvious where the post is going.
export const SHARE = {
  x: {
    name: "X",
    label: "Post on X",
    url: (t) => `https://x.com/intent/post?text=${encodeURIComponent(t)}`,
    style: { bgcolor: "#fff", color: "#000" },
    hover: { bgcolor: "#E7E9EA" },
  },
  linkedin: {
    name: "LinkedIn",
    label: "Post on LinkedIn",
    url: (t) => `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(t)}`,
    style: { bgcolor: "#0A66C2", color: "#fff" },
    hover: { bgcolor: "#004182" },
  },
  threads: {
    name: "Threads",
    label: "Post on Threads",
    url: (t) => `https://www.threads.net/intent/post?text=${encodeURIComponent(t)}`,
    style: { bgcolor: "#fff", color: "#000" },
    hover: { bgcolor: "#E7E9EA" },
  },
  bluesky: {
    name: "Bluesky",
    label: "Post on Bluesky",
    url: (t) => `https://bsky.app/intent/compose?text=${encodeURIComponent(t)}`,
    style: { bgcolor: "#0085FF", color: "#fff" },
    hover: { bgcolor: "#0065BF" },
  },
  reddit: {
    name: "Reddit",
    label: "Post on Reddit",
    // The first line is the title, the rest is the body.
    url: (t) => {
      const [title, ...body] = t.split("\n");
      return `https://www.reddit.com/submit?type=TEXT&title=${encodeURIComponent(title)}&text=${encodeURIComponent(body.join("\n").trim())}`;
    },
    style: { bgcolor: "#FF4500", color: "#fff" },
    hover: { bgcolor: "#CC3700" },
  },
};

export function buttonSx(platform) {
  return {
    ...SHARE[platform]?.style,
    boxShadow: "none",
    fontWeight: 700,
    px: 2.5,
    "&:hover": { ...SHARE[platform]?.hover, boxShadow: "none" },
  };
}

// LinkedIn's prefill is unreliable, so the text is always copied as well.
export async function openComposer(platform, text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    /* the composer link still opens */
  }
  window.open(SHARE[platform].url(text), "_blank", "noopener,noreferrer");
}
