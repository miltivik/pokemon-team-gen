"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Image from "next/image";

import { ChevronDown, ExternalLink, X } from "lucide-react";
import {
    AllyIcon,
    AvoidIcon,
    DecideIcon,
    EntryIcon,
    KeepIcon,
    PhysicalIcon,
    SpecialIcon,
    StatusIcon,
    ThreatIcon,
    type GameIcon,
} from "@/components/icons/GameIcons";
import { TypeGlyph, TypeTag } from "@/components/TypeTag";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/lib/i18n";
import type {
    GeneratedTeamMember,
    PokemonAnalysis,
    TeamBuildPreset,
} from "@/lib/team-guide";
import { ItemIcon } from "@/components/ItemIcon";
import { getPokemonSpriteUrl } from "@/lib/pokemon-sprites";
import { STRATEGIC_ROLE_DESCRIPTION_KEYS, getStrategicRoleLabel } from "@/lib/strategic-role-label";
import {
    getTranslatedAbilityDescription,
    getTranslatedAbilityLabel,
    getTranslatedCompetitiveSetLabel,
    getTranslatedItemLabel,
    getTranslatedMoveLabel,
} from "@/lib/pokemon-translations";

const ALGORITHM_PRESET_ID = "__algorithm__";

type Role = "Support" | "Wall" | "Tank" | "Sweeper";

interface MoveDetail {
    name: string;
    label: string;
    type: string;
    category: string;
    basePower: number | null;
    accuracy: number | true | null;
    pp: number;
    desc: string;
}

interface ItemDetail {
    name: string;
    label: string;
    desc: string;
}

interface AbilityDetail {
    slot: string;
    name: string;
    label: string;
    desc: string;
    selected: boolean;
}

interface PokemonDetailsResponse {
    generation: number;
    spriteUrl: string;
    item: ItemDetail | null;
    abilities: AbilityDetail[];
    moves: MoveDetail[];
    availableRolePresets: string[];
    smogonUrl: string;
    currentRole: Role;
    algorithmLabel: string;
}

interface PresetResponse {
    moves: string[];
    item: string;
    ability: string;
    nature: string;
    evs: string;
    teraType: string;
    role: Role;
}

interface PresetOption {
    id: string;
    label: string;
}

interface DetailsState {
    requestKey: string | null;
    data: PokemonDetailsResponse | null;
    error: string | null;
}

type DetailedPokemon = GeneratedTeamMember & {
    moves?: Array<{ name: string } | string>;
    analysis?: PokemonAnalysis;
    buildPresets?: Record<string, TeamBuildPreset>;
};

export interface PokemonDetailsDialogProps {
    pokemon: DetailedPokemon;
    item?: string;
    format?: string;
    onUpdate?: (newMon: DetailedPokemon) => void;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const cache = new Map<string, Promise<PokemonDetailsResponse>>();

function isRole(value: string | undefined): value is Role {
    return value === "Support" || value === "Wall" || value === "Tank" || value === "Sweeper";
}

function serializeAbilities(abilities?: Record<string, string>): string {
    return Object.entries(abilities ?? {})
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([slot, ability]) => `${slot}:${ability}`)
        .join(",");
}

function getCacheKey(
    name: string,
    format: string,
    lang: string,
    moves: string[],
    item?: string,
    ability?: string,
    abilities?: Record<string, string>,
    evs?: string,
    role?: Role
): string {
    return [
        name,
        format,
        lang,
        moves.join(","),
        item ?? "",
        ability ?? "",
        serializeAbilities(abilities),
        evs ?? "",
        role ?? "",
    ].join("|");
}

function fetchPokemonDetails(
    name: string,
    format: string,
    lang: "en" | "es",
    moves: string[],
    item?: string,
    ability?: string,
    evs?: string,
    role?: Role,
    pokemonAbilities?: Record<string, string>
): Promise<PokemonDetailsResponse> {
    const cacheKey = getCacheKey(name, format, lang, moves, item, ability, pokemonAbilities, evs, role);

    if (cache.has(cacheKey)) {
        return cache.get(cacheKey)!;
    }

    const promise = (async () => {
        const response = await fetch("/api/pokemon-details", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name,
                format,
                lang,
                moves,
                item,
                ability,
                evs,
                role,
                abilities: pokemonAbilities,
            }),
        });

        if (!response.ok) {
            throw new Error("Failed to fetch pokemon details");
        }

        return response.json();
    })().catch((error) => {
        cache.delete(cacheKey);
        throw error;
    });

    cache.set(cacheKey, promise);
    return promise;
}

const presetCache = new Map<string, Promise<PresetResponse>>();

function fetchPresetDetails(name: string, format: string, presetId: string, signal?: AbortSignal): Promise<PresetResponse> {
    const cacheKey = `preset|${name}|${format}|${presetId}`;

    if (presetCache.has(cacheKey)) {
        return presetCache.get(cacheKey)!;
    }

    const promise = (async () => {
        const params = new URLSearchParams({ name, format, presetId });
        const response = await fetch(`/api/pokemon-details/preset?${params}`, { signal });

        if (!response.ok) {
            throw new Error("Failed to fetch preset");
        }

        return response.json();
    })().catch((error) => {
        presetCache.delete(cacheKey);
        throw error;
    });

    presetCache.set(cacheKey, promise);
    return promise;
}

function getMoveNames(moves?: Array<{ name: string } | string>) {
    return (moves ?? []).map((move) => (typeof move === "string" ? move : move.name));
}

function getStrategicRoleHowToPlay(
    role: string | undefined,
    t: (key: string) => string
): string | undefined {
    if (!role) return undefined;

    const key = role.startsWith("role.") ? role : STRATEGIC_ROLE_DESCRIPTION_KEYS[role];
    if (!key) return undefined;

    const descKey = `${key}.desc`;
    const desc = t(descKey);
    return desc === descKey ? undefined : desc;
}

function getAbilitySlotLabel(slot: string, lang: string) {
    switch (slot) {
        case "0":
            return lang === "es" ? "Principal" : "Primary";
        case "1":
            return lang === "es" ? "Secundaria" : "Secondary";
        case "H":
            return lang === "es" ? "Oculta" : "Hidden";
        case "S":
            return lang === "es" ? "Especial" : "Special";
        default:
            return slot;
    }
}

function buildFallbackDetails(
    pokemon: DetailedPokemon,
    requestedRole: Role,
    t: (key: string) => string,
    lang: "en" | "es",
    displayItem?: string
): PokemonDetailsResponse {
    const moveNames = getMoveNames(pokemon.moves);
    const spriteUrl = pokemon.name ? `/sprites/${pokemon.name.toLowerCase()}.png` : "";

    return {
        generation: 0,
        spriteUrl,
        item: displayItem
            ? {
                name: displayItem,
                label: getTranslatedItemLabel(displayItem, lang),
                desc: "",
            }
            : null,
        abilities: Object.entries(pokemon.abilities ?? {}).map(([slot, ability]) => ({
            slot,
            name: ability,
            label: getTranslatedAbilityLabel(ability, lang),
            desc: getTranslatedAbilityDescription(ability, lang),
            selected: ability === pokemon.ability,
        })),
        moves: moveNames.map((moveName) => {
            return {
                name: moveName,
                label: getTranslatedMoveLabel(moveName, lang),
                type: "Normal",
                category: "Status",
                basePower: null,
                accuracy: null,
                pp: 0,
                desc: "",
            };
        }),
        availableRolePresets: [],
        smogonUrl: "",
        currentRole: requestedRole,
        algorithmLabel: t("details.algorithmRecommendation"),
    };
}

function getRoleDescriptionKey(role: Role) {
    switch (role) {
        case "Sweeper":
            return "role.sweeper";
        case "Wall":
            return "role.wall";
        case "Tank":
            return "role.tank";
        default:
            return "role.support";
    }
}

const CATEGORY_ICONS: Record<string, GameIcon> = {
    Physical: PhysicalIcon,
    Special: SpecialIcon,
    Status: StatusIcon,
};

function translateCategory(category: string, tFn: (key: string) => string): string {
    const map: Record<string, string> = {
        Physical: "move.physical",
        Special: "move.special",
        Status: "move.status",
    };

    return tFn(map[category] || category);
}

function getBaseAnalysis(analysis?: PokemonAnalysis): PokemonAnalysis {
    return {
        role: analysis?.role,
        howToPlay: analysis?.howToPlay,
        evs: analysis?.evs ?? "252 HP / 252 Atk / 4 Def",
        nature: analysis?.nature ?? "Serious",
        checks: analysis?.checks ?? [],
        teammates: analysis?.teammates ?? [],
        synergyTip: analysis?.synergyTip,
        primaryFunction: analysis?.primaryFunction,
        summary: analysis?.summary,
        keyMoves: analysis?.keyMoves ?? [],
        preserve: analysis?.preserve ?? [],
        avoid: analysis?.avoid ?? [],
        entryPoints: analysis?.entryPoints ?? [],
        decisionRules: analysis?.decisionRules ?? [],
    };
}

type DetailsTab = "plan" | "set" | "stats";

const DETAILS_TABS: Array<{ id: DetailsTab; labelKey: string }> = [
    { id: "plan", labelKey: "details.tabPlan" },
    { id: "set", labelKey: "details.tabSet" },
    { id: "stats", labelKey: "details.tabStats" },
];

const SECTION_TITLE = "text-sm font-bold text-zinc-900 dark:text-zinc-50";
const CARD = "rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900";

function TipRow({ icon: Icon, title, children }: { icon: GameIcon; title: string; children: React.ReactNode }) {
    return (
        <li className="flex gap-3 p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50">
                <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
                <h3 className={SECTION_TITLE}>{title}</h3>
                <div className="mt-1 space-y-2 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">{children}</div>
            </div>
        </li>
    );
}

function Lines({ values }: { values: string[] }) {
    return (
        <>
            {values.map((value, index) => (
                <p key={`${value}-${index}`}>{value}</p>
            ))}
        </>
    );
}

function uniqueAllies(teammates: PokemonAnalysis["teammates"] | undefined) {
    const allies = new Map<string, string>();
    (teammates ?? []).forEach((teammate) => {
        const name = typeof teammate === "string" ? teammate : teammate.name;
        const reason = typeof teammate === "string" ? "" : teammate.reason?.split(";")[0] ?? "";
        if (!allies.has(name)) allies.set(name, reason);
    });
    return Array.from(allies, ([name, reason]) => ({ name, reason }));
}

function MovesSkeleton() {
    return (
        <div className="space-y-2" aria-busy="true">
            {[0, 1, 2, 3].map((row) => (
                <div key={row} className="h-16 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
            ))}
        </div>
    );
}

export function PokemonDetailsDialog({ pokemon, item, format, onUpdate, open, onOpenChange }: PokemonDetailsDialogProps) {
    const { t, lang } = useTranslation();
    const [detailsState, setDetailsState] = useState<DetailsState>({
        requestKey: null,
        data: null,
        error: null,
    });
    const presetAbortControllerRef = useRef<AbortController | null>(null);
    const [tabState, setTabState] = useState<{ name: string; tab: DetailsTab }>({ name: pokemon.name, tab: "plan" });
    const activeTab: DetailsTab = tabState.name === pokemon.name ? tabState.tab : "plan";
    const selectTab = (tab: DetailsTab) => setTabState({ name: pokemon.name, tab });

    const displayItem = pokemon.item || item;
    const moveNames = useMemo(() => getMoveNames(pokemon.moves), [pokemon.moves]);
    const displayEvs = pokemon.analysis?.evs || pokemon.evs || "252 HP / 252 Atk / 4 Def";
    const displayNature = pokemon.analysis?.nature || pokemon.nature;
    const requestedRole = isRole(pokemon.role) ? pokemon.role : "Support";
    const requestKey = useMemo(
        () => getCacheKey(pokemon.name, format || "", lang, moveNames, displayItem, pokemon.ability, pokemon.abilities as Record<string, string> | undefined, displayEvs, requestedRole),
        [pokemon.name, format, lang, moveNames, displayItem, pokemon.ability, pokemon.abilities, displayEvs, requestedRole]
    );


    const fallbackDetails = useMemo(
        () => buildFallbackDetails(pokemon, requestedRole, t, lang, displayItem),
        [pokemon, requestedRole, t, lang, displayItem]
    );
    const currentDetails = detailsState.requestKey === requestKey ? detailsState.data : null;
    const currentError = detailsState.requestKey === requestKey ? detailsState.error : null;
    const activeDetails = currentDetails ?? fallbackDetails;
    const loading = open && currentDetails === null && currentError === null;
    const currentRole = currentDetails?.currentRole ?? requestedRole;
    const availableRolePresets = useMemo(
        () => currentDetails?.availableRolePresets ?? [],
        [currentDetails?.availableRolePresets]
    );

    const algorithmPreset = useMemo<TeamBuildPreset>(() => {
        const rawLabel = activeDetails.algorithmLabel || t("details.algorithmRecommendation");
        const strategicRoleLabel = rawLabel.startsWith("role.")
            ? t(rawLabel)
            : getTranslatedCompetitiveSetLabel(rawLabel, lang);
        return pokemon.buildPresets?.[ALGORITHM_PRESET_ID] ?? {
            id: ALGORITHM_PRESET_ID,
            label: strategicRoleLabel,
            source: "algorithm",
            moves: moveNames,
            item: displayItem,
            nature: displayNature,
            evs: displayEvs,
            ability: pokemon.ability,
            teraType: pokemon.teraType,
            role: currentRole,
            analysisRole: pokemon.analysis?.role,
            analysisHowToPlay: pokemon.analysis?.howToPlay,
        };
    }, [activeDetails.algorithmLabel, currentRole, displayEvs, displayItem, displayNature, lang, moveNames, pokemon.ability, pokemon.analysis?.howToPlay, pokemon.analysis?.role, pokemon.buildPresets, pokemon.teraType, t]);

    const inferredStrategicRole = pokemon.analysis?.primaryFunction || pokemon.analysis?.role || currentRole;
    const inferredStrategicRoleLabel = getStrategicRoleLabel(inferredStrategicRole, t);
    const strategicRoleHowToPlay = getStrategicRoleHowToPlay(inferredStrategicRole, t);

    const memberSummary =
        pokemon.analysis?.summary ||
        pokemon.analysis?.howToPlay ||
        strategicRoleHowToPlay ||
        t(getRoleDescriptionKey(currentRole));

    const preserveTips = pokemon.analysis?.preserve ?? [];
    const avoidTips = pokemon.analysis?.avoid ?? [];
    const entryPoints = pokemon.analysis?.entryPoints ?? [];
    const decisionRules = pokemon.analysis?.decisionRules ?? [];
    const primaryFunctionLabel =
        pokemon.analysis?.primaryFunction ||
        (activeDetails.algorithmLabel?.startsWith("role.") ? t(activeDetails.algorithmLabel) : activeDetails.algorithmLabel) ||
        inferredStrategicRoleLabel ||
        t(getRoleDescriptionKey(currentRole));

    const presetOptions = useMemo<PresetOption[]>(() => {
        const options = new Map<string, PresetOption>();
        options.set(ALGORITHM_PRESET_ID, {
            id: ALGORITHM_PRESET_ID,
            label: algorithmPreset.label,
        });

        Object.values(pokemon.buildPresets ?? {}).forEach((preset) => {
            if (!preset?.id || preset.id === ALGORITHM_PRESET_ID) return;
            options.set(preset.id, {
                id: preset.id,
                label: getTranslatedCompetitiveSetLabel(preset.label || preset.id, lang),
            });
        });

        availableRolePresets.forEach((rolePreset) => {
            if (!options.has(rolePreset)) {
                const label = rolePreset.startsWith("role.")
                    ? t(rolePreset)
                    : getTranslatedCompetitiveSetLabel(rolePreset, lang);
                options.set(rolePreset, {
                    id: rolePreset,
                    label,
                });
            }
        });

        return Array.from(options.values());
    }, [algorithmPreset.label, availableRolePresets, lang, pokemon.buildPresets, t]);

    const presetOptionIds = useMemo(
        () => new Set(presetOptions.map((preset) => preset.id)),
        [presetOptions]
    );

    const selectedPresetId = useMemo(() => {
        if (pokemon.selectedBuildPresetId && presetOptionIds.has(pokemon.selectedBuildPresetId)) {
            return pokemon.selectedBuildPresetId;
        }

        if (pokemon.analysis?.role && presetOptionIds.has(pokemon.analysis.role)) {
            return pokemon.analysis.role;
        }

        return ALGORITHM_PRESET_ID;
    }, [pokemon.analysis, pokemon.selectedBuildPresetId, presetOptionIds]);

    const strategicDescription =
        selectedPresetId === ALGORITHM_PRESET_ID && pokemon.analysis?.howToPlay
            ? t(pokemon.analysis.howToPlay).replace("Synergy Tip:", `${t("analysis.synergyTip")}:`)
            : selectedPresetId === ALGORITHM_PRESET_ID
                ? strategicRoleHowToPlay || activeDetails.algorithmLabel || memberSummary
                : memberSummary;

    useEffect(() => {
        if (!open) {
            return;
        }

        let ignore = false;
        const langParam = lang === "en" ? "en" : "es";

        fetchPokemonDetails(
            pokemon.name,
            format || "",
            langParam,
            moveNames,
            displayItem,
            pokemon.ability,
            displayEvs,
            requestedRole,
            pokemon.abilities as Record<string, string> | undefined
        )
            .then((data) => {
                if (!ignore) {
                    setDetailsState({
                        requestKey,
                        data,
                        error: null,
                    });
                }
            })
            .catch(() => {
                if (ignore) return;
                setDetailsState({
                    requestKey,
                    data: null,
                    error: lang === "es" ? "No se pudieron cargar los detalles completos." : "Could not load full details.",
                });
            });

        return () => {
            ignore = true;
        };
    }, [open, requestKey, pokemon.name, format, lang, moveNames, displayItem, pokemon.ability, displayEvs, requestedRole, pokemon.abilities]);

    const applyPreset = useCallback((presetId: string) => {
        if (!onUpdate) return;

        const basePresets: Record<string, TeamBuildPreset> = {
            ...(pokemon.buildPresets ?? {}),
            [ALGORITHM_PRESET_ID]: pokemon.buildPresets?.[ALGORITHM_PRESET_ID] ?? algorithmPreset,
        };

        if (presetId === ALGORITHM_PRESET_ID) {
            const preset = basePresets[ALGORITHM_PRESET_ID];
            onUpdate({
                ...pokemon,
                moves: preset.moves,
                item: preset.item ?? pokemon.item,
                nature: preset.nature ?? pokemon.nature,
                evs: preset.evs ?? pokemon.evs,
                ability: preset.ability ?? pokemon.ability,
                teraType: preset.teraType,
                role: preset.role ?? currentRole,
                selectedBuildPresetId: ALGORITHM_PRESET_ID,
                buildPresets: basePresets,
                analysis: {
                    ...getBaseAnalysis(pokemon.analysis),
                    role: preset.analysisRole,
                    nature: preset.nature ?? displayNature ?? "Serious",
                    evs: preset.evs ?? displayEvs,
                    howToPlay: preset.analysisHowToPlay ?? pokemon.analysis?.howToPlay,
                    summary: preset.analysisHowToPlay ?? pokemon.analysis?.summary,
                },
            });
            return;
        }

        if (basePresets[presetId]) {
            const preset = basePresets[presetId];
            onUpdate({
                ...pokemon,
                moves: preset.moves,
                item: preset.item ?? pokemon.item,
                nature: preset.nature ?? pokemon.nature,
                evs: preset.evs ?? pokemon.evs,
                ability: preset.ability ?? pokemon.ability,
                teraType: preset.teraType ?? pokemon.teraType,
                role: preset.role ?? currentRole,
                selectedBuildPresetId: presetId,
                buildPresets: basePresets,
                analysis: {
                    ...getBaseAnalysis(pokemon.analysis),
                    role: preset.analysisRole ?? preset.label,
                    nature: preset.nature ?? displayNature ?? "Serious",
                    evs: preset.evs ?? displayEvs,
                    howToPlay: preset.analysisHowToPlay ?? pokemon.analysis?.howToPlay,
                    summary: preset.analysisHowToPlay ?? pokemon.analysis?.summary,
                },
            });
            return;
        }

        if (!format) return;

        presetAbortControllerRef.current?.abort();
        const abortController = new AbortController();
        presetAbortControllerRef.current = abortController;

        fetchPresetDetails(pokemon.name, format, presetId, abortController.signal)
            .then((presetSet) => {
                if (abortController.signal.aborted) return;

                const presetRole = presetSet.role || currentRole;

                onUpdate({
                    ...pokemon,
                    moves: presetSet.moves,
                    item: presetSet.item ?? pokemon.item,
                    nature: presetSet.nature ?? pokemon.nature,
                    evs: presetSet.evs,
                    ability: presetSet.ability ?? pokemon.ability,
                    teraType: presetSet.teraType ?? pokemon.teraType,
                    role: presetRole,
                    selectedBuildPresetId: presetId,
                    buildPresets: {
                        ...basePresets,
                        [presetId]: {
                            id: presetId,
                            label: presetId,
                            source: "competitive",
                            moves: presetSet.moves,
                            item: presetSet.item,
                            nature: presetSet.nature,
                            evs: presetSet.evs,
                            ability: presetSet.ability ?? pokemon.ability,
                            teraType: presetSet.teraType ?? pokemon.teraType,
                            role: presetRole,
                            analysisRole: presetId,
                        },
                    },
                    analysis: {
                        ...getBaseAnalysis(pokemon.analysis),
                        role: presetId,
                        nature: presetSet.nature,
                        evs: presetSet.evs,
                        howToPlay: pokemon.analysis?.howToPlay,
                        summary: pokemon.analysis?.summary,
                    },
                });
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to fetch preset:", err);
            });
    }, [onUpdate, pokemon, algorithmPreset, currentRole, displayNature, displayEvs, format]);

    const stats = pokemon.baseStats || { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    const bst = Object.values(stats).reduce((sum, value) => sum + value, 0);
    const spriteUrl = activeDetails.spriteUrl && !activeDetails.spriteUrl.startsWith("/sprites/")
        ? activeDetails.spriteUrl
        : getPokemonSpriteUrl(pokemon);
    const allies = uniqueAllies(pokemon.analysis?.teammates);
    const threats = pokemon.analysis?.checks ?? [t("details.fasterThreats"), t("details.priority")];
    const synergyTip = pokemon.analysis?.synergyTip;
    const showSynergy = synergyTip && !allies.some((ally) => ally.reason === synergyTip.detail);

    const handleTabKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
        const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        const index = DETAILS_TABS.findIndex((tab) => tab.id === activeTab);
        const next = DETAILS_TABS[(index + step + DETAILS_TABS.length) % DETAILS_TABS.length].id;
        selectTab(next);
        document.getElementById(`details-tab-${next}`)?.focus();
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                style={{ maxHeight: undefined }}
                className="flex h-[100dvh] max-h-[100dvh] w-full max-w-none flex-col gap-0 overflow-hidden border-zinc-200 bg-zinc-50 p-0 text-zinc-950 sm:h-[min(46rem,90vh)] sm:max-w-xl sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
            >
                <DialogDescription className="sr-only">{t("details.openFor", { name: pokemon.name })}</DialogDescription>

                <header className="flex shrink-0 items-center gap-3 border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="relative h-20 w-20 shrink-0 rounded-2xl bg-zinc-100 dark:bg-zinc-800">
                        <Image src={spriteUrl} alt="" fill sizes="80px" className="object-contain p-1" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <DialogTitle className="truncate text-2xl font-black capitalize leading-tight">{pokemon.name}</DialogTitle>
                        <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
                            #{String(pokemon.num ?? 0).padStart(3, "0")} · BST {bst}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {(pokemon.types || []).map((type) => (
                                <TypeTag key={type} type={type} label={t(`type.${type.toLowerCase()}`)} />
                            ))}
                        </div>
                    </div>
                    <DialogClose
                        aria-label={t("details.close")}
                        className="flex h-11 w-11 shrink-0 items-center justify-center self-start rounded-full border border-zinc-300 text-zinc-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:border-zinc-700 dark:text-zinc-200 dark:focus-visible:ring-zinc-100"
                    >
                        <X className="h-5 w-5" aria-hidden="true" />
                    </DialogClose>
                </header>

                <div
                    role="tablist"
                    aria-label={pokemon.name}
                    onKeyDown={handleTabKey}
                    className="grid shrink-0 grid-cols-3 gap-1 border-b border-zinc-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                >
                    {DETAILS_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            id={`details-tab-${tab.id}`}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab.id}
                            aria-controls="details-panel"
                            tabIndex={activeTab === tab.id ? 0 : -1}
                            onClick={() => selectTab(tab.id)}
                            className={`h-11 rounded-xl text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 ${
                                activeTab === tab.id
                                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                                    : "text-zinc-600 dark:text-zinc-400"
                            }`}
                        >
                            {t(tab.labelKey)}
                        </button>
                    ))}
                </div>

                <div
                    id="details-panel"
                    role="tabpanel"
                    aria-labelledby={`details-tab-${activeTab}`}
                    tabIndex={0}
                    className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 pb-[max(2rem,env(safe-area-inset-bottom))] sm:p-4"
                >
                    {currentError ? (
                        <p role="alert" className={`${CARD} border-dashed p-4 text-sm`}>{currentError}</p>
                    ) : null}

                    {activeTab === "plan" && (
                        <>
                            <section className={`${CARD} p-4`}>
                                <h3 className="text-lg font-black">{primaryFunctionLabel}</h3>
                                <p className="mt-1 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">{strategicDescription}</p>
                            </section>

                            <ul className={`${CARD} divide-y divide-zinc-200 dark:divide-zinc-800`}>
                                {entryPoints.length > 0 && (
                                    <TipRow icon={EntryIcon} title={t("details.entry")}><Lines values={entryPoints} /></TipRow>
                                )}
                                {preserveTips.length > 0 && (
                                    <TipRow icon={KeepIcon} title={t("analysis.preserve")}><Lines values={preserveTips} /></TipRow>
                                )}
                                {avoidTips.length > 0 && (
                                    <TipRow icon={AvoidIcon} title={t("analysis.avoid")}><Lines values={avoidTips} /></TipRow>
                                )}
                                {decisionRules.length > 0 && (
                                    <TipRow icon={DecideIcon} title={t("details.decide")}><Lines values={decisionRules} /></TipRow>
                                )}
                                <TipRow icon={AllyIcon} title={t("details.allies")}>
                                    {allies.length === 0 && <p>{t("details.noSynergies")}</p>}
                                    {allies.map((ally) => (
                                        <p key={ally.name}>
                                            <strong className="text-zinc-950 dark:text-zinc-50">{ally.name}</strong>
                                            {ally.reason ? `: ${ally.reason}` : null}
                                        </p>
                                    ))}
                                    {showSynergy && <p>{synergyTip.detail}</p>}
                                </TipRow>
                                {threats.length > 0 && (
                                    <TipRow icon={ThreatIcon} title={t("details.threats")}><Lines values={threats} /></TipRow>
                                )}
                            </ul>
                        </>
                    )}

                    {activeTab === "set" && (
                        <>
                            {presetOptions.length > 1 && onUpdate ? (
                                <div>
                                    <div className={`mb-1.5 ${SECTION_TITLE}`} id="details-variant-label">{t("details.setVariant")}</div>
                                    <Select value={selectedPresetId} onValueChange={applyPreset}>
                                        <SelectTrigger aria-labelledby="details-variant-label" className="w-full border-zinc-300 bg-white text-base font-semibold !h-12 dark:border-zinc-700 dark:bg-zinc-900">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="z-[10000]">
                                            {presetOptions.map((preset) => (
                                                <SelectItem key={preset.id} value={preset.id} className="min-h-11 text-base">
                                                    {preset.id === ALGORITHM_PRESET_ID ? t("details.recommended") : preset.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            ) : null}

                            {loading ? <MovesSkeleton /> : (
                                <>
                                    <section aria-label={t("analysis.pokemonMoves")} className="space-y-2">
                                        {activeDetails.moves.map((move, index) => {
                                            if (move.name === "Ghost" || move.label === "Ghost") return null;
                                            const Category = CATEGORY_ICONS[move.category] ?? StatusIcon;
                                            const typeLabel = t(`type.${move.type.toLowerCase()}`);

                                            return (
                                                <details key={`${move.name}-${index}`} className={`group ${CARD}`}>
                                                    <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-2xl px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 [&::-webkit-details-marker]:hidden">
                                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
                                                            <TypeGlyph type={move.type} className="h-5 w-5" />
                                                        </span>
                                                        <span className="min-w-0 flex-1">
                                                            <span className="block text-base font-bold leading-tight">{move.label}</span>
                                                            <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-zinc-600 dark:text-zinc-400">
                                                                {typeLabel} ·
                                                                <Category className="h-3.5 w-3.5" />
                                                                {translateCategory(move.category, t)}
                                                            </span>
                                                        </span>
                                                        <span className="text-right text-base font-black tabular-nums">
                                                            {move.basePower || "—"}
                                                            <span className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">{t("details.power")}</span>
                                                        </span>
                                                        <ChevronDown className="h-5 w-5 shrink-0 text-zinc-500 transition-transform group-open:rotate-180" aria-hidden="true" />
                                                    </summary>
                                                    <div className="border-t border-zinc-200 px-4 py-3 text-[15px] leading-relaxed text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
                                                        <p>{move.desc || t("details.noDesc")}</p>
                                                        <p className="mt-2 text-[13px] font-semibold text-zinc-600 dark:text-zinc-400">
                                                            {t("details.accuracy")} {move.accuracy === true || move.accuracy === null ? "—" : `${move.accuracy}%`} · PP {move.pp || "—"}
                                                        </p>
                                                    </div>
                                                </details>
                                            );
                                        })}
                                    </section>

                                    {activeDetails.item && (
                                        <section className={`${CARD} flex gap-3 p-4`}>
                                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
                                                <ItemIcon item={activeDetails.item.name} size={28} />
                                            </span>
                                            <div className="min-w-0">
                                                <h3 className={SECTION_TITLE}>{activeDetails.item.label}</h3>
                                                <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{t("details.heldItem")}</p>
                                                {activeDetails.item.desc && (
                                                    <p className="mt-1 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">{activeDetails.item.desc}</p>
                                                )}
                                            </div>
                                        </section>
                                    )}

                                    <section className={`${CARD} p-4`}>
                                        <h3 className={SECTION_TITLE}>{t("details.abilities")}</h3>
                                        <ul className="mt-2 space-y-2">
                                            {activeDetails.abilities.map((ability) => (
                                                <li
                                                    key={ability.slot}
                                                    className={`rounded-xl border p-3 ${
                                                        ability.selected
                                                            ? "border-2 border-zinc-900 dark:border-zinc-100"
                                                            : "border-zinc-200 dark:border-zinc-800"
                                                    }`}
                                                >
                                                    <p className="font-bold">
                                                        {ability.label}
                                                        <span className="ml-2 text-[13px] font-semibold text-zinc-500 dark:text-zinc-400">
                                                            {ability.selected ? `✓ ${t("details.selected")}` : getAbilitySlotLabel(ability.slot, lang)}
                                                        </span>
                                                    </p>
                                                    {ability.desc && (
                                                        <p className="mt-1 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">{ability.desc}</p>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    </section>
                                </>
                            )}

                            <dl className={`${CARD} divide-y divide-zinc-200 px-4 dark:divide-zinc-800`}>
                                <div className="flex items-center justify-between gap-3 py-3">
                                    <dt className="text-sm text-zinc-600 dark:text-zinc-400">{t("details.nature")}</dt>
                                    <dd className="font-bold">{displayNature ? t(`nature.${displayNature.toLowerCase()}`) : t("nature.serious")}</dd>
                                </div>
                                <div className="flex items-center justify-between gap-3 py-3">
                                    <dt className="text-sm text-zinc-600 dark:text-zinc-400">EVs</dt>
                                    <dd className="text-right font-bold">{displayEvs}</dd>
                                </div>
                            </dl>
                        </>
                    )}

                    {activeTab === "stats" && (
                        <>
                            <section className={`${CARD} p-4`}>
                                <h3 className={SECTION_TITLE}>{t("details.baseStats")}</h3>
                                <dl className="mt-3 space-y-3">
                                    {Object.entries(stats).map(([stat, value]) => (
                                        <div key={stat} className="flex items-center gap-3">
                                            <dt className="w-10 text-[13px] font-bold uppercase text-zinc-600 dark:text-zinc-400">{stat}</dt>
                                            <dd className="flex flex-1 items-center gap-3">
                                                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" aria-hidden="true">
                                                    <span className="block h-full rounded-full bg-zinc-900 dark:bg-zinc-100" style={{ width: `${Math.min(value / 2.55, 100)}%` }} />
                                                </span>
                                                <span className="w-9 text-right text-base font-bold tabular-nums">{value}</span>
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>

                            {activeDetails.smogonUrl ? (
                                <a
                                    href={activeDetails.smogonUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`${CARD} flex min-h-12 items-center justify-center gap-2 px-4 text-base font-bold`}
                                >
                                    <ExternalLink className="h-5 w-5" aria-hidden="true" />
                                    {t("details.viewOnSmogon")}
                                </a>
                            ) : null}
                        </>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
