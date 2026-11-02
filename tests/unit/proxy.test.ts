import { describe, expect, it } from "vitest";
import { resolveProxyAction } from "@/proxy";

describe("Next.js 16 proxy route protection logic", () => {
  it("allows public API health and auth routes without session cookie", () => {
    expect(resolveProxyAction("/api/health", false)).toEqual({ action: "next" });
    expect(resolveProxyAction("/api/auth/session", false)).toEqual({
      action: "next",
    });
    expect(resolveProxyAction("/login", false)).toEqual({ action: "next" });
  });

  it("redirects unauthenticated protected routes to /login", () => {
    expect(resolveProxyAction("/dashboard", false)).toEqual({
      action: "redirect",
      destination: "/login",
    });
    expect(resolveProxyAction("/users", false)).toEqual({
      action: "redirect",
      destination: "/login",
    });
    expect(resolveProxyAction("/people", false)).toEqual({
      action: "redirect",
      destination: "/login",
    });
  });

  it("allows /login without redirect loop, letting page safely validate session", () => {
    expect(resolveProxyAction("/login", true)).toEqual({
      action: "next",
    });
    expect(resolveProxyAction("/dashboard", true)).toEqual({
      action: "next",
    });
  });
});
