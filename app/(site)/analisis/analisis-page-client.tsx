"use client";

import Link from "next/link";
import { ArrowLeft, FileOutput, RefreshCw } from "lucide-react";
import { TeamAnalysis } from "@/components/TeamAnalysis";
import { AdBanner, AdHero } from "@/components/monetization/Ads";
import { AnalysisPageSkeleton } from "@/components/page-skeletons";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { getLocalizedPath } from "@/lib/i18n-shared";
import { useTeam } from "@/lib/team-context";

interface AnalisisPageClientProps {
    expectsTeam: boolean;
}

function AnalisisEmptyState() {
    const { t, lang } = useTranslation();

    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-50 font-sans dark:bg-black">
            <div className="space-y-4 text-center">
                <h1 className="text-2xl font-bold dark:text-white">{t("app.noTeam")}</h1>
                <p className="text-zinc-500 dark:text-zinc-400">{t("app.generateFirst")}</p>
            </div>
            <Link href={getLocalizedPath("/configurar", lang) ?? "/configurar"}>
                <Button className="h-11">{t("nav.configurar")}</Button>
            </Link>
        </div>
    );
}

export function AnalisisPageClient({ expectsTeam }: AnalisisPageClientProps) {
    const { team, teamGuide, teamGuideI18n, format, isHydrated } = useTeam();
    const { t, lang } = useTranslation();

    const resolvedTeamGuide = teamGuideI18n?.[lang] || teamGuide;

    if (!isHydrated) {
        return expectsTeam ? <AnalysisPageSkeleton /> : <AnalisisEmptyState />;
    }

    if (team.length === 0) {
        return <AnalisisEmptyState />;
    }

    const teamPath = getLocalizedPath("/equipo", lang) ?? "/equipo";
    const configurePath = getLocalizedPath("/configurar", lang) ?? "/configurar";

    return (
        <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black">
            <main className="container mx-auto flex flex-col items-center gap-4 px-4 py-4">
                <section className="flex w-full justify-center">
                    <AdHero />
                </section>

                <div className="flex w-full max-w-3xl justify-start">
                    <Button asChild variant="ghost" className="-ml-3 h-11 gap-2 font-semibold">
                        <Link href={teamPath}>
                            <ArrowLeft className="h-4 w-4" />
                            {t("analysis.backToTeam")}
                        </Link>
                    </Button>
                </div>

                <TeamAnalysis team={team} guide={resolvedTeamGuide} format={format} />

                <div className="grid w-full max-w-3xl grid-cols-2 gap-2 pt-2">
                    <Button asChild className="col-span-2 h-12 gap-2 rounded-xl text-base font-bold">
                        <Link href="/exportar">
                            <FileOutput className="h-4 w-4" />
                            {t("app.exportShowdown")}
                        </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 gap-2 rounded-xl">
                        <Link href={teamPath}>
                            <ArrowLeft className="h-4 w-4" />
                            {t("app.yourTeam")}
                        </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 gap-2 rounded-xl">
                        <Link href={configurePath}>
                            <RefreshCw className="h-4 w-4" />
                            {t("app.generateAnother")}
                        </Link>
                    </Button>
                </div>

                <section className="flex w-full justify-center py-4">
                    <AdBanner />
                </section>
            </main>
        </div>
    );
}
