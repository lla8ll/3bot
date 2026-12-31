import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { validateCatalog } from "./catalog-security.mjs";
const root = fileURLToPath(new URL("../", import.meta.url));
const data = JSON.parse(
  readFileSync(new URL("../src/data/apps.json", import.meta.url), "utf8"),
);
validateCatalog(data, { root });
console.log(
  `Valid catalog: ${data.apps.filter((a) => a.published).length} published apps`,
);
