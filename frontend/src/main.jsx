import React from "react";
import { createRoot } from "react-dom/client";
import { CssBaseline, ThemeProvider } from "@mui/material";
import App from "./App";
import { MascotProvider } from "./features/mascot/useMascotEvents";
import { theme } from "./theme";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <MascotProvider>
        <App />
      </MascotProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
