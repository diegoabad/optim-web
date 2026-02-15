import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getApiUrl, getToken, setToken, removeToken, fetchJson } from "./api";

describe("api", () => {
  describe("getApiUrl", () => {
    it("devuelve string que termina sin barra", () => {
      const url = getApiUrl();
      expect(typeof url).toBe("string");
      expect(url.endsWith("/")).toBe(false);
      expect(url).toMatch(/^https?:\/\//);
    });
  });

  describe("token", () => {
    beforeEach(() => {
      removeToken();
    });

    it("setToken y getToken guardan y leen el token", () => {
      expect(getToken()).toBeNull();
      setToken("abc123");
      expect(getToken()).toBe("abc123");
      removeToken();
      expect(getToken()).toBeNull();
    });
  });

  describe("fetchJson", () => {
    const originalFetch = globalThis.fetch;
    afterEach(() => {
      globalThis.fetch = originalFetch;
    });

    it("lanza Error con mensaje del body cuando !res.ok", async () => {
      const msg = "Credenciales incorrectas";
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ error: msg }),
      });
      await expect(fetchJson("/api/auth/login", { method: "POST", body: "{}" })).rejects.toThrow(msg);
    });

    it("devuelve el JSON cuando res.ok", async () => {
      const body = { user: { id: 1, email: "a@b.com" }, token: "xyz" };
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(body),
      });
      const data = await fetchJson<typeof body>("/api/auth/login", { method: "POST", body: "{}" });
      expect(data).toEqual(body);
    });
  });
});
