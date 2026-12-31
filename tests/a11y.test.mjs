import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
test("auto follows system and explicit choice survives system changes", () => {
  for (const saved of ["auto", "light", "dark", "invalid"]) {
    const root = { dataset: {} },
      system = {
        matches: true,
        addEventListener(_, cb) {
          this.change = cb;
        },
      };
    runInNewContext(readFileSync("public/theme.js", "utf8"), {
      document: { documentElement: root, querySelector: () => ({}) },
      localStorage: { getItem: () => saved },
      matchMedia: () => system,
    });
    assert.equal(root.dataset.theme, saved === "light" ? "light" : "dark");
    system.matches = false;
    system.change();
    assert.equal(root.dataset.theme, saved === "dark" ? "dark" : "light");
  }
});
test("main text and secondary text have AA contrast", () => {
  const l = (h) =>
    [1, 3, 5]
      .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      .reduce(
        (s, x, i) =>
          s +
          [0.2126, 0.7152, 0.0722][i] *
            (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4),
        0,
      );
  for (const block of readFileSync("public/styles.css", "utf8").match(
    /--bg:[^}]+/g,
  )) {
    const colors = Object.fromEntries(
      [...block.matchAll(/--(\w+):\s*(#[\da-f]{6}|white)/gi)].map((m) => [
        m[1],
        l(m[2] === "white" ? "#ffffff" : m[2]),
      ]),
    );
    for (const surface of ["bg", "paper"])
      for (const ink of ["ink", "sub", "blue"]) {
        const [a, b] = [colors[surface], colors[ink]].sort((a, b) => a - b);
        assert((b + 0.05) / (a + 0.05) >= 4.5);
      }
  }
});
