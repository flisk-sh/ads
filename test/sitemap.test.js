// The list is kept by hand: ads.flisk.si is served from the same files, so GEL cannot write it. These tests read the files;
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "bun:test";

const read = (file) => readFileSync(join(import.meta.dirname, file), "utf8");
const pages = Array.from(read("../public/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);

test("the sitemap lists the front page and only pages of this site, each once", () => {
  expect(pages.slice(0, 1)).toEqual(["https://partners.flisk.si/"]);
  expect(pages.filter((p) => !p.startsWith("https://partners.flisk.si/"))).toEqual([]);
  expect(pages.length).toEqual(new Set(pages).size);
});

test("robots.txt names the sitemap", () => {
  expect(read("../public/robots.txt").includes("Sitemap: https://partners.flisk.si/sitemap.xml")).toEqual(true);
});

// Every screen a signed-out person can open is listed, so a new one cannot be forgotten.
test("the sitemap lists every screen that needs no sign-in", () => {
  const screens = Array.from(read("../portal.config.tsx").matchAll(/\{ path: '([^']+)'[^\n]*\}/g), (m) => m).filter((m) => !/needsSignIn: true/.test(m[0]));
  expect(screens.length > 1).toEqual(true);
  const want = screens.map((m) => `https://partners.flisk.si${m[1]}`);
  expect(want.filter((p) => !pages.includes(p))).toEqual([]);
});
