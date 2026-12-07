function chain() {
  const query: Record<string, unknown> = {};
  const api = {
    select() {
      return api;
    },
    insert() {
      return api;
    },
    update() {
      return api;
    },
    delete() {
      return api;
    },
    eq() {
      return api;
    },
    order() {
      return api;
    },
    limit() {
      return api;
    },
    async then(resolve: (value: { data: unknown; error: null }) => unknown) {
      return resolve({ data: [], error: null });
    },
  };
  return Object.assign(query, api);
}

const storage = {
  async uploadToSignedUrl(..._args: any[]) {
    return { data: { pathname: "local" }, error: null };
  },
  async createSignedUrl(...args: any[]) {
    return { data: { signedUrl: String(args[0] ?? "") }, error: null };
  },
  async upload(..._args: any[]) {
    return { data: { path: "local" }, error: null };
  },
  async remove(..._args: any[]) {
    return { data: null, error: null };
  },
};

export function createClient(..._args: unknown[]): any {
  return {
    from(..._fromArgs: unknown[]) {
      return chain();
    },
    async rpc() {
      return { data: [], error: null };
    },
    storage: { from: (..._fromArgs: unknown[]) => storage },
    getChannels() {
      return [];
    },
    removeChannel() {},
    channel() {
      const stub = {
        on() {
          return stub;
        },
        subscribe() {
          return stub;
        },
        unsubscribe() {},
        track() {
          return stub;
        },
        presenceState() {
          return {};
        },
      };
      return stub;
    },
  };
}

export function createPublicBrowserClient() {
  return createClient();
}
