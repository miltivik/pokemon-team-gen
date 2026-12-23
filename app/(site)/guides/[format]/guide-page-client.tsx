"use client";

import { useEffect, useState } from "react";
import {
    Flame,
    MoonStar,
    Shield,
    Wind,
    Zap,
} from "lucide-react";
import { AdBanner, AdHero, AdInline } from "@/components/monetization/Ads";
import { GuideHero, GuideSection, ThreatList } from "@/components/guides/GuideParts";
import { useTranslation } from "@/lib/i18n";
import type { CombinedPokemonData } from "@/lib/pikalytics";
import { FORMATS, type FormatId } from "@/config/formats";
import { COLOR_THEMES, FORMAT_GUIDES, type PlaystyleIcon } from "@/config/format-guides";

const playstyleIconMap: Record<PlaystyleIcon, typeof Shield> = {
    flame: Flame,
    moon: MoonStar,
    shield: Shield,
    wind: Wind,
    zap: Zap,
};

function hasRenderableName(mon: CombinedPokemonData) {
    return typeof mon.name === "string" && mon.name.trim().length > 0;
}

export default function DynamicGuidePageClient({
    format,
}: {
    format: FormatId;
}) {
    const formatInfo = FORMATS[format];
    const { t, lang } = useTranslation();
    const [pokemonStats, setPokemonStats] = useState<CombinedPokemonData[]>([]);
    const [loading, setLoading] = useState(true);

    const guideData = FORMAT_GUIDES[format] || FORMAT_GUIDES.default;
    const descriptionKey = `guides.${format}.desc`;
    const translatedDescription = t(descriptionKey);
    const formatDescription =
        translatedDescription === descriptionKey ? t("guides.genericDesc") : translatedDescription;

    useEffect(() => {
        const controller = new AbortController();

        async function fetchData() {
            try {
                setLoading(true);
                const response = await fetch(
                    `/api/meta-overview?format=${encodeURIComponent(format)}&limit=15`,
                    { signal: controller.signal }
                );

                if (!response.ok) {
                    throw new Error(`Failed to fetch guide stats for ${format}`);
                }

                const payload = (await response.json()) as { combined: CombinedPokemonData[] };
                setPokemonStats(
                    payload.combined.filter(hasRenderableName).sort((a, b) => b.usage - a.usage).slice(0, 15)
                );
            } catch (error) {
                if (error instanceof DOMException && error.name === "AbortError") {
                    return;
                }
                console.error("Failed to fetch combined stats", error);
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void fetchData();

        return () => controller.abort();
    }, [format]);

    return (
        <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
            <main className="container mx-auto flex flex-col items-center gap-10 px-4 py-8">
                <GuideHero title={formatInfo.label} subtitle={formatDescription} ctaHref={`/configurar?format=${format}`} />
                <AdHero />

                <GuideSection title={t("guides.topPokemonMeta")}>
                    {loading ? (
                        <div aria-hidden="true" className="h-96 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-900" />
                    ) : pokemonStats.length > 0 ? (
                        <>
                            <ThreatList mons={pokemonStats.slice(0, 6)} />
                            {pokemonStats.length > 6 && (
                                <details>
                                    <summary className="min-h-10 cursor-pointer py-2 text-center text-sm font-semibold text-blue-600 dark:text-blue-400">
                                        {lang === "es" ? "Ver más" : "Show more"}
                                    </summary>
                                    <ThreatList mons={pokemonStats.slice(6)} startRank={7} />
                                </details>
                            )}
                        </>
                    ) : (
                        <p className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
                            {t("guides.noDataHint")}
                        </p>
                    )}
                </GuideSection>

                <AdBanner />

                <GuideSection title={t("guides.popularPlaystyles")}>
                    <div className="grid gap-2 sm:grid-cols-2">
                        {guideData.playstyles.map((style) => {
                            const theme = COLOR_THEMES[style.colorTheme];
                            const Icon = playstyleIconMap[style.icon];

                            return (
                                <div key={style.id} className={`rounded-xl p-4 ${theme.bg}`}>
                                    <h3 className={`mb-1 flex items-center gap-2 font-bold ${theme.text}`}>
                                        <Icon className="h-4 w-4" />
                                        {style.title[lang]}
                                    </h3>
                                    <p className="text-sm text-zinc-600 dark:text-zinc-400">{t(style.descKey)}</p>
                                </div>
                            );
                        })}
                    </div>
                </GuideSection>

                {guideData.tips && guideData.tips.length > 0 && (
                    <GuideSection title={t("guides.keyTips")}>
                        <ul className="grid gap-2 sm:grid-cols-2">
                            {guideData.tips.map((tip) => (
                                <li key={tip.titleKey} className="rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-800 dark:bg-zinc-900">
                                    <strong className="block text-zinc-900 dark:text-zinc-100">{t(tip.titleKey)}</strong>
                                    <span className="text-zinc-500 dark:text-zinc-400">{t(tip.descKey)}</span>
                                </li>
                            ))}
                        </ul>
                    </GuideSection>
                )}

                <AdInline />
            </main>
        </div>
    );
}
