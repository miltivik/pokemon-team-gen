"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { NewTeamIcon } from "@/components/icons/GameIcons";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { formatPercentage } from "@/lib/format-percent";
import { getPokemonSpriteUrl } from "@/lib/pokemon-sprites";
import type { CombinedPokemonData } from "@/lib/pikalytics";

export function GuideHero({
    title,
    subtitle,
    ctaHref,
    children,
}: {
    title: string;
    subtitle: string;
    ctaHref: string;
    children?: React.ReactNode;
}) {
    const { t } = useTranslation();

    return (
        <header className="flex w-full max-w-2xl flex-col items-center gap-4 pt-4 text-center">
            <h1 className="text-3xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-4xl">
                {title}
            </h1>
            <p className="text-base text-zinc-600 dark:text-zinc-400">{subtitle}</p>
            {children}
            <Button
                asChild
                size="lg"
                className="gap-2 rounded-full bg-blue-600 px-8 font-semibold text-white hover:bg-blue-700"
            >
                <Link href={ctaHref}>
                    <NewTeamIcon className="h-4 w-4" />
                    {t("guides.generateTeam")}
                </Link>
            </Button>
        </header>
    );
}

export function GuideSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="w-full max-w-2xl space-y-3">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{title}</h2>
            {children}
        </section>
    );
}

export function GuideSteps({ steps }: { steps: { title: string; text: string }[] }) {
    return (
        <ol className="grid gap-2 sm:grid-cols-3">
            {steps.map((step, index) => (
                <li
                    key={step.title}
                    className="flex gap-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 sm:flex-col sm:gap-2"
                >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                        {index + 1}
                    </span>
                    <span>
                        <span className="block font-semibold text-zinc-900 dark:text-zinc-100">{step.title}</span>
                        <span className="block text-sm text-zinc-500 dark:text-zinc-400">{step.text}</span>
                    </span>
                </li>
            ))}
        </ol>
    );
}

export function ThreatList({ mons, startRank = 1 }: { mons: CombinedPokemonData[]; startRank?: number }) {
    const { lang } = useTranslation();
    const labels =
        lang === "es"
            ? { ability: "Habilidad", item: "Objeto" }
            : { ability: "Ability", item: "Item" };
    const max = Math.max(1, ...mons.map((mon) => mon.usage));

    return (
        <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
            {mons.map((mon, index) => (
                <li key={mon.name}>
                    <details className="group">
                        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-3 py-2 [&::-webkit-details-marker]:hidden">
                            <span className="w-5 text-right text-sm tabular-nums text-zinc-400">
                                {startRank + index}
                            </span>
                            <span className="relative h-10 w-10 shrink-0">
                                <Image
                                    src={getPokemonSpriteUrl(mon.name, "sprite")}
                                    alt=""
                                    fill
                                    sizes="40px"
                                    className="object-contain"
                                />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-semibold text-zinc-900 dark:text-zinc-100">
                                    {mon.name}
                                </span>
                                <span className="mt-1 block h-1 rounded-full bg-zinc-100 dark:bg-zinc-800">
                                    <span
                                        className="block h-1 rounded-full bg-blue-500"
                                        style={{ width: `${(mon.usage / max) * 100}%` }}
                                    />
                                </span>
                            </span>
                            <span className="w-14 text-right text-sm font-medium tabular-nums text-zinc-600 dark:text-zinc-300">
                                {formatPercentage(mon.usage)}
                            </span>
                            <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="space-y-2 px-3 pb-3 pl-11 text-sm text-zinc-600 dark:text-zinc-400">
                            <p>
                                {labels.ability}:{" "}
                                <strong className="text-zinc-900 dark:text-zinc-100">{mon.topAbility || "N/A"}</strong>
                                {" · "}
                                {labels.item}:{" "}
                                <strong className="text-zinc-900 dark:text-zinc-100">{mon.topItem || "N/A"}</strong>
                            </p>
                            <p className="flex flex-wrap gap-1.5">
                                {mon.topMoves.slice(0, 4).map((move) => (
                                    <span key={move} className="rounded-md bg-zinc-100 px-2 py-0.5 dark:bg-zinc-800">
                                        {move}
                                    </span>
                                ))}
                            </p>
                        </div>
                    </details>
                </li>
            ))}
        </ul>
    );
}
