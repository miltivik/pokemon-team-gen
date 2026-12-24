"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { getLocalizedPath } from "@/lib/i18n-shared";
import { getPokemonSpriteUrl } from "@/lib/pokemon-sprites";

const PICKS = ["Dragapult", "Garchomp", "Gholdengo", "Kingambit", "Greninja", "Gengar"];
const EMPTY_SLOTS = 5;

const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900";

export function HomeHero() {
    const { t, lang } = useTranslation();
    const [pick, setPick] = useState(PICKS[0]);
    const configure = getLocalizedPath("/configurar", lang) ?? "/configurar";

    return (
        <div>
            <h1 className="text-[13px] font-semibold leading-snug text-zinc-600 dark:text-zinc-400">
                {t("app.titleNew")}
            </h1>
            <p className="mt-2 text-[2rem] font-black leading-[1.08] tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
                <span className="block">{t("hero.hook1")}</span>
                <span className="block text-zinc-500">{t("hero.hook2")}</span>
            </p>

            <div className="mt-4 rounded-3xl bg-zinc-900 p-4 text-white dark:border dark:border-zinc-800 sm:p-5">
                <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
                    <span className="flex aspect-square items-center justify-center rounded-xl bg-white">
                        <Image
                            key={pick}
                            src={getPokemonSpriteUrl(pick)}
                            alt=""
                            width={56}
                            height={56}
                            unoptimized
                            className="h-full w-full object-contain motion-safe:animate-in motion-safe:zoom-in-50"
                        />
                    </span>
                    {Array.from({ length: EMPTY_SLOTS }, (_, index) => (
                        <span
                            key={index}
                            className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-zinc-600 text-lg font-black text-zinc-500"
                        >
                            ?
                        </span>
                    ))}
                </div>

                <fieldset className="mt-4">
                    <legend className="text-sm font-bold">{t("hero.pick")}</legend>
                    <div className="mt-2 grid grid-cols-6 gap-1.5">
                        {PICKS.map((name) => (
                            <button
                                key={name}
                                type="button"
                                aria-label={name}
                                aria-pressed={pick === name}
                                onClick={() => setPick(name)}
                                className={`flex aspect-square min-h-11 items-center justify-center rounded-full transition-colors ${focusRing} ${
                                    pick === name ? "bg-zinc-700 ring-2 ring-white" : "hover:bg-zinc-800"
                                }`}
                            >
                                <Image
                                    src={getPokemonSpriteUrl(name)}
                                    alt=""
                                    width={48}
                                    height={48}
                                    unoptimized
                                    className="h-full w-full object-contain"
                                />
                            </button>
                        ))}
                    </div>
                </fieldset>

                <Link
                    href={`${configure}?format=gen9ou&fixedPokemon=${encodeURIComponent(pick)}`}
                    className={`mt-4 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-white px-4 text-center text-base font-black text-zinc-900 transition-colors hover:bg-zinc-200 ${focusRing}`}
                >
                    {t("hero.cta").replace("{name}", pick)}
                    <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                </Link>
                <p className="mt-3 text-center text-[13px] text-zinc-400">{t("hero.proof")}</p>
            </div>

            <Link
                href={configure}
                className="mt-1 flex min-h-11 items-center justify-center rounded-lg text-sm font-semibold text-zinc-700 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:text-zinc-300 dark:focus-visible:ring-zinc-100"
            >
                {t("hero.other")}
            </Link>
        </div>
    );
}
