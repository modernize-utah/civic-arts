// Profiles (docs/tasks/task-leader-import-criteria.md, Part D): shared by the pages and the photo upload.

export const PROFILE_PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;

export const PROFILE_FIELDS = [
  { key: "bio", label: "Bio", prompt: "A few sentences about you.", max: 1000, long: true, rows: 4 },
  { key: "day_job", label: "Day job", prompt: "What you do outside this organization.", max: 120, long: false, rows: 1 },
  { key: "why_arts", label: "Why I support the arts", prompt: "What draws you to the arts.", max: 1000, long: true, rows: 4 },
  { key: "fun_fact", label: "Fun fact", prompt: "Something people would not guess.", max: 300, long: true, rows: 3 },
] as const;
export type ProfileFieldKey = (typeof PROFILE_FIELDS)[number]["key"];
export type ProfileFieldDef = (typeof PROFILE_FIELDS)[number];

export const PROFILE_PHOTO_PROBLEMS: Record<string, string> = {
  photo_type: "Use a JPEG, PNG, or WebP photo.",
  photo_size: "The photo is larger than 5 MB. Choose a smaller one.",
  photo_missing_file: "The photo did not finish uploading. Try again.",
  not_allowed: "You can change only your own photo.",
  failed: "Something went wrong. Try again.",
};

export function photoProblem(message: string | undefined): string {
  const m = message ?? "";
  for (const k of ["photo_type", "photo_size", "photo_missing_file", "not_allowed"]) if (m.includes(k)) return k;
  if (/row-level security|policy/i.test(m)) return "not_allowed";
  if (/mime|type/i.test(m)) return "photo_type";
  if (/size|large/i.test(m)) return "photo_size";
  return "failed";
}

export function initials(name: string): string {
  // Words that start with a letter only, so "Dillon Workman (test)" gives "DW".
  const parts = name.trim().split(/\s+/).filter((w) => /^\p{L}/u.test(w));
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}
