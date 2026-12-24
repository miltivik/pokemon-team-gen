"use client";

import Link from "next/link";
import { BookOpen, Flame, MoonStar, Trophy, Wind } from "lucide-react";
import { NewTeamIcon } from "@/components/icons/GameIcons";
import { AdBanner, AdHero, AdInline } from "@/components/monetization/Ads";
import { MetaOverview } from "@/components/guides/MetaOverview";
import { Button } from "@/components/ui/button";
import { GuideHero, GuideSection } from "@/components/guides/GuideParts";
import { useTranslation } from "@/lib/i18n";
import { COLOR_THEMES, FORMAT_GUIDES } from "@/config/format-guides";
import { CURRENT_VGC_FORMAT } from "@/config/formats";
import type { MetaOverviewPayload } from "@/lib/meta-analysis";

const playstyleIcons = {
    flame: Flame,
    moon: MoonStar,
    wind: Wind,
};

export default function VGCGuideClient({
    initialData,
}: {
    initialData: MetaOverviewPayload | null;
}) {
    const { t, lang } = useTranslation();

    const guideData = FORMAT_GUIDES.vgc;

    return (
        <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
            <main className="container mx-auto flex flex-col items-center gap-10 px-4 py-8">
                <GuideHero
                    title="VGC 2026 Reg I Team Building Guide for Pokemon Showdown"
                    subtitle={lang === "es" ? "Reglas, meta y estilos de dobles." : "Doubles rules, meta and playstyles."}
                    ctaHref={`/configurar?format=${CURRENT_VGC_FORMAT}`}
                >
                    <ul className="flex flex-wrap justify-center gap-2 text-sm font-medium">
                        {(lang === "es"
                            ? ["Máx. 2 restringidos", "Objetos únicos", "Sin míticos"]
                            : ["Up to 2 restricted", "Unique items", "No mythicals"]
                        ).map((rule) => (
                            <li key={rule} className="rounded-full border border-blue-300 bg-blue-50 px-3 py-1 text-blue-900 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-200">
                                {rule}
                            </li>
                        ))}
                    </ul>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {lang === "es"
                            ? "Reg I ya no es la regulación actual: las estadísticas son de junio de 2026. El VGC oficial hoy se juega en Pokémon Champions, que esta app todavía no cubre."
                            : "Reg I is no longer the current regulation: statistics are from June 2026. Official VGC is now played in Pokemon Champions, which this app does not cover yet."}
                    </p>
                </GuideHero>
                <AdHero />

                <GuideSection title={t("guides.metaInsights")}>
                    <MetaOverview format={CURRENT_VGC_FORMAT} initialData={initialData} />
                </GuideSection>

                <AdBanner />

                <GuideSection title={t("guides.popularPlaystyles")}>
                    <div className="grid gap-2 sm:grid-cols-3">
                        {guideData.playstyles.map((style) => {
                            const theme = COLOR_THEMES[style.colorTheme];
                            const Icon = playstyleIcons[style.icon as keyof typeof playstyleIcons];

                            return (
                                <Link
                                    key={style.id}
                                    href={`/configurar?template=${style.templateId}&format=${CURRENT_VGC_FORMAT}`}
                                    className={`flex flex-col gap-2 rounded-xl p-4 transition-opacity hover:opacity-80 ${theme.bg}`}
                                >
                                    <h3 className={`flex items-center gap-2 font-bold ${theme.text}`}>
                                        <Icon className="h-4 w-4" />
                                        {style.title[lang]}
                                    </h3>
                                    <span className="text-sm text-zinc-600 dark:text-zinc-400">{t(style.descKey)}</span>
                                    <span className={`mt-auto text-sm font-semibold ${theme.text}`}>{t("guides.tryIt")} →</span>
                                </Link>
                            );
                        })}
                    </div>
                </GuideSection>

                {guideData.tips && guideData.tips.length > 0 && (
                    <GuideSection title={t("guides.vgcKeyTips")}>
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

                <p className="text-center text-xs text-zinc-500">
                    Updated August 13, 2026 · <a href="https://www.smogon.com/stats/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Smogon usage data</a> · <a href="https://pikalytics.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Pikalytics team data</a>
                </p>

                <AdInline />

                <div className="flex flex-wrap justify-center gap-4">
                    <Link href="/guides/gen9-ou">
                        <Button variant="outline" className="gap-2">
                            <BookOpen className="h-4 w-4" />
                            {t("guides.ouGuide")}
                        </Button>
                    </Link>
                    <Link href="/tier-list">
                        <Button variant="outline" className="gap-2">
                            <Trophy className="h-4 w-4" />
                            {t("guides.fullTierList")}
                        </Button>
                    </Link>
                    <Button
                        asChild
                        variant="outline"
                        className="h-auto min-h-11 w-full min-w-0 whitespace-normal break-words text-center leading-snug sm:w-auto"
                    >
                        <Link href="/pokemon-showdown-team-builder">
                            <NewTeamIcon className="h-4 w-4" />
                            {t("seo.vgcShowdownBuilderLink")}
                        </Link>
                    </Button>
                </div>

            </main>
        </div>
    );
}
