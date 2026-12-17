"use client";

import { MoreVerticalIcon } from "lucide-react";
import { Button } from "@mc/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@mc/ui";
import type { Membership } from "@/lib/types";

export function PersonActions({
  member,
  readOnlyExternal,
  onEdit,
  onRemove,
  onToggleActive,
  onAddTime,
  onAddConnection,
}: {
  member: Membership;
  readOnlyExternal?: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onToggleActive: () => void;
  onAddTime: () => void;
  onAddConnection?: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" variant="ghost" size="icon-sm" className="shrink-0" aria-label="Actions" />}
      >
        <MoreVerticalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {!readOnlyExternal ? <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem> : null}
        {!readOnlyExternal && onAddConnection ? (
          <DropdownMenuItem onClick={onAddConnection}>Add connection</DropdownMenuItem>
        ) : null}
        {!readOnlyExternal ? <DropdownMenuItem onClick={onRemove}>Remove</DropdownMenuItem> : null}
        {!readOnlyExternal ? (
          <DropdownMenuItem onClick={onToggleActive}>
            {member.isActive === false ? "Activate" : "Deactivate"}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={onAddTime}>Add Time</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
