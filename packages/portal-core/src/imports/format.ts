// Task 6 labels and plain helpers (no database access), usable in tests.
import { formatDay } from "../admin/history.ts";

export type ImportStatus = "previewed" | "committed" | "failed" | "cancelled";
export type RowStatus = "ok" | "error" | "skipped" | "added";
type Tone = "good" | "warn" | "muted" | "bad";

export const IMPORT_STATUS: Record<ImportStatus, { label: string; tone: Tone }> = {
  previewed: { label: "Preview, not saved", tone: "warn" },
  committed: { label: "Saved", tone: "good" },
  failed: { label: "Failed, nothing saved", tone: "bad" },
  cancelled: { label: "Cancelled", tone: "muted" },
};

// A row's result, worded for the state of its import.
export function rowStatus(row: RowStatus, batch: ImportStatus): { label: string; tone: Tone } {
  if (row === "error") return { label: "Problem, not added", tone: "bad" };
  if (row === "skipped") return { label: "Skipped", tone: "muted" };
  if (row === "added") return { label: "Added", tone: "good" };
  if (batch === "previewed") return { label: "Ready", tone: "good" };
  return { label: "Not added", tone: "muted" };
}

// Criterion 6: where a contact came from.
export function sourceText(c: { source_file: string | null; source_at: string | null; created_at: string; added_by: string | null }) {
  const when = formatDay(c.source_at ?? c.created_at);
  const by = c.added_by ? ` by ${c.added_by}` : "";
  return c.source_file ? `${c.source_file}, ${when}${by}` : `Added directly, ${when}${by}`;
}
