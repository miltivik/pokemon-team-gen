/**
 * Dynamic Competitive Sets — Parses Smogon sets from gen9-sets.json
 *
 * Replaces the old hardcoded 20-Pokémon list with a dynamic parser that
 * covers every Pokémon in Smogon's database across all formats.
 */

import setsData from '@/data/gen9-sets.json';
import { CORE_FORMATS } from '@/config/format-labels';
import { FORMATS, type FormatId } from '@/config/formats';

interface RawCompetitiveSet {
    moves?: Array<string | string[]>;
    item?: string | string[];
    ability?: string | string[];
    nature?: string | string[];
    evs?: Record<string, number | undefined> | Array<Record<string, number | undefined>>;
    teratypes?: string | string[];
}

type TierSetMap = Record<string, RawCompetitiveSet>;
type PokemonCompetitiveSets = Record<string, TierSetMap>;

const sets = setsData as Record<string, PokemonCompetitiveSets>;

function normalizePokemonName(name: string) {
    return name
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

const normalizedSets = Object.entries(sets).reduce<Record<string, PokemonCompetitiveSets>>(
    (acc, [name, pokemonSets]) => {
        acc[normalizePokemonName(name)] = pokemonSets;
        return acc;
    },
    {}
);

export interface CompetitiveSet {
    pokemon: string;
    setName: string;
    moves: string[];     // Display names like "Knock Off"
    item: string;        // Display name like "Choice Specs"
    ability?: string;
    evs: Record<string, number>;
    nature: string;
    teraType?: string;
}

function normalizeEvs(evs?: Record<string, number | undefined>) {
    return {
        hp: evs?.hp ?? 0,
        atk: evs?.atk ?? 0,
        def: evs?.def ?? 0,
        spa: evs?.spa ?? 0,
        spd: evs?.spd ?? 0,
        spe: evs?.spe ?? 0,
    };
}

function getPokemonSets(displayName: string) {
    return sets[displayName] ?? normalizedSets[normalizePokemonName(displayName)];
}

function getTierCandidates(formatTier: string = "ou"): string[] {
    const rawTier = formatTier.toLowerCase();
    const cleanTier = rawTier.replace(/^gen\d+/, "");
    const baseTier = cleanTier.replace(/[^a-z0-9]/g, "");
    const candidates: string[] = [];
    const pushCandidate = (tier: string) => {
        if (!tier || candidates.includes(tier)) return;
        candidates.push(tier);
    };

    pushCandidate(rawTier);
    pushCandidate(cleanTier);
    pushCandidate(baseTier);

    const vgcMatch = baseTier.match(/^vgc(\d{4})/);
    if (vgcMatch) {
        const requestedYear = Number(vgcMatch[1]);
        for (let year = requestedYear; year >= 2023; year -= 1) {
            pushCandidate(`vgc${year}`);
        }
        pushCandidate("doublesou");
    }

    if (baseTier === "doublesou") {
        pushCandidate("vgc2025");
        pushCandidate("vgc2024");
    }

    TIER_FALLBACK.forEach(pushCandidate);

    return candidates;
}

/**
 * Picks a random element from an array or returns the single value.
 * Smogon data uses arrays for alternatives (e.g. ["Timid", "Modest"]).
 */
function pickRandom<T>(value: T | T[]): T {
    if (Array.isArray(value)) {
        return value[Math.floor(Math.random() * value.length)];
    }
    return value;
}

/** Preferred tier search order when the exact tier has no data. */
const TIER_FALLBACK = [
    'ou', 'uu', 'ru', 'nu', 'pu', 'zu', 'ubers',
    'doublesou', 'vgc2025', 'vgc2024',
    'monotype', 'lc', 'nfe',
    'battlestadiumsingles', 'nationaldex',
    'nationaldexou', 'nationaldexuu', 'nationaldexru',
];

/**
 * Gets a competitive set for a Pokémon from the Smogon sets database.
 *
 * @param displayName - The display name of the Pokémon as used in Smogon
 *                      (e.g., "Dragapult", "Great Tusk", "Raichu-Alola")
 * @param formatTier  - The Smogon tier key (e.g., "ou", "uu", "vgc2025")
 * @returns A complete CompetitiveSet, or null if no Smogon data exists.
 */
export function getCompetitiveSet(
    displayName: string,
    formatTier: string = 'ou'
): CompetitiveSet | null {
    const pokemonSets = getPokemonSets(displayName);
    if (!pokemonSets) return null;

    const tiersToTry = getTierCandidates(formatTier);

    for (const tier of tiersToTry) {
        const tierSets = pokemonSets[tier];
        if (!tierSets) continue;

        const setNames = Object.keys(tierSets);
        if (setNames.length === 0) continue;

        // Pick a random set from this tier for variety
        const setName = setNames[Math.floor(Math.random() * setNames.length)];
        const raw = tierSets[setName];
        if (!raw) continue;

        // Resolve move alternatives
        const moves = resolveMoves(raw.moves || []);

        // Resolve item, nature, ability (can all be arrays)
        const item = raw.item ? pickRandom(raw.item) : 'Leftovers';
        const nature = raw.nature ? pickRandom(raw.nature) : 'Adamant';
        const ability = raw.ability ? pickRandom(raw.ability) : undefined;

        // Resolve EVs (can be an array of EV spreads)
        const evs = normalizeEvs(raw.evs ? pickRandom(raw.evs) : { hp: 252, atk: 252, spe: 4 });

        // Resolve Tera Type
        const teraType = raw.teratypes ? pickRandom(raw.teratypes) : undefined;

        return {
            pokemon: displayName,
            setName,
            moves,
            item,
            ability,
            evs,
            nature,
            teraType,
        };
    }

    return null;
}

/**
 * Gets all available roles for a Pokémon in a specific format (and its fallbacks).
 */
export function getAvailableRoles(
    displayName: string,
    formatTier: string = 'ou'
): string[] {
    const pokemonSets = getPokemonSets(displayName);
    if (!pokemonSets) return [];

    const tiersToTry = getTierCandidates(formatTier);

    for (const tier of tiersToTry) {
        const tierSets = pokemonSets[tier];
        if (tierSets && Object.keys(tierSets).length > 0) {
            return Object.keys(tierSets);
        }
    }

    return [];
}

/**
 * Gets a specific competitive set by role name.
 */
export function getCompetitiveSetByRole(
    displayName: string,
    roleName: string,
    formatTier: string = 'ou'
): CompetitiveSet | null {
    const pokemonSets = getPokemonSets(displayName);
    if (!pokemonSets) return null;

    const tiersToTry = getTierCandidates(formatTier);

    for (const tier of tiersToTry) {
        const tierSets = pokemonSets[tier];
        if (!tierSets) continue;

        const raw = tierSets[roleName];
        if (raw) {
             // Resolve move alternatives
             const moves = resolveMoves(raw.moves || []);

            // Resolve item, nature, ability (can all be arrays)
            const item = raw.item ? pickRandom(raw.item) : 'Leftovers';
            const nature = raw.nature ? pickRandom(raw.nature) : 'Adamant';
            const ability = raw.ability ? pickRandom(raw.ability) : undefined;

            // Resolve EVs (can be an array of EV spreads)
            const evs = normalizeEvs(raw.evs ? pickRandom(raw.evs) : { hp: 252, atk: 252, spe: 4 });

            // Resolve Tera Type
            const teraType = raw.teratypes ? pickRandom(raw.teratypes) : undefined;

            return {
                pokemon: displayName,
                setName: roleName,
                moves,
                item,
                ability,
                evs,
                nature,
                teraType,
            };
        }
    }

    return null;
}

/**
 * Checks if a Pokémon has any Smogon sets data available.
 */
export function hasCompetitiveData(displayName: string): boolean {
    return getAvailableRoles(displayName).length > 0;
}

/**
 * Lists the raw Smogon format keys a Pokémon has sets for (e.g. "ou",
 * "vgc2025", "monotype"). Returns every format in the database — filter
 * against CORE_FORMATS (config/format-labels.ts) for display purposes.
 */
export function getAvailableFormats(displayName: string): string[] {
    const pokemonSets = getPokemonSets(displayName);
    if (!pokemonSets) return [];
    return Object.keys(pokemonSets);
}

/**
 * Picks a playable profile format backed by the Pokémon's Smogon set data.
 * Curated profiles keep their explicit format; other profiles prefer the
 * highest-priority supported format present in their available set keys.
 */
export function getProfileFormat(
    displayName: string,
    preferredFormat?: string
): FormatId {
    if (preferredFormat && preferredFormat in FORMATS) {
        return preferredFormat as FormatId;
    }

    const candidates = getAvailableFormats(displayName)
        .map((tier) => ({ tier, info: CORE_FORMATS[tier] }))
        .filter((entry) => Boolean(entry.info?.href))
        .sort((left, right) => left.info!.order - right.info!.order);

    for (const candidate of candidates) {
        const formatId = candidate.info?.href?.match(/[?&]format=([^&]+)/)?.[1];
        if (formatId && formatId in FORMATS) {
            return decodeURIComponent(formatId) as FormatId;
        }
    }

    return 'gen9ou';
}

function resolveMoves(slots: Array<string | string[]>): string[] {
    const alternatives = slots.map((slot) => [...new Set(Array.isArray(slot) ? slot : [slot])]);
    const moveToSlot = new Map<string, number>();

    function assign(slotIndex: number, visitedMoves: Set<string>): boolean {
        const candidates = [...alternatives[slotIndex]];
        // Preserve move-set variety while never assigning the same move twice.
        for (let index = candidates.length - 1; index > 0; index -= 1) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [candidates[index], candidates[swapIndex]] = [candidates[swapIndex], candidates[index]];
        }

        for (const move of candidates) {
            if (visitedMoves.has(move)) continue;
            visitedMoves.add(move);

            const previousSlot = moveToSlot.get(move);
            if (previousSlot === undefined || assign(previousSlot, visitedMoves)) {
                moveToSlot.set(move, slotIndex);
                return true;
            }
        }

        return false;
    }

    for (let slotIndex = 0; slotIndex < alternatives.length; slotIndex += 1) {
        assign(slotIndex, new Set());
    }

    const slotToMove = new Array<string>(alternatives.length);
    for (const [move, slotIndex] of moveToSlot) {
        slotToMove[slotIndex] = move;
    }
    return slotToMove.filter((move): move is string => Boolean(move));
}

export interface CompetitiveMoveUsage {
    name: string;
    count: number;
}

/**
 * Deterministic union of every move used across ALL of a Pokémon's sets in
 * ALL formats, with the number of sets each move appears in. Slot
 * alternatives (string[]) are all included — they are real set picks.
 * Ordered by set frequency, then alphabetically.
 */
export function getCompetitiveMoveNames(displayName: string): CompetitiveMoveUsage[] {
    const pokemonSets = getPokemonSets(displayName);
    if (!pokemonSets) return [];

    const counts = new Map<string, CompetitiveMoveUsage>();
    const track = (moveName: string) => {
        const trimmed = moveName.trim();
        if (!trimmed) return;
        const key = normalizePokemonName(trimmed);
        const entry = counts.get(key);
        if (entry) {
            entry.count += 1;
        } else {
            counts.set(key, { name: trimmed, count: 1 });
        }
    };

    for (const tierSets of Object.values(pokemonSets)) {
        for (const raw of Object.values(tierSets)) {
            for (const slot of raw.moves || []) {
                if (Array.isArray(slot)) {
                    slot.forEach(track);
                } else {
                    track(slot);
                }
            }
        }
    }

    return Array.from(counts.values()).sort(
        (a, b) => b.count - a.count || a.name.localeCompare(b.name)
    );
}
