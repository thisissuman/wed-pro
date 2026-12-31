import { baseThemeTokens, type TemplateThemeTokens } from "../shared/theme/tokens";
import type { ThemeConfig } from "@/types/theme.types";

export const rubyThemeConfig = {
  primaryColor: "#f6d399",
  secondaryColor: "#670d21",
  backgroundColor: "#21040d",
  textColor: "#fff4e3",
  decorativeStyle: "royal",
  mode: "dark",
} satisfies ThemeConfig;

export const rubyTheme: TemplateThemeTokens = {
  ...baseThemeTokens,
  colors: {
    primary: rubyThemeConfig.primaryColor,
    secondary: rubyThemeConfig.secondaryColor,
    background: rubyThemeConfig.backgroundColor,
    text: rubyThemeConfig.textColor,
    textMuted: "#e4c6bb",
    surface: "#380813",
    surfaceElevated: "#510c1f",
    accent: "#efaaa7",
  },
  fonts: {
    heading: "var(--ruby-script), var(--font-indic), cursive",
    body: "var(--font-heading), Georgia, serif",
  },
};
