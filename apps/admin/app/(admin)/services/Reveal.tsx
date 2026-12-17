import { cookies } from "next/headers";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { clearServiceSecret } from "./actions";

export async function SecretReveal({ id }: { id?: string }) {
  const reveal = (await cookies()).get("caswj_service_reveal")?.value;
  const [label, secret] = reveal?.split("\n") ?? [];
  if (!secret) return null;
  return (
    <section className="message message-info" aria-label="Secret shown once">
      <p>
        <strong>{label}.</strong> Copy it now. It is not shown again.
      </p>
      <p>
        <code>{secret}</code>
      </p>
      <form action={clearServiceSecret}>
        {id && <input type="hidden" name="id" value={id} />}
        <SubmitButton label="I have copied it" pendingLabel="Clearing…" variant="outline" />
      </form>
    </section>
  );
}
