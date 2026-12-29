import { Box, Button, Link, Paper, Typography } from "@mui/material";
import { ArrowRight, AudioLines, BadgeCheck, GitBranch, Image, Languages, PenLine } from "lucide-react";
import { StatusBadge } from "../../components/StatusBadge";
import { fonts, palette } from "../../theme";
import { PixelMascot } from "../mascot/PixelMascot";

const STEPS = [
  { Icon: GitBranch, title: "Read your repo", text: "Paste a public GitHub repo. DevDrop reads the commits and pull requests from the days you pick." },
  { Icon: PenLine, title: "Write the post", text: "Pick the story and where it goes. Add what you actually want to say, by voice or text. The post is written around that." },
  { Icon: BadgeCheck, title: "Check every claim", text: "Each claim in the post is matched to a commit or PR and marked verified, partial, contradicted or unsupported." },
  { Icon: Image, title: "Make it a drop", text: "An AI art director designs the card. Translate to 10 Indian languages, hear it narrated, then post." },
];

const SARVAM = [
  { name: "Sarvam 105B", does: "Writes the post, extracts claims, designs the card" },
  { name: "Sarvam Prism", does: "Judges each claim against the evidence" },
  { name: "Mayura", does: "Translates the post into 10 Indian languages" },
  { name: "Saaras v4", does: "Turns your voice note into context" },
  { name: "Bulbul v4", does: "Reads the post aloud in the language you picked" },
];

const EXAMPLE = [
  { status: "verified", text: "load() returns an empty list when the notes file is missing." },
  { status: "partial", text: "Search is case-insensitive." },
  { status: "contradicted", text: "We shipped 40 commits this week." },
  { status: "unsupported", text: "Everything was rewritten in Rust." },
];

export function Home({ onStart }) {
  return (
    <Box sx={{ maxWidth: 1040, mx: "auto" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 5, flexDirection: { xs: "column", md: "row" }, py: { xs: 2, md: 6 } }}>
        <Box sx={{ flex: 1 }}>
          <Typography sx={{ fontFamily: fonts.pixel, fontSize: 11, color: palette.lime, letterSpacing: 1.5, mb: 2 }}>
            DEVDROP · BUILD IN PUBLIC, HONESTLY
          </Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: 38, md: 60 }, lineHeight: 1.04 }}>
            You build it.
            <br />
            <Box component="span" sx={{ color: palette.purple }}>
              We make it drop.
            </Box>
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 2.5, mb: 3.5, maxWidth: 540, fontSize: 18 }}>
            DevDrop turns what you shipped on GitHub into social posts and image cards, in English and Indian languages. It writes like you,
            and it checks every claim against your commits before you hit post.
          </Typography>
          <Button
            size="large"
            variant="contained"
            endIcon={<ArrowRight size={18} />}
            onClick={onStart}
            sx={{ bgcolor: palette.purple, color: "#fff", boxShadow: "none", fontWeight: 700, px: 3.5, py: 1.4, "&:hover": { bgcolor: palette.purple, filter: "brightness(1.12)", boxShadow: "none" } }}
          >
            Create a drop
          </Button>
        </Box>
        <Box sx={{ display: { xs: "none", md: "block" } }}>
          <PixelMascot mascot="byte" animation="wave" size={220} />
        </Box>
      </Box>

      <Section label="HOW IT WORKS" title="From commits to a post you can stand behind">
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(4, 1fr)" } }}>
          {STEPS.map(({ Icon, title, text }, i) => (
            <Paper key={title} sx={{ p: 2.5 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5, color: palette.purple }}>
                <Icon size={20} />
                <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10 }}>STEP {i + 1}</Typography>
              </Box>
              <Typography sx={{ fontWeight: 700, mb: 0.75 }}>{title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {text}
              </Typography>
            </Paper>
          ))}
        </Box>
      </Section>

      <Section label="THE CLAIM CHECK" title="No post goes out with a claim your repo can't back up">
        <Paper sx={{ p: { xs: 2, md: 3 } }}>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5 }}>
            Example of what you see before you post
          </Typography>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.25 }}>
            {EXAMPLE.map((c) => (
              <Box component="li" key={c.text} sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                <Box sx={{ width: 130 }}>
                  <StatusBadge status={c.status} />
                </Box>
                <Typography sx={{ flex: 1, minWidth: 220 }}>{c.text}</Typography>
              </Box>
            ))}
          </Box>
        </Paper>
      </Section>

      <Section label="IN YOUR LANGUAGE" title="Post in English, Hindi, Tamil and 8 more">
        <Box sx={{ display: "flex", gap: 3, alignItems: "center", flexWrap: "wrap", color: "text.secondary" }}>
          <Languages size={22} color={palette.purple} />
          <Typography sx={{ flex: 1, minWidth: 260 }}>
            Translate the finished post with colloquial or code-mixed wording, then play it back as narration. Numbers are checked to make
            sure they survive the translation.
          </Typography>
          <AudioLines size={22} color={palette.purple} />
        </Box>
      </Section>

      <Section label="BUILT ON SARVAM" title="Five Sarvam models, each doing one job">
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
          {SARVAM.map((s) => (
            <Paper key={s.name} sx={{ p: 2, display: "flex", gap: 1.5, alignItems: "baseline" }}>
              <Typography sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>{s.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {s.does}
              </Typography>
            </Paper>
          ))}
        </Box>
      </Section>

      <Box sx={{ textAlign: "center", py: 6 }}>
        <Typography variant="h4" sx={{ mb: 2, fontSize: { xs: 24, md: 32 } }}>
          Ship something, then say it.
        </Typography>
        <Button
          size="large"
          variant="contained"
          endIcon={<ArrowRight size={18} />}
          onClick={onStart}
          sx={{ bgcolor: palette.purple, color: "#fff", boxShadow: "none", fontWeight: 700, px: 3.5, "&:hover": { bgcolor: palette.purple, filter: "brightness(1.12)", boxShadow: "none" } }}
        >
          Create a drop
        </Button>
      </Box>

      <Box sx={{ borderTop: `1px solid ${palette.border}`, py: 4, textAlign: "center", color: "text.secondary" }}>
        <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.lime, mb: 1.25 }}>POWERED BY SARVAM.AI</Typography>
        <Typography variant="body2">
          Built solo for the Sarvam AI Year-End Hackathon 2026 · Track: Post More Online ·{" "}
          <Link href="https://github.com/Swayamkh02/sarvam-build-26" target="_blank" rel="noopener noreferrer" color="inherit" underline="always">
            Source on GitHub
          </Link>
        </Typography>
        <Typography variant="caption" sx={{ display: "block", mt: 1, opacity: 0.8 }}>
          We count visits anonymously. No cookies, and IP addresses are never stored.
        </Typography>
      </Box>
    </Box>
  );
}

function Section({ label, title, children }) {
  return (
    <Box sx={{ mt: { xs: 5, md: 8 } }}>
      <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.purple, mb: 1 }}>{label}</Typography>
      <Typography variant="h5" sx={{ mb: 2.5, fontSize: { xs: 20, md: 26 } }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}
