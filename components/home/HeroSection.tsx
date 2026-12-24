"use client";

import Link from "next/link";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { HomeInfo } from "./HomeInfo";
import { useTranslation } from "@/lib/i18n";
import { getPokemonSpriteUrl } from "@/lib/pokemon-sprites";
import { getPokemonSlug } from "@/lib/pokemon-slug";

interface TrendingTeam {
    href: string;
    template: string;
    titleKey: string;
    badge: string;
    label: string;
    pokemon: string[];
}

function getTrendingTeams(): TrendingTeam[] {
    return [
        {
            href: "/configurar?template=bulkyoffense&format=gen9ou",
            template: "bulkyoffense",
            titleKey: "bulkyOffense",
            badge: "Gen 9 OU",
            label: "BO",
            pokemon: ["Great Tusk", "Kingambit", "Gholdengo", "Rillaboom", "Dragapult", "Gliscor"],
        },
        {
            href: "/configurar?template=offense&format=gen9ou",
            template: "offense",
            titleKey: "hyperOffense",
            badge: "Gen 9 OU",
            label: "HO",
            pokemon: ["Glimmora", "Roaring Moon", "Iron Valiant", "Iron Boulder", "Gouging Fire", "Kingambit"],
        },
        {
            href: "/configurar?template=rain&format=gen9ou",
            template: "rain",
            titleKey: "rainTeam",
            badge: "Gen 9 OU",
            label: "RN",
            pokemon: ["Pelipper", "Barraskewda", "Archaludon", "Swampert", "Tornadus-Therian", "Raging Bolt"],
        },
        {
            href: "/configurar?template=weatheroffense&format=gen9vgc2026regi",
            template: "weatheroffense",
            titleKey: "vgcWeather",
            badge: "VGC 2026 Reg I",
            label: "VGC",
            pokemon: ["Torkoal", "Flutter Mane", "Incineroar", "Chi-Yu", "Venusaur", "Groudon"],
        },
    ];
}

const TRENDING_TEAM_TITLES: Record<string, { en: string; es: string }> = {
    bulkyOffense: { en: "Bulky Offense", es: "Ofensiva Masiva" },
    hyperOffense: { en: "Hyper Offense", es: "Hiper Ofensiva" },
    rainTeam: { en: "Rain Team", es: "Equipo de Lluvia" },
    vgcWeather: { en: "VGC Weather", es: "Clima VGC" },
};

function HomePokemonSprite({
    name,
    className,
    size,
    sizes,
}: {
    name: string;
    className: string;
    size: number;
    sizes: string;
}) {
    return (
        <Image
            src={getPokemonSpriteUrl(name, "sprite")}
            alt={name}
            width={size}
            height={size}
            sizes={sizes}
            className={className}
        />
    );
}

export function InfoSection() {
    const { t } = useTranslation();
    return <HomeInfo t={t} />;
}

export function TrendingTeamsSection() {
    const { t, lang } = useTranslation();
    const trendingTeams = getTrendingTeams();

    return (
        <section className="w-full max-w-5xl text-left" aria-labelledby="trending-title">
            <h2 id="trending-title" className="mx-auto max-w-2xl text-xl font-black text-zinc-900 dark:text-zinc-50">
                {t("home.trending")}
            </h2>
            <p className="mx-auto mt-1 max-w-2xl text-[15px] text-zinc-600 dark:text-zinc-400">
                {t("home.trendingSubtitle")}
            </p>

            <div className="mx-auto mt-3 grid max-w-2xl gap-3 sm:grid-cols-2" role="list">
                {trendingTeams.map((team) => {
                    const title = TRENDING_TEAM_TITLES[team.titleKey]?.[lang] || team.titleKey;
                    return (
                        <div
                            key={team.href}
                            className="relative flex h-full flex-col rounded-2xl border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-100"
                            role="listitem"
                        >
                            <Link
                                href={`/teams/${team.template}`}
                                prefetch={false}
                                className="absolute inset-0 rounded-2xl"
                                aria-label={`${title} archetype guide`}
                            />

                            <div className="mb-2 flex items-start justify-between gap-4">
                                <div>
                                    <h3 className="font-bold text-zinc-900 dark:text-white">
                                        {title}
                                    </h3>
                                    <span className="mt-1 inline-block rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                                        {team.badge}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-auto flex pt-3">
                                {team.pokemon.map((pokemon, index) => (
                                    <Link
                                        key={pokemon}
                                        href={`/pokemon/${getPokemonSlug(pokemon)}`}
                                        prefetch={false}
                                        title={pokemon}
                                        aria-label={`${pokemon} profile`}
                                        className="relative z-10 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-zinc-100 drop-shadow-sm transition-transform hover:scale-110 first:ml-0 dark:border-zinc-900 dark:bg-zinc-800"
                                        style={{ marginLeft: index === 0 ? 0 : -14, zIndex: 10 - index }}
                                    >
                                        <HomePokemonSprite
                                            name={pokemon}
                                            size={48}
                                            sizes="48px"
                                            className="h-full w-full scale-110 object-contain"
                                        />
                                    </Link>
                                ))}
                            </div>

                            <Link
                                href={team.href}
                                prefetch={false}
                                className="relative z-10 mt-2 inline-flex min-h-11 items-center self-start text-sm font-bold text-zinc-900 underline underline-offset-4 dark:text-zinc-50"
                            >
                                {lang === "es" ? "Generar este equipo →" : "Build this team →"}
                            </Link>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

export function ExploreSection() {
    const { t } = useTranslation();
    const exploreLinks = [
        {
            href: "/pokemon-showdown-team-builder",
            titleKey: "home.explore.showdownBuilder",
            descriptionKey: "home.explore.showdownBuilderDesc",
            fallbackTitle: "Showdown Team Builder",
            fallbackDescription: "Build and export competitive teams for Pokemon Showdown.",
        },
        {
            href: "/pokemon",
            titleKey: "home.explore.pokemon",
            descriptionKey: "home.explore.pokemonDesc",
            fallbackTitle: "Pokemon Profiles",
            fallbackDescription: "Browse competitive Pokemon with stats, abilities and movesets.",
        },
        {
            href: "/teams",
            titleKey: "home.explore.teams",
            descriptionKey: "home.explore.teamsDesc",
            fallbackTitle: "Team Archetypes",
            fallbackDescription: "Explore Rain, Hyper Offense, Stall, Trick Room and more strategies.",
        },
        {
            href: "/guides/gen9-ou",
            titleKey: "home.explore.guides",
            descriptionKey: "home.explore.guidesDesc",
            fallbackTitle: "Guides",
            fallbackDescription: "Learn the metagame with Gen 9 OU and VGC guides.",
        },
        {
            href: "/tier-list",
            titleKey: "home.explore.tier",
            descriptionKey: "home.explore.tierDesc",
            fallbackTitle: "Tier List",
            fallbackDescription: "Check viability rankings and usage stats for every format.",
        },
        {
            href: "/about",
            titleKey: "home.explore.about",
            descriptionKey: "home.explore.aboutDesc",
            fallbackTitle: "About",
            fallbackDescription: "Learn more about Pokemon Team Generator and how it works.",
        },
    ];

    return (
        <section className="mx-auto w-full max-w-2xl text-left" aria-labelledby="explore-title">
            <h2 id="explore-title" className="mb-3 text-xl font-black text-zinc-900 dark:text-zinc-50">
                {t("home.explore.title")}
            </h2>

            <ul className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
                {exploreLinks.map((item) => {
                    const title = t(item.titleKey) === item.titleKey ? item.fallbackTitle : t(item.titleKey);
                    const description = t(item.descriptionKey) === item.descriptionKey ? item.fallbackDescription : t(item.descriptionKey);
                    return (
                        <li key={item.href}>
                            <Link href={item.href} prefetch={false} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800">
                                <span>
                                    <span className="block text-[15px] font-bold text-zinc-900 dark:text-zinc-50">{title}</span>
                                    <span className="block text-sm text-zinc-600 dark:text-zinc-400">{description}</span>
                                </span>
                                <ChevronRight className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden="true" />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
