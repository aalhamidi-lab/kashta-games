import { StyleSheet } from "react-native-unistyles";

const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

const size = {
  control: 48,
  option: 64,
  buzzer: 120,
  tile: 44,
  tileTall: 56,
  step: 28,
  icon: 24,
  meter: 12,
  mark: 88,
  picture: 260,
  column: 640,
} as const;

const radius = { sm: 8, md: 12, lg: 18, pill: 999 } as const;

const curve = "continuous" as const;

const body = "IBM Plex Sans Arabic";

// why: Arabic marks reach far above and below the letters, so a tighter lineHeight clips them.
const text = {
  display: { fontFamily: "Lalezar", fontSize: 44, lineHeight: 70, fontWeight: "400" },
  timer: { fontFamily: body, fontSize: 40, lineHeight: 60, fontWeight: "700" },
  title: { fontFamily: body, fontSize: 24, lineHeight: 37, fontWeight: "700" },
  heading: { fontFamily: body, fontSize: 19, lineHeight: 30, fontWeight: "700" },
  body: { fontFamily: body, fontSize: 17, lineHeight: 28, fontWeight: "400" },
  label: { fontFamily: body, fontSize: 16, lineHeight: 25, fontWeight: "500" },
  caption: { fontFamily: body, fontSize: 14, lineHeight: 23, fontWeight: "400" },
} as const;

const mushaf = { fontFamily: "KFGQPC Hafs V3", fontWeight: "400", scale: 1.2, leading: 1.9 } as const;

const colors = {
  background: "#1b1320",
  surface: "#271b2c",
  surfaceRaised: "#30223a",
  sunken: "#120c18",
  border: "#4a3654",
  text: "#f6ecdc",
  textMuted: "#cdb9a6",
  textInverted: "#1b0d05",
  accent: "#ff6a2e",
  highlight: "#e8c58a",
  highlightSurface: "#3a2a20",
  success: "#8fd17a",
  successSurface: "#1f3a1a",
  danger: "#ff8a8a",
} as const;

const themes = { dark: { space, size, radius, curve, text, mushaf, colors } } as const;

const breakpoints = { xs: 0, sm: 360, md: 480, lg: 768, xl: 1024 } as const;

type AppThemes = typeof themes;
type AppBreakpoints = typeof breakpoints;

declare module "react-native-unistyles" {
  export interface UnistylesThemes extends AppThemes {}
  export interface UnistylesBreakpoints extends AppBreakpoints {}
}

StyleSheet.configure({
  themes,
  breakpoints,
  settings: { initialTheme: "dark" },
});
