import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { hintClass, inlineFormClass } from "@mc/portal-core/ui-classes";
import { notFound } from "next/navigation";
import { PORTAL_ACCESS_LABEL } from "@mc/portal-core/admin/data";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { startViewAsPerson } from "../../view-as/actions";
import { DetailsSection } from "./DetailsSection";
import { HistorySection } from "./HistorySection";
import { MembershipsSection } from "./MembershipsSection";
import { PositionsSection } from "./PositionsSection";
import { accessTone, loadPersonPage } from "./person-data";
import { UUID } from "@mc/portal-core/validation";

export const metadata = { title: "Person" };

export default async function PersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const { id } = await params;
  const { msg } = await searchParams;
  if (!UUID.test(id)) notFound();
  const data = await loadPersonPage(id);
  if (!data) notFound();
  const { access, person, isAdmin } = data;

  return (
    <>
      <Breadcrumb items={[{ href: "/people", label: "People" }, { label: person.display_name }]} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h1>{person.display_name}</h1>
        {isAdmin && (
          <Badge tone={accessTone[person.portal_access]}>{PORTAL_ACCESS_LABEL[person.portal_access]}</Badge>
        )}
      </div>
      <Notice msg={msg} />
      {isAdmin && person.id !== access?.person_id && (person.portal_access === "active" || person.portal_access === "not_signed_in") && (
        <form action={startViewAsPerson} data-ui="inline-form" className={inlineFormClass}>
          <input type="hidden" name="person" value={person.id} />
          <SubmitButton label={`View as ${person.display_name}`} pendingLabel="Starting…" variant="outline" />
          <span data-ui="hint" className={hintClass}>Read only. Ends after 60 minutes or with Stop viewing.</span>
        </form>
      )}

      <DetailsSection data={data} />
      <MembershipsSection data={data} />
      <PositionsSection data={data} />
      <HistorySection data={data} />
    </>
  );
}
