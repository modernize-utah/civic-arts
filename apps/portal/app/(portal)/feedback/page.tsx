import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { fieldClass, filtersClass, hintClass, sectionClass, selectClass, cellSubClass, feedbackThreadClass, threadEntryBodyClass, threadFormsClass, commentAboutClass, commentQuoteClass, feedbackListClass, feedbackItemClass, feedbackMetaClass, feedbackBodyClass } from "@mc/portal-core/ui-classes";
import { handoffFormsClass } from "@mc/portal-core/ui-misc";
import { ChipGroup, FilterForm } from "@mc/portal-core/components/ChipGroup";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { when } from "@mc/portal-core/admin/history";
import Link from "next/link";
import {
  cleanPagePath,
  COMMENT_TYPE,
  DIRECTED_TO,
  FEEDBACK_STATUS,
  feedbackRef,
  handoffText,
  hasNewReply,
  issueUrl,
  isDirectedTo,
  isFeedbackStatus,
  type CommentType,
  type FeedbackStatus,
} from "@mc/portal-core/feedback";
import { release, releaseLabel } from "@/lib/release";
import { FeedbackForm } from "./FeedbackForm";
import { ReplyForm, StatusForm } from "./ThreadForms";
import { CopyForDeveloper, IssueForm } from "./Handoff";

export const metadata = { title: "Feedback" };

// Task 7. Criteria: docs/tasks/task-7-criteria.md (decisions answered 2026-11-05; replies R1 to R8).

type Row = {
  id: string;
  submitted_by: string;
  directed_to: "admin" | "board";
  body: string;
  page_path: string | null;
  release_version: string | null;
  status: FeedbackStatus;
  created_at: string;
  kind: "message" | "page_comment";
  comment_type: CommentType | null;
  target_label: string | null;
  target_text: string | null;
  target_locator: string | null;
  viewport_width: number | null;
  issue_number: number | null;
  sender: { display_name: string } | null;
};

type Reply = {
  id: string;
  feedback_id: string;
  author: string;
  body: string | null;
  status_change: FeedbackStatus | null;
  created_at: string;
  writer: { display_name: string } | null;
};

// The thread under an item: replies and status changes, oldest first (R3).
// Senders see administrators as "CASWJ administrator"; administrators see names.
function Thread({ r, replies, me, isAdmin }: { r: Row; replies: Reply[]; me?: string; isAdmin: boolean }) {
  if (replies.length === 0) return null;
  const who = (e: Reply) =>
    e.author === me ? "You" : isAdmin ? (e.writer?.display_name ?? (e.author === r.submitted_by ? r.sender?.display_name : null) ?? "Someone") : "CASWJ administrator";
  return (
    <ol className={feedbackThreadClass} aria-label="Replies">
      {replies.map((e) => (
        <li key={e.id}>
          <p className={cellSubClass}>
            <strong>{who(e)}</strong>, {when(e.created_at)}
            {e.status_change && <> · Status changed to {FEEDBACK_STATUS[e.status_change]}</>}
          </p>
          {e.body && <p className={`${feedbackBodyClass} ${threadEntryBodyClass}`}>{e.body}</p>}
        </li>
      ))}
    </ol>
  );
}

const statusTone = { new: "warn", in_review: "muted", in_backlog: "muted", closed: "good" } as const;

// What a page comment was about, and a link that opens the page with that part outlined.
function CommentTarget({ r }: { r: Row }) {
  if (r.kind !== "page_comment") return null;
  return (
    <div className={commentAboutClass}>
      <p className={cellSubClass}>
        {r.comment_type ? COMMENT_TYPE[r.comment_type] : "Comment"} about <strong>{r.target_label}</strong>
        {r.viewport_width ? `, seen at ${r.viewport_width}px wide` : ""}
      </p>
      {r.target_text && <blockquote className={commentQuoteClass}>{r.target_text}</blockquote>}
      {r.page_path && r.target_locator && (
        <Link href={`${r.page_path}#comment-on=${encodeURIComponent(r.target_locator)}`}>Show it on the page</Link>
      )}
    </div>
  );
}

export default async function FeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; from?: string; status?: string; to?: string; kind?: string; issue?: string; at?: string }>;
}) {
  const s = await searchParams;
  const access = await getAccess();
  const isAdmin = Boolean(access?.is_admin);
  function asIso(value: Date | string) {
    return value instanceof Date ? value.toISOString() : String(value);
  }
  // Access decides what comes back: your own, or everything for administrators.
  const feedbackRows = await getDb().orm.portal.PortalFeedback.all();
  const visible = [...feedbackRows]
    .filter((row) => isAdmin || row.submittedById === access?.person_id)
    .sort((a, b) => asIso(b.createdAt).localeCompare(asIso(a.createdAt)))
    .slice(0, 200);
  const senderIds = [...new Set(visible.map((row) => row.submittedById))];
  const senderProfiles = senderIds.length
    ? await Promise.all(senderIds.map((id) => getDb().orm.platform.UserProfile.where((row) => row.userId.eq(id)).first()))
    : [];
  const senderNames = Object.fromEntries(
    senderProfiles
      .filter((p): p is NonNullable<typeof p> => Boolean(p?.displayName))
      .map((p) => [p.userId, p.displayName as string]),
  );
  const rows: Row[] = visible.map((row) => ({
    id: row.id,
    submitted_by: row.submittedById,
    directed_to: row.directedTo as Row["directed_to"],
    body: row.body,
    page_path: row.pagePath,
    release_version: row.releaseVersion,
    status: row.status as FeedbackStatus,
    created_at: asIso(row.createdAt),
    kind: row.kind as Row["kind"],
    comment_type: row.commentType as CommentType | null,
    target_label: row.targetLabel,
    target_text: row.targetText,
    target_locator: row.targetLocator,
    viewport_width: row.viewportWidth,
    issue_number: row.issueNumber,
    sender: senderNames[row.submittedById] ? { display_name: senderNames[row.submittedById] } : null,
  }));
  // Access again: the sender's own threads, or every thread for administrators.
  const replyRows = rows.length
    ? (await getDb().orm.portal.PortalFeedbackReply.all()).filter((row) => rows.some((r) => r.id === row.feedbackId))
    : [];
  const authorIds = [...new Set(replyRows.map((row) => row.authorId))];
  const authorProfiles = authorIds.length
    ? await Promise.all(authorIds.map((id) => getDb().orm.platform.UserProfile.where((row) => row.userId.eq(id)).first()))
    : [];
  const authorNames = Object.fromEntries(
    authorProfiles
      .filter((p): p is NonNullable<typeof p> => Boolean(p?.displayName))
      .map((p) => [p.userId, p.displayName as string]),
  );
  const replyData: Reply[] = [...replyRows]
    .sort((a, b) => asIso(a.createdAt).localeCompare(asIso(b.createdAt)))
    .map((row) => ({
      id: row.id,
      feedback_id: row.feedbackId,
      author: row.authorId,
      body: row.body,
      status_change: (row.statusChange as FeedbackStatus | null) ?? null,
      created_at: asIso(row.createdAt),
      writer: authorNames[row.authorId] ? { display_name: authorNames[row.authorId] } : null,
    }));
  const threads = new Map<string, Reply[]>();
  for (const e of replyData) {
    threads.set(e.feedback_id, [...(threads.get(e.feedback_id) ?? []), e]);
  }
  const at = typeof s.at === "string" ? s.at : null;
  const mine = rows.filter((r) => r.submitted_by === access?.person_id);
  const statusFilter = isFeedbackStatus(s.status) ? s.status : null;
  const toFilter = isDirectedTo(s.to) ? s.to : null;
  const kindFilter = s.kind === "page_comment" || s.kind === "message" ? s.kind : null;
  // Task 7b, criterion 5.
  const issueFilter = s.issue === "has" || s.issue === "none" ? s.issue : null;
  // The current filters, for the chips' links before JavaScript runs (Style batch 4, BTN-11).
  const chipQuery = { status: statusFilter ?? "", to: toFilter ?? "", kind: kindFilter ?? "", issue: issueFilter ?? "" };
  const all = rows.filter(
    (r) =>
      (!statusFilter || r.status === statusFilter) &&
      (!toFilter || r.directed_to === toFilter) &&
      (!kindFilter || r.kind === kindFilter) &&
      (!issueFilter || (issueFilter === "has") === (r.issue_number !== null)),
  );

  return (
    <>
      <Breadcrumb items={[{ label: "Feedback" }]} />
      <h1>Feedback</h1>
      <p>
        Send a request or a note to CASWJ administrators or to the board. The page you came from and the portal version are
        attached for you. To comment on one part of a page, use the <strong>Comment on this page</strong> icon in the footer.
      </p>
      {!at && <Notice msg={s.msg} />}

      <section aria-labelledby="send-h" data-ui="section" className={sectionClass}>
        <h2 id="send-h">Send feedback</h2>
        <FeedbackForm pagePath={cleanPagePath(s.from)} releaseLabel={releaseLabel()} />
      </section>

      <section aria-labelledby="mine-h" data-ui="section" className={sectionClass}>
        <h2 id="mine-h">What you have sent</h2>
        {mine.length === 0 ? (
          <p>Nothing yet.</p>
        ) : (
          <ol className={feedbackListClass}>
            {mine.map((r) => (
              <li key={r.id} id={isAdmin ? undefined : `fb-${r.id}`} className={feedbackItemClass}>
                {!isAdmin && at === r.id && <Notice msg={s.msg} />}
                <div className={feedbackMetaClass}>
                  <Badge tone={statusTone[r.status]}>{FEEDBACK_STATUS[r.status]}</Badge>
                  <span className={cellSubClass}>
                    To {DIRECTED_TO[r.directed_to].toLowerCase()}, {when(r.created_at)}
                  </span>
                </div>
                <p className={feedbackBodyClass}>{r.body}</p>
                <CommentTarget r={r} />
                <p className={cellSubClass}>
                  Page {r.page_path ?? "not attached"}. Version {r.release_version ?? "not recorded"}.
                </p>
                <Thread r={r} replies={threads.get(r.id) ?? []} me={access?.person_id} isAdmin={isAdmin} />
                {isAdmin ? (
                  <p className={cellSubClass}>Reply and change the status under All feedback.</p>
                ) : r.status === "closed" ? (
                  <p className={cellSubClass}>This item is closed.</p>
                ) : (
                  <ReplyForm feedbackId={r.id} label="Add to this" />
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      {isAdmin && (
        <section aria-labelledby="all-h" data-ui="section" className={sectionClass}>
          <h2 id="all-h">All feedback</h2>
          <FilterForm prefetch={false} action="/feedback" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} role="search">
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="f-status">Status</label>
              <select id="f-status" name="status" defaultValue={statusFilter ?? ""} className={selectClass}>
                <option value="">All</option>
                {(Object.keys(FEEDBACK_STATUS) as FeedbackStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {FEEDBACK_STATUS[k]}
                  </option>
                ))}
              </select>
            </div>
            <ChipGroup
              legend="Sent to"
              name="to"
              action="/feedback"
              query={chipQuery}
              value={toFilter ?? ""}
              options={[
                { value: "", label: "Everyone" },
                { value: "admin", label: DIRECTED_TO.admin },
                { value: "board", label: DIRECTED_TO.board },
              ]}
            />
            <ChipGroup
              legend="Kind"
              name="kind"
              action="/feedback"
              query={chipQuery}
              value={kindFilter ?? ""}
              options={[
                { value: "", label: "All" },
                { value: "page_comment", label: "Page comments" },
                { value: "message", label: "Messages" },
              ]}
            />
            <ChipGroup
              legend="GitHub issue"
              name="issue"
              action="/feedback"
              query={chipQuery}
              value={issueFilter ?? ""}
              options={[
                { value: "", label: "All" },
                { value: "has", label: "Has issue" },
                { value: "none", label: "No issue" },
              ]}
            />
            <SubmitButton label="Filter" pendingLabel="Filtering…" variant="outline" />
          </FilterForm>
          {all.length === 0 ? (
            <p>No feedback matches.</p>
          ) : (
            <ol className={feedbackListClass}>
              {all.map((r) => (
                <li key={r.id} id={`fb-${r.id}`} className={feedbackItemClass}>
                  {at === r.id && <Notice msg={s.msg} />}
                  <div className={feedbackMetaClass}>
                    <Badge tone={statusTone[r.status]}>{FEEDBACK_STATUS[r.status]}</Badge>
                    {hasNewReply(r.submitted_by, threads.get(r.id) ?? []) && <Badge tone="warn">New reply</Badge>}
                    {r.issue_number !== null && <a href={issueUrl(r.issue_number)}>Issue #{r.issue_number}</a>}
                    <span className={cellSubClass}>
                      From {r.sender?.display_name ?? "someone you cannot see"} to {DIRECTED_TO[r.directed_to].toLowerCase()},{" "}
                      {when(r.created_at)}
                    </span>
                  </div>
                  <p className={feedbackBodyClass}>{r.body}</p>
                  <CommentTarget r={r} />
                  <p className={cellSubClass}>
                    Page {r.page_path ?? "not attached"}. Version {r.release_version ?? "not recorded"}.
                  </p>
                  <Thread r={r} replies={threads.get(r.id) ?? []} me={access?.person_id} isAdmin />
                  <div className={threadFormsClass}>
                    <StatusForm feedbackId={r.id} status={r.status} />
                    <ReplyForm feedbackId={r.id} label="Reply to the sender" />
                  </div>
                  <div className={`${threadFormsClass} ${handoffFormsClass}`}>
                    <CopyForDeveloper
                      refLabel={feedbackRef(r.id)}
                      text={handoffText(
                        r,
                        (threads.get(r.id) ?? []).filter((e) => e.author !== r.submitted_by || e.status_change !== null),
                      )}
                    />
                    <IssueForm feedbackId={r.id} issue={r.issue_number} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
      <p data-ui="hint" className={hintClass}>You are on version {release.version}.</p>
    </>
  );
}
