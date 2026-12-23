/** Applies the user's custom rules to a single optimized set. */
import itemsData from "@/data/items.json";
import movesData from "@/data/moves.json";
import type { PokemonSpecies } from "@/lib/data-sources/dex";
import { pokemonCanLearnMove } from "@/lib/pokemon-learnsets";
import { getBannedValues, getForcedSet, type ParsedTeamRules } from "@/lib/team-rules";
import { toID } from "@/lib/utils";
import type { SetBundle } from "./set-optimizer";

const Moves = movesData as unknown as Record<string, { name: string; category: string }>;
const Items = itemsData as unknown as Record<string, { name: string }>;

const REPLACEMENT_ITEMS = [
  "Leftovers", "Heavy-Duty Boots", "Life Orb", "Focus Sash", "Sitrus Berry",
  "Rocky Helmet", "Lum Berry", "Expert Belt", "Covert Cloak", "Clear Amulet",
];

export function isLockingItem(item: string) {
  return item === "Assault Vest" || item.startsWith("Choice ");
}

export function bundleBreaksBans(bundle: SetBundle, rules: ParsedTeamRules) {
  const moves = getBannedValues(rules, "move");
  return (
    bundle.moves.some((move) => moves.has(toID(move))) ||
    getBannedValues(rules, "item").has(toID(bundle.item)) ||
    getBannedValues(rules, "ability").has(toID(bundle.ability))
  );
}

export function pickReplacementItem(options: {
  rules: ParsedTeamRules;
  usage?: Record<string, number>;
  takenItems?: Set<string>;
  moves: string[];
}) {
  const banned = getBannedValues(options.rules, "item");
  const hasStatusMove = options.moves.some((move) => Moves[toID(move)]?.category === "Status");
  const popular = Object.entries(options.usage ?? {})
    .sort((left, right) => right[1] - left[1])
    .map(([id]) => Items[id]?.name)
    .filter((name): name is string => Boolean(name));

  return [...popular, ...REPLACEMENT_ITEMS].find(
    (item) =>
      !banned.has(toID(item)) &&
      !options.takenItems?.has(item) &&
      !(hasStatusMove && isLockingItem(item))
  );
}

export function applyRulesToBundle(options: {
  bundle: SetBundle;
  pokemon: PokemonSpecies;
  rules: ParsedTeamRules;
  moveUsage?: Record<string, number>;
  itemUsage?: Record<string, number>;
  takenItems?: Set<string>;
  fallbackMoves: () => string[];
}): SetBundle {
  const { bundle, pokemon, rules } = options;
  if (rules.rules.length === 0) return bundle;

  const forced = getForcedSet(rules, pokemon.name);
  if (!forced && !bundleBreaksBans(bundle, rules)) return bundle;

  const bannedMoves = getBannedValues(rules, "move");
  const bannedAbilities = getBannedValues(rules, "ability");
  const bannedItems = getBannedValues(rules, "item");

  const moves: string[] = [];
  const seen = new Set<string>();
  const addMove = (move: string) => {
    const id = toID(move);
    if (moves.length >= 4 || !id || seen.has(id)) return;
    seen.add(id);
    moves.push(Moves[id]?.name ?? move);
  };

  forced?.moves.forEach(addMove);
  bundle.moves.filter((move) => !bannedMoves.has(toID(move))).forEach(addMove);

  if (moves.length < 4) {
    const popular = Object.entries(options.moveUsage ?? {})
      .sort((left, right) => right[1] - left[1])
      .map(([id]) => id);
    [...popular, ...options.fallbackMoves()]
      .filter((move) => !bannedMoves.has(toID(move)) && pokemonCanLearnMove(pokemon.name, move))
      .forEach(addMove);
  }

  let ability = forced?.ability ?? bundle.ability;
  if (!forced?.ability && bannedAbilities.has(toID(ability))) {
    ability =
      Object.values(pokemon.abilities).find((entry) => !bannedAbilities.has(toID(entry))) ?? ability;
  }

  let item = forced?.item ?? bundle.item;
  if (!forced?.item && bannedItems.has(toID(item))) {
    item =
      pickReplacementItem({
        rules,
        usage: options.itemUsage,
        takenItems: options.takenItems,
        moves,
      }) ?? "";
  }

  return {
    ...bundle,
    moves,
    ability,
    item,
    nature: forced?.nature ?? bundle.nature,
    teraType: forced?.teraType ?? bundle.teraType,
    issues: forced ? [] : bundle.issues,
  };
}
