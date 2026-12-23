/**
 * Custom team rules written in Markdown.
 *
 * Deterministic parser (no AI). It imports the dex JSON files, so only use it
 * on the server; client code should import types only.
 */
import abilitiesData from "@/data/abilities.json";
import itemsData from "@/data/items.json";
import movesData from "@/data/moves.json";
import pokedexData from "@/data/pokedex.json";
import translationsEs from "@/data/translations-es.json";
import { isLegendaryOrParadoxSpecies } from "@/lib/pokemon-classification";
import { pokemonCanLearnMove } from "@/lib/pokemon-learnsets";
import { toID } from "@/lib/utils";

export type RuleRole =
  | "pivot"
  | "hazards"
  | "removal"
  | "setup"
  | "recovery"
  | "priority"
  | "speed";

export interface ForcedSet {
  species: string;
  item?: string;
  ability?: string;
  nature?: string;
  teraType?: string;
  moves: string[];
}

export type TeamRule = { line: number; text: string } & (
  | { kind: "require"; species: string }
  | { kind: "ban"; target: "species" | "type" | "move" | "item" | "ability"; value: string }
  | { kind: "ban"; target: "legendary" }
  | { kind: "need"; target: "move" | "role" | "type" | "ability" | "item"; value: string; count: number }
  | { kind: "limit"; target: "legendary" | "perType"; max: number }
  | { kind: "limit"; target: "type"; value: string; max: number }
  | { kind: "set"; set: ForcedSet }
);

export type TeamRuleIssueReason =
  | "no-section"
  | "unknown-section"
  | "unknown-name"
  | "not-understood"
  | "cant-learn";

export interface TeamRuleIssue {
  line: number;
  text: string;
  reason: TeamRuleIssueReason;
  detail?: string;
}

export interface ParsedTeamRules {
  rules: TeamRule[];
  issues: TeamRuleIssue[];
}

export const EMPTY_TEAM_RULES: ParsedTeamRules = { rules: [], issues: [] };

type Section = "require" | "ban" | "need" | "limit" | "set";
type NameKind = "species" | "move" | "item" | "ability" | "type";

export const ROLE_MOVES: Record<Exclude<RuleRole, "priority">, string[]> = {
  pivot: ["uturn", "voltswitch", "flipturn", "partingshot", "chillyreception", "teleport", "shedtail"],
  hazards: ["stealthrock", "spikes", "toxicspikes", "stickyweb", "ceaselessedge", "stoneaxe"],
  removal: ["defog", "rapidspin", "mortalspin", "tidyup", "courtchange"],
  setup: [
    "swordsdance", "dragondance", "nastyplot", "quiverdance", "calmmind", "bulkup",
    "shellsmash", "shiftgear", "agility", "irondefense", "curse", "trailblaze", "victorydance",
  ],
  recovery: [
    "recover", "roost", "softboiled", "slackoff", "morningsun", "moonlight",
    "synthesis", "shoreup", "wish", "strengthsap", "milkdrink", "rest",
  ],
  speed: ["tailwind", "trickroom", "icywind", "electroweb", "thunderwave", "stickyweb"],
};

export const PRIORITY_MOVES = [
  "suckerpunch", "extremespeed", "bulletpunch", "machpunch", "iceshard", "aquajet",
  "shadowsneak", "grassyglide", "jetpunch", "vacuumwave", "quickattack", "thunderclap",
  "accelerock", "watershuriken", "fakeout",
];

const ROLE_ALIASES: Record<string, RuleRole> = {
  pivot: "pivot", pivots: "pivot", pivote: "pivot", pivotes: "pivot",
  hazard: "hazards", hazards: "hazards", entryhazards: "hazards", trampas: "hazards", trampa: "hazards",
  removal: "removal", hazardremoval: "removal", limpieza: "removal", quitartrampas: "removal",
  setup: "setup", boost: "setup", sweeperconsetup: "setup",
  recovery: "recovery", recuperacion: "recovery", curacion: "recovery",
  priority: "priority", prioridad: "priority",
  speedcontrol: "speed", controldevelocidad: "speed",
};

const TYPE_NAMES: Record<string, string> = {
  normal: "Normal", fire: "Fire", fuego: "Fire", water: "Water", agua: "Water",
  electric: "Electric", electrico: "Electric", grass: "Grass", planta: "Grass",
  ice: "Ice", hielo: "Ice", fighting: "Fighting", lucha: "Fighting",
  poison: "Poison", veneno: "Poison", ground: "Ground", tierra: "Ground",
  flying: "Flying", volador: "Flying", psychic: "Psychic", psiquico: "Psychic",
  bug: "Bug", bicho: "Bug", rock: "Rock", roca: "Rock", ghost: "Ghost", fantasma: "Ghost",
  dragon: "Dragon", steel: "Steel", acero: "Steel", dark: "Dark", siniestro: "Dark",
  fairy: "Fairy", hada: "Fairy",
};

const NATURES = [
  "Adamant", "Bashful", "Bold", "Brave", "Calm", "Careful", "Docile", "Gentle", "Hardy",
  "Hasty", "Impish", "Jolly", "Lax", "Lonely", "Mild", "Modest", "Naive", "Naughty",
  "Quiet", "Quirky", "Rash", "Relaxed", "Sassy", "Serious", "Timid",
];

const NATURES_ES: Record<string, string> = {
  firme: "Adamant", audaz: "Brave", osada: "Bold", serena: "Calm", cauta: "Careful",
  amable: "Gentle", activa: "Hasty", agitada: "Impish", alegre: "Jolly", floja: "Lax",
  hurana: "Lonely", afable: "Mild", modesta: "Modest", ingenua: "Naive", picara: "Naughty",
  mansa: "Quiet", alocada: "Rash", placida: "Relaxed", grosera: "Sassy", miedosa: "Timid",
};

/** Lowercase, no accents, no punctuation. */
export function normalizeRuleKey(value: string) {
  return toID(value.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
}

type NameRecord = Record<string, { name?: string; num?: number }>;
type TranslationGroup = Record<string, { name?: string }>;

let nameIndex: Record<Exclude<NameKind, "type">, Map<string, string>> | null = null;

function getNameIndex() {
  if (nameIndex) return nameIndex;

  const build = (data: NameRecord, spanish?: TranslationGroup, onlyReal = false) => {
    const index = new Map<string, string>();
    for (const entry of Object.values(data)) {
      if (!entry?.name) continue;
      if (onlyReal && !((entry.num ?? 0) > 0)) continue;
      index.set(normalizeRuleKey(entry.name), entry.name);
    }
    for (const [english, translated] of Object.entries(spanish ?? {})) {
      const canonical = index.get(normalizeRuleKey(english));
      if (!canonical || !translated?.name) continue;
      const key = normalizeRuleKey(translated.name);
      if (!index.has(key)) index.set(key, canonical);
    }
    return index;
  };

  const spanish = translationsEs as unknown as Record<string, TranslationGroup>;
  nameIndex = {
    species: build(pokedexData as unknown as NameRecord, undefined, true),
    move: build(movesData as unknown as NameRecord, spanish.moves),
    item: build(itemsData as unknown as NameRecord, spanish.items),
    ability: build(abilitiesData as unknown as NameRecord, spanish.abilities),
  };
  return nameIndex;
}

export function resolveRuleName(kind: NameKind, value: string): string | null {
  const key = normalizeRuleKey(value);
  if (!key) return null;
  if (kind === "type") return TYPE_NAMES[key] ?? null;
  return getNameIndex()[kind].get(key) ?? null;
}

const SECTION_ALIASES: Record<string, Section> = {
  obligatorios: "require", obligatorio: "require", incluir: "require", required: "require",
  include: "require", fijos: "require",
  prohibidos: "ban", prohibido: "ban", excluir: "ban", banned: "ban", ban: "ban", bans: "ban",
  elequipodebetener: "need", debetener: "need", requisitos: "need", teammusthave: "need",
  musthave: "need", needs: "need", equipodebetener: "need", necesito: "need",
  elequipotienequetener: "need", equipotienequetener: "need", teamshouldhave: "need",
  limites: "limit", limite: "limit", limits: "limit",
  sets: "set", set: "set",
};

const PREFIXES: Record<string, NameKind> = {
  pokemon: "species", tipo: "type", type: "type", movimiento: "move", move: "move",
  ataque: "move", objeto: "item", item: "item", habilidad: "ability", ability: "ability",
};

type RuleBody = TeamRule extends infer R ? (R extends TeamRule ? Omit<R, "line" | "text"> : never) : never;
type ParseResult = RuleBody | { issue: TeamRuleIssueReason; detail?: string };

const LEGENDARY_WORDS = /^(legendari[oa]s?|legendar(y|ies)|paradox|paradojas?)$/;

function parsePrefixed(value: string): { kind: NameKind | null; rest: string } {
  const match = value.match(/^([\p{L}]+)\s*:\s*(.+)$/u);
  if (match) {
    const kind = PREFIXES[normalizeRuleKey(match[1])];
    if (kind) return { kind, rest: match[2].trim() };
  }
  return { kind: null, rest: value.trim() };
}

function parseRequire(value: string): ParseResult {
  const { rest } = parsePrefixed(value);
  const species = resolveRuleName("species", rest);
  return species ? { kind: "require", species } : { issue: "unknown-name", detail: rest };
}

function parseBan(value: string): ParseResult {
  const { kind, rest } = parsePrefixed(value);
  const simple = rest.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if (!kind && LEGENDARY_WORDS.test(simple)) {
    return { kind: "ban", target: "legendary" };
  }
  const order: NameKind[] = kind ? [kind] : ["species", "move", "item", "ability", "type"];
  for (const target of order) {
    const name = resolveRuleName(target, rest);
    if (name) return { kind: "ban", target, value: name };
  }
  return { issue: "unknown-name", detail: rest };
}

function parseNeed(value: string): ParseResult {
  let body = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  body = body.replace(/^(al menos|por lo menos|minimo|at least|min\.?)\s+/i, "");
  let count = 1;
  const countMatch = body.match(/^(\d+)\s*x?\s+(.+)$/i);
  if (countMatch) {
    count = Math.min(6, Math.max(1, Number(countMatch[1])));
    body = countMatch[2].trim();
  }

  const { kind, rest } = parsePrefixed(body);
  if (!kind) {
    const role = ROLE_ALIASES[normalizeRuleKey(rest)];
    if (role) return { kind: "need", target: "role", value: role, count };

    const typeMatch =
      rest.match(/^(?:pokemon\s+)?(?:de\s+)?(?:tipo|type)\s+(\S+)$/i) ??
      rest.match(/^(\S+)\s+(?:types?|pokemon)$/i);
    if (typeMatch) {
      const type = resolveRuleName("type", typeMatch[1]);
      if (type) return { kind: "need", target: "type", value: type, count };
    }
  }

  const order: NameKind[] = kind ? [kind] : ["move", "ability", "item", "type"];
  for (const target of order) {
    if (target === "species") continue;
    const name = resolveRuleName(target, rest);
    if (name) return { kind: "need", target, value: name, count };
  }
  return { issue: "not-understood", detail: rest };
}

function parseLimit(value: string): ParseResult {
  const body = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

  if (/^(sin|no|0)\s+(legendari[oa]s?|legendar(y|ies)|paradox)/.test(body)) {
    return { kind: "limit", target: "legendary", max: 0 };
  }

  const match = body.match(/^(?:maximo|max\.?|no mas de|at most|no more than)\s+(\d+)\s+(.+)$/);
  if (!match) return { issue: "not-understood", detail: value };

  const max = Math.min(6, Number(match[1]));
  const subject = match[2].trim();
  if (/^(legendari[oa]s?|legendar(y|ies)|paradox)/.test(subject)) {
    return { kind: "limit", target: "legendary", max };
  }
  if (/^(del mismo tipo|por tipo|de cada tipo|per type|of the same type)$/.test(subject)) {
    return { kind: "limit", target: "perType", max };
  }
  const typeMatch =
    subject.match(/^(?:pokemon\s+)?(?:de\s+)?(?:tipo|type)\s+(\S+)$/) ??
    subject.match(/^(\S+)(?:\s+(?:types?|pokemon))?$/);
  const type = typeMatch ? resolveRuleName("type", typeMatch[1]) : null;
  return type
    ? { kind: "limit", target: "type", value: type, max }
    : { issue: "not-understood", detail: value };
}

function parseSet(value: string): ParseResult {
  const separator = value.indexOf(":");
  if (separator === -1) return { issue: "not-understood", detail: value };

  const rawSpecies = value.slice(0, separator).trim();
  const species = resolveRuleName("species", rawSpecies);
  if (!species) return { issue: "unknown-name", detail: rawSpecies };

  const set: ForcedSet = { species, moves: [] };
  let readingMoves = false;

  for (const rawPart of value.slice(separator + 1).split(/[,;]/)) {
    let part = rawPart.trim();
    if (!part) continue;
    const match = part.match(
      /^(objeto|item|habilidad|ability|naturaleza|nature|tera|movimientos?|moves?)(?:\s*[:=]\s*|\s+)(.+)$/i
    );
    let field = readingMoves ? "move" : "";
    if (match) {
      field = normalizeRuleKey(match[1]);
      part = match[2].trim();
    }

    if (field === "objeto" || field === "item") {
      const item = resolveRuleName("item", part);
      if (!item) return { issue: "unknown-name", detail: part };
      set.item = item;
      readingMoves = false;
    } else if (field === "habilidad" || field === "ability") {
      const ability = resolveRuleName("ability", part);
      if (!ability) return { issue: "unknown-name", detail: part };
      set.ability = ability;
      readingMoves = false;
    } else if (field === "naturaleza" || field === "nature") {
      const key = normalizeRuleKey(part);
      const nature = NATURES.find((entry) => toID(entry) === key) ?? NATURES_ES[key];
      if (!nature) return { issue: "unknown-name", detail: part };
      set.nature = nature;
      readingMoves = false;
    } else if (field === "tera") {
      const type = resolveRuleName("type", part);
      if (!type) return { issue: "unknown-name", detail: part };
      set.teraType = type;
      readingMoves = false;
    } else if (field.startsWith("move") || field.startsWith("movimiento")) {
      readingMoves = true;
      for (const rawMove of part.split("/")) {
        const move = resolveRuleName("move", rawMove);
        if (!move) return { issue: "unknown-name", detail: rawMove.trim() };
        if (!pokemonCanLearnMove(species, move)) {
          return { issue: "cant-learn", detail: `${species} - ${move}` };
        }
        if (set.moves.length < 4 && !set.moves.includes(move)) set.moves.push(move);
      }
    } else {
      return { issue: "not-understood", detail: part };
    }
  }

  return { kind: "set", set };
}

const PARSERS: Record<Section, (value: string) => ParseResult> = {
  require: parseRequire,
  ban: parseBan,
  need: parseNeed,
  limit: parseLimit,
  set: parseSet,
};

export function parseTeamRules(markdown: string | null | undefined): ParsedTeamRules {
  if (!markdown?.trim()) return EMPTY_TEAM_RULES;

  const rules: TeamRule[] = [];
  const issues: TeamRuleIssue[] = [];
  let section: Section | null = null;
  let inUnknownSection = false;
  let inComment = false;

  markdown.split(/\r?\n/).forEach((rawLine, index) => {
    const line = index + 1;
    let text = rawLine.trim();

    if (inComment) {
      inComment = !text.includes("-->");
      return;
    }
    if (text.startsWith("<!--")) {
      inComment = !text.includes("-->");
      return;
    }
    if (!text || text.startsWith(">") || /^-{3,}$/.test(text)) return;

    const heading = text.match(/^(#{1,6})\s*(.+?)\s*:?$/);
    if (heading) {
      const next = SECTION_ALIASES[normalizeRuleKey(heading[2])] ?? null;
      section = next;
      inUnknownSection = !next && heading[1].length > 1;
      if (inUnknownSection) issues.push({ line, text, reason: "unknown-section" });
      return;
    }

    text = text.replace(/^([-*+]|\d+\.)\s+/, "").replace(/\*\*|`/g, "").trim();
    if (!text) return;
    if (!section) {
      if (!inUnknownSection) issues.push({ line, text, reason: "no-section" });
      return;
    }

    const result = PARSERS[section](text);
    if ("issue" in result) {
      issues.push({ line, text, reason: result.issue, detail: result.detail });
    } else {
      rules.push({ ...result, line, text } as TeamRule);
    }
  });

  return { rules, issues };
}

interface SpeciesLike {
  name: string;
  types: string[];
}

export function getRequiredSpecies(parsed: ParsedTeamRules) {
  // A Pokémon can be both required and have a set; list it once.
  return [
    ...new Set(
      parsed.rules.flatMap((rule) => {
        if (rule.kind === "require") return [rule.species];
        if (rule.kind === "set") return [rule.set.species];
        return [];
      })
    ),
  ];
}

export function getBannedValues(
  parsed: ParsedTeamRules,
  target: "species" | "type" | "move" | "item" | "ability"
) {
  return new Set(
    parsed.rules.flatMap((rule) =>
      rule.kind === "ban" && rule.target === target ? [toID(rule.value)] : []
    )
  );
}

export function getForcedSet(parsed: ParsedTeamRules, species: string): ForcedSet | null {
  const id = toID(species);
  for (const rule of parsed.rules) {
    if (rule.kind === "set" && toID(rule.set.species) === id) return rule.set;
  }
  return null;
}

export function isSpeciesBanned(parsed: ParsedTeamRules, species: SpeciesLike) {
  const id = toID(species.name);
  return parsed.rules.some((rule) => {
    if (rule.kind !== "ban") return false;
    if (rule.target === "species") {
      const banned = toID(rule.value);
      return id === banned || id.startsWith(`${banned}mega`) || id === `${banned}gmax`;
    }
    if (rule.target === "type") return species.types.includes(rule.value);
    if (rule.target === "legendary") return isLegendaryOrParadoxSpecies(species.name);
    return false;
  });
}

/** True when adding this species keeps every "maximum N" limit. */
export function fitsRuleLimits(
  parsed: ParsedTeamRules,
  species: SpeciesLike,
  team: SpeciesLike[]
) {
  return parsed.rules.every((rule) => {
    if (rule.kind !== "limit") return true;
    if (rule.target === "legendary") {
      if (!isLegendaryOrParadoxSpecies(species.name)) return true;
      return team.filter((member) => isLegendaryOrParadoxSpecies(member.name)).length < rule.max;
    }
    if (rule.target === "type") {
      if (!species.types.includes(rule.value)) return true;
      return team.filter((member) => member.types.includes(rule.value)).length < rule.max;
    }
    return species.types.every(
      (type) => team.filter((member) => member.types.includes(type)).length < rule.max
    );
  });
}

interface MemberLike extends SpeciesLike {
  moves: string[];
  item?: string;
  ability?: string;
}

export function memberMeetsNeed(
  member: MemberLike,
  need: Extract<TeamRule, { kind: "need" }>
) {
  const moveIds = member.moves.map((move) => toID(move));
  switch (need.target) {
    case "move":
      return moveIds.includes(toID(need.value));
    case "role": {
      const role = need.value as RuleRole;
      const candidates = role === "priority" ? PRIORITY_MOVES : ROLE_MOVES[role];
      return moveIds.some((move) => candidates.includes(move));
    }
    case "type":
      return member.types.includes(need.value);
    case "ability":
      return toID(member.ability ?? "") === toID(need.value);
    case "item":
      return toID(member.item ?? "") === toID(need.value);
  }
}
