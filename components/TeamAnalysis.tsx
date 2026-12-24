"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { GuideIcon } from "@/components/icons/GameIcons";
import { Button } from "@/components/ui/button";
import { FORMATS, type FormatId } from "@/config/formats";
import { AdHero } from "@/components/monetization/Ads";
import { getPokemonSpriteUrl } from "@/lib/pokemon-sprites";
import { useTranslation } from "@/lib/i18n";
import { getLocalizedPath } from "@/lib/i18n-shared";
import type { GamePhase, GeneratedTeamMember, TeamGuideData } from "@/lib/team-guide";

interface TeamAnalysisProps {
    team: GeneratedTeamMember[];
    guide: TeamGuideData | null;
    format: FormatId;
}

type TabId = "plan" | "team" | "rivals";

const TABS: { id: TabId; labelKey: string }[] = [
    { id: "plan", labelKey: "analysis.tabPlan" },
    { id: "team", labelKey: "analysis.tabTeam" },
    { id: "rivals", labelKey: "analysis.tabRivals" },
];

const CARD = "rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900";
const LABEL = "text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400";
const CHIP = "inline-flex items-center gap-1 rounded-full bg-zinc-100 text-sm font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100";

// The guide repeats one sentence per weak type; keep the types and say the sentence once.
const WEAK_TYPE_PATTERN = /(?:presión repetida de tipo\s+(\p{L}+))|(?:Repeated\s+(\p{L}+)-type pressure)/u;

function splitWeaknesses(values: string[]) {
    const types: string[] = [];
    const notes: string[] = [];
    for (const value of values) {
        const match = value.match(WEAK_TYPE_PATTERN);
        const type = match?.[1] || match?.[2];
        if (type) types.push(type);
        else notes.push(value);
    }
    return { types, notes };
}

function membersNamedIn(team: GeneratedTeamMember[], values: string[]) {
    return values
        .map((value) => team.find((pokemon) => value.startsWith(`${pokemon.name} `)))
        .filter((pokemon): pokemon is GeneratedTeamMember => Boolean(pokemon));
}

function Sprite({ pokemon, size }: { pokemon: GeneratedTeamMember; size: string }) {
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={getPokemonSpriteUrl(pokemon, "sprite")}
            alt=""
            className={`${size} shrink-0 object-contain`}
            decoding="async"
        />
    );
}

function Disclosure({
    id,
    summary,
    children,
    defaultOpen = false,
}: {
    id?: string;
    summary: ReactNode;
    children: ReactNode;
    defaultOpen?: boolean;
}) {
    return (
        <details id={id} open={defaultOpen || undefined} className="group scroll-mt-32">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                {summary}
                <ChevronDown
                    aria-hidden="true"
                    className="ml-auto h-5 w-5 shrink-0 text-zinc-400 transition-transform group-open:rotate-180"
                />
            </summary>
            <div className="space-y-4 px-4 pb-4">{children}</div>
        </details>
    );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div>
            <h4 className={`mb-2 ${LABEL}`}>{title}</h4>
            {children}
        </div>
    );
}

function Bullets({ items, numbered = false }: { items: string[]; numbered?: boolean }) {
    const List = numbered ? "ol" : "ul";
    return (
        <List className="space-y-2">
            {items.map((item, index) => (
                <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {numbered ? (
                        <span aria-hidden="true" className="w-4 shrink-0 font-black text-zinc-900 dark:text-zinc-50">
                            {index + 1}
                        </span>
                    ) : (
                        <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400" />
                    )}
                    <span>{item}</span>
                </li>
            ))}
        </List>
    );
}

function PhaseBody({ phase, knownThreats }: { phase: GamePhase; knownThreats: string[] }) {
    const { t } = useTranslation();
    // Threats already listed in the overview are not repeated in every phase.
    const threats = phase.threats.filter((threat) => !knownThreats.includes(threat));

    return (
        <>
            {phase.keyPokemon && (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {t("analysis.keyPokemon")}:{" "}
                    <strong className="text-zinc-900 dark:text-zinc-100">{phase.keyPokemon}</strong>
                </p>
            )}
            {phase.steps.length > 0 && (
                <Block title={t("analysis.steps")}>
                    <Bullets items={phase.steps.slice(0, 3)} numbered />
                </Block>
            )}
            {phase.objectives.length > 0 && (
                <Block title={t("analysis.objectives")}>
                    <Bullets items={phase.objectives.slice(0, 3)} />
                </Block>
            )}
            {phase.preserve.length > 0 && (
                <Block title={t("analysis.preserve")}>
                    <Bullets items={phase.preserve.slice(0, 2)} />
                </Block>
            )}
            {phase.avoid.length > 0 && (
                <Block title={t("analysis.avoid")}>
                    <Bullets items={phase.avoid.slice(0, 2)} />
                </Block>
            )}
            {phase.decisionRules.length > 0 && (
                <Block title={t("analysis.decisionRules")}>
                    <Bullets items={phase.decisionRules.slice(0, 2)} />
                </Block>
            )}
            {threats.length > 0 && (
                <Block title={t("analysis.threats")}>
                    <Bullets items={threats.slice(0, 4)} />
                </Block>
            )}
        </>
    );
}

export function TeamAnalysis({ team, guide, format }: TeamAnalysisProps) {
    const { t, lang } = useTranslation();
    const [tab, setTab] = useState<TabId>("plan");
    const tabsRef = useRef<HTMLDivElement>(null);

    if (team.length === 0 || !guide) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6">
                <div className="space-y-3 text-center">
                    <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
                        <GuideIcon className="h-8 w-8" />
                    </div>
                    <h1 className="text-2xl font-bold dark:text-white">{t("analysis.title")}</h1>
                    <p className="max-w-md text-zinc-500 dark:text-zinc-400">{t("analysis.noTeam")}</p>
                </div>
                <Button asChild className="h-11">
                    <Link href={getLocalizedPath("/configurar", lang) ?? "/configurar"}>{t("nav.configurar")}</Link>
                </Button>
            </div>
        );
    }

    const { overview } = guide;
    const closers = membersNamedIn(team, overview.winConditions);
    const pivots = membersNamedIn(team, overview.pivots);
    const weaknesses = splitWeaknesses(overview.structuralWeaknesses);

    const tools = [
        { label: t("analysis.speedControl"), value: overview.speedControl.join(" · ") },
        { label: t("analysis.hazards"), value: overview.hazards.join(" · ") },
        {
            label: t("analysis.removal"),
            value: overview.removal.join(" · ") || (format.includes("vgc") ? t("analysis.notRelevant") : ""),
        },
        {
            label: t("analysis.pivots"),
            value: pivots.length > 0 ? pivots.map((pokemon) => pokemon.name).join(" · ") : overview.pivots.join(" · "),
        },
    ];

    const phases = [
        { phase: guide.phases.early, title: t("gameplan.early"), turns: t("analysis.turnsEarly") },
        { phase: guide.phases.mid, title: t("gameplan.mid"), turns: t("analysis.turnsMid") },
        { phase: guide.phases.late, title: t("gameplan.late"), turns: t("analysis.turnsLate") },
    ];

    const memberId = (name: string) => `member-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;

    const openMember = (name: string) => {
        setTab("team");
        window.requestAnimationFrame(() => {
            const row = document.getElementById(memberId(name));
            if (!(row instanceof HTMLDetailsElement)) return;
            row.open = true;
            row.scrollIntoView({ block: "start", behavior: "smooth" });
        });
    };

    const selectTab = (next: TabId) => {
        setTab(next);
        // When the bar is stuck to the top, start the new panel from its beginning.
        const bar = tabsRef.current;
        if (bar && bar.getBoundingClientRect().top <= 57) {
            window.requestAnimationFrame(() => {
                const panel = document.getElementById(`analysis-panel-${next}`);
                if (!panel) return;
                window.scrollTo({ top: panel.getBoundingClientRect().top + window.scrollY - 128 });
            });
        }
    };

    const handleTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        const next = TABS[(index + step + TABS.length) % TABS.length];
        selectTab(next.id);
        document.getElementById(`analysis-tab-${next.id}`)?.focus();
    };

    return (
        <div className="mx-auto w-full max-w-3xl space-y-4">
            <header>
                <h1 className="text-2xl font-black text-zinc-900 dark:text-white">{t("analysis.title")}</h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">{FORMATS[format].label}</p>
            </header>

            <ul className="grid grid-cols-6 gap-1.5">
                {team.map((pokemon) => (
                    <li key={pokemon.name}>
                        <button
                            type="button"
                            onClick={() => openMember(pokemon.name)}
                            aria-label={`${t("analysis.seeRole")} ${pokemon.name}`}
                            title={pokemon.name}
                            className={`flex aspect-square min-h-11 w-full items-center justify-center ${CARD} hover:border-zinc-900 dark:hover:border-zinc-100`}
                        >
                            <Sprite pokemon={pokemon} size="h-full w-full max-h-20 max-w-20" />
                        </button>
                    </li>
                ))}
            </ul>

            <section className="rounded-2xl bg-zinc-900 p-5 text-white dark:bg-zinc-100 dark:text-zinc-900">
                <h2 className="text-2xl font-black">{overview.identity}</h2>
                <p className="mt-2 text-base leading-relaxed">{overview.planSummary}</p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300 dark:text-zinc-600">{overview.identitySummary}</p>
            </section>

            <div className={`${CARD} divide-y divide-zinc-200 dark:divide-zinc-800`}>
                <div className="p-4">
                    <h3 className={LABEL}>{t("analysis.howYouWin")}</h3>
                    {closers.length > 0 ? (
                        <>
                            <ul className="mt-2 flex flex-wrap gap-2">
                                {closers.map((pokemon) => (
                                    <li key={pokemon.name} className={`${CHIP} py-1 pl-1 pr-3`}>
                                        <Sprite pokemon={pokemon} size="h-8 w-8" />
                                        {pokemon.name}
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{t("analysis.howYouWinHint")}</p>
                        </>
                    ) : (
                        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                            {overview.winConditions.join(" · ") || t("analysis.noneDetected")}
                        </p>
                    )}
                </div>

                {(weaknesses.types.length > 0 || weaknesses.notes.length > 0) && (
                    <div className="p-4">
                        <h3 className={LABEL}>{t("analysis.weakTo")}</h3>
                        {weaknesses.types.length > 0 && (
                            <>
                                <ul className="mt-2 flex flex-wrap gap-2">
                                    {weaknesses.types.map((type) => (
                                        <li key={type} className={`${CHIP} px-3 py-1.5`}>{type}</li>
                                    ))}
                                </ul>
                                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{t("analysis.weakToHint")}</p>
                            </>
                        )}
                        {weaknesses.notes.map((note) => (
                            <p key={note} className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{note}</p>
                        ))}
                    </div>
                )}

                <dl className="space-y-2 p-4">
                    {tools.map((tool) => (
                        <div key={tool.label} className="flex gap-3 text-sm leading-relaxed">
                            <dt className="w-24 shrink-0 font-bold text-zinc-900 dark:text-zinc-100">{tool.label}</dt>
                            <dd className="min-w-0 text-zinc-600 dark:text-zinc-400">
                                {tool.value || t("analysis.noneDetected")}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>

            <div className="flex w-full justify-center">
                <AdHero />
            </div>

            <div
                ref={tabsRef}
                role="tablist"
                aria-label={t("analysis.title")}
                className="sticky top-14 z-20 grid grid-cols-3 gap-1 rounded-2xl border border-zinc-200 bg-zinc-100/95 p-1 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95"
            >
                {TABS.map(({ id, labelKey }, index) => (
                    <button
                        key={id}
                        id={`analysis-tab-${id}`}
                        type="button"
                        role="tab"
                        aria-selected={tab === id}
                        aria-controls={`analysis-panel-${id}`}
                        tabIndex={tab === id ? 0 : -1}
                        onClick={() => selectTab(id)}
                        onKeyDown={(event) => handleTabKey(event, index)}
                        className={`h-11 rounded-xl text-sm font-bold transition-colors ${
                            tab === id
                                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        }`}
                    >
                        {t(labelKey)}
                    </button>
                ))}
            </div>

            <div id="analysis-panel-plan" role="tabpanel" aria-labelledby="analysis-tab-plan" hidden={tab !== "plan"}>
                <ol className={`${CARD} divide-y divide-zinc-200 dark:divide-zinc-800`}>
                    {phases.map(({ phase, title, turns }, index) => (
                        <li key={title}>
                            <Disclosure
                                defaultOpen={index === 0}
                                summary={
                                    <>
                                        <span
                                            aria-hidden="true"
                                            className="flex h-9 w-9 shrink-0 items-center justify-center self-start rounded-full bg-zinc-900 text-sm font-black text-white dark:bg-zinc-100 dark:text-zinc-900"
                                        >
                                            {index + 1}
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block text-base font-bold text-zinc-900 dark:text-white">
                                                {title}
                                                <span className="ml-2 text-xs font-medium text-zinc-500">{turns}</span>
                                            </span>
                                            <span className="mt-1 block text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                                {phase.summary}
                                            </span>
                                        </span>
                                    </>
                                }
                            >
                                <PhaseBody phase={phase} knownThreats={overview.structuralWeaknesses} />
                            </Disclosure>
                        </li>
                    ))}
                </ol>
            </div>

            <div id="analysis-panel-team" role="tabpanel" aria-labelledby="analysis-tab-team" hidden={tab !== "team"}>
                <ul className={`${CARD} divide-y divide-zinc-200 dark:divide-zinc-800`}>
                    {team.map((pokemon) => {
                        const member = guide.members.find((entry) => entry.name === pokemon.name);
                        if (!member) return null;

                        return (
                            <li key={pokemon.name}>
                                <Disclosure
                                    id={memberId(pokemon.name)}
                                    summary={
                                        <>
                                            <Sprite pokemon={pokemon} size="h-14 w-14" />
                                            <span className="min-w-0">
                                                <span className="block text-base font-bold text-zinc-900 dark:text-white">
                                                    {pokemon.name}
                                                </span>
                                                <span className="block text-sm font-semibold text-zinc-600 dark:text-zinc-300">
                                                    {member.primaryFunction}
                                                </span>
                                                <span className="block text-xs leading-relaxed text-zinc-500">
                                                    {member.keyMoves.slice(0, 3).join(" · ")}
                                                </span>
                                            </span>
                                        </>
                                    }
                                >
                                    <p className="text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                                        {member.summary}
                                    </p>
                                    {member.preserve.length > 0 && (
                                        <Block title={t("analysis.preserve")}>
                                            <Bullets items={member.preserve.slice(0, 2)} />
                                        </Block>
                                    )}
                                    {member.synergyTip && (
                                        <div className="rounded-xl border-l-4 border-zinc-900 bg-zinc-100 p-3 dark:border-zinc-100 dark:bg-zinc-800">
                                            <h4 className={LABEL}>
                                                {t("analysis.synergyTip")}
                                                {member.synergyTip.teammate ? ` · ${member.synergyTip.teammate}` : ""}
                                            </h4>
                                            <p className="mt-1 text-[15px] leading-relaxed text-zinc-800 dark:text-zinc-200">
                                                {member.synergyTip.detail}
                                            </p>
                                        </div>
                                    )}
                                </Disclosure>
                            </li>
                        );
                    })}
                </ul>
            </div>

            <div
                id="analysis-panel-rivals"
                role="tabpanel"
                aria-labelledby="analysis-tab-rivals"
                hidden={tab !== "rivals"}
                className="space-y-4"
            >
                <ul className={`${CARD} divide-y divide-zinc-200 dark:divide-zinc-800`}>
                    {guide.matchups.map((matchup, index) => (
                        <li key={matchup.title}>
                            <Disclosure
                                defaultOpen={index === 0}
                                summary={
                                    <span className="min-w-0">
                                        <span className="block text-base font-bold text-zinc-900 dark:text-white">
                                            {matchup.title}
                                        </span>
                                        {matchup.keyPokemon && (
                                            <span className="block text-xs font-medium text-zinc-500">
                                                {t("analysis.keyPokemon")}: {matchup.keyPokemon}
                                            </span>
                                        )}
                                    </span>
                                }
                            >
                                <p className="text-[15px] font-semibold leading-relaxed text-zinc-800 dark:text-zinc-200">
                                    {matchup.summary}
                                </p>
                                <Bullets items={matchup.tips.slice(0, 3)} />
                            </Disclosure>
                        </li>
                    ))}
                </ul>

                {guide.generalTips.length > 0 && (
                    <section className={`${CARD} p-4`}>
                        <h3 className={`mb-3 ${LABEL}`}>{t("analysis.quickTips")}</h3>
                        <Bullets items={guide.generalTips.slice(0, 4)} numbered />
                    </section>
                )}
            </div>
        </div>
    );
}
