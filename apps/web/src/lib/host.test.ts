import { describe, expect, it } from "vitest";
import { hostnameOf, isAllowedHost } from "./host";

describe("lista blanca de Host (SEC-001)", () => {
  it.each([["127.0.0.1:3000"], ["localhost:3100"], ["[::1]:3000"], ["LocalHost"]])("acepta %s", (host) => {
    expect(isAllowedHost(host)).toBe(true);
  });

  it.each([["evil.example:3000"], ["127.0.0.1.evil.example"], ["localhost.evil.example:3000"], [""]])(
    "rechaza %s",
    (host) => {
      expect(isAllowedHost(host)).toBe(false);
    },
  );

  it("rechaza la ausencia de Host y separa el puerto de IPv6", () => {
    expect(isAllowedHost(null)).toBe(false);
    expect(hostnameOf("[::1]:3000")).toBe("[::1]");
  });
});
