"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@mc/ui";

export function OrganizationSummary({ names }: { names: string[] }) {
  if (names.length === 0) return <span className="text-muted-foreground">—</span>;
  if (names.length === 1) return <span className="whitespace-normal break-words text-muted-foreground">{names[0]}</span>;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            className="text-left whitespace-normal break-words text-muted-foreground underline decoration-dotted underline-offset-2"
            aria-label={`${names.length} organizations: ${names.join(", ")}`}
          />
        }
      >
        {names.length} organizations
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <ul className="flex flex-col gap-0.5 text-left">
          {names.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </TooltipContent>
    </Tooltip>
  );
}
