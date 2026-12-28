import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

import { proxy } from "@/proxy";

vi.mock("@/lib/auth", () => ({
  getSessionCookieName: () => "notava_session",
  verifySession: vi.fn().mockResolvedValue(null),
}));

describe("request proxy", () => {
  it("only exposes the error page for unknown signed-out navigations", async () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      vi.resetModules();
      const { proxy: productionProxy } = await import("@/proxy");
      const request = (path: string, method = "GET") =>
        productionProxy(new NextRequest("https://notava.test" + path, { method }));

      for (const method of ["GET", "HEAD"]) {
        const missing = await request("/missing/page", method);
        expect(missing.headers.get("x-middleware-rewrite")).toBe("https://notava.test/404");
        expect(missing.headers.has("x-request-id")).toBe(true);
      }
      for (const path of ["/workspace", "/notebooks/id", "/pages/id", "/admin", "/api/search", "/lock"]) {
        const response = await request(path);
        expect(response.status).toBe(307);
        expect(new URL(response.headers.get("location")!).pathname).toBe("/login");
      }
      expect((await request("/missing", "POST")).status).toBe(307);
      expect((await request("/404")).headers.get("x-middleware-next")).toBe("1");
      expect((await request("/about")).headers.get("x-middleware-next")).toBe("1");
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });

  it("rejects malformed Server Action identifiers before Next.js handles them", async () => {
    const response = await proxy(
      new NextRequest("https://notava.test/notebooks/notebook-1", {
        method: "POST",
        headers: {
          "next-action": "dontcare",
          "x-request-id": "malformed-action",
        },
      }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Invalid server action identifier.",
    });
    expect(response.headers.get("x-request-id")).toBe("malformed-action");
    expect(response.headers.get("x-correlation-id")).toBe("malformed-action");
  });

  it("allows a structurally valid Server Action identifier to continue", async () => {
    const response = await proxy(
      new NextRequest("https://notava.test/notebooks/notebook-1", {
        method: "POST",
        headers: {
          "next-action": "7f".padEnd(42, "a"),
        },
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });
});
