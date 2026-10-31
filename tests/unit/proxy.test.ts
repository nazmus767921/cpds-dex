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

  it("redirects authenticated users on /login to /dashboard", () => {
    expect(resolveProxyAction("/login", true)).toEqual({
      action: "redirect",
      destination: "/dashboard",
    });
    expect(resolveProxyAction("/dashboard", true)).toEqual({
      action: "next",
    });
  });
});
