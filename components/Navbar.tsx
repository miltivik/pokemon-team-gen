"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Info, Languages, RefreshCw } from "lucide-react";
import { AllyIcon, DecideIcon, GuideIcon, HomeIcon, MenuIcon, NewTeamIcon, StatsIcon, TeamsIcon, ThreatIcon } from "./icons/GameIcons";
import { useTranslation } from "@/lib/i18n";
import { useTeam } from "@/lib/team-context";
import { getLocalizedPath } from "@/lib/i18n-shared";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function Navbar() {
    const { t, lang } = useTranslation();
    const pathname = usePathname();
    const { team } = useTeam();
    const hasTeam = team.length > 0;
    const isHome = pathname === "/" || pathname === "/es";
    const router = useRouter();
    const [guidesOpen, setGuidesOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    const guidesRef = useRef<HTMLDivElement>(null);

    // With the on-screen keyboard open, a bottom dock ends up in the middle of the screen.
    // Hide it while a text field has focus so it only ever shows at the bottom.
    useEffect(() => {
        const opensKeyboard = (element: EventTarget | null) => {
            if (element instanceof HTMLTextAreaElement) return !element.readOnly;
            if (element instanceof HTMLInputElement) {
                const noKeyboard = ["button", "checkbox", "color", "file", "radio", "range", "reset", "submit"];
                return !element.readOnly && !noKeyboard.includes(element.type);
            }
            return element instanceof HTMLElement && element.isContentEditable;
        };
        const handleFocusIn = (event: FocusEvent) => setIsTyping(opensKeyboard(event.target));
        const handleFocusOut = () => setIsTyping(false);

        document.addEventListener("focusin", handleFocusIn);
        document.addEventListener("focusout", handleFocusOut);
        return () => {
            document.removeEventListener("focusin", handleFocusIn);
            document.removeEventListener("focusout", handleFocusOut);
        };
    }, []);

    useEffect(() => {
        const handleScroll = () => {
            const nextIsScrolled = window.scrollY > 20;
            setIsScrolled((current) => current === nextIsScrolled ? current : nextIsScrolled);
        };

        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setGuidesOpen(false);
                setMobileMenuOpen(false);
            }
        }

        function handleClickOutside(event: MouseEvent) {
            if (!guidesRef.current?.contains(event.target as Node)) {
                setGuidesOpen(false);
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
    const languageToggleLabel = lang === "en" ? "Switch to Spanish" : "Cambiar a inglés";
    const homePath = lang === "es" ? "/es" : "/";
    const configurarPath = lang === "es" ? "/es/configurar" : "/configurar";
    const languageTarget = getLocalizedPath(pathname, lang === "en" ? "es" : "en");

    const mobileItemClass = (active: boolean) =>
        `flex min-h-12 w-[4.5rem] flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            active ? "bg-white text-zinc-900" : "text-zinc-300 hover:text-white"
        }`;

    function navigateToLanguage() {
        if (!languageTarget) return;

        const search = typeof window !== "undefined" ? window.location.search : "";
        const hash = typeof window !== "undefined" ? window.location.hash : "";
        router.push(`${languageTarget}${search}${hash}`);
    }

    return (
        <>
            <nav
                aria-label="Main navigation"
                className={`sticky top-0 z-50 w-full transition-colors transition-shadow duration-300 ${
                    isScrolled
                        ? "border-zinc-200 bg-white/95 shadow-lg backdrop-blur-lg dark:border-zinc-800 dark:bg-black/95"
                        : "bg-transparent"
                }`}
            >
                <div className="container mx-auto px-4">
                    <div className="flex h-14 items-center gap-1">
                        <Link href={homePath} className="mr-1 flex items-center gap-2 px-2">
                            <Image
                                src="/icons/logo-dark-nobg.png"
                                alt="Logo"
                                width={32}
                                height={32}
                                sizes="32px"
                                className="h-8 w-8 flex-shrink-0 dark:hidden"
                            />
                            <Image
                                src="/icons/logo-white-nobg.png"
                                alt="Logo"
                                width={32}
                                height={32}
                                sizes="32px"
                                className="hidden h-8 w-8 flex-shrink-0 dark:block"
                            />
                            <span className="hidden max-w-[150px] overflow-hidden text-ellipsis whitespace-nowrap font-bold text-zinc-900 dark:text-zinc-100 lg:inline">
                                {t("app.title")}
                            </span>
                        </Link>

                        <div className="hidden items-center gap-1 md:flex">
                            <Link
                                href={homePath}
                                className={`relative rounded-lg px-4 py-2 text-sm font-semibold transition-colors transition-shadow duration-200 ${
                                    isHome
                                        ? "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"
                                        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                                }`}
                            >
                                <span className="flex items-center gap-2">
                                    <HomeIcon className="h-4 w-4" />
                                    {t("nav.home")}
                                </span>
                                {(isHome) && (
                                    <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                                )}
                            </Link>

                            <Link
                                href={hasTeam ? (getLocalizedPath("/analisis", lang) ?? "/analisis") : configurarPath}
                                title={hasTeam ? undefined : t("nav.analysisNeedsTeam")}
                                className={`relative rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                                    pathname.endsWith("/analisis")
                                        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
                                        : hasTeam
                                            ? "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                                            : "text-zinc-400 hover:bg-zinc-100 dark:text-zinc-600 dark:hover:bg-zinc-800"
                                }`}
                            >
                                <span className="flex items-center gap-2">
                                    <StatsIcon className="h-4 w-4" />
                                    {t("nav.analysis")}
                                </span>
                                {(pathname.endsWith("/analisis")) && (
                                    <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                                )}
                            </Link>

                            <div className="relative" ref={guidesRef}>
                                <button
                                    onClick={() => setGuidesOpen((open) => !open)}
                                    aria-expanded={guidesOpen}
                                    aria-haspopup="true"
                                    aria-label={lang === "es" ? "Menú de guías" : "Guides menu"}
                                    className={`relative flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                                        isActive("/guides") || isActive("/tier-list")
                                            ? "bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-400"
                                            : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                                    }`}
                                >
                                    <span className="flex items-center gap-2">
                                        <GuideIcon className="h-4 w-4" />
                                        {t("nav.guides")}
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="12"
                                            height="12"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className={`transition-transform ${guidesOpen ? "rotate-180" : ""}`}
                                        >
                                            <polyline points="6 9 12 15 18 9" />
                                        </svg>
                                    </span>
                                    {(isActive("/guides") || isActive("/tier-list")) && (
                                        <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-orange-600 dark:bg-orange-400" />
                                    )}
                                </button>

                                {guidesOpen && (
                                    <div
                                        className="absolute left-0 top-full z-50 mt-1 w-52 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
                                        role="menu"
                                        aria-label={lang === "es" ? "Submenú de guías" : "Guides submenu"}
                                    >
                                        <Link
                                            href="/guides/gen9-ou"
                                            className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                            onClick={() => setGuidesOpen(false)}
                                            role="menuitem"
                                        >
                                            <GuideIcon className="h-4 w-4" />
                                            {t("guides.ouTitle")}
                                        </Link>
                                        <Link
                                            href="/guides/vgc"
                                            className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                            onClick={() => setGuidesOpen(false)}
                                            role="menuitem"
                                        >
                                            <GuideIcon className="h-4 w-4" />
                                            {t("guides.vgcTitle")}
                                        </Link>
                                        <Link
                                            href="/tier-list"
                                            className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                            onClick={() => setGuidesOpen(false)}
                                            role="menuitem"
                                        >
                                            <StatsIcon className="h-4 w-4" />
                                            {t("guides.tierList")}
                                        </Link>
                                        <hr className="my-1 border-zinc-200 dark:border-zinc-700" />
                                        <Link
                                            href="/changelog"
                                            className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                            onClick={() => setGuidesOpen(false)}
                                            role="menuitem"
                                        >
                                            <RefreshCw className="h-4 w-4" />
                                            {t("nav.changelog")}
                                        </Link>
                                        <Link
                                            href="/about"
                                            className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                            onClick={() => setGuidesOpen(false)}
                                            role="menuitem"
                                        >
                                            <Info className="h-4 w-4" />
                                            {t("nav.about")}
                                        </Link>
                                    </div>
                                )}
                            </div>

                            <Link
                                href="/saved-teams"
                                className={`relative flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                                    isActive("/saved-teams")
                                        ? "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/50 dark:text-cyan-400"
                                        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                                }`}
                            >
                                <TeamsIcon className="h-4 w-4" />
                                <span className="hidden md:inline">{t("nav.savedTeams")}</span>
                                <span className="md:hidden">{t("nav.teams")}</span>
                                {isActive("/saved-teams") && (
                                    <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-cyan-600 dark:bg-cyan-400" />
                                )}
                            </Link>
                        </div>

                        <div className="flex-1" />

                        <Link
                            href={configurarPath}
                            className="hidden items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:bg-blue-700 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 sm:flex"
                        >
                            <NewTeamIcon className="h-4 w-4" />
                            {t("nav.generate")}
                        </Link>

                        <ThemeSwitcher />

                        {languageTarget && (
                            <button
                                onClick={navigateToLanguage}
                                className="flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-sm font-semibold text-zinc-700 shadow-sm transition-colors hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                                aria-label={languageToggleLabel}
                            >
                                <Languages className="h-4 w-4" aria-hidden="true" />
                                <span className="text-xs uppercase tracking-wider">{lang === "en" ? "EN" : "ES"}</span>
                            </button>
                        )}
                    </div>
                </div>
            </nav>

            {mobileMenuOpen && (
                <div
                    aria-hidden="true"
                    className="fixed inset-0 z-30 bg-black/40 md:hidden"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            <div
                className={`fixed bottom-6 left-1/2 z-40 -translate-x-1/2 md:hidden ${isTyping ? "hidden" : ""}`}
                aria-label={lang === "es" ? "Navegación móvil" : "Mobile navigation"}
            >
                {mobileMenuOpen && (
                    <div
                        id="mobile-guides-menu"
                        role="menu"
                        aria-label={t("menu.more")}
                        className="absolute bottom-full left-1/2 mb-3 grid max-h-[calc(100dvh-9rem)] w-[min(22rem,calc(100vw-1.5rem))] -translate-x-1/2 grid-cols-2 gap-2 overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-3 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
                    >
                        {([
                            ["/guides/gen9-ou", "menu.guideOu", GuideIcon],
                            ["/guides/vgc", "menu.guideVgc", GuideIcon],
                            ["/tier-list", "guides.tierList", StatsIcon],
                            ["/pokemon", "menu.pokemon", ThreatIcon],
                            ["/teams", "menu.archetypes", AllyIcon],
                            ["/blog", "menu.blog", DecideIcon],
                            ["/changelog", "nav.changelog", RefreshCw],
                            ["/about", "nav.about", Info],
                        ] as const).map(([href, key, ItemIcon]) => (
                            <Link
                                key={href}
                                href={href}
                                role="menuitem"
                                prefetch={false}
                                aria-current={pathname === href ? "page" : undefined}
                                className="flex min-h-14 items-center gap-2.5 rounded-2xl border border-zinc-200 px-3 text-sm font-bold leading-tight text-zinc-900 active:bg-zinc-100 aria-[current=page]:border-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:active:bg-zinc-800 dark:aria-[current=page]:border-zinc-100"
                                onClick={() => setMobileMenuOpen(false)}
                            >
                                <ItemIcon className="h-5 w-5 shrink-0" />
                                {t(key)}
                            </Link>
                        ))}
                    </div>
                )}
                <div className="flex items-stretch gap-1 rounded-full border border-zinc-700 bg-zinc-900/95 p-1.5 shadow-2xl backdrop-blur-lg">
                    <Link
                        href={homePath}
                        aria-current={isHome ? "page" : undefined}
                        className={mobileItemClass(isHome)}
                    >
                        <HomeIcon className="h-6 w-6" />
                        {lang === "es" ? "Inicio" : "Home"}
                    </Link>
                    <Link
                        href={configurarPath}
                        aria-current={pathname === configurarPath ? "page" : undefined}
                        className={mobileItemClass(pathname === configurarPath)}
                    >
                        <NewTeamIcon className="h-6 w-6" />
                        {lang === "es" ? "Crear" : "Create"}
                    </Link>
                    <Link
                        href={"/saved-teams"}
                        aria-current={pathname === "/saved-teams" ? "page" : undefined}
                        className={mobileItemClass(pathname === "/saved-teams")}
                    >
                        <TeamsIcon className="h-6 w-6" />
                        {lang === "es" ? "Equipos" : "Teams"}
                    </Link>
                    <button
                        type="button"
                        aria-label={lang === "es" ? "Menú" : "Menu"}
                        aria-expanded={mobileMenuOpen}
                        aria-controls="mobile-guides-menu"
                        aria-haspopup="menu"
                        onClick={() => setMobileMenuOpen((open) => !open)}
                        className={mobileItemClass(mobileMenuOpen)}
                    >
                        <MenuIcon className="h-6 w-6" />
                        {lang === "es" ? "Menú" : "Menu"}
                    </button>
                </div>
            </div>
        </>
    );
}
