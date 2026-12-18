import { Fragment, type ReactNode } from "react";
import { cleanDoc, isLeadItem, type RichDoc, type RichNode } from "../annual/rich-text";
import { rteViewClass } from "@mc/portal-core/ui-classes";

// Step 12 (FLD-15 C.1): a formatted answer drawn read only with React from its document. No HTML string is
// ever made, so text is always escaped. The document is cleaned again here, so anything stored before the
// allow-list (or edited by hand) still shows only the allowed parts. No document: the plain text, as before.

function inline(nodes: RichNode[] = []): ReactNode[] {
  return nodes.map((n, i) => {
    if (n.type === "hardBreak") return <br key={i} />;
    let out: ReactNode = n.text;
    for (const m of [...(n.marks ?? [])].reverse()) {
      if (m.type === "bold") out = <strong>{out}</strong>;
      else if (m.type === "italic") out = <em>{out}</em>;
      else if (m.type === "underline") out = <u>{out}</u>;
      else if (m.type === "link") out = <a href={m.attrs.href} rel="noopener noreferrer">{out}</a>;
    }
    return <Fragment key={i}>{out}</Fragment>;
  });
}

function block(n: RichNode, i: number): ReactNode {
  if (n.type === "paragraph") {
    return <p key={i} data-indent={n.attrs?.indent || undefined}>{n.content ? inline(n.content) : <br />}</p>;
  }
  // A lead item (Tab on a first bullet) shows no bullet and no empty line, only its list.
  const items = (n.content ?? []).map((li, j) => isLeadItem(li)
    ? <li key={j} className="rte-lead">{(li.content ?? []).slice(1).map(block)}</li>
    : <li key={j}>{(li.content ?? []).map(block)}</li>);
  const indent = n.attrs?.indent || undefined;
  return n.type === "orderedList" ? <ol key={i} data-indent={indent}>{items}</ol> : <ul key={i} data-indent={indent}>{items}</ul>;
}

export function RichText({ doc, text }: { doc?: RichDoc | null; text?: string | null }) {
  const d = doc ? cleanDoc(doc) : null;
  if (!d) return <>{text}</>;
  return <div className={`rte-view ${rteViewClass}`}>{d.content.map(block)}</div>;
}
