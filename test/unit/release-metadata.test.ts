import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateReleaseMetadata } from "../../scripts/release-metadata.mjs";

function metadata() {
  return {
    pkg: JSON.parse(readFileSync("package.json", "utf8")),
    lock: JSON.parse(readFileSync("package-lock.json", "utf8")),
    readme: readFileSync("README.md", "utf8"),
    changelog: readFileSync("CHANGELOG.md", "utf8"),
    nvmrc: readFileSync(".nvmrc", "utf8"),
  };
}

describe("release metadata", () => {
  it("accepts the checked-in release metadata", () => {
    expect(() => validateReleaseMetadata(metadata())).not.toThrow();
  });

  it.each([
    ["README", (data: ReturnType<typeof metadata>) => { data.readme = data.readme.replace("Latest: v0.4.0", "Latest: v0.3.3"); }],
    ["CHANGELOG", (data: ReturnType<typeof metadata>) => { data.changelog = data.changelog.replace("[0.4.0]", "[0.3.3]"); }],
    ["lockfile", (data: ReturnType<typeof metadata>) => { data.lock.version = "0.3.3"; }],
    [".nvmrc", (data: ReturnType<typeof metadata>) => { data.nvmrc = "26.15.0\n"; }],
    ["README Node floor", (data: ReturnType<typeof metadata>) => { data.readme = data.readme.replaceAll("22.24.0", "22.24"); }],
  ])("rejects stale %s metadata", (_name, mutate) => {
    const data = metadata();
    mutate(data);
    expect(() => validateReleaseMetadata(data)).toThrow();
  });
});
