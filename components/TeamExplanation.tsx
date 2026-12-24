"use client";

import { ChevronDown } from "lucide-react";
import { HazardIcon, RemovalIcon, SpeedIcon, WinIcon, type GameIcon } from "@/components/icons/GameIcons";
import { useTranslation } from "@/lib/i18n";
import type { GeneratedTeamMember, TeamGuideData } from "@/lib/team-guide";

interface TeamExplanationProps {
    team: GeneratedTeamMember[];
    format: string;
    guide: TeamGuideData | null;
}

function Disclosure({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <details className="group rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 text-base font-bold text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 dark:text-zinc-50 [&::-webkit-details-marker]:hidden">
                {title}
                <ChevronDown className="h-5 w-5 shrink-0 text-zinc-500 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="border-t border-zinc-200 dark:border-zinc-800">{children}</div>
        </details>
    );
}

export function TeamExplanation({ team, format, guide }: TeamExplanationProps) {
    const { t } = useTranslation();

    if (!guide) {
        return null;
    }

    const none = t("analysis.noneDetected");
    const overview: Array<{ title: string; icon: GameIcon; values: string[]; empty: string }> = [
        { title: t("analysis.speedControl"), icon: SpeedIcon, values: guide.overview.speedControl, empty: none },
        { title: t("analysis.winConditions"), icon: WinIcon, values: guide.overview.winConditions, empty: none },
        { title: t("analysis.hazards"), icon: HazardIcon, values: guide.overview.hazards, empty: none },
        {
            title: t("analysis.removal"),
            icon: RemovalIcon,
            values: guide.overview.removal,
            empty: format.includes("vgc") ? t("analysis.notRelevant") : none,
        },
    ];

    return (
        <div className="space-y-3">
            {guide.generalTips.length > 0 && (
                <Disclosure title={t("analysis.quickTips")}>
                    <ul className="list-disc space-y-2 py-4 pl-9 pr-4 text-[15px] leading-relaxed text-zinc-700 marker:text-zinc-400 dark:text-zinc-300">
                        {guide.generalTips.slice(0, 3).map((tip) => (
                            <li key={tip}>{tip}</li>
                        ))}
                    </ul>
                </Disclosure>
            )}

            <Disclosure title={t("analysis.keyPoints")}>
                <dl className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {overview.map(({ title, icon: Icon, values, empty }) => (
                        <div key={title} className="flex gap-3 p-4">
                            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-zinc-900 dark:text-zinc-50" />
                            <div className="min-w-0">
                                <dt className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{title}</dt>
                                <dd className="mt-1 space-y-2 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                                    {values.length > 0 ? values.map((value) => <p key={value}>{value}</p>) : empty}
                                </dd>
                            </div>
                        </div>
                    ))}
                </dl>
            </Disclosure>

            <Disclosure title={t("analysis.teamRoles")}>
                <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {team.map((pokemon) => {
                        const memberGuide = guide.members.find((member) => member.name === pokemon.name);
                        if (!memberGuide) {
                            return null;
                        }

                        return (
                            <li key={pokemon.name} className="p-4">
                                <p className="text-base font-bold text-zinc-900 dark:text-zinc-50">{pokemon.name}</p>
                                <p className="text-[13px] font-semibold text-zinc-600 dark:text-zinc-400">{memberGuide.primaryFunction}</p>
                                <p className="mt-1 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">{memberGuide.summary}</p>
                            </li>
                        );
                    })}
                </ul>
            </Disclosure>
        </div>
    );
}
