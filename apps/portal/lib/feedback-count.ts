// Unresolved feedback count in the main menu (docs/tasks/task-feedback-count-criteria.md, Dillon 2026-11-12):
// feedback directed to administrators that is New or In review. In backlog and Closed do not count.
export const UNRESOLVED_STATUSES = ["new", "in_review"] as const;

export function countText(n: number): string {
  return n > 99 ? "99+" : String(n);
}

// The tooltip sentence (addition approved by Dillon 2026-11-12, criteria 8 to 11): the total, then each status
// that has items. Statuses with 0 are left out.
export type FeedbackCounts = { new: number; inReview: number };

export function totalCount(c: FeedbackCounts): number {
  return c.new + c.inReview;
}

export function attentionText(c: FeedbackCounts): string {
  const n = totalCount(c);
  if (n === 0) return "";
  const parts = [c.new > 0 ? `${countText(c.new)} new` : "", c.inReview > 0 ? `${countText(c.inReview)} in review` : ""];
  const items = n === 1 ? "1 item needs" : `${countText(n)} items need`;
  return `${items} your attention: ${parts.filter(Boolean).join(", ")}`;
}

// The link's name for screen readers, and the collapsed menu's label: the page name, then the sentence.
export function feedbackLabel(c: FeedbackCounts): string {
  return totalCount(c) > 0 ? `Feedback: ${attentionText(c)}` : "Feedback";
}
