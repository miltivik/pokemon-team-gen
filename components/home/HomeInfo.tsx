type Copy = (
    key:
        | "about.howItWorks"
        | "about.step1Title"
        | "about.step1Desc"
        | "about.step2Title"
        | "about.step2Desc"
        | "about.step4Title"
        | "about.step4Desc"
        | "home.features.title"
        | "features.benefit1Title"
        | "features.benefit1Desc"
        | "features.benefit2Title"
        | "features.benefit2Desc"
        | "features.benefit3Title"
        | "features.benefit3Desc"
) => string;

const card = "overflow-hidden rounded-2xl border border-zinc-200 bg-white text-left dark:border-zinc-800 dark:bg-zinc-900";

/** "Cómo funciona" y funciones, en versión corta para debajo del menú. */
export function HomeInfo({ t }: { t: Copy }) {
    const steps = [
        ["about.step1Title", "about.step1Desc"],
        ["about.step2Title", "about.step2Desc"],
        ["about.step4Title", "about.step4Desc"],
    ] as const;
    const features = [
        ["features.benefit1Title", "features.benefit1Desc"],
        ["features.benefit2Title", "features.benefit2Desc"],
        ["features.benefit3Title", "features.benefit3Desc"],
    ] as const;

    return (
        <div className="mx-auto w-full max-w-2xl space-y-8">
            <section aria-labelledby="how-it-works-title">
                <h2 id="how-it-works-title" className="mb-3 text-xl font-black text-zinc-900 dark:text-zinc-50">
                    {t("about.howItWorks")}
                </h2>
                <ol className={`divide-y divide-zinc-200 dark:divide-zinc-800 ${card}`}>
                    {steps.map(([title, description], index) => (
                        <li key={title} className="flex gap-3 p-4">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm font-black text-white dark:bg-zinc-100 dark:text-zinc-900">
                                {index + 1}
                            </span>
                            <span>
                                <h3 className="text-[15px] font-bold text-zinc-900 dark:text-zinc-50">{t(title)}</h3>
                                <p className="mt-0.5 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">{t(description)}</p>
                            </span>
                        </li>
                    ))}
                </ol>
            </section>

            <section aria-labelledby="features-title">
                <h2 id="features-title" className="mb-3 text-xl font-black text-zinc-900 dark:text-zinc-50">
                    {t("home.features.title")}
                </h2>
                <div className={`divide-y divide-zinc-200 dark:divide-zinc-800 ${card}`}>
                    {features.map(([title, description]) => (
                        <details key={title} className="group">
                            <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                                <h3 className="text-[15px] font-bold text-zinc-900 dark:text-zinc-50">{t(title)}</h3>
                                <span aria-hidden="true" className="text-xl text-zinc-500 group-open:rotate-45">+</span>
                            </summary>
                            <p className="px-4 pb-4 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">{t(description)}</p>
                        </details>
                    ))}
                </div>
            </section>
        </div>
    );
}
