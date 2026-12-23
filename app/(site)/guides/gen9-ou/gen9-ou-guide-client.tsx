"use client";

import { AdBanner, AdHero, AdInline } from "@/components/monetization/Ads";
import { GuideHero, GuideSection, GuideSteps } from "@/components/guides/GuideParts";
import { MetaOverview } from "@/components/guides/MetaOverview";
import { useTranslation } from "@/lib/i18n";
import type { MetaOverviewPayload } from "@/lib/meta-analysis";

const COPY = {
    en: {
        subtitle: "The current meta and how to build around it.",
        build: "Build your team in 3 steps",
        steps: [
            { title: "Win condition", text: "Pick your sweeper or breaker." },
            { title: "Cover threats", text: "Check speed, walls and hazards." },
            { title: "Test", text: "Play it and adjust moves." },
        ],
    },
    es: {
        subtitle: "El meta actual y cómo armar tu equipo.",
        build: "Arma tu equipo en 3 pasos",
        steps: [
            { title: "Cómo vas a ganar", text: "Elige tu sweeper o rompedor." },
            { title: "Cubre amenazas", text: "Revisa velocidad, defensas y hazards." },
            { title: "Prueba", text: "Juégalo y ajusta movimientos." },
        ],
    },
};

export default function Gen9OUGuideClient({
    initialData,
}: {
    initialData: MetaOverviewPayload | null;
}) {
    const { t, lang } = useTranslation();
    const copy = COPY[lang];

    return (
        <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
            <main className="container mx-auto flex flex-col items-center gap-10 px-4 py-8">
                <GuideHero title="Gen 9 OU" subtitle={copy.subtitle} ctaHref="/configurar?format=gen9ou" />
                <AdHero />

                <GuideSection title={copy.build}>
                    <GuideSteps steps={copy.steps} />
                </GuideSection>

                <AdBanner />

                <GuideSection title={t("guides.metaInsights")}>
                    <MetaOverview format="gen9ou" initialData={initialData} />
                </GuideSection>

                <p className="text-center text-xs text-zinc-500">
                    Updated August 22, 2026 · <a href="https://www.smogon.com/stats/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Smogon usage data</a> · <a href="https://pikalytics.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Pikalytics team data</a>
                </p>

                <AdInline />
            </main>
        </div>
    );
}
