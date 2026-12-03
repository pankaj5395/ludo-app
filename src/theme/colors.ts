// Ludo Royale design tokens.
// Direction: "royal night" — a deep indigo backdrop, warm gold accents and a
// crisp ivory board so the four player colors are the brightest thing on screen.

export const palette = {
  background: "#0D0A26",
  backgroundAlt: "#1A1248",
  surface: "#211A55",
  surfaceAlt: "#2A2266",
  surfaceRaised: "#342B7A",
  textPrimary: "#FFFFFF",
  textSecondary: "#B4ABE0",
  textMuted: "#7D74B0",
  accent: "#FFC93C",
  accentAlt: "#FF9F2E",
  accentDeep: "#C9851A",
  onAccent: "#2A1A00",
  danger: "#FF5C6C",
  success: "#2FD480",
  border: "rgba(255,255,255,0.10)",
  borderStrong: "rgba(255,255,255,0.18)",
  overlay: "rgba(6,4,22,0.78)",
};

export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export type PlayerColor = "red" | "green" | "yellow" | "blue";

export const playerColors: Record<
  PlayerColor,
  { main: string; light: string; dark: string; tint: string; gradient: [string, string]; label: string }
> = {
  red: { main: "#F2394D", light: "#FF8C97", dark: "#A3162A", tint: "#FDE3E6", gradient: ["#FF6B7A", "#D41F37"], label: "Red" },
  green: { main: "#1FBF6E", light: "#7CF0BE", dark: "#0E7A45", tint: "#DDF7E9", gradient: ["#4BE394", "#14995A"], label: "Green" },
  yellow: { main: "#FFB81C", light: "#FFE08A", dark: "#B97A00", tint: "#FFF3D1", gradient: ["#FFD45C", "#F09A0A"], label: "Yellow" },
  blue: { main: "#2F7BFF", light: "#8CC2FF", dark: "#1745A8", tint: "#DFEAFF", gradient: ["#5EA3FF", "#1F5FDB"], label: "Blue" },
};

// Gold-trimmed frame around the board.
export const boardFrame: [string, string] = ["#FFD86B", "#B9770E"];
export const boardFrameInner = "#FFF8EA";

export const boardCellColor = "#FFFDF8";
export const boardLineColor = "rgba(40,28,80,0.16)";

export const backgroundGradient: [string, string, string] = ["#1E1554", "#120D36", "#0A0820"];

export const heroGradients = {
  solo: ["#8A5CFF", "#4B2EC9"] as [string, string],
  room: ["#2FD480", "#11895A"] as [string, string],
  join: ["#FF9F2E", "#E2492B"] as [string, string],
};
