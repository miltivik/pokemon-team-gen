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

const { generateDynamicTeam } = jiti(path.join(rootDir, "lib/dynamic-builder.ts"));
const { getSummonedWeathers } = jiti(path.join(rootDir, "lib/builder/weather.ts"));

// [name, usage, ability, moves, item]
const POOL = [
  ["Pelipper", 0.9, "drizzle", ["hurricane", "surf", "uturn", "roost"], "heavydutyboots"],
  ["Ninetales", 0.9, "drought", ["flamethrower", "willowisp", "encore", "healingwish"], "heatrock"],
  ["Tyranitar", 0.9, "sandstream", ["stoneedge", "knockoff", "stealthrock", "earthquake"], "leftovers"],
  ["Great Tusk", 0.6, "protosynthesis", ["headlongrush", "closecombat", "rapidspin", "knockoff"], "boosterenergy"],
  ["Garchomp", 0.5, "roughskin", ["earthquake", "outrage", "swordsdance", "stealthrock"], "rockyhelmet"],
  ["Gholdengo", 0.5, "goodasgold", ["makeitrain", "shadowball", "recover", "nastyplot"], "airballoon"],
  ["Dragapult", 0.5, "infiltrator", ["dragondarts", "shadowball", "uturn", "willowisp"], "choicespecs"],
  ["Toxapex", 0.4, "regenerator", ["surf", "toxic", "recover", "haze"], "blacksludge"],
  ["Corviknight", 0.4, "pressure", ["bravebird", "defog", "roost", "uturn"], "sitrusberry"],
  ["Clefable", 0.4, "magicguard", ["moonblast", "softboiled", "calmmind", "thunderwave"], "lifeorb"],
];

function buildData() {
  const pokemon = {};
  for (const [name, usageRate, ability, moves, item] of POOL) {
    pokemon[name.toLowerCase().replace(/[^a-z0-9]/g, "")] = {
      name,
      usageRate,
      teammates: {},
      moves: Object.fromEntries(moves.map((move) => [move, 0.9])),
      items: { [item]: 0.8 },
      abilities: { [ability]: 1 },
      teraTypes: {},
      spreads: [{ nature: "Jolly", evs: [0, 252, 4, 0, 0, 252], percentage: 1 }],
    };
  }
  return {
    pokemon,
    meta: {
      format: "gen9ou",
      totalBattles: 1000,
      leadData: {},
      sourceInfo: {
        provider: "smogon",
        requestedFormat: "gen9ou",
        resolvedFormat: "gen9ou",
        month: "test",
        rating: 1500,
        fallbackType: "exact",
      },
    },
  };
}

async function weathersFor(options) {
  const result = await generateDynamicTeam({
    format: "gen9ou",
    dataOverride: buildData(),
    ...options,
  });
  return {
    names: result.team.map((member) => member.name),
    weathers: [
      ...getSummonedWeathers(
        result.team.map((member) => member.ability),
        result.team.flatMap((member) => member.moves)
      ),
    ],
  };
}

async function run() {
  for (const templateId of ["balanced", "offense", "rain", "sun", "sand"]) {
    for (let seed = 0; seed < 25; seed += 1) {
      const { names, weathers } = await weathersFor({ templateId, rngSeed: `${templateId}-${seed}` });
      assert.equal(names.length, 6, `${templateId} seed ${seed} should build a full team`);
      assert.ok(
        weathers.length <= 1,
        `${templateId} seed ${seed} mixed ${weathers.join(" and ")}: ${names.join(", ")}`
      );
      if (["rain", "sun", "sand"].includes(templateId)) {
        assert.ok(
          weathers.every((weather) => weather === templateId),
          `${templateId} seed ${seed} set ${weathers.join()}: ${names.join(", ")}`
        );
      }
    }
  }

  const picked = await weathersFor({
    fixedMembers: ["Pelipper", "Ninetales"],
    rngSeed: "user-picks",
  });
  assert.ok(
    picked.names.includes("Pelipper") && picked.names.includes("Ninetales"),
    `the user's own picks must be kept: ${picked.names.join(", ")}`
  );

  console.log("PASS weather-conflicts");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
