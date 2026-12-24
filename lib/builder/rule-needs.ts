/**
 * Makes sure the finished team meets the "must have" rules: first by teaching
 * the move to a member that can learn it, otherwise by swapping a member.
 */
import movesData from "@/data/moves.json";
import type { CompetitiveFormatProfile } from "@/lib/competitive-format-profile";
import type { PokemonSpecies } from "@/lib/data-sources/dex";
import type { NormalizedSmogonData } from "@/lib/data-sources/smogon-types";
import { pokemonCanLearnMove } from "@/lib/pokemon-learnsets";
import { isRestrictedLegendarySpecies } from "@/lib/pokemon-classification";
import { getCanonicalSpeciesId } from "@/lib/pokemon-forms";
import {
  fitsRuleLimits,
  getBannedValues,
  getForcedSet,
  memberMeetsNeed,
  PRIORITY_MOVES,
  ROLE_MOVES,
  type ParsedTeamRules,
  type RuleRole,
  type TeamRule,
} from "@/lib/team-rules";
import { toID } from "@/lib/utils";
import { isLockingItem, pickReplacementItem } from "./rule-sets";
import { getSummonedWeathers } from "./weather";

const Moves = movesData as unknown as Record<string, { name: string; category: string }>;

type Need = Extract<TeamRule, { kind: "need" }>;

interface Member {
  name: string;
  types: string[];
  moves: string[];
  item: string;
  ability: string;
}

function countMeeting(team: Member[], need: Need) {
  return team.filter((member) => memberMeetsNeed(member, need)).length;
}

/** A change is safe when no other need that was covered loses coverage. */
function keepsOtherNeeds(before: Member[], after: Member[], needs: Need[], current: Need) {
  return needs.every(
    (need) =>
      need === current ||
      countMeeting(after, need) >= Math.min(need.count, countMeeting(before, need))
  );
}

function getNeedMoves(need: Need, rules: ParsedTeamRules) {
  const banned = getBannedValues(rules, "move");
  const candidates =
    need.target === "move"
      ? [toID(need.value)]
      : need.target === "role"
        ? need.value === "priority"
          ? PRIORITY_MOVES
          : ROLE_MOVES[need.value as Exclude<RuleRole, "priority">]
        : [];
  return candidates.filter((move) => !banned.has(move));
}

export function enforceRuleNeeds<T extends Member>(options: {
  team: T[];
  teamSpecies: PokemonSpecies[];
  data: NormalizedSmogonData;
  rules: ParsedTeamRules;
  formatProfile: CompetitiveFormatProfile;
  protectedIds: Set<string>;
  getPool: (team: PokemonSpecies[], type?: string) => PokemonSpecies[];
  buildMember: (species: PokemonSpecies, team: T[], teamSpecies: PokemonSpecies[]) => T;
  /** Lets the generator veto a swap, unless the need itself asks for a weather. */
  accepts?: (member: T, baseTeam: T[]) => boolean;
}): { team: T[]; teamSpecies: PokemonSpecies[]; changed: boolean } {
  const { data, rules, formatProfile } = options;
  const needs = rules.rules.filter((rule): rule is Need => rule.kind === "need");
  let team = [...options.team];
  let teamSpecies = [...options.teamSpecies];
  let changed = false;

  const takenItems = (skip: number) =>
    formatProfile.enforceItemClause
      ? new Set(team.filter((_, index) => index !== skip).map((member) => member.item))
      : new Set<string>();

  const teach = (member: T, species: PokemonSpecies, index: number, moveId: string): T | null => {
    const forced = getForcedSet(rules, species.name);
    const forcedIds = new Set((forced?.moves ?? []).map((move) => toID(move)));
    const moveName = Moves[moveId]?.name;
    if (!moveName || !pokemonCanLearnMove(species.name, moveName)) return null;

    for (let slot = member.moves.length - 1; slot >= 0; slot -= 1) {
      if (forcedIds.has(toID(member.moves[slot]))) continue;
      const moves = [...member.moves];
      moves[slot] = moveName;
      let item = member.item;
      if (isLockingItem(item) && Moves[moveId].category === "Status") {
        if (forced?.item) return null;
        item =
          pickReplacementItem({
            rules,
            usage: data.pokemon[toID(species.name)]?.items,
            takenItems: takenItems(index),
            moves,
          }) ?? item;
      }
      const updated = { ...member, moves, item };
      const nextTeam = team.map((entry, position) => (position === index ? updated : entry));
      if (needs.every((need) => countMeeting(nextTeam, need) >= Math.min(need.count, countMeeting(team, need)))) {
        return updated;
      }
    }
    return null;
  };

  const tryTeach = (need: Need) => {
    const moves = getNeedMoves(need, rules);
    const lessons = team.flatMap((member, index) => {
      if (memberMeetsNeed(member, need)) return [];
      const usage = data.pokemon[toID(teamSpecies[index].name)]?.moves ?? {};
      return moves.map((moveId) => ({
        index,
        moveId,
        score:
          (usage[moveId] ?? 0) -
          (isLockingItem(member.item) && Moves[moveId]?.category === "Status" ? 10 : 0),
      }));
    });

    for (const option of lessons.sort((left, right) => right.score - left.score)) {
      const updated = teach(team[option.index], teamSpecies[option.index], option.index, option.moveId);
      if (updated) {
        team = team.map((member, index) => (index === option.index ? updated : member));
        return true;
      }
    }
    return false;
  };

  const tryAbility = (need: Need) => {
    if (need.target !== "ability") return false;
    for (let index = 0; index < team.length; index += 1) {
      if (memberMeetsNeed(team[index], need)) continue;
      if (getForcedSet(rules, teamSpecies[index].name)?.ability) continue;
      const hasAbility = Object.values(teamSpecies[index].abilities).some(
        (ability) => toID(ability) === toID(need.value)
      );
      if (!hasAbility) continue;
      team = team.map((member, position) =>
        position === index ? { ...member, ability: need.value } : member
      );
      return true;
    }
    return false;
  };

  const tryItem = (need: Need) => {
    if (need.target !== "item") return false;
    if (formatProfile.enforceItemClause && countMeeting(team, need) >= 1) return false;
    for (let index = team.length - 1; index >= 0; index -= 1) {
      const member = team[index];
      if (memberMeetsNeed(member, need)) continue;
      if (getForcedSet(rules, teamSpecies[index].name)?.item) continue;
      if (
        isLockingItem(need.value) &&
        member.moves.some((move) => Moves[toID(move)]?.category === "Status")
      ) {
        continue;
      }
      team = team.map((entry, position) =>
        position === index ? { ...entry, item: need.value } : entry
      );
      return true;
    }
    return false;
  };

  const trySwap = (need: Need) => {
    const moves = getNeedMoves(need, rules);
    const asksForWeather =
      getSummonedWeathers(need.target === "ability" ? [need.value] : [], moves).size > 0 &&
      (need.target === "move" || need.target === "ability");
    for (let index = team.length - 1; index >= 0; index -= 1) {
      if (options.protectedIds.has(getCanonicalSpeciesId(teamSpecies[index]))) continue;
      if (memberMeetsNeed(team[index], need)) continue;

      const baseTeam = team.filter((_, position) => position !== index);
      const baseSpecies = teamSpecies.filter((_, position) => position !== index);
      const restricted = baseSpecies.filter((species) => isRestrictedLegendarySpecies(species.name)).length;
      const pool = options
        .getPool(baseSpecies, need.target === "type" ? need.value : undefined)
        .filter((species) => {
          if (getCanonicalSpeciesId(species) === getCanonicalSpeciesId(teamSpecies[index])) return false;
          if (!fitsRuleLimits(rules, species, baseSpecies)) return false;
          if (
            formatProfile.maxRestrictedPokemon !== undefined &&
            restricted >= formatProfile.maxRestrictedPokemon &&
            isRestrictedLegendarySpecies(species.name)
          ) {
            return false;
          }
          if (need.target === "type") return species.types.includes(need.value);
          if (need.target === "ability") {
            return Object.values(species.abilities).some((a) => toID(a) === toID(need.value));
          }
          return moves.some((move) => pokemonCanLearnMove(species.name, move));
        });

      for (const species of pool.slice(0, 12)) {
        let member = options.buildMember(species, baseTeam, baseSpecies);
        if (member.moves.length < 4 || !member.item) continue;
        if (!asksForWeather && options.accepts && !options.accepts(member, baseTeam)) continue;

        if (!memberMeetsNeed(member, need)) {
          if (need.target === "ability") {
            member = { ...member, ability: need.value };
          } else {
            const taught = moves
              .map((move) => teach(member, species, index, move))
              .find(Boolean);
            if (taught) member = taught;
          }
        }
        const nextTeam = team.map((entry, position) => (position === index ? member : entry));
        if (memberMeetsNeed(member, need) && keepsOtherNeeds(team, nextTeam, needs, need)) {
          team = nextTeam;
          teamSpecies = teamSpecies.map((entry, position) => (position === index ? species : entry));
          return true;
        }
      }
    }
    return false;
  };

  for (const need of needs) {
    for (let guard = 0; guard < 6 && countMeeting(team, need) < need.count; guard += 1) {
      if (!(tryTeach(need) || tryAbility(need) || tryItem(need) || trySwap(need))) break;
      changed = true;
    }
  }

  return { team, teamSpecies, changed };
}
