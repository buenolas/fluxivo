import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

import { beforeEach, describe, expect, it, vi } from "vitest";

type WorkerListener = (event: Record<string, unknown>) => void;

const serviceWorkerSource = readFileSync(
  resolve(process.cwd(), "public", "sw.js"),
  "utf8",
);

function loadServiceWorker() {
  const listeners = new Map<string, WorkerListener>();
  const cache = {
    addAll: vi.fn(async (urls: string[]) => {
      void urls;
    }),
    match: vi.fn(
      async (request: object): Promise<Response | undefined> => {
        void request;
        return undefined;
      },
    ),
    put: vi.fn(async (request: object, response: unknown) => {
      void request;
      void response;
    }),
  };
  const cachesMock = {
    delete: vi.fn(async (cacheName: string) => {
      void cacheName;
      return true;
    }),
    keys: vi.fn(async () => []),
    match: vi.fn(
      async (request: string | object): Promise<Response | undefined> => {
        void request;
        return undefined;
      },
    ),
    open: vi.fn(async (cacheName: string) => {
      void cacheName;
      return cache;
    }),
  };
  const fetchMock = vi.fn(async (request: object) => {
    void request;
    return new Response("ok");
  });
  const workerScope = {
    addEventListener: vi.fn((eventName: string, listener: WorkerListener) => {
      listeners.set(eventName, listener);
    }),
    clients: { claim: vi.fn(async () => undefined) },
    location: { origin: "https://fluxivo.test" },
    skipWaiting: vi.fn(async () => undefined),
  };

  runInNewContext(serviceWorkerSource, {
    caches: cachesMock,
    fetch: fetchMock,
    Promise,
    Response,
    self: workerScope,
    Set,
    URL,
  });

  return { cache, cachesMock, fetchMock, listeners, workerScope };
}

function requestFor(
  url: string,
  overrides: Partial<{
    destination: string;
    method: string;
    mode: string;
  }> = {},
) {
  return {
    destination: "",
    method: "GET",
    mode: "cors",
    url,
    ...overrides,
  };
}

describe("service worker", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("pré-armazenha somente o fallback e ativos públicos da marca", async () => {
    const { cache, listeners } = loadServiceWorker();
    const waitUntil = vi.fn((promise: Promise<unknown>) => {
      void promise;
    });

    listeners.get("install")?.({ waitUntil });
    await waitUntil.mock.calls[0][0];

    const precacheUrls = cache.addAll.mock.calls[0][0] as string[];
    expect(precacheUrls).toContain("/offline.html");
    expect(precacheUrls).toContain("/brand/icons/pwa-512.png");
    expect(precacheUrls).not.toContain("/");
    expect(precacheUrls.some((url) => url.startsWith("/api/"))).toBe(false);
    expect(precacheUrls.some((url) => url.startsWith("/auth/"))).toBe(false);
  });

  it("não intercepta POST, APIs, dados do Next ou requisições externas", () => {
    const { listeners } = loadServiceWorker();
    const fetchListener = listeners.get("fetch");

    for (const request of [
      requestFor("https://fluxivo.test/brand/icons/pwa-192.png", {
        destination: "image",
        method: "POST",
      }),
      requestFor("https://fluxivo.test/api/transactions", {
        destination: "image",
      }),
      requestFor("https://fluxivo.test/_next/data/private.json", {
        destination: "script",
      }),
      requestFor("https://example.supabase.co/storage/v1/object/private", {
        destination: "image",
      }),
    ]) {
      const respondWith = vi.fn((response: Promise<Response>) => {
        void response;
      });
      fetchListener?.({ request, respondWith });
      expect(respondWith).not.toHaveBeenCalled();
    }
  });

  it("usa cache somente para ativos GET da allowlist estática", async () => {
    const { cache, fetchMock, listeners } = loadServiceWorker();
    const networkResponse = {
      clone: vi.fn(() => "response-clone"),
      ok: true,
      type: "basic",
    };
    fetchMock.mockResolvedValueOnce(networkResponse as unknown as Response);
    const request = requestFor(
      "https://fluxivo.test/brand/icons/pwa-192.png",
      { destination: "image" },
    );
    const respondWith = vi.fn((response: Promise<Response>) => {
      void response;
    });

    listeners.get("fetch")?.({ request, respondWith });
    await respondWith.mock.calls[0][0];

    expect(cache.match).toHaveBeenCalledWith(request);
    expect(cache.put).toHaveBeenCalledWith(request, "response-clone");
  });

  it("mostra o fallback explícito quando uma navegação falha", async () => {
    const { cachesMock, fetchMock, listeners } = loadServiceWorker();
    const offlineResponse = new Response("offline", { status: 200 });
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    cachesMock.match.mockResolvedValueOnce(offlineResponse);
    const request = requestFor("https://fluxivo.test/espacos", {
      destination: "document",
      mode: "navigate",
    });
    const respondWith = vi.fn((response: Promise<Response>) => {
      void response;
    });

    listeners.get("fetch")?.({ request, respondWith });
    const response = await respondWith.mock.calls[0][0];

    expect(response).toBe(offlineResponse);
    expect(cachesMock.match).toHaveBeenCalledWith("/offline.html");
  });

  it("não contém mecanismo de persistência local de formulários", () => {
    expect(serviceWorkerSource).not.toMatch(/indexedDB|localStorage|sessionStorage/);
  });
});
