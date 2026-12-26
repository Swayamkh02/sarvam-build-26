import { createTheme } from "@mui/material/styles";

export const palette = {
  bg: "#171326",
  surface: "#211B36",
  surfaceHigh: "#2A2345",
  border: "rgba(255,255,255,0.09)",
  text: "#F3F0FF",
  textMuted: "#A79FC4",
  purple: "#9875FF",
  pink: "#FF76B7",
  lime: "#C7F36B",
  blue: "#65C7FF",
  amber: "#FFC857",
  canvas: "#F6F4FF", // light canvases: post preview, cards
  ink: "#1B1530",
};

export const fonts = {
  ui: '"Inter", system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
  pixel: '"Press Start 2P", monospace',
};

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: palette.purple, contrastText: "#fff" },
    secondary: { main: palette.pink },
    success: { main: palette.lime, contrastText: palette.ink },
    info: { main: palette.blue, contrastText: palette.ink },
    warning: { main: palette.amber, contrastText: palette.ink },
    error: { main: "#FF6B7A" },
    background: { default: palette.bg, paper: palette.surface },
    text: { primary: palette.text, secondary: palette.textMuted },
    divider: palette.border,
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: fonts.ui,
    h1: { fontWeight: 700, letterSpacing: "-0.02em" },
    h2: { fontWeight: 700, letterSpacing: "-0.02em" },
    h3: { fontWeight: 700, letterSpacing: "-0.01em" },
    h4: { fontWeight: 700, letterSpacing: "-0.01em" },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          minHeight: "100vh",
          backgroundImage: "radial-gradient(1200px 600px at 80% -10%, rgba(152,117,255,0.16), transparent 60%)",
          backgroundRepeat: "no-repeat",
          backgroundAttachment: "fixed",
        },
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": { animationDuration: "0.001ms !important", transitionDuration: "0.001ms !important" },
        },
      },
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: "none", border: `1px solid ${palette.border}` } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 10 } },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { backgroundColor: "rgba(255,255,255,0.03)" } },
    },
    MuiTooltip: { defaultProps: { arrow: true } },
  },
});
