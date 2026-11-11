import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

const source = readFileSync(
  path.resolve(__dirname, "../../../public/sw.js"),
  "utf8",
);

type Handler = (event: unknown) => void;

/** Runs sw.js against a fake browser and returns what it registered and what it touched. */
function load() {
  const handlers: Record<string, Handler> = {};
  const put = vi.fn();
  const add = vi.fn(async () => undefined);
  const stored = new Map<string, unknown>();
  const cache = {
    add,
    put: (req: { url: string }, res: unknown) => {
      put(req.url);
      stored.set(req.url, res);
    },
    match: async (req: { url: string }) => stored.get(req.url),
  };
  const caches = {
    open: vi.fn(async () => cache),
    match: vi.fn(async (u: string) => ({ offline: u })),
    keys: vi.fn(async () => [
      "wishwreath-static-v0",
      "wishwreath-static-v1",
      "other-app",
    ]),
    delete: vi.fn(async () => true),
  };
  const fake = {
    addEventListener: (name: string, fn: Handler) => {
      handlers[name] = fn;
    },
    location: { origin: "https://app.test" },
    skipWaiting: vi.fn(async () => undefined),
    clients: { claim: vi.fn(async () => undefined) },
  };
  const fetchMock = vi.fn();
  class FakeRequest {
    constructor(public url: string) {}
  }
  new Function("self", "caches", "fetch", "Request", source)(
    fake,
    caches,
    fetchMock,
    FakeRequest,
  );
  return { handlers, put, add, caches, fetchMock, fake };
}

/** Sends a fetch event and reports whether the worker took it over, and what it answered. */
async function sendFetch(
  w: ReturnType<typeof load>,
  url: string,
  init: { method?: string; mode?: string } = {},
) {
  let answered: Promise<unknown> | undefined;
  w.handlers.fetch({
    request: { url, method: init.method ?? "GET", mode: init.mode ?? "cors" },
    respondWith: (p: Promise<unknown>) => {
      answered = p;
    },
  });
  return {
    handled: answered !== undefined,
    result: answered ? await answered : undefined,
  };
}

describe("service worker: what it will and will not touch", () => {
  it("keeps only the offline page when it installs", async () => {
    const w = load();
    let waited: Promise<unknown> | undefined;
    w.handlers.install({ waitUntil: (p: Promise<unknown>) => (waited = p) });
    await waited;
    expect(w.add).toHaveBeenCalledTimes(1);
    expect((w.add.mock.calls[0] as unknown as [{ url: string }])[0].url).toBe(
      "/offline",
    );
    expect(w.fake.skipWaiting).toHaveBeenCalled();
  });

  it("removes old copies of its own cache but leaves other apps' caches alone", async () => {
    const w = load();
    let waited: Promise<unknown> | undefined;
    w.handlers.activate({ waitUntil: (p: Promise<unknown>) => (waited = p) });
    await waited;
    expect(w.caches.delete).toHaveBeenCalledTimes(1);
    expect(w.caches.delete).toHaveBeenCalledWith("wishwreath-static-v0");
  });

  it("ignores anything that is not a plain GET", async () => {
    const w = load();
    for (const method of ["POST", "PUT", "DELETE", "PATCH"]) {
      expect(
        (await sendFetch(w, "https://app.test/circles", { method })).handled,
      ).toBe(false);
    }
  });

  it("ignores other websites", async () => {
    const w = load();
    expect(
      (await sendFetch(w, "https://other.test/_next/static/a.js")).handled,
    ).toBe(false);
  });

  it("never stores a page: pages come from the network and nothing is cached", async () => {
    const w = load();
    w.fetchMock.mockResolvedValue({ ok: true, clone: () => ({}) });
    for (const p of [
      "/circles",
      "/circles/abc/my-list",
      "/account",
      "/login",
    ]) {
      const r = await sendFetch(w, `https://app.test${p}`, {
        mode: "navigate",
      });
      expect(r.handled).toBe(true);
    }
    expect(w.fetchMock).toHaveBeenCalledTimes(4);
    expect(w.put).not.toHaveBeenCalled();
  });

  it("shows the offline page when a page cannot be loaded", async () => {
    const w = load();
    w.fetchMock.mockRejectedValue(new Error("offline"));
    const r = await sendFetch(w, "https://app.test/circles", {
      mode: "navigate",
    });
    expect(r.result).toEqual({ offline: "/offline" });
  });

  it("leaves data requests, server actions and the data download alone", async () => {
    const w = load();
    for (const p of [
      "/account/export",
      "/api/cron/notifications",
      "/circles/abc?_rsc=1",
      "/auth/confirm?code=1",
    ]) {
      expect((await sendFetch(w, `https://app.test${p}`)).handled).toBe(false);
    }
    expect(w.put).not.toHaveBeenCalled();
  });

  it("keeps the app's own build files and icons, and serves them from the cache next time", async () => {
    const w = load();
    const response = { ok: true, clone: () => response };
    w.fetchMock.mockResolvedValue(response);
    for (const p of ["/_next/static/chunks/app.js", "/pwa/icon-192.png"]) {
      await sendFetch(w, `https://app.test${p}`);
    }
    expect(w.put).toHaveBeenCalledTimes(2);

    w.fetchMock.mockClear();
    await sendFetch(w, "https://app.test/_next/static/chunks/app.js");
    expect(w.fetchMock).not.toHaveBeenCalled();
  });

  it("does not store failed responses", async () => {
    const w = load();
    w.fetchMock.mockResolvedValue({ ok: false, clone: () => ({}) });
    await sendFetch(w, "https://app.test/_next/static/chunks/missing.js");
    expect(w.put).not.toHaveBeenCalled();
  });

  it("the script never mentions private routes at all", () => {
    for (const word of [
      "/circles",
      "/account",
      "/api",
      "/auth",
      "supabase",
      "cookie",
      "authorization",
    ]) {
      expect(source.toLowerCase()).not.toContain(word);
    }
  });
});
