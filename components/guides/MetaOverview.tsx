"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { formatPercentage } from "@/lib/format-percent";
import type { MetaOverviewData, MetaOverviewPayload } from "@/lib/meta-analysis";
import type { CombinedPokemonData } from "@/lib/pikalytics";
import { ThreatList } from "./GuideParts";

interface MetaOverviewProps {
    format: string;
    initialData?: MetaOverviewPayload | null;
}

type Tab = "top" | "tiers" | "gear";

function hasRenderableCombinedData(entry: CombinedPokemonData) {
    return typeof entry.name === "string" && entry.name.trim().length > 0;
}

function UsageList({ title, entries }: { title: string; entries: { name: string; usage: number }[] }) {
    return (
        <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
            <ul className="space-y-1.5 text-sm">
                {entries.slice(0, 5).map((entry) => (
                    <li key={entry.name} className="flex justify-between gap-3">
                        <span className="truncate text-zinc-700 dark:text-zinc-300">{entry.name}</span>
                        <span className="tabular-nums text-zinc-500">
                            {formatPercentage(entry.usage, { fromRatio: true })}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export function MetaOverview({ format, initialData }: MetaOverviewProps) {
    const { t, lang } = useTranslation();
    const [tab, setTab] = useState<Tab>("top");
    const [data, setData] = useState<MetaOverviewData | null>(initialData?.meta ?? null);
    const [combinedData, setCombinedData] = useState<CombinedPokemonData[]>(initialData?.combined ?? []);
    const [loading, setLoading] = useState(initialData === undefined);

    useEffect(() => {
        if (initialData?.combined.some(hasRenderableCombinedData)) {
            return;
        }

        const controller = new AbortController();

        fetch(`/api/meta-overview?format=${encodeURIComponent(format)}&limit=6`, {
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error(`Failed to fetch meta overview for ${format}`);
                }

                return response.json() as Promise<{
                    meta: MetaOverviewData;
                    combined: CombinedPokemonData[];
                }>;
            })
            .then((payload) => {
                setData(payload.meta);
                setCombinedData(payload.combined);
            })
            .catch((error) => {
                if (error instanceof DOMException && error.name === "AbortError") {
                    return;
                }
                console.error(error);
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [format, initialData]);

    const threats = useMemo(
        () => combinedData.filter(hasRenderableCombinedData).slice(0, 6),
        [combinedData]
    );

    if (loading) {
        return <div aria-hidden="true" className="h-96 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-900" />;
    }

    if (!data) {
        return (
            <p className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
                {lang === "es" ? "Datos competitivos no disponibles por ahora." : "Live competitive data is temporarily unavailable."}
            </p>
        );
    }

    const tabs: { id: Tab; label: string }[] = [
        { id: "top", label: t("guides.topThreats") },
        { id: "tiers", label: "Tiers" },
        { id: "gear", label: lang === "es" ? "Objetos" : "Items" },
    ];

    return (
        <div className="w-full space-y-3">
            <div role="tablist" className="flex gap-1 rounded-full bg-zinc-200/70 p-1 dark:bg-zinc-900">
                {tabs.map(({ id, label }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        id={`meta-tab-${id}`}
                        aria-selected={tab === id}
                        aria-controls={`meta-panel-${id}`}
                        onClick={() => setTab(id)}
                        className={`min-h-10 flex-1 cursor-pointer rounded-full px-3 text-sm font-semibold transition-colors ${
                            tab === id
                                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white"
                                : "text-zinc-500"
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            <div role="tabpanel" id="meta-panel-top" aria-labelledby="meta-tab-top" hidden={tab !== "top"}>
                {threats.length > 0 ? (
                    <>
                        <ThreatList mons={threats} />
                        <p className="mt-2 text-center text-xs text-zinc-500">
                            {lang === "es"
                                ? "Toca un Pokémon para ver habilidad, objeto y movimientos."
                                : "Tap a Pokémon to see its ability, item and moves."}
                        </p>
                    </>
                ) : (
                    <UsageList title={t("guides.topThreats")} entries={data.topThreats} />
                )}
            </div>

            <div role="tabpanel" id="meta-panel-tiers" aria-labelledby="meta-tab-tiers" hidden={tab !== "tiers"}>
                <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                    {["S", "A+", "A"].map((tier) => (
                        <div key={tier} className="flex gap-3">
                            <span className="w-8 shrink-0 pt-0.5 font-black text-blue-600 dark:text-blue-400">{tier}</span>
                            <span className="flex flex-wrap gap-1.5">
                                {(data.tierGroups[tier] || []).slice(0, 6).map((mon) => (
                                    <span key={mon.name} className="rounded-md bg-zinc-100 px-2 py-0.5 text-sm dark:bg-zinc-800">
                                        {mon.name}
                                    </span>
                                ))}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            <div role="tabpanel" id="meta-panel-gear" aria-labelledby="meta-tab-gear" hidden={tab !== "gear"}>
                <div className="grid gap-3 sm:grid-cols-2">
                    <UsageList title={t("guides.items")} entries={data.topItems} />
                    <UsageList title={t("guides.abilities")} entries={data.topAbilities} />
                </div>
            </div>
        </div>
    );
}
