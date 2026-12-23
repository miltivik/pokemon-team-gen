/**
 * Share links: the whole team travels in the URL hash, so nothing is stored on
 * a server. Client safe.
 */
import { FORMATS, type FormatId } from "@/config/formats";
import { getPokemonSummary } from "@/lib/pokemon-summary";
import type { GeneratedTeamMember } from "@/lib/team-guide";

export const TEAM_SHARE_HASH_PREFIX = "#team=";

type SharedMember = [
  name: string,
  item: string,
  ability: string,
  moves: string[],
  nature: string,
  evs: string,
  teraType: string,
  role: string,
];

export interface SharedTeam {
  team: GeneratedTeamMember[];
  format: FormatId;
  templateId?: string;
}

const ROLES = ["Sweeper", "Wall", "Tank", "Support"] as const;

function toBase64Url(value: string) {
  const bytes = new TextEncoder().encode(value);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value: string) {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

function getMoveName(move: unknown) {
  if (typeof move === "string") return move;
  if (move && typeof move === "object" && "name" in move) {
    return String((move as { name: unknown }).name);
  }
  return "";
}

export function encodeTeamShare({ team, format, templateId }: SharedTeam) {
  const members: SharedMember[] = team.map((member) => [
    member.name,
    member.item ?? "",
    member.ability ?? "",
    (member.moves as unknown[]).map(getMoveName).filter(Boolean),
    member.nature ?? "",
    member.evs ?? "",
    member.teraType ?? "",
    member.role ?? "",
  ]);
  return toBase64Url(JSON.stringify({ v: 1, f: format, s: templateId, m: members }));
}

export function buildTeamShareUrl(origin: string, path: string, shared: SharedTeam) {
  return `${origin}${path}${TEAM_SHARE_HASH_PREFIX}${encodeTeamShare(shared)}`;
}

/** Returns null for anything that is not a valid link; the input is untrusted. */
export function decodeTeamShare(hash: string): SharedTeam | null {
  if (!hash.startsWith(TEAM_SHARE_HASH_PREFIX) || hash.length > 8000) return null;

  try {
    const data = JSON.parse(fromBase64Url(hash.slice(TEAM_SHARE_HASH_PREFIX.length)));
    if (data?.v !== 1 || !(data.f in FORMATS) || !Array.isArray(data.m)) return null;

    const text = (value: unknown, max = 60) =>
      typeof value === "string" ? value.slice(0, max) : "";

    const team = (data.m as unknown[]).slice(0, 6).flatMap((entry) => {
      if (!Array.isArray(entry)) return [];
      const [name, item, ability, moves, nature, evs, teraType, role] = entry;
      const summary = getPokemonSummary(text(name));
      if (!summary) return [];

      const member: GeneratedTeamMember = {
        num: summary.num,
        name: text(name),
        types: summary.types,
        baseStats: summary.baseStats,
        abilities: summary.abilities,
        item: text(item),
        ability: text(ability),
        moves: Array.isArray(moves) ? moves.slice(0, 4).map((move) => text(move)).filter(Boolean) : [],
        nature: text(nature, 20) || "Serious",
        evs: text(evs, 80),
        role: ROLES.find((entryRole) => entryRole === role) ?? "Support",
        teraType: text(teraType, 20) || undefined,
      };
      return [member];
    });

    if (team.length === 0) return null;
    return {
      team,
      format: data.f as FormatId,
      templateId: text(data.s, 40) || undefined,
    };
  } catch {
    return null;
  }
}
