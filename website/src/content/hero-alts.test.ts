import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "astro/zod";
import { parse as parseYaml } from "yaml";
import { readYaml } from "../lib/test-yaml";

// Every hero that has a record of its own (a school's, a page's) carries alt
// text that describes the picture, used for the on-page hero and the social
// card alike.

const MAX_ALT = 125;
const canonDir = join(process.cwd(), "..", "canon");
const pagesDir = join(process.cwd(), "src/content/pages");

function checkAlt(alt: unknown, where: string) {
  expect(typeof alt, `${where}: no alt text`).toBe("string");
  const text = String(alt);
  expect(text.trim(), `${where}: alt is empty`).not.toBe("");
  expect(text.length, `${where}: alt is over ${MAX_ALT} characters`).toBeLessThanOrEqual(MAX_ALT);
  expect(text, `${where}: alt names the page, not the picture`).not.toMatch(/^Illustration for/);
  expect(text, `${where}: alt ends with a full stop`).not.toMatch(/\.$/);
}

describe("hero alt text", () => {
  it("is recorded for every school with a hero", () => {
    const { schools } = readYaml(
      join(canonDir, "schools.yml"),
      z.looseObject({ schools: z.array(z.looseObject({ id: z.string() })) }),
    );
    const heroIds = readdirSync(join(canonDir, "heroes/schools"))
      .filter((f) => f.endsWith(".avif"))
      .map((f) => f.replace(/\.avif$/, ""));
    expect(heroIds.length).toBeGreaterThan(0);
    for (const id of heroIds) {
      checkAlt(schools.find((school) => school.id === id)?.heroAlt, `school ${id}`);
    }
  });

  it("is recorded for every page with a hero", () => {
    const withHero = readdirSync(pagesDir)
      .filter((f) => /\.mdx?$/.test(f))
      .map((f) => {
        const frontmatter = readFileSync(join(pagesDir, f), "utf8").split(/^---$/m)[1];
        return { f, data: parseYaml(frontmatter ?? "") ?? {} };
      })
      .filter(({ data }) => data.heroImage);
    expect(withHero.length).toBeGreaterThan(0);
    for (const { f, data } of withHero) checkAlt(data.heroImageAlt, `page ${f}`);
  });
});
