/**
 * Says, rule by rule, whether a team respects what the user asked for.
 * Server only (imports dex data through lib/team-rules).
 */
import { FORMATS, getGenFromFormat, type FormatId } from "@/config/formats";
import { getCompetitiveFormatProfile } from "@/lib/competitive-format-profile";
import { DexProvider } from "@/lib/data-sources/dex";
import { isAllowedInFormat } from "@/lib/format-rules";
import {
  isLegendaryOrParadoxSpecies,
  isRestrictedLegendarySpecies,
} from "@/lib/pokemon-classification";
import {
  getRequiredSpecies,
  memberMeetsNeed,
  normalizeRuleKey,
  parseTeamRules,
  type TeamRule,
  type TeamRuleIssue,
} from "@/lib/team-rules";
import { toID } from "@/lib/utils";

export interface ReportMember {
  name: string;
  types: string[];
  moves: string[];
  item?: string;
  ability?: string;
  nature?: string;
  teraType?: string;
}

export type FixedProblem =
  | "unknown"
  | "excluded-legendary"
  | "restricted"
  | "duplicate"
  | "not-in-format"
  | "not-added";

export interface TeamReport {
  /** One entry per rule, in the order the user wrote them. */
  rules: Array<{ line: number; text: string; ok: boolean; detail?: string }>;
  issues: TeamRuleIssue[];
  missingFixed: Array<{ name: string; reason: FixedProblem }>;
  illegal: string[];
  maxRestricted: number | null;
}

interface ReportInput {
  team: ReportMember[];
  format: string;
  rules?: string | null;
  fixedMembers?: string[];
  excludeLegendaries?: boolean;
}

function evaluateRule(rule: TeamRule, team: ReportMember[]): { ok: boolean; detail?: string } {
  const list = (members: ReportMember[]) => members.map((member) => member.name).join(", ");

  switch (rule.kind) {
    case "require":
      return { ok: team.some((member) => toID(member.name) === toID(rule.species)) };

    case "ban": {
      const offenders = team.filter((member) => {
        if (rule.target === "legendary") return isLegendaryOrParadoxSpecies(member.name);
        if (rule.target === "species") return toID(member.name).startsWith(toID(rule.value));
        if (rule.target === "type") return member.types.includes(rule.value);
        if (rule.target === "move") return member.moves.some((move) => toID(move) === toID(rule.value));
        if (rule.target === "item") return toID(member.item ?? "") === toID(rule.value);
        return toID(member.ability ?? "") === toID(rule.value);
      });
      return { ok: offenders.length === 0, detail: list(offenders) || undefined };
    }

    case "need": {
      const matches = team.filter((member) => memberMeetsNeed(member, rule));
      const ok = matches.length >= rule.count;
      return { ok, detail: ok ? list(matches) : `${matches.length}/${rule.count}` };
    }

    case "limit": {
      let have = 0;
      if (rule.target === "legendary") {
        have = team.filter((member) => isLegendaryOrParadoxSpecies(member.name)).length;
      } else if (rule.target === "type") {
        have = team.filter((member) => member.types.includes(rule.value)).length;
      } else {
        const counts = new Map<string, number>();
        team.forEach((member) =>
          member.types.forEach((type) => counts.set(type, (counts.get(type) ?? 0) + 1))
        );
        have = Math.max(0, ...counts.values());
      }
      const ok = have <= rule.max;
      return { ok, detail: ok ? undefined : `${have}/${rule.max}` };
    }

    case "set": {
      const member = team.find((entry) => toID(entry.name) === toID(rule.set.species));
      if (!member) return { ok: false, detail: rule.set.species };
      const moves = new Set(member.moves.map((move) => toID(move)));
      const set = rule.set;
      const ok =
        (!set.item || toID(member.item ?? "") === toID(set.item)) &&
        (!set.ability || toID(member.ability ?? "") === toID(set.ability)) &&
        (!set.nature || member.nature === set.nature) &&
        (!set.teraType || member.teraType === set.teraType) &&
        set.moves.every((move) => moves.has(toID(move)));
      return { ok };
    }
  }
}

export function buildTeamReport(input: ReportInput): TeamReport {
  const { team, format } = input;
  const parsed = parseTeamRules(input.rules);
  const profile = getCompetitiveFormatProfile(format);
  const gen = getGenFromFormat(format as FormatId) || 9;
  const knownFormat = format in FORMATS;
  const teamIds = new Set(team.map((member) => toID(member.name)));
  const maxRestricted = profile.maxRestrictedPokemon ?? null;

  const missingFixed: TeamReport["missingFixed"] = [];
  const seenFixed = new Set<string>();

  // Species the rules ask for also deserve a reason when they are missing.
  const requested = [...(input.fixedMembers ?? [])];
  const requestedIds = new Set(requested.map((name) => toID(name)));
  requested.push(...getRequiredSpecies(parsed).filter((name) => !requestedIds.has(toID(name))));

  for (const rawName of requested) {
    const name = rawName.trim();
    if (!name) continue;
    const species = DexProvider.getSpecies(name) ?? DexProvider.getSpecies(normalizeRuleKey(name));
    if (!species) {
      missingFixed.push({ name, reason: "unknown" });
      continue;
    }
    const id = toID(species.name);
    if (seenFixed.has(id)) {
      missingFixed.push({ name: species.name, reason: "duplicate" });
      continue;
    }
    seenFixed.add(id);
    if (teamIds.has(id)) continue;

    const restrictedInTeam = team.filter((member) => isRestrictedLegendarySpecies(member.name)).length;
    let reason: FixedProblem = "not-added";
    if (input.excludeLegendaries && isLegendaryOrParadoxSpecies(species.name)) {
      reason = "excluded-legendary";
    } else if (
      maxRestricted !== null &&
      restrictedInTeam >= maxRestricted &&
      isRestrictedLegendarySpecies(species.name)
    ) {
      reason = "restricted";
    } else if (
      !DexProvider.getSpeciesForGen(species.name, gen) ||
      (knownFormat && gen === 9 && !isAllowedInFormat(species.name, format as FormatId))
    ) {
      reason = "not-in-format";
    }
    missingFixed.push({ name: species.name, reason });
  }

  const illegal =
    knownFormat && gen === 9
      ? team
          .filter((member) => !isAllowedInFormat(member.name, format as FormatId))
          .map((member) => member.name)
      : [];

  return {
    rules: parsed.rules.map((rule) => ({
      line: rule.line,
      text: rule.text,
      ...evaluateRule(rule, team),
    })),
    issues: parsed.issues,
    missingFixed,
    illegal,
    maxRestricted,
  };
}
