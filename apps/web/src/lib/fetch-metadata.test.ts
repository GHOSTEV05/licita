import { describe, expect, it } from "vitest";
import { isCrossSiteSubresource } from "./fetch-metadata";

describe("aislamiento por Fetch Metadata (SEC-106)", () => {
  it.each([
    ["cross-site", "no-cors"],
    ["cross-site", "cors"],
    ["cross-site", "same-origin"],
    ["Cross-Site", "nested-navigate"],
    ["cross-site", null],
  ])("rechaza %s con modo %s", (site, mode) => {
    expect(isCrossSiteSubresource(site, mode)).toBe(true);
  });

  it.each([
    ["cross-site", "navigate"],
    ["same-origin", "cors"],
    ["same-site", "no-cors"],
    ["none", "navigate"],
    [null, null],
  ])("acepta %s con modo %s", (site, mode) => {
    expect(isCrossSiteSubresource(site, mode)).toBe(false);
  });
});
