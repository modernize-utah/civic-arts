import Link from "next/link";
import { notFound } from "next/navigation";
import { getPerson } from "@/lib/admin/data";
import { SubmitButton } from "@/components/SubmitButton";
import { setAccess } from "../../actions";

export const metadata = { title: "Confirm access change" };

// Confirmation step before revoking or restoring someone's portal access.
export default async function ConfirmAccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ action?: string }>;
}) {
  const { id } = await params;
  const { action } = await searchParams;
  if (action !== "revoke" && action !== "restore") notFound();
  const person = await getPerson(id);
  if (!person) notFound();
  const revoke = action === "revoke";

  return (
    <div className="confirm">
      <h1>
        {revoke ? "Revoke" : "Restore"} portal access for {person.display_name}?
      </h1>
      {revoke ? (
        <ul>
          <li>They are signed out everywhere right away.</li>
          <li>They cannot get a sign-in code until access is restored.</li>
          <li>Their record, memberships, and history are kept.</li>
        </ul>
      ) : (
        <p>They will be able to request a code and sign in again. Their memberships decide what they can see.</p>
      )}
      <form action={setAccess} className="form-secondary">
        <input type="hidden" name="person_id" value={person.id} />
        <input type="hidden" name="action" value={action} />
        <SubmitButton label={revoke ? "Yes, revoke access" : "Yes, restore access"} pendingLabel="Saving…" />
        <Link href={`/people/${person.id}`} className="btn btn-secondary">
          Cancel
        </Link>
      </form>
    </div>
  );
}
