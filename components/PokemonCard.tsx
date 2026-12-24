"use client";

import { useMemo } from "react";
import Image from "next/image";
import type {
    GeneratedTeamMember,
    PokemonAnalysis,
    TeamBuildPreset,
} from "@/lib/team-guide";
import { getPokemonSummary } from "@/lib/pokemon-summary";
import { getPokemonSpriteUrl } from "@/lib/pokemon-sprites";
import { useTranslation } from "@/lib/i18n";
import { getTranslatedItemLabel, getTranslatedMoveLabel } from "@/lib/pokemon-translations";
import { getStrategicRoleLabel } from "@/lib/strategic-role-label";
import { ChevronRight } from "lucide-react";
import { TypeGlyph, TypeTag } from "./TypeTag";
import { ItemIcon } from "./ItemIcon";

const EMPTY_STATS = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

interface MovePreview {
    name: string;
    type?: string;
}

type BaseStats = typeof EMPTY_STATS;

type PokemonCardPokemon = Partial<GeneratedTeamMember> & {
    name: string;
    num?: number;
    types?: string[];
    baseStats?: BaseStats;
    abilities?: Record<string, string>;
    moves?: Array<MovePreview | string>;
    analysis?: PokemonAnalysis;
    selectedBuildPresetId?: string;
    buildPresets?: Record<string, TeamBuildPreset>;
};

interface PokemonCardProps {
    pokemon: PokemonCardPokemon;
    onSelect?: () => void;
    onPrefetchDetails?: () => void;
}

function formatMoveName(move: string) {
    return move.replace(/[-_]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function getMoveName(move: MovePreview | string) {
    if (typeof move !== "string") return move.name;
    return formatMoveName(move);
}

function getMoveType(move: MovePreview | string) {
    if (typeof move !== "string") return move.type;
    return undefined;
}

function getRole(stats: BaseStats) {
    const { atk, spa, spe, def, spd } = stats;

    if (spe > 100 && (atk > 100 || spa > 100)) return "Sweeper";
    if (def > 100 || spd > 100) return "Wall";
    if (Math.abs(atk - spa) < 20 && (atk > 80 || spa > 80)) return "Mixed Attacker";
    if (atk > spa + 20) return "Physical Attacker";
    if (spa > atk + 20) return "Special Attacker";

    return "Utility / Balanced";
}

export function PokemonCard({ pokemon, onSelect, onPrefetchDetails }: PokemonCardProps) {
    const { t, lang } = useTranslation();
    const summary = getPokemonSummary(pokemon.name);

    const displayData = useMemo(() => {
        const resolvedMoves = pokemon.moves && pokemon.moves.length > 0 ? pokemon.moves : [];
        const resolvedTypes =
            pokemon.types && pokemon.types.length > 0 ? pokemon.types : summary?.types ?? [];
        const resolvedAbilities =
            pokemon.abilities && Object.keys(pokemon.abilities).length > 0
                ? pokemon.abilities
                : summary?.abilities ?? {};

        return {
            ...pokemon,
            num: pokemon.num ?? summary?.num ?? 0,
            types: resolvedTypes,
            baseStats: pokemon.baseStats ?? summary?.baseStats ?? EMPTY_STATS,
            abilities: resolvedAbilities,
            moves: resolvedMoves,
        };
    }, [pokemon, summary]);

    if (!summary && !pokemon.baseStats && (!pokemon.types || pokemon.types.length === 0)) {
        return (
            <div className="rounded border border-red-200 bg-zinc-50 p-4 dark:bg-zinc-900">
                <p className="font-bold text-red-500">Unknown: {pokemon.name}</p>
            </div>
        );
    }

    const displayImage = getPokemonSpriteUrl(displayData);
    const displayTypes = (displayData.types || []).filter(
        (type): type is string => typeof type === "string" && type.length > 0
    );
    const stats = displayData.baseStats || EMPTY_STATS;
    const moves = displayData.moves || [];
    const bst = Object.values(stats).reduce((sum, value) => sum + value, 0);
    const currentRoleLabel =
        getStrategicRoleLabel(pokemon.analysis?.role, t) || pokemon.role || getRole(stats);

    return (
        <button
            type="button"
            aria-haspopup="dialog"
            aria-label={t("details.openFor", { name: pokemon.name })}
            onClick={onSelect}
            onFocus={onPrefetchDetails}
            onPointerEnter={onPrefetchDetails}
            className="flex h-full w-full cursor-pointer flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-3 text-left shadow-sm transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:focus-visible:ring-zinc-100"
        >
            <div className="flex w-full items-center gap-3 sm:flex-col sm:text-center">
                <div className="relative h-24 w-24 shrink-0 rounded-xl bg-zinc-100 sm:aspect-square sm:h-auto sm:w-full dark:bg-zinc-800">
                    <Image
                        src={displayImage}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 96px, (max-width: 768px) 44vw, 260px"
                        className="object-contain p-1.5"
                    />
                </div>

                <div className="min-w-0 flex-1 sm:w-full sm:flex-none">
                    <h3 className="truncate text-lg font-black capitalize leading-tight text-zinc-900 dark:text-zinc-50">
                        {pokemon.name}
                    </h3>
                    <p className="mt-0.5 text-[13px] leading-snug text-zinc-600 dark:text-zinc-400">
                        {currentRoleLabel} · BST {bst}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5 sm:justify-center">
                        {displayTypes.map((type) => (
                            <TypeTag key={type} type={type} label={t(`type.${type.toLowerCase()}`)} />
                        ))}
                    </div>
                </div>

                <ChevronRight className="h-5 w-5 shrink-0 text-zinc-500 sm:hidden" aria-hidden="true" />
            </div>

            <div className="w-full border-t border-zinc-200 pt-3 dark:border-zinc-800">
                <ul className="grid grid-cols-2 gap-x-3 gap-y-2" aria-label={t("analysis.pokemonMoves")}>
                    {moves.length > 0 ? (
                        moves.slice(0, 4).map((move, index) => {
                            const moveName = getMoveName(move);
                            const translatedMoveName = getTranslatedMoveLabel(moveName, lang);
                            if (moveName === "Ghost" || moveName === "Fantasma") return null;

                            const moveType = getMoveType(move);

                            return (
                                <li
                                    key={`${moveName}-${index}`}
                                    className="flex min-w-0 items-center gap-1.5 text-[13px] text-zinc-800 dark:text-zinc-200"
                                >
                                    {moveType ? (
                                        <TypeGlyph type={moveType} className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                                    ) : null}
                                    <span className="truncate">{translatedMoveName}</span>
                                </li>
                            );
                        })
                    ) : (
                        <li className="col-span-2 text-[13px] text-zinc-500 dark:text-zinc-400">
                            {t("details.moveUnavailable")}
                        </li>
                    )}
                </ul>

                {pokemon.item && (
                    <div className="mt-2 flex items-center gap-1.5 text-[13px] text-zinc-600 dark:text-zinc-400">
                        <ItemIcon item={pokemon.item} size={18} />
                        <span className="truncate">{getTranslatedItemLabel(pokemon.item, lang)}</span>
                    </div>
                )}
            </div>
        </button>
    );
}
