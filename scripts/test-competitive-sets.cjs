/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
const path = require("node:path");

const rootDir = path.resolve(__dirname, "..");
const jiti = require("jiti")(__filename, {
  interopDefault: true,
  alias: {
    "@": rootDir,
    "@/": `${rootDir}${path.sep}`,
  },
});

const {
  getAvailableFormats,
  getCompetitiveSetByRole,
  getProfileFormat,
} = jiti(path.join(rootDir, "lib/competitive-sets.ts"));

const abomasnowFormats = getAvailableFormats("Abomasnow");
assert.deepEqual(
  new Set(abomasnowFormats),
  new Set(["pu", "monotype", "zu", "nu"]),
  "Abomasnow should expose only the Smogon formats in its data"
);
assert.equal(
  getProfileFormat("Abomasnow"),
  "gen9monotype",
  "Abomasnow should default to its highest-priority playable set format"
);
assert.equal(
  getProfileFormat("Great Tusk"),
  "gen9ou",
  "an uncurated Pokemon with OU sets should use Gen 9 OU"
);
assert.equal(
  getProfileFormat("Flutter Mane", "gen9vgc2026regi"),
  "gen9vgc2026regi",
  "curated profiles should retain their configured format"
);

for (let iteration = 0; iteration < 250; iteration += 1) {
  const set = getCompetitiveSetByRole("Abomasnow", "Aurora Veil Setter", "gen9nu");
  assert.ok(set, "the NU Aurora Veil set should resolve");
  assert.equal(set.moves.length, 4, "the source set should retain all four move slots");
  assert.equal(new Set(set.moves).size, 4, `resolved moves must be unique: ${set.moves.join(", ")}`);
}

console.log("PASS competitive profile formats and unique moves");
