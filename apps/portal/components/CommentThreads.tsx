"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fieldClass, fieldProblemBannerClass, formActionsClass, hintClass, saveStateClass, saveStateProblemClass, textareaClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { commentAddClass, commentBodyClass, commentBoxClass, commentClass, commentReplyClass, commentsClass, commentsHeadClass, commentTagClass, commentThreadClass, commentThreadResolvedClass, commentWhoClass, linkButtonClass } from "@mc/portal-core/ui-board";
import { buttonVariants } from "@mc/ui";
import { useRouter } from "next/navigation";
import { resolveComment, saveComment, type CommentResult } from "@/app/(portal)/review/actions";
import { COMMENT_LIMIT, REVIEW_PROBLEMS } from "@/lib/annual/review";
import type { ReportComment } from "@/lib/annual/report-data";

// Task 4.4: staff comments on a submitted report, per section or per question. Staff write a comment; anyone
// in the AO who can work on the report replies; staff mark a comment resolved (it collapses but stays).
// Comments and replies save on their own and never change an answer. Board reviewers read them only.

const DEBOUNCE_MS = 1200;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });

type Status = "idle" | "typing" | "saving" | "saved" | "problem";

// One comment or reply being written or edited. The first save adds it; later saves edit it.
function CommentBox({
  org, year, section, question, replyTo, existing, label, onDone,
}: {
  org: string; year: number; section: string; question: string | null; replyTo: string | null;
  existing?: { id: string; row_version: number; body: string };
  label: string;
  onDone: () => void;
}) {
  const [text, setText] = useState(existing?.body ?? "");
  const [status, setStatus] = useState<Status>("idle");
  const [problem, setProblem] = useState<string>();
  const [savedAt, setSavedAt] = useState<string>();
  const [announce, setAnnounce] = useState("");
  const [base, setBase] = useState(existing?.body ?? "");
  const ref = useRef({ text, id: existing?.id ?? null, expected: existing?.row_version ?? 0, base: existing?.body ?? "" });
  useEffect(() => {
    ref.current.text = text;
  });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inFlight = useRef<Promise<void> | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const saveRef = useRef<() => Promise<boolean>>(async () => false);
  useEffect(() => { area.current?.focus(); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const save = useCallback(async (): Promise<boolean> => {
    clearTimeout(timer.current);
    if (inFlight.current) await inFlight.current;
    const sent = ref.current.text;
    if (sent.trim() === ref.current.base.trim()) return true;
    if (!sent.trim()) return true;
    let result = { status: "problem", problem: "failed" } as CommentResult;
    setStatus("saving");
    setProblem(undefined);
    const run = (async () => {
      try {
        result = await saveComment({ org, year, section, question, replyTo, id: ref.current.id, expected: ref.current.expected, body: sent });
      } catch {
        result = { status: "problem", problem: "failed" };
      }
    })();
    inFlight.current = run;
    await run;
    inFlight.current = null;
    if (result.status === "saved") {
      ref.current.id = result.id;
      ref.current.expected = result.row_version;
      ref.current.base = sent;
      setBase(sent);
      setSavedAt(result.updated_at);
      const changed = ref.current.text !== sent;
      setStatus(changed ? "typing" : "saved");
      if (!changed) setAnnounce(`${label}: saved at ${time(result.updated_at)}.`);
      else timer.current = setTimeout(() => void saveRef.current(), DEBOUNCE_MS);
      return !changed;
    }
    setStatus("problem");
    setProblem(REVIEW_PROBLEMS[result.problem] ?? REVIEW_PROBLEMS.failed);
    setAnnounce(`${label}: not saved.`);
    return false;
  }, [label, org, question, replyTo, section, year]);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const unsaved = text.trim() !== base.trim() || status === "saving";
  useEffect(() => {
    if (!unsaved || !text.trim()) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved, text]);

  const id = `cb-${replyTo ?? existing?.id ?? `${section}-${question ?? "s"}`}`;
  return (
    <div data-ui="field" className={`${commentBoxClass} ${fieldClass}`}>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        ref={area}
        rows={3}
        value={text}
        maxLength={COMMENT_LIMIT + 200}
        aria-describedby={`${id}-state`}
        aria-invalid={status === "problem" || undefined}
        onChange={(e) => {
          setText(e.target.value);
          setStatus("typing");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => void saveRef.current(), DEBOUNCE_MS);
        }}
        onBlur={() => void saveRef.current()} className={textareaClass} />
      <p id={`${id}-state`} data-ui="save-state" className={status === "problem" ? saveStateProblemClass : saveStateClass}>
        {status === "idle" && (existing ? "Saved" : "Saves on its own as you type.")}
        {status === "typing" && "Not saved yet"}
        {status === "saving" && "Saving…"}
        {status === "saved" && savedAt && `Saved at ${time(savedAt)}`}
        {status === "problem" && problem}
      </p>
      <div data-ui="form-actions" className={formActionsClass}>
        {status === "problem" && <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={() => void saveRef.current()}>Retry</button>}
        <button
          type="button"
          className={buttonVariants({ variant: "outline", size: "sm" })}
          onClick={async () => {
            if (await saveRef.current()) onDone();
          }}
        >
          Done
        </button>
      </div>
    </div>
  );
}

export function CommentThreads({
  org, year, section, question, title, comments, me, canComment, canReply, readOnly = false,
}: {
  org: string; year: number; section: string; question: string | null;
  // What the comments are about, for labels ("Question 3", "Photos").
  title: string;
  comments: ReportComment[];
  me: string;
  canComment: boolean;
  canReply: boolean;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const top = comments.filter((c) => !c.reply_to);
  if (top.length === 0 && (!canComment || readOnly)) return null;
  const done = () => { setOpen(null); router.refresh(); };

  const thread = (c: ReportComment) => {
    const replies = comments.filter((r) => r.reply_to === c.id);
    const mine = (x: ReportComment) => !readOnly && x.author_id === me && !c.resolved_at && !comments.some((r) => r.reply_to === x.id);
    const one = (x: ReportComment) => (
      <div className={x.reply_to ? commentReplyClass : commentClass} key={x.id}>
        <p className={commentWhoClass}>
          <strong>{x.author}</strong>{x.is_staff && <span className={commentTagClass}>CASWJ staff</span>}
          <span data-ui="hint" className={hintClass}> {when(x.created_at)}{x.updated_at !== x.created_at && x.row_version > 1 ? ", edited" : ""}</span>
        </p>
        {open === `edit-${x.id}` ? (
          <CommentBox org={org} year={year} section={section} question={question} replyTo={x.reply_to}
            existing={{ id: x.id, row_version: x.row_version, body: x.body }} label={`Edit your ${x.reply_to ? "reply" : "comment"}`} onDone={done} />
        ) : (
          <>
            <p className={commentBodyClass}>{x.body}</p>
            {mine(x) && <button type="button" className={linkButtonClass} onClick={() => setOpen(`edit-${x.id}`)}>Edit</button>}
          </>
        )}
      </div>
    );
    const body = (
      <>
        {one(c)}
        {replies.map(one)}
        {!readOnly && !c.resolved_at && canReply && (open === `reply-${c.id}` ? (
          <CommentBox org={org} year={year} section={section} question={question} replyTo={c.id} label="Your reply" onDone={done} />
        ) : (
          <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={() => setOpen(`reply-${c.id}`)}>Reply</button>
        ))}
        {!readOnly && canComment && (
          <button
            type="button"
            className={buttonVariants({ variant: "outline", size: "sm" })}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setProblem(undefined);
              const r = await resolveComment(c.id, !c.resolved_at).catch(() => ({ ok: false as const, problem: "failed" }));
              setBusy(false);
              if (r.ok) router.refresh();
              else setProblem(r.problem === "not_allowed" ? "Not changed. You are not allowed to change this." : "Not changed. Something went wrong. Try again.");
            }}
          >
            {c.resolved_at ? "Open again" : "Mark resolved"}
          </button>
        )}
      </>
    );
    return c.resolved_at ? (
      <details className={commentThreadResolvedClass} key={c.id}>
        <summary className={detailsSummaryClass}>Resolved comment by {c.author}{c.resolved_by ? `, resolved by ${c.resolved_by}` : ""} ({replies.length} {replies.length === 1 ? "reply" : "replies"})</summary>
        {body}
      </details>
    ) : (
      <div className={commentThreadClass} key={c.id}>{body}</div>
    );
  };

  const openCount = top.filter((c) => !c.resolved_at).length;
  return (
    <div className={commentsClass} aria-label={`Staff comments on ${title}`} role="group">
      {top.length > 0 && <p className={commentsHeadClass}>Staff comments{openCount > 0 ? ` (${openCount} open)` : ""}</p>}
      {problem && <p data-ui="field-problem" className={fieldProblemBannerClass} role="alert">{problem}</p>}
      {top.map(thread)}
      {!readOnly && canComment && (open === "new" ? (
        <CommentBox org={org} year={year} section={section} question={question} replyTo={null} label={`Staff comment on ${title}`} onDone={done} />
      ) : (
        <button type="button" className={`${buttonVariants({ variant: "outline", size: "sm" })} ${commentAddClass}`} onClick={() => setOpen("new")}>Add a staff comment</button>
      ))}
    </div>
  );
}
