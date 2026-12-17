import { type Account } from "@/lib/api/access";
import { validation } from "@/lib/api/errors";
import {
  asDateOnly,
  assertDurationMinutes,
  assertTotalMinutes,
  type Body,
  has,
  localDate,
  optional,
  type Optional,
  optionalInstant,
  or,
  requireDate,
  requireInstant,
  requireInt,
  wholeMinutes,
} from "@/lib/api/json";
import { timeZoneOf } from "./shared";

export type TimeFields = {
  durationMinutes: Optional<number>;
  occurredOn: Optional<Date>;
  startedAt: Optional<Date | null>;
  endedAt: Optional<Date | null>;
};

export function parseTimeFields(body: Body): TimeFields {
  return {
    durationMinutes: optional(body, "durationMinutes", requireInt),
    occurredOn: optional(body, "occurredOn", requireDate),
    startedAt: optional(body, "startedAt", optionalInstant),
    endedAt: optional(body, "endedAt", optionalInstant),
  };
}

export function anyTimes(fields: TimeFields) {
  return fields.durationMinutes.set || fields.occurredOn.set || fields.startedAt.set || fields.endedAt.set;
}

export type EntryTimes = { startedAt: Date | null; endedAt: Date | null; durationMinutes: number; occurredOn: Date };
export type ExistingTimes = {
  startedAt: Date | null;
  endedAt: Date | null;
  durationMinutes: number | null;
  occurredOn: Date;
} | null;

export function durationTimes(fields: TimeFields, existing: ExistingTimes): EntryTimes {
  const occurredOn = fields.occurredOn.set ? fields.occurredOn.value : existing?.occurredOn;
  if (!occurredOn) {
    validation("occurredOn is required.");
  }

  const startedAt = or(fields.startedAt, existing?.startedAt ?? null);
  let endedAt = or(fields.endedAt, existing?.endedAt ?? null);
  const durationProvided = fields.durationMinutes.set;
  let durationMinutes = durationProvided ? fields.durationMinutes.value : existing?.durationMinutes;
  if (startedAt === null && endedAt === null) {
    if (durationMinutes == null) {
      validation("durationMinutes must be greater than zero.");
    }

    assertDurationMinutes(durationMinutes);
    return { startedAt: null, endedAt: null, durationMinutes, occurredOn };
  }

  if (!startedAt) {
    validation("startedAt is required.");
  }

  if (endedAt && !durationProvided) {
    if (endedAt <= startedAt) {
      validation("endedAt must be after startedAt.");
    }

    durationMinutes = wholeMinutes(startedAt, endedAt);
  } else if (durationProvided && !fields.endedAt.set) {
    if (durationMinutes == null) {
      validation("durationMinutes must be greater than zero.");
    }

    endedAt = new Date(startedAt.getTime() + durationMinutes * 60000);
  } else if (endedAt && durationMinutes != null) {
    if (endedAt <= startedAt) {
      validation("endedAt must be after startedAt.");
    }

    if (wholeMinutes(startedAt, endedAt) !== durationMinutes) {
      validation("durationMinutes does not match startedAt and endedAt.");
    }
  } else {
    validation("endedAt or durationMinutes is required.");
  }

  if (durationMinutes == null) {
    validation("durationMinutes must be greater than zero.");
  }

  assertDurationMinutes(durationMinutes);
  return { startedAt, endedAt, durationMinutes, occurredOn };
}

export function totalTimes(fields: TimeFields, existing: ExistingTimes): EntryTimes {
  const startedAt = fields.startedAt.set ? fields.startedAt.value : (existing?.startedAt ?? null);
  const endedAt = fields.endedAt.set ? fields.endedAt.value : (existing?.endedAt ?? null);
  const durationMinutes = fields.durationMinutes.set ? fields.durationMinutes.value : existing?.durationMinutes;
  const occurredOn = fields.occurredOn.set ? fields.occurredOn.value : existing?.occurredOn;
  if (durationMinutes === undefined || durationMinutes === null) {
    validation("durationMinutes must be greater than zero.");
  }

  assertTotalMinutes(durationMinutes);
  if (!occurredOn) {
    validation("occurredOn is required.");
  }

  return { startedAt, endedAt, durationMinutes, occurredOn };
}

export type PunchFields = {
  startedAt: Date | null;
  endedAt: Date | null;
  durationMinutes: Optional<number | null>;
  occurredOn: Date | null;
};

export function parsePunchFields(body: Body): PunchFields {
  return {
    startedAt: has(body, "startedAt") ? requireInstant(body, "startedAt") : null,
    endedAt: optionalInstant(body, "endedAt"),
    durationMinutes: optional(body, "durationMinutes", (b, k) => (b[k] === null ? null : requireInt(b, k))),
    occurredOn: has(body, "occurredOn") ? requireDate(body, "occurredOn") : null,
  };
}

export function punchTimes(user: Account, startedAt: Date, punch: PunchFields) {
  const occurredOn = localDate(startedAt, timeZoneOf(user));
  if (punch.occurredOn && asDateOnly(punch.occurredOn) !== asDateOnly(occurredOn)) {
    validation("occurredOn must be the local date of startedAt.");
  }

  const suppliedDuration = or(punch.durationMinutes, null);
  if (!punch.endedAt) {
    if (suppliedDuration !== null) {
      validation("durationMinutes must be empty while a punch is open.");
    }

    return { startedAt, endedAt: null, durationMinutes: null, occurredOn };
  }

  const endedAt = punch.endedAt;
  if (endedAt <= startedAt) {
    validation("endedAt must be after startedAt.");
  }

  const durationMinutes = wholeMinutes(startedAt, endedAt);
  if (durationMinutes < 1) {
    validation("durationMinutes must be from 1 to 1440.");
  }

  assertDurationMinutes(durationMinutes);
  if (suppliedDuration !== null && suppliedDuration !== durationMinutes) {
    validation("durationMinutes does not match startedAt and endedAt.");
  }

  return { startedAt, endedAt, durationMinutes, occurredOn };
}

export function editedPunchTimes(user: Account, existing: NonNullable<ExistingTimes>, fields: TimeFields) {
  const startedAt = fields.startedAt.set ? fields.startedAt.value : existing.startedAt;
  if (!startedAt) {
    validation("startedAt is required.");
  }

  let endedAt = fields.endedAt.set ? fields.endedAt.value : existing.endedAt;
  const durationProvided = fields.durationMinutes.set;
  let durationMinutes = durationProvided ? fields.durationMinutes.value : existing.durationMinutes;
  const occurredOn = localDate(startedAt, timeZoneOf(user));
  if (fields.occurredOn.set && asDateOnly(fields.occurredOn.value) !== asDateOnly(occurredOn)) {
    validation("occurredOn must be the local date of startedAt.");
  }

  if (!endedAt && !durationProvided) {
    return { startedAt, endedAt: null, durationMinutes: null, occurredOn };
  }

  if (endedAt && !durationProvided) {
    if (endedAt <= startedAt) {
      validation("endedAt must be after startedAt.");
    }

    durationMinutes = wholeMinutes(startedAt, endedAt);
  } else if (durationProvided && !fields.endedAt.set) {
    if (durationMinutes == null) {
      validation("durationMinutes must be greater than zero.");
    }

    endedAt = new Date(startedAt.getTime() + durationMinutes * 60000);
  } else if (endedAt && durationMinutes != null) {
    if (endedAt <= startedAt) {
      validation("endedAt must be after startedAt.");
    }

    if (wholeMinutes(startedAt, endedAt) !== durationMinutes) {
      validation("durationMinutes does not match startedAt and endedAt.");
    }
  } else {
    validation("endedAt or durationMinutes is required.");
  }

  if (durationMinutes == null || durationMinutes < 1) {
    validation("durationMinutes must be from 1 to 1440.");
  }

  assertDurationMinutes(durationMinutes);
  return { startedAt, endedAt, durationMinutes, occurredOn };
}
