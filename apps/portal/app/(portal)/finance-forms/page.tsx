import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { FinanceForms } from "@/components/FinanceForms";
import { FinanceIconPick } from "@/components/FinanceIconPick";
import { createClient, getAccess } from "@/lib/data/client";
import { seesFinanceForms } from "@/lib/finance/forms";
import { financeIcon } from "@/lib/finance/form-icons";
import { saveFinanceForm } from "./actions";

export const metadata = { title: "Finance forms" };

type Search = { msg?: string };
type AdminForm = { id: string; name: string; url: string; icon: string; position: number; active: boolean; row_version: number };

// Step 15, Parts C and D: the finance Google Forms, for every AO member, CASWJ staff and administrators, all year.
// Administrators keep the list at the bottom. The database decides who sees the page and the forms.
export default async function FinanceFormsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [access, sees, s] = await Promise.all([getAccess(), seesFinanceForms(), searchParams]);
  if (!access || !sees) notFound();
  const db = await createClient();
  const [{ data }, admin] = await Promise.all([
    db.rpc("my_finance_forms"),
    access.is_admin
      ? db.from("finance_form_links").select("id, name, url, icon, position, active, row_version").order("position").order("name")
      : Promise.resolve({ data: null }),
  ]);
  const forms = ((data ?? []) as { id: string; name: string; url: string; icon: string }[]);
  const list = (admin.data ?? []) as AdminForm[];

  return (
    <>
      <Breadcrumb items={[{ label: "Finance forms" }]} />
      <h1>Finance forms</h1>
      <p className="hint">Use these forms all year for receipts, reimbursements and payments, card transactions, invoices and income.</p>
      <p className="hint">
        These forms are Google Forms. What you send goes to CASWJ&apos;s Google account, not the portal, and Google&apos;s privacy policy applies.
      </p>
      <Notice msg={s.msg} />
      <section className="card" aria-label="Forms">
        {forms.length === 0 ? (
          <p>No finance forms yet.{access.is_admin ? " Add one below." : ""}</p>
        ) : (
          <FinanceForms forms={forms} />
        )}
      </section>

      {access.is_admin && (
        <section className="card" id="finance-forms-list" aria-labelledby="ff-admin-h">
          <h2 id="ff-admin-h">Finance forms list</h2>
          <p className="hint">
            The Google Forms on this page, shown one at a time to every AO member, CASWJ staff and administrators. Addresses must start with
            https://docs.google.com/forms/. Turning a form off hides it; every change is kept in history.
          </p>
          {list.length === 0 ? <p>No finance forms yet.</p> : (
            <ol className="question-list">
              {list.map((f) => {
                const Icon = financeIcon(f.icon);
                return (
                  <li key={f.id} id={`form-${f.id}`} className={f.active ? undefined : "retired"}>
                    <p>
                      <span className="ci-dot" aria-hidden="true"><Icon /></span>{" "}
                      <strong>{f.name}</strong> <span className="hint">order {f.position}{f.active ? "" : ", off"}</span>
                    </p>
                    <p><a href={f.url} target="_blank" rel="noopener noreferrer">{f.url}</a></p>
                    <details className="report-extra">
                      <summary>Change</summary>
                      {/* Keyed by version, so after a save or a conflict every field shows what is stored. */}
                      <FinanceFormFields key={f.row_version} f={f} />
                    </details>
                  </li>
                );
              })}
            </ol>
          )}
          <details className="report-extra">
            <summary>Add a finance form</summary>
            <FinanceFormFields />
          </details>
        </section>
      )}
    </>
  );
}

function FinanceFormFields({ f }: { f?: AdminForm }) {
  const id = f?.id ?? "new-form";
  return (
    <form action={saveFinanceForm} className="stack-form">
      {f && <input type="hidden" name="id" value={f.id} />}
      <input type="hidden" name="row_version" value={f?.row_version ?? 0} />
      <div className="field"><label htmlFor={`${id}-name`}>Name</label><input id={`${id}-name`} name="name" required maxLength={80} defaultValue={f?.name ?? ""} /></div>
      <div className="field">
        <label htmlFor={`${id}-url`}>Google Form address</label>
        <input id={`${id}-url`} name="url" type="url" required maxLength={500} pattern={"https://docs\\.google\\.com/forms/\\S+"} placeholder="https://docs.google.com/forms/..." defaultValue={f?.url ?? ""} />
      </div>
      <FinanceIconPick id={`${id}-icon`} value={f?.icon ?? "receipt"} />
      <div className="field"><label htmlFor={`${id}-pos`}>Order</label><input id={`${id}-pos`} name="position" inputMode="numeric" defaultValue={f?.position ?? 10} /></div>
      <label className="check"><input type="checkbox" name="active" defaultChecked={f ? f.active : true} /> Shown on this page</label>
      <SubmitButton label={f ? "Save form" : "Add form"} pendingLabel="Saving…" className="btn btn-secondary" />
    </form>
  );
}
