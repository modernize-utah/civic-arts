import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { PrintButton } from "@/components/PrintButton";
import { dayText } from "@mc/portal-core/annual/format";
import { loadMeeting, meetingAccess } from "@/lib/meetings/data";
import { countsText, voteCounts, voteLabel, voteSummary } from "@mc/portal-core/meetings/format";
import { draftFlagClass } from "@mc/portal-core/ui-classes";
import { historyTextClass, kickerClass } from "@mc/portal-core/ui-annual";

export const metadata = { title: "Minutes" };

// Task 5.1 criterion 20: the minutes for the browser's Print. Readers get the latest approved version with its
// vote; managers get the latest version, flagged as a draft until approved.
export default async function MinutesPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await meetingAccess();
  if (!access.reads) redirect("/meetings");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const d = await loadMeeting(id, false);
  if (!d) notFound();
  const m = d.meeting;
  const v = access.manages ? d.minutes[0] : d.minutes.find((x) => x.approved_on);
  const vote = v ? d.votes.find((x) => x.version === v.version && x.result === "passed") : undefined;
  const counts = vote ? voteCounts(vote.members) : null;
  return (
    <>
      <Breadcrumb items={[{ href: "/meetings", label: "Board meetings" }, { href: `/meetings/${m.id}`, label: m.title }, { label: "Minutes" }]} />
      <p className={kickerClass}>Cultural Arts Society of West Jordan</p>
      <h1>{m.title}: Minutes</h1>
      <p>{dayText(m.meeting_on)}{m.location ? `, ${m.location}` : ""}</p>
      <p className="no-print"><PrintButton label="Print minutes" /> <Link href={`/meetings/${m.id}`}>Back to the meeting</Link></p>
      {!v ? <p>Minutes not approved yet.</p> : (
        <>
          {!v.approved_on && <p><span className={draftFlagClass} data-ui="draft-flag">Draft, not approved (version {v.version})</span></p>}
          <div className={historyTextClass}>{v.body}</div>
          {vote && counts && (
            <>
              <h2>Approval</h2>
              <p>{voteSummary({ voted_on: vote.voted_on, result: vote.result, mover: d.name(vote.mover_id) ?? "–", seconder: d.name(vote.seconder_id) ?? "–", counts }, dayText)}</p>
              <p>Motion: {vote.motion}</p>
              <p>{countsText(counts)}</p>
              <ul>
                {[...vote.members]
                  .sort((a, b) => (d.name(a.person_id) ?? "").localeCompare(d.name(b.person_id) ?? ""))
                  .map((x) => <li key={x.person_id}>{d.name(x.person_id)}: {voteLabel(x.vote)}</li>)}
              </ul>
            </>
          )}
        </>
      )}
    </>
  );
}
