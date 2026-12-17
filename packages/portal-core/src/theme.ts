// THM-01 (Style batch 5, docs/tasks/task-style-batch-5-criteria.md, Parts C and D): each person's saved theme.
// The account (public.person_preferences) is the source of truth. A small cookie carries the choice so the server
// can write data-theme on <html> before the page is sent: no flash of the wrong theme, and no script before paint.

export const THEMES = ["device", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_COOKIE = "caswj-theme";
export const THEME_COOKIE_OPTIONS = {
  path: "/",
  sameSite: "lax" as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 365,
};

export const THEME_LABELS: Record<Theme, string> = { device: "Match my device", light: "Light", dark: "Dark" };

export function parseTheme(value: unknown): Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value) ? (value as Theme) : "device";
}

// The <html data-theme> value: none for Match my device, where the stylesheet follows the device's setting.
export function themeAttribute(theme: Theme): "light" | "dark" | undefined {
  return theme === "device" ? undefined : theme;
}
