"use client";

import { brandFontLabels, brandFonts, brandStyle, defaultTheme, type BrandTheme } from "@mc/brand";
import { Button, Input, Label } from "@mc/ui";
import { selectClass } from "@mc/portal-core/ui-classes";

type TenantValues = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  websiteUrl: string;
  parentWebsiteLink: string;
  primary: string;
  primaryForeground: string;
  highlight: string;
  accent: string;
  success: string;
  surface: string;
  surfaceForeground: string;
  foreground: string;
  headingFont: string;
  bodyFont: string;
};

const colors = [
  ["primary", "Primary"],
  ["primaryForeground", "Primary text"],
  ["highlight", "Highlight"],
  ["accent", "Accent"],
  ["success", "Success"],
  ["surface", "Surface"],
  ["surfaceForeground", "Surface text"],
  ["foreground", "Foreground"],
] as const;

export function TenantForm({
  tenant,
  action,
}: {
  tenant?: TenantValues;
  action: (formData: FormData) => void;
}) {
  const values = tenant ?? {
    name: "",
    slug: "",
    description: "",
    websiteUrl: "",
    parentWebsiteLink: "",
    primary: defaultTheme.primary,
    primaryForeground: defaultTheme.primaryForeground,
    highlight: defaultTheme.highlight,
    accent: defaultTheme.accent,
    success: defaultTheme.success,
    surface: defaultTheme.surface,
    surfaceForeground: defaultTheme.surfaceForeground,
    foreground: defaultTheme.foreground,
    headingFont: "HelveticaNeue",
    bodyFont: "NunitoSans",
  };
  const preview: BrandTheme = {
    id: tenant?.id ?? "preview",
    tenantId: tenant?.id ?? null,
    chartColor: values.primary,
    categoricalPalette: [],
    sequentialPalette: [],
    divergingPalette: [],
    ...values,
    name: values.name || "Preview",
  };

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="grid gap-4">
        <Field name="name" label="Name" defaultValue={values.name} required />
        <Field name="slug" label="Address slug" defaultValue={values.slug} hint="Becomes slug.timetrack.artsis.org" />
        <Field name="description" label="Description" defaultValue={values.description} />
        <Field name="websiteUrl" label="Website" defaultValue={values.websiteUrl} />
        <Field
          name="parentWebsiteLink"
          label="Parent website"
          defaultValue={values.parentWebsiteLink}
          hint="Shown in the signed-in footer as a link to the parent organization."
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {colors.map(([name, label]) => (
            <Field key={name} name={name} label={label} defaultValue={values[name]} type="color" />
          ))}
        </div>
        <FontField name="headingFont" label="Heading font" defaultValue={values.headingFont} />
        <FontField name="bodyFont" label="Body font" defaultValue={values.bodyFont} />
        {tenant ? (
          <div className="grid gap-2">
            <Label htmlFor="logoKind">Logo type</Label>
            <select id="logoKind" name="logoKind" className={selectClass + " h-11 rounded-[var(--radius-button)] border border-input bg-card px-3"}>
              <option value="mark">Mark</option>
              <option value="wordmark">Light on dark</option>
              <option value="wordmarkOnLight">Dark on light</option>
            </select>
            <Label htmlFor="logo">Logo file</Label>
            <Input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" />
          </div>
        ) : null}
        <Button type="submit">{tenant ? "Save tenant" : "Create tenant"}</Button>
      </div>
      <aside className="rounded-lg border p-4" style={brandStyle(preview)}>
        <p className="font-heading text-2xl">{values.name || "Tenant name"}</p>
        <p className="mt-2 text-sm">{values.description || "Description"}</p>
        <p className="mt-4 text-sm">{values.slug ? `${values.slug}.timetrack.artsis.org` : "Address"}</p>
      </aside>
    </form>
  );
}

function Field({
  name,
  label,
  defaultValue,
  hint,
  required,
  type = "text",
}: {
  name: string;
  label: string;
  defaultValue: string;
  hint?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} defaultValue={defaultValue} required={required} aria-describedby={hint ? `${name}-hint` : undefined} />
      {hint ? <p id={`${name}-hint`} className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function FontField({ name, label, defaultValue }: { name: string; label: string; defaultValue: string }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <select id={name} name={name} defaultValue={defaultValue} className={selectClass + " h-11 rounded-[var(--radius-button)] border border-input bg-card px-3"}>
        {brandFonts.map((font) => (
          <option key={font} value={font}>
            {brandFontLabels[font]}
          </option>
        ))}
      </select>
    </div>
  );
}
