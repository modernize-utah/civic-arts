import {
  asDateOnly,
  type Body,
  description,
  has,
  ids,
  optional,
  type Optional,
  optionalDescription,
  optionalString,
  optionalUuid,
  requireString,
  requireUuid,
  sourceRef,
} from "@/lib/api/json";
import { validation } from "@/lib/api/errors";
import { type EntryPlacement, type Mode } from "./shared";
import {
  type EntryTimes,
  type PunchFields,
  type TimeFields,
  durationTimes,
  parsePunchFields,
  parseTimeFields,
  totalTimes,
} from "./times";

export type { EntryPlacement };

export type CreateTimeEntryRequest = {
  mode: Mode;
  placement: EntryPlacement;
  punch: PunchFields | null;
  times: EntryTimes | null;
  hourlyRateId: string | null;
};

function parsePlacement(body: Body): EntryPlacement {
  const tenantId = requireUuid(body, "tenantId");
  const organizationId = optionalUuid(body, "organizationId");
  const projectId = optionalUuid(body, "projectId");
  const taskCategoryId = optionalUuid(body, "taskCategoryId");
  const entryDescription = optionalDescription(body);
  const tagIds = ids(body, "tagIds", true);
  return {
    tenantId,
    organizationId,
    projectId,
    taskCategoryId,
    description: entryDescription,
    tagIds,
    sourceRef: sourceRef(body),
  };
}

function parseCreate(body: Body, fixedMode: Mode | null): CreateTimeEntryRequest {
  let mode = fixedMode;
  if (mode === null) {
    const value = requireString(body, "mode");
    if (value !== "Punch" && value !== "Duration" && value !== "Total") {
      validation("mode must be Punch, Duration, or Total.");
    }

    mode = value;
  }

  const placement = parsePlacement(body);
  const hourlyRateId = has(body, "hourlyRateId") ? optionalUuid(body, "hourlyRateId") : null;
  if (mode === "Punch") {
    return { mode, placement, punch: parsePunchFields(body), times: null, hourlyRateId };
  }

  const times = mode === "Duration" ? durationTimes(parseTimeFields(body), null) : totalTimes(parseTimeFields(body), null);
  return { mode, placement, punch: null, times, hourlyRateId };
}

export function parseCreateTimeEntry(body: Body) {
  return parseCreate(body, null);
}

const maxBatchDays = 31;
const dayTimeKeys = ["occurredOn", "startedAt", "endedAt", "durationMinutes"] as const;

function dayTimes(value: unknown): Body {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    validation("entries must be a list of days.");
  }

  const day = value as Body;
  const next: Body = {};
  for (const key of dayTimeKeys) {
    if (has(day, key)) {
      next[key] = day[key];
    }
  }

  return next;
}

export function parseCreateTimeEntries(body: Body): CreateTimeEntryRequest[] {
  if (!has(body, "entries") || !Array.isArray(body.entries)) {
    validation("entries must be a list of days.");
  }

  const days = body.entries;
  if (days.length < 1) {
    validation("entries must include at least one day.");
  }

  if (days.length > maxBatchDays) {
    validation("You can save up to 31 days at once.");
  }

  if (has(body, "sourceRef") && body.sourceRef != null && body.sourceRef !== "") {
    validation("sourceRef cannot be set when saving multiple days.");
  }

  const mode = requireString(body, "mode");
  if (mode !== "Duration" && mode !== "Total") {
    validation("A batch can only save duration or total time.");
  }

  const shared: Body = { ...body };
  delete shared.entries;
  for (const key of dayTimeKeys) {
    delete shared[key];
  }

  const parsed = days.map((day) => parseCreate({ ...shared, ...dayTimes(day) }, null));
  const durationMinutes = parsed[0].times!.durationMinutes;
  if (parsed.some((item) => item.times!.durationMinutes !== durationMinutes)) {
    validation("Each day must use the same duration.");
  }

  const started = parsed.filter((item) => item.times!.startedAt !== null).length;
  if (started !== 0 && started !== parsed.length) {
    validation("Each day must use the same start time.");
  }

  const ended = parsed.filter((item) => item.times!.endedAt !== null).length;
  if (ended !== 0 && ended !== parsed.length) {
    validation("Each day must use the same end time.");
  }

  const dates = parsed.map((item) => asDateOnly(item.times!.occurredOn));
  if (new Set(dates).size !== dates.length) {
    validation("Each day can only be saved once.");
  }

  return parsed;
}

export function parseLogDuration(body: Body) {
  return parseCreate(body, "Duration");
}

export function parseLogTotal(body: Body) {
  return parseCreate(body, "Total");
}

export function parseClockIn(body: Body) {
  return {
    placement: parsePlacement(body),
    hourlyRateId: has(body, "hourlyRateId") ? optionalUuid(body, "hourlyRateId") : null,
    userId: has(body, "userId") ? optionalUuid(body, "userId") : null,
  };
}

export type ClockOutRequest = {
  description: Optional<string | null>;
  tagIds: Optional<string[]>;
  projectId: Optional<string | null>;
  taskCategoryId: Optional<string | null>;
  organizationId: Optional<string | null>;
  userId: string | null;
};

export function parseClockTarget(body: Body) {
  return { userId: has(body, "userId") ? optionalUuid(body, "userId") : null };
}

export function parseClockOut(body: Body): ClockOutRequest {
  return {
    description: optional(body, "description", (b, k) => description(optionalString(b, k))),
    tagIds: optional(body, "tagIds", (b, k) => ids(b, k, false)),
    projectId: optional(body, "projectId", optionalUuid),
    taskCategoryId: optional(body, "taskCategoryId", optionalUuid),
    organizationId: optional(body, "organizationId", optionalUuid),
    userId: has(body, "userId") ? optionalUuid(body, "userId") : null,
  };
}

export type UpdateTimeEntryRequest = {
  tenantId: Optional<string>;
  organizationId: Optional<string | null>;
  projectId: Optional<string | null>;
  taskCategoryId: Optional<string | null>;
  hourlyRateId: Optional<string | null>;
  description: Optional<string | null>;
  tagIds: Optional<string[]>;
  times: TimeFields;
};

export function parseUpdateTimeEntry(body: Body): UpdateTimeEntryRequest {
  return {
    tenantId: optional(body, "tenantId", requireUuid),
    organizationId: optional(body, "organizationId", optionalUuid),
    projectId: optional(body, "projectId", optionalUuid),
    taskCategoryId: optional(body, "taskCategoryId", optionalUuid),
    hourlyRateId: optional(body, "hourlyRateId", optionalUuid),
    description: optional(body, "description", (b, k) => description(optionalString(b, k))),
    tagIds: optional(body, "tagIds", (b, k) => ids(b, k, false)),
    times: parseTimeFields(body),
  };
}
