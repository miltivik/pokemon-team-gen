"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ClipboardCheck, TriangleAlert, X } from "lucide-react";
import { FORMATS, type FormatId } from "@/config/formats";
import { useTranslation } from "@/lib/i18n";
import {
    getGenerationOptionsFixedMembers,
    type TeamGenerationOptions,
} from "@/lib/team-generation-options";
import type { GeneratedTeamMember } from "@/lib/team-guide";
import type { TeamReport } from "@/lib/team-rules-report";

interface TeamRulesReportProps {
    team: GeneratedTeamMember[];
    format: FormatId;
    options: TeamGenerationOptions | null;
}

function getMoveName(move: unknown) {
    if (typeof move === "string") return move;
    if (move && typeof move === "object" && "name" in move) {
        return String((move as { name: unknown }).name);
    }
    return "";
}

/** Tells the user what was (and was not) respected. Nothing is dropped silently. */
export function TeamRulesReport({ team, format, options }: TeamRulesReportProps) {
    const { t } = useTranslation();
    const [report, setReport] = useState<{ source: string; data: TeamReport } | null>(null);

    const body = useMemo(
        () =>
            JSON.stringify({
                format,
                rules: options?.rules,
                fixedMembers: getGenerationOptionsFixedMembers(options),
                excludeLegendaries: options?.excludeLegendaries,
                team: team.map((member) => ({
                    name: member.name,
                    types: member.types,
                    moves: (member.moves as unknown[]).map(getMoveName).filter(Boolean),
                    item: member.item,
                    ability: member.ability,
                    nature: member.nature,
                    teraType: member.teraType,
                })),
            }),
        [team, format, options]
    );

    useEffect(() => {
        const controller = new AbortController();
        fetch("/api/team-rules", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            signal: controller.signal,
        })
            .then((response) => (response.ok ? response.json() : null))
            .then((data: TeamReport | null) => {
                if (data) setReport({ source: body, data });
            })
            .catch(() => undefined);
        return () => controller.abort();
    }, [body]);

    if (!report || report.source !== body) return null;

    const { rules, issues, missingFixed, illegal, maxRestricted } = report.data;
    const formatLabel = FORMATS[format]?.label ?? format;
    const warnings = [
        ...(illegal.length > 0
            ? [t("report.illegal", { names: illegal.join(", "), format: formatLabel })]
            : []),
        ...missingFixed.map((entry) =>
            t(`report.missing.${entry.reason}`, {
                name: entry.name,
                format: formatLabel,
                max: String(maxRestricted ?? ""),
            })
        ),
        ...issues.map(
            (issue) =>
                `${t("rules.line", { line: String(issue.line) })} “${issue.text}”: ${t(
                    `rules.issue.${issue.reason}`,
                    { detail: issue.detail ?? "" }
                )}`
        ),
    ];

    if (warnings.length === 0 && rules.length === 0) return null;

    const met = rules.filter((rule) => rule.ok).length;

    return (
        <section
            aria-label={t("report.title")}
            className="w-full max-w-4xl space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
            <h2 className="flex items-center gap-2 text-lg font-bold dark:text-white">
                <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                {t("report.title")}
                {rules.length > 0 && (
                    <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                        {t("report.summary", { met: String(met), total: String(rules.length) })}
                    </span>
                )}
            </h2>

            {warnings.length > 0 && (
                <ul className="space-y-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                    {warnings.map((warning) => (
                        <li key={warning} className="flex items-start gap-2">
                            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{warning}</span>
                        </li>
                    ))}
                </ul>
            )}

            {rules.length > 0 && (
                <ul className="grid gap-2 text-sm md:grid-cols-2">
                    {rules.map((rule) => (
                        <li key={rule.line} className="flex items-start gap-2 dark:text-zinc-200">
                            {rule.ok ? (
                                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label={t("report.met")} />
                            ) : (
                                <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-label={t("report.notMet")} />
                            )}
                            <span>
                                {rule.text}
                                {rule.detail && (
                                    <span className="block text-xs text-zinc-500 dark:text-zinc-400">{rule.detail}</span>
                                )}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
