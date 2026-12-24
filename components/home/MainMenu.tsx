"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
    AllyIcon,
    GuideIcon,
    StatsIcon,
    TeamsIcon,
    ThreatIcon,
    type GameIcon,
} from "@/components/icons/GameIcons";
import { HomeHero } from "@/components/home/HomeHero";
import { useTranslation } from "@/lib/i18n";
import { getLocalizedPath } from "@/lib/i18n-shared";
import { getPokemonSpriteUrl } from "@/lib/pokemon-sprites";
import { useTeam } from "@/lib/team-context";

const FORMATS = [
    { id: "gen9ou", label: "Gen 9 OU" },
    { id: "gen9vgc2026regi", label: "VGC 2026" },
    { id: "gen9uu", label: "Gen 9 UU" },
    { id: "gen9monotype", label: "Monotype" },
];

const TILES: { href: string; key: string; Icon: GameIcon }[] = [
    { href: "/saved-teams", key: "nav.savedTeams", Icon: TeamsIcon },
    { href: "/tier-list", key: "guides.tierList", Icon: StatsIcon },
    { href: "/guides/gen9-ou", key: "menu.guideOu", Icon: GuideIcon },
    { href: "/guides/vgc", key: "menu.guideVgc", Icon: GuideIcon },
    { href: "/pokemon", key: "menu.pokemon", Icon: ThreatIcon },
    { href: "/teams", key: "menu.archetypes", Icon: AllyIcon },
];

const surface =
    "border border-zinc-200 bg-white transition-colors hover:border-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-100 dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-black";

export function MainMenu() {
    const { t, lang } = useTranslation();
    const { team } = useTeam();
    const localized = (path: string) => getLocalizedPath(path, lang) ?? path;

    return (
        <section className="mx-auto w-full max-w-2xl text-left sm:pt-4">
            <HomeHero />

            <nav aria-label={t("menu.title")} className="mt-4 grid grid-cols-2 gap-3">
                {team.length > 0 && (
                    <Link href={localized("/equipo")} className={`col-span-2 flex items-center gap-3 rounded-2xl p-4 ${surface}`}>
                        <span className="min-w-0 flex-1">
                            <span className="block text-base font-bold text-zinc-900 dark:text-zinc-50">
                                {t("menu.continue")}
                            </span>
                            <span className="mt-2 flex">
                                {team.slice(0, 6).map((member) => (
                                    <Image
                                        key={member.name}
                                        src={getPokemonSpriteUrl(member.name, "sprite")}
                                        alt={member.name}
                                        width={48}
                                        height={48}
                                        className="h-12 w-12 object-contain"
                                    />
                                ))}
                            </span>
                        </span>
                        <ChevronRight className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden="true" />
                    </Link>
                )}

                {TILES.map(({ href, key, Icon }) => (
                    <Link
                        key={href}
                        href={href}
                        prefetch={false}
                        className={`flex min-h-24 flex-col justify-between gap-3 rounded-2xl p-4 ${surface}`}
                    >
                        <Icon className="h-7 w-7 text-zinc-900 dark:text-zinc-50" />
                        <span className="text-[15px] font-bold leading-tight text-zinc-900 dark:text-zinc-50">
                            {t(key)}
                        </span>
                    </Link>
                ))}
            </nav>

            <h2 className="mt-6 text-sm font-bold text-zinc-900 dark:text-zinc-50">{t("menu.formats")}</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
                {FORMATS.map((format) => (
                    <li key={format.id}>
                        <Link
                            href={`${localized("/configurar")}?format=${format.id}`}
                            prefetch={false}
                            className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-zinc-800 dark:text-zinc-200 ${surface}`}
                        >
                            {format.label}
                        </Link>
                    </li>
                ))}
            </ul>
            <p className="mt-5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {t("app.subtitleNew")}
            </p>
        </section>
    );
}
