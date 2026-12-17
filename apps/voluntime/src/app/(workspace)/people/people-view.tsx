"use client";

import { ChevronDownIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { pullPortalDirectoryAction } from "@/app/actions/external-sync";
import { removeMemberAction, removeMembersAction, updateMemberAction, type MemberPatch } from "@/app/actions/members";
import { TimeEntryDialog } from "@/components/entity-forms/time-entry-form";
import { Badge } from "@mc/ui";
import { Button } from "@mc/ui";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mc/ui";
import { Checkbox } from "@mc/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@mc/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mc/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@mc/ui";
import { PageSkeleton } from "@/components/skeletons";
import { PersonProfileDialog } from "./person-profile-dialog";
import { useActionMutation } from "@/hooks/use-action-mutation";
import { useLabels } from "@/hooks/use-labels";
import { useLookups } from "@/hooks/use-lookups";
import { useMembers } from "@/hooks/use-members";
import { useTenant, useWorkspace } from "@/hooks/use-workspace";
import { formatPersonName } from "@/lib/format";
import { keys } from "@/lib/queries";
import type { Membership } from "@/lib/types";
import { organizationNames, roleLabel } from "./member-shared";
import { PersonDialog } from "./person-forms";
import { InlineEmail } from "./inline-email";
import { OrganizationSummary } from "./organization-summary";
import { PersonActions } from "./person-actions";
import { PersonConnectionDialog } from "./person-connection-dialog";

function removalDescription(count: number, tenantName: string) {
  const people = count === 1 ? "1 person" : `${count} people`;
  const history = count === 1 ? "Their account and time history stay." : "Their accounts and time history stay.";
  return `${people} will lose access to ${tenantName}. ${history}`;
}

export function PeopleView() {
  const tenant = useTenant();
  const copy = useLabels();
  const { viewer, isAdmin, isCoordinator, groupOrganizations } = useWorkspace();
  const { members: allMembers, isPending: membersPending } = useMembers();
  const members = isCoordinator
    ? allMembers.filter((member) => (member.organizationIds ?? []).some((id) => groupOrganizations.includes(id)))
    : allMembers;
  const { lookups, isPending: lookupsPending } = useLookups();
  const [selected, setSelected] = useState<string[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [editMember, setEditMember] = useState<Membership | null>(null);
  const [profileMember, setProfileMember] = useState<Membership | null>(null);
  const [connectionMember, setConnectionMember] = useState<Membership | null>(null);
  const [removeMember, setRemoveMember] = useState<Membership | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<Membership[] | null>(null);
  const [timeFor, setTimeFor] = useState<string[] | null>(null);
  const externalPeople = Boolean(tenant.preferences.portalDirectorySync);
  const invalidate = [keys.members(tenant.id)];
  const pullPeople = useActionMutation(() => pullPortalDirectoryAction(tenant.id), { invalidate });
  const update = useActionMutation(
    ({ membershipId, patch }: { membershipId: string; patch: MemberPatch }) =>
      updateMemberAction(tenant.id, membershipId, patch),
    { invalidate },
  );
  const [emailSavingId, setEmailSavingId] = useState<string | null>(null);
  const saveEmail = useActionMutation(
    ({ membershipId, email }: { membershipId: string; email: string }) =>
      updateMemberAction(tenant.id, membershipId, { email }),
    { invalidate, silent: true, onSuccess: () => toast.success("Email saved.") },
  );

  async function saveMemberEmail(membershipId: string, email: string) {
    setEmailSavingId(membershipId);
    try {
      await saveEmail.mutateAsync({ membershipId, email });
    } finally {
      setEmailSavingId((current) => (current === membershipId ? null : current));
    }
  }
  const remove = useActionMutation((membershipId: string) => removeMemberAction(tenant.id, membershipId), {
    invalidate,
    onSuccess: () => setRemoveMember(null),
  });
  const removeMany = useActionMutation(
    (membershipIds: string[]) => removeMembersAction(tenant.id, membershipIds),
    {
      invalidate,
      onSuccess: () => {
        setPendingRemoval(null);
        setSelected([]);
      },
    },
  );

  const selectedIds = useMemo(() => new Set(selected), [selected]);
  const allSelected = members.length > 0 && members.every((member) => selectedIds.has(member.id));
  if (membersPending || lookupsPending) return <PageSkeleton rows={8} />;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>People</CardTitle>
          <CardDescription>
            {externalPeople
              ? "People are managed by an external system of record. You can pull the latest list, but cannot create or edit members here."
              : "Volunteers log their own time, and time for people they are connected to. Admins can log time for others. Removing someone leaves the account and their history."}
          </CardDescription>
          <CardAction className="flex flex-col items-end gap-2">
            {externalPeople && isAdmin ? (
              <Button type="button" className="h-9" disabled={pullPeople.isPending} onClick={() => pullPeople.mutate()}>
                Pull from source
              </Button>
            ) : null}
            {!externalPeople && isAdmin ? (
              <Button type="button" className="h-9" onClick={() => setAddOpen(true)}>
                Add person
              </Button>
            ) : null}
            {!externalPeople && selected.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button type="button" variant="outline" className="h-9" />}>
                  Actions
                  <ChevronDownIcon data-icon="inline-end" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() =>
                      setTimeFor(members.filter((member) => selectedIds.has(member.id)).map((member) => member.userId))
                    }
                  >
                    Add time
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setPendingRemoval(members.filter((member) => selectedIds.has(member.id)))}
                  >
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
            {externalPeople && selected.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button type="button" variant="outline" className="h-9" />}>
                  Actions
                  <ChevronDownIcon data-icon="inline-end" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() =>
                      setTimeFor(members.filter((member) => selectedIds.has(member.id)).map((member) => member.userId))
                    }
                  >
                    Add time
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-9">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={(checked) => {
                        setSelected(checked === true ? members.map((member) => member.id) : []);
                      }}
                      aria-label="Select all people"
                    />
                  </TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>{copy.organizations}</TableHead>
                  <TableHead className="w-20">Status</TableHead>
                  <TableHead className="w-12 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => (
                  <TableRow key={member.id} data-state={selectedIds.has(member.id) ? "selected" : undefined}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.has(member.id)}
                        onCheckedChange={(checked) => {
                          setSelected((current) =>
                            checked === true ? [...current, member.id] : current.filter((id) => id !== member.id),
                          );
                        }}
                        aria-label={`Select ${formatPersonName(member.user)}`}
                      />
                    </TableCell>
                    <TableCell className="whitespace-normal break-words leading-snug">
                      <button
                        type="button"
                        className="text-left font-medium hover:underline"
                        onClick={() => setProfileMember(member)}
                      >
                        {formatPersonName(member.user)}
                      </button>
                      {member.userId === viewer.id ? (
                        <span className="ml-1.5 text-xs font-normal text-muted-foreground">you</span>
                      ) : null}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {externalPeople ? (
                        <span className="text-sm">{member.user.email}</span>
                      ) : (
                        <InlineEmail
                          email={member.user.email ?? ""}
                          name={formatPersonName(member.user)}
                          pending={emailSavingId === member.id}
                          onSave={(email) => saveMemberEmail(member.id, email)}
                        />
                      )}
                    </TableCell>
                    <TableCell className="max-w-36 whitespace-normal break-words leading-snug">
                      {roleLabel(member.role.code, member.role.name)}
                    </TableCell>
                    <TableCell className="max-w-44 whitespace-normal break-words leading-snug">
                      <OrganizationSummary names={organizationNames(member, lookups.organizations)} />
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.isActive === false ? "outline" : "secondary"}>
                        {member.isActive === false ? "Inactive" : "Active"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <PersonActions
                        member={member}
                        readOnlyExternal={externalPeople}
                        onEdit={() => setEditMember(member)}
                        onRemove={() => setRemoveMember(member)}
                        onToggleActive={() =>
                          update.mutate({ membershipId: member.id, patch: { isActive: member.isActive === false } })
                        }
                        onAddTime={() => setTimeFor([member.userId])}
                        onAddConnection={isAdmin ? () => setConnectionMember(member) : undefined}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-col gap-3 px-4 md:hidden">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={allSelected}
                onCheckedChange={(checked) => {
                  setSelected(checked === true ? members.map((member) => member.id) : []);
                }}
                aria-label="Select all people"
              />
              Select all
            </label>
            <ul className="flex flex-col gap-2">
              {members.map((member) => (
                <li
                  key={member.id}
                  className="rounded-xl border bg-background p-3 ring-1 ring-foreground/10 data-[state=selected]:bg-muted/40"
                  data-state={selectedIds.has(member.id) ? "selected" : undefined}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox
                      className="mt-0.5"
                      checked={selectedIds.has(member.id)}
                      onCheckedChange={(checked) => {
                        setSelected((current) =>
                          checked === true ? [...current, member.id] : current.filter((id) => id !== member.id),
                        );
                      }}
                      aria-label={`Select ${formatPersonName(member.user)}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p>
                          <button
                            type="button"
                            className="text-left font-medium hover:underline"
                            onClick={() => setProfileMember(member)}
                          >
                            {formatPersonName(member.user)}
                          </button>
                          {member.userId === viewer.id ? (
                            <span className="ml-1.5 text-xs font-normal text-muted-foreground">you</span>
                          ) : null}
                        </p>
                        <PersonActions
                          member={member}
                          readOnlyExternal={externalPeople}
                          onEdit={() => setEditMember(member)}
                          onRemove={() => setRemoveMember(member)}
                          onToggleActive={() =>
                            update.mutate({ membershipId: member.id, patch: { isActive: member.isActive === false } })
                          }
                          onAddTime={() => setTimeFor([member.userId])}
                          onAddConnection={isAdmin ? () => setConnectionMember(member) : undefined}
                        />
                      </div>
                      {externalPeople ? (
                        <p className="mt-1 text-sm text-muted-foreground">{member.user.email}</p>
                      ) : (
                      <InlineEmail
                        email={member.user.email ?? ""}
                        name={formatPersonName(member.user)}
                        pending={emailSavingId === member.id}
                        onSave={(email) => saveMemberEmail(member.id, email)}
                      />
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span>{roleLabel(member.role.code, member.role.name)}</span>
                        <Badge variant={member.isActive === false ? "outline" : "secondary"}>
                          {member.isActive === false ? "Inactive" : "Active"}
                        </Badge>
                        <OrganizationSummary names={organizationNames(member, lookups.organizations)} />
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
      <PersonProfileDialog
        member={profileMember}
        organizationNames={profileMember ? organizationNames(profileMember, lookups.organizations) : []}
        timeZone={viewer.timezone}
        onOpenChange={(open) => {
          if (!open) setProfileMember(null);
        }}
      />
      <PersonDialog open={addOpen} onOpenChange={setAddOpen} />
      <PersonDialog
        open={Boolean(editMember)}
        onOpenChange={(open) => {
          if (!open) setEditMember(null);
        }}
        member={editMember}
      />
      <PersonConnectionDialog
        member={connectionMember}
        members={allMembers}
        onOpenChange={(open) => {
          if (!open) setConnectionMember(null);
        }}
      />
      <TimeEntryDialog
        open={Boolean(timeFor)}
        onOpenChange={(open) => {
          if (!open) setTimeFor(null);
        }}
        userId={timeFor?.length === 1 ? timeFor[0] : undefined}
        userIds={timeFor && timeFor.length > 1 ? timeFor : undefined}
      />
      <AlertDialog
        open={Boolean(pendingRemoval)}
        onOpenChange={(open) => {
          if (!open && !removeMany.isPending) setPendingRemoval(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove from tenant?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingRemoval ? removalDescription(pendingRemoval.length, tenant.name) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removeMany.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={removeMany.isPending || !pendingRemoval?.length}
              onClick={() => {
                if (pendingRemoval?.length) removeMany.mutate(pendingRemoval.map((member) => member.id));
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={Boolean(removeMember)}
        onOpenChange={(open) => {
          if (!open) setRemoveMember(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove from tenant?</AlertDialogTitle>
            <AlertDialogDescription>
              {removeMember
                ? `${formatPersonName(removeMember.user)} will lose access to ${tenant.name}. Their account and time history stay.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => {
                if (removeMember) remove.mutate(removeMember.id);
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
