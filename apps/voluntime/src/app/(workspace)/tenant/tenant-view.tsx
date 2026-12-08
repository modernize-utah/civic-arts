"use client";

import { Field } from "@/components/field";
import { MarkdownView } from "@/components/markdown-view";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mc/ui";
import { Input } from "@mc/ui";
import { useLabels } from "@/hooks/use-labels";
import { useTenant, useWorkspace } from "@/hooks/use-workspace";
import { adminTenantHref } from "@/lib/admin-origin";
import { websiteHref } from "@/lib/url";
import { EditorLayout } from "./editor-layout";

export function TenantView() {
  const tenant = useTenant();
  const { isAdmin } = useWorkspace();
  const copy = useLabels();
  const website = tenant.websiteUrl ? websiteHref(tenant.websiteUrl) : null;

  return (
    <EditorLayout>
      <Card>
        <CardHeader>
          <CardTitle>{copy.tenant}</CardTitle>
          <CardDescription>
            Name, website, description, and logos are managed in Admin.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Field label="Name" htmlFor="name">
            <Input id="name" readOnly maxLength={200} defaultValue={tenant.name} className="h-9" />
          </Field>
          <Field label="Website" htmlFor="websiteUrl">
            {website ? (
              <a
                id="websiteUrl"
                href={website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center text-sm text-primary underline-offset-2 hover:underline"
              >
                {tenant.websiteUrl}
              </a>
            ) : (
              <p id="websiteUrl" className="flex h-9 items-center text-sm text-muted-foreground">
                No website
              </p>
            )}
          </Field>
          <Field label="Description" htmlFor="description">
            {tenant.description?.trim() ? (
              <MarkdownView source={tenant.description} />
            ) : (
              <p id="description" className="text-sm text-muted-foreground">
                No description yet.
              </p>
            )}
          </Field>
          {isAdmin ? (
            <a href={adminTenantHref(tenant.id)} className="text-sm font-medium text-primary underline-offset-2 hover:underline">
              Edit name, website, and logos in Admin
            </a>
          ) : null}
        </CardContent>
      </Card>
    </EditorLayout>
  );
}
