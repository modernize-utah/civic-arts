"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { createConnectionAction, deleteConnectionAction, updateConnectionAction } from "@/app/actions/connections";
import { DialogActions } from "@/components/dialog-actions";
import { EntityFormDialog } from "@/components/entity-forms/entity-form-dialog";
import { Field } from "@/components/field";
import { SelectField } from "@/components/select-field";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@mc/ui";
import { useActionMutation } from "@/hooks/use-action-mutation";
import { useTenant } from "@/hooks/use-workspace";
import { formatPersonName } from "@/lib/format";
import { connectionPersonName, memberRelationships, relationshipFor } from "@/lib/member-connection";
import { connectionsQuery, keys } from "@/lib/queries";
import type { Membership } from "@/lib/types";

const relationshipOptions = memberRelationships.map((relationship) => ({ value: relationship, label: relationship }));

export function PersonConnectionDialog({
  member,
  members,
  onOpenChange,
}: {
  member: Membership | null;
  members: Membership[];
  onOpenChange: (open: boolean) => void;
}) {
  const tenant = useTenant();
  const connections = useQuery({ ...connectionsQuery(tenant.id), enabled: Boolean(member) });
  const [otherUserId, setOtherUserId] = useState("");
  const [relationship, setRelationship] = useState<string>(memberRelationships[0]);
  const invalidate = [keys.connections(tenant.id)];

  const create = useActionMutation(
    (input: { userId: string; connectedUserId: string; relationship: string }) =>
      createConnectionAction(tenant.id, input),
    {
      invalidate,
      onSuccess: () => {
        setOtherUserId("");
        onOpenChange(false);
      },
    },
  );
  const update = useActionMutation(
    (input: { connectionId: string; userId: string; relationship: string }) =>
      updateConnectionAction(tenant.id, input.connectionId, {
        userId: input.userId,
        relationship: input.relationship,
      }),
    { invalidate },
  );
  const remove = useActionMutation(
    (connectionId: string) => deleteConnectionAction(tenant.id, connectionId),
    { invalidate },
  );

  const linked = member
    ? (connections.data ?? []).filter(
        (connection) => connection.userAId === member.userId || connection.userBId === member.userId,
      )
    : [];
  const taken = new Set(linked.flatMap((connection) => [connection.userAId, connection.userBId]));
  const choices = member
    ? members
        .filter((item) => item.userId !== member.userId && item.isActive !== false && !taken.has(item.userId))
        .map((item) => ({ value: item.userId, label: connectionPersonName(item.user) }))
    : [];
  const targetName = member ? formatPersonName(member.user) : "";

  return (
    <EntityFormDialog
      open={Boolean(member)}
      onOpenChange={(open) => {
        if (!open) setOtherUserId("");
        onOpenChange(open);
      }}
      title={member ? `Add connection for ${targetName}` : "Add connection"}
      description={
        member
          ? `Link ${targetName} with another person so they can log time for each other. The relationship is how the selected person relates to ${targetName}.`
          : undefined
      }
      className="sm:max-w-lg"
    >
      {member ? (
        <form
          id="add-connection-form"
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!otherUserId) return;
            create.mutate({ userId: member.userId, connectedUserId: otherUserId, relationship });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Person">
              <SelectField
                aria-label="Person"
                value={otherUserId}
                onValueChange={setOtherUserId}
                options={choices}
                placeholder={choices.length ? "Select a person" : "No available people"}
                disabled={choices.length === 0}
                className="h-9"
              />
            </Field>
            <Field label="Relationship">
              <SelectField
                aria-label="Relationship"
                value={relationship}
                onValueChange={setRelationship}
                options={relationshipOptions}
                className="h-9"
              />
            </Field>
          </div>
          {linked.length > 0 ? (
            <div className="flex flex-col gap-2 border-t pt-3">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Current connections
              </p>
              <ul className="flex flex-col gap-2">
                {linked.map((connection) => {
                  const person = connection.userAId === member.userId ? connection.userB : connection.userA;
                  const currentRel = relationshipFor(connection, member.userId);
                  return (
                    <li key={connection.id} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm">{connectionPersonName(person)}</span>
                      <SelectField
                        aria-label={`Relationship to ${connectionPersonName(person)}`}
                        value={currentRel}
                        onValueChange={(next) =>
                          update.mutate({ connectionId: connection.id, userId: member.userId, relationship: next })
                        }
                        options={relationshipOptions}
                        disabled={update.isPending || remove.isPending}
                        className="h-8 w-36"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8"
                        disabled={update.isPending || remove.isPending}
                        onClick={() => remove.mutate(connection.id)}
                      >
                        Remove
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          <DialogActions form="add-connection-form">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <SubmitButton pending={create.isPending} disabled={!otherUserId}>
              Connect
            </SubmitButton>
          </DialogActions>
        </form>
      ) : null}
    </EntityFormDialog>
  );
}
