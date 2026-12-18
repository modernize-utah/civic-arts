import { ExternalLink, FileText } from "lucide-react";
import { hintClass } from "@mc/portal-core/ui-classes";
import { channelFlagClass, channelListClass, docActionClass, docIconClass, docLinkClass, docLinksClass, docListClass, docNameClass } from "@mc/portal-core/ui-misc";
import { answerLockedClass, flagClass, mutedClass, questionClass } from "@mc/portal-core/ui-annual";
import { RichText } from "@mc/portal-core/components/RichText";
import {
  APPROVED_CHANNELS, AVOIDED_CHANNELS, CHANNEL_LABEL, NOT_APPROVED, PROFILE_QUESTIONS, docTypeText, isAvoided, type ProfileSnap,
} from "@mc/portal-core/annual/org-profile";

// Step 13, criteria C.1 and C.5: the Organization profile drawn read only, from the live profile or the copy frozen at
// submit. Ticked channels only, avoided ones marked; document names open the file when a signed link is given
// (the board screen), otherwise they are names only.

const order: string[] = [...APPROVED_CHANNELS, ...AVOIDED_CHANNELS].map((c) => c.key);

export function ProfileView({ profile, docUrls = {} }: { profile: ProfileSnap | null; docUrls?: Record<string, string> }) {
  const p = profile;
  const ticked = [...(p?.channels ?? [])].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return (
    <div>
      {PROFILE_QUESTIONS.map((q) => {
        const a = p?.[q.key];
        return (
          <div key={q.key} className={questionClass}>
            <h4>{q.title}</h4>
            {q.key !== "mission" && <p>{q.prompt}</p>}
            <div className={answerLockedClass}>{a?.text ? <RichText doc={a.doc} text={a.text} /> : <span className={mutedClass}>No answer</span>}</div>
          </div>
        );
      })}
      <div className={questionClass}>
        <h4>Communication channels</h4>
        {ticked.length === 0 && !p?.other_channel ? <div className={answerLockedClass}><span className={mutedClass}>None ticked</span></div> : (
          <ul className={channelListClass}>
            {ticked.map((c) => (
              <li key={c}>{CHANNEL_LABEL[c] ?? c}{isAvoided(c) && <span className={`${flagClass} ${channelFlagClass}`}>{NOT_APPROVED}</span>}</li>
            ))}
            {p?.other_channel && <li>Other: {p.other_channel}<span className={`${flagClass} ${channelFlagClass}`}>{NOT_APPROVED}</span></li>}
          </ul>
        )}
      </div>
      <div className={questionClass}>
        <h4>Organizational documents</h4>
        {(p?.documents ?? []).length === 0 ? <div className={answerLockedClass}><span className={mutedClass}>None</span></div> : (
          <ul className={`${docLinksClass} ${docListClass}`}>
            {p!.documents.map((d) => (
              <li key={d.id}>
                {docUrls[d.path] ? (
                  <a href={docUrls[d.path]} target="_blank" rel="noopener noreferrer" className={docLinkClass}>
                    <FileText className={docIconClass} aria-hidden="true" />
                    <span><b>{d.name}</b><small>{docTypeText(d.type)}, version {d.version}. Opens in a new tab</small></span>
                    <span className={docActionClass}>Open<ExternalLink aria-hidden="true" /></span>
                  </a>
                ) : (
                  <span className={docNameClass}>{d.name} <span data-ui="hint" className={hintClass}>({docTypeText(d.type)}, version {d.version})</span></span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
