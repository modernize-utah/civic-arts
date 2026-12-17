// Fetch-backed BoardClient for the fishbone engine. Table reads/writes and fishbone_new_board go through
// /api/fishbone. Realtime channels are stubbed; subscribe() starts a poll that fires change listeners.

type Result<T = unknown> = { data: T; error: { message: string; code?: string } | null };

type Filter = { field: string; op: string; value: unknown };
type Ordering = { field: string; direction: "asc" | "desc" };

const POLL_MS = 2500;

async function postFishbone(body: Record<string, unknown>): Promise<Result> {
  try {
    const response = await fetch("/api/fishbone", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
    const json = (await response.json().catch(() => null)) as Result | null;
    if (!json || typeof json !== "object") {
      return { data: null, error: { message: `fishbone_http_${response.status}` } };
    }
    return json;
  } catch (error) {
    return { data: null, error: { message: error instanceof Error ? error.message : "fishbone_fetch_failed" } };
  }
}

class Query {
  private filters: Filter[] = [];
  private ordering: Ordering[] = [];
  private take?: number;
  private one = false;
  private action: "select" | "insert" | "update" | "delete" = "select";
  private payload: Record<string, unknown> | Record<string, unknown>[] | null = null;

  constructor(private table: string) {}

  select(_columns?: string) {
    this.action = "select";
    return this;
  }
  insert(payload: Record<string, unknown> | Record<string, unknown>[]) {
    this.action = "insert";
    this.payload = payload;
    return this;
  }
  update(payload: Record<string, unknown>) {
    this.action = "update";
    this.payload = payload;
    return this;
  }
  delete() {
    this.action = "delete";
    return this;
  }
  eq(field: string, value: unknown) {
    this.filters.push({ field, op: "eq", value });
    return this;
  }
  order(field: string, options?: { ascending?: boolean }) {
    this.ordering.push({ field, direction: options?.ascending === false ? "desc" : "asc" });
    return this;
  }
  limit(count: number) {
    this.take = count;
    return this;
  }
  maybeSingle() {
    this.one = true;
    this.take = 1;
    return this;
  }
  single() {
    return this.maybeSingle();
  }

  then(resolve: (value: Result) => unknown, reject?: (reason: unknown) => unknown) {
    return this.run().then(resolve, reject);
  }

  private run() {
    return postFishbone({
      kind: "query",
      table: this.table,
      action: this.action,
      filters: this.filters,
      ordering: this.ordering,
      take: this.take,
      one: this.one,
      payload: this.payload,
    });
  }
}

type ChannelListener = { event: string; filter?: { table?: string }; callback: () => void };

function createChannel(topic: string) {
  const listeners: ChannelListener[] = [];
  let timer: ReturnType<typeof setInterval> | null = null;
  let statusCb: ((status: string, err?: Error) => void) | null = null;
  const presence: Record<string, unknown[]> = {};

  const channel = {
    topic,
    on(event: string, filterOrCb: unknown, maybeCb?: unknown) {
      if (typeof filterOrCb === "function") {
        listeners.push({ event, callback: filterOrCb as () => void });
      } else {
        listeners.push({
          event,
          filter: filterOrCb as { table?: string },
          callback: maybeCb as () => void,
        });
      }
      return channel;
    },
    subscribe(cb?: (status: string, err?: Error) => void) {
      statusCb = cb ?? null;
      if (!timer) {
        timer = setInterval(() => {
          for (const listener of listeners) {
            if (listener.event === "postgres_changes") listener.callback();
          }
        }, POLL_MS);
      }
      void Promise.resolve().then(() => statusCb?.("SUBSCRIBED"));
      return channel;
    },
    unsubscribe() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
    track(state: Record<string, unknown>) {
      const key = String((channel as { _key?: string })._key ?? "self");
      presence[key] = [state];
      for (const listener of listeners) {
        if (listener.event === "presence") listener.callback();
      }
      return Promise.resolve();
    },
    presenceState() {
      return presence;
    },
  };
  return channel;
}

const channels: ReturnType<typeof createChannel>[] = [];

/** BoardClient used by startFishbone — same shape as the old public browser client, backed by /api/fishbone. */
export function createFishboneClient() {
  return {
    from(table: string) {
      return new Query(table);
    },
    async rpc(name: string, _args?: Record<string, unknown>) {
      return postFishbone({ kind: "rpc", name, args: _args ?? {} });
    },
    channel(topic: string, opts?: { config?: { presence?: { key?: string } } }) {
      const ch = createChannel(topic);
      (ch as { _key?: string })._key = opts?.config?.presence?.key;
      channels.push(ch);
      return ch;
    },
    getChannels() {
      return channels;
    },
    removeChannel(channel: { unsubscribe?: () => void }) {
      channel.unsubscribe?.();
      const index = channels.indexOf(channel as (typeof channels)[number]);
      if (index >= 0) channels.splice(index, 1);
    },
  };
}
