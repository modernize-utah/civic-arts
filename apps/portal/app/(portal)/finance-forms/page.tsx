import { notFound } from "next/navigation";
import { cardClass, checkClass, fieldClass, hintClass, inputClass, checkInputClass, reportExtraClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { ciDotClass, financeFormsListLinkClass } from "@mc/portal-core/ui-misc";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { FinanceForms } from "@/components/FinanceForms";
import { FinanceIconPick } from "@/components/FinanceIconPick";
import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { seesFinanceForms } from "@/lib/finance/forms";
import { financeIcon } from "@/lib/finance/form-icons";
import { saveFinanceForm } from "./actions";
import { questionListClass, questionRetiredClass, stackFormClass } from "@mc/portal-core/ui-annual";

export const metadata = { title: "Finance forms" };

type Search = { msg?: string };
type AdminForm = { id: string; name: string; url: string; icon: string; position: number; active: boolean; row_version: number };

// Step 15, Parts C and D: the finance Google Forms, for every AO member, CASWJ staff and administrators, all year.
// Administrators keep the list at the bottom. The database decides who sees the page and the forms.
export default async function FinanceFormsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [access, sees, s] = await Promise.all([getAccess(), seesFinanceForms(), searchParams]);
  if (!access || !sees) notFound();
  const [formsRaw, adminRows] = await Promise.all([
    callProcedure(await currentActorId(), "my_finance_forms").catch(() => []),
    access.is_admin ? getDb().orm.portal.FinanceFormLink.all() : Promise.resolve([]),
  ]);
  const forms = ((formsRaw ?? []) as { id: string; name: string; url: string; icon: string }[]);
  const list = [...adminRows]
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))
    .map((f) => ({
      id: f.id,
      name: f.name,
      url: f.url,
      icon: f.icon,
      position: f.position,
      active: f.active,
      row_version: f.rowVersion,
    })) as AdminForm[];

  return (
    <>
      <Breadcrumb items={[{ label: "Finance forms" }]} />
      <h1>Finance forms</h1>
      <p data-ui="hint" className={hintClass}>Use these forms all year for receipts, reimbursements and payments, card transactions, invoices and income.</p>
      <p data-ui="hint" className={hintClass}>
        These forms are Google Forms. What you send goes to CASWJ&apos;s Google account, not the portal, and Google&apos;s privacy policy applies.
      </p>
      <Notice msg={s.msg} />
      <section data-ui="card" className={cardClass} aria-label="Forms">
        {forms.length === 0 ? (
          <p>No finance forms yet.{access.is_admin ? " Add one below." : ""}</p>
        ) : (
          <FinanceForms forms={forms} />
        )}
      </section>

      {access.is_admin && (
        <section data-ui="card" className={cardClass} id="finance-forms-list" aria-labelledby="ff-admin-h">
          <h2 id="ff-admin-h">Finance forms list</h2>
          <p data-ui="hint" className={hintClass}>
            The Google Forms on this page, shown one at a time to every AO member, CASWJ staff and administrators. Addresses must start with
            https://docs.google.com/forms/. Turning a form off hides it; every change is kept in history.
          </p>
          {list.length === 0 ? <p>No finance forms yet.</p> : (
            <ol className={questionListClass}>
              {list.map((f) => {
                const Icon = financeIcon(f.icon);
                return (
                  <li key={f.id} id={`form-${f.id}`} className={f.active ? undefined : questionRetiredClass}>
                    <p>
                      <span className={ciDotClass} aria-hidden="true"><Icon /></span>{" "}
                      <strong>{f.name}</strong> <span data-ui="hint" className={hintClass}>order {f.position}{f.active ? "" : ", off"}</span>
                    </p>
                    <p><a href={f.url} target="_blank" rel="noopener noreferrer" className={financeFormsListLinkClass}>{f.url}</a></p>
                    <details className={reportExtraClass}>
                      <summary className={detailsSummaryClass}>Change</summary>
                      {/* Keyed by version, so after a save or a conflict every field shows what is stored. */}
                      <FinanceFormFields key={f.row_version} f={f} />
                    </details>
                  </li>
                );
              })}
            </ol>
          )}
          <details className={reportExtraClass}>
            <summary className={detailsSummaryClass}>Add a finance form</summary>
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
    <form action={saveFinanceForm} className={stackFormClass}>
      {f && <input type="hidden" name="id" value={f.id} />}
      <input type="hidden" name="row_version" value={f?.row_version ?? 0} />
      <div data-ui="field" className={fieldClass}><label htmlFor={`${id}-name`}>Name</label><input id={`${id}-name`} name="name" required maxLength={80} defaultValue={f?.name ?? ""} className={inputClass} /></div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${id}-url`}>Google Form address</label>
        <input id={`${id}-url`} name="url" type="url" required maxLength={500} pattern={"https://docs\\.google\\.com/forms/\\S+"} placeholder="https://docs.google.com/forms/..." defaultValue={f?.url ?? ""} className={inputClass} />
      </div>
      <FinanceIconPick id={`${id}-icon`} value={f?.icon ?? "receipt"} />
      <div data-ui="field" className={fieldClass}><label htmlFor={`${id}-pos`}>Order</label><input id={`${id}-pos`} name="position" inputMode="numeric" defaultValue={f?.position ?? 10} className={inputClass} /></div>
      <label data-ui="check" className={checkClass}><input type="checkbox" name="active" defaultChecked={f ? f.active : true} className={checkInputClass} /> Shown on this page</label>
      <SubmitButton label={f ? "Save form" : "Add form"} pendingLabel="Saving…" variant="outline" />
    </form>
  );
}
