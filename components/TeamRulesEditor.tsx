"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Download, FileText, TriangleAlert, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/lib/i18n";
import { MAX_TEAM_RULES_LENGTH, TEAM_RULES_EXAMPLE } from "@/lib/team-rules-example";
import type { TeamRuleIssue } from "@/lib/team-rules";

interface TeamRulesEditorProps {
    value: string;
    onChange: (value: string) => void;
}

interface RulesCheck {
    understood: number;
    issues: TeamRuleIssue[];
}

export function TeamRulesEditor({ value, onChange }: TeamRulesEditorProps) {
    const { t, lang } = useTranslation();
    const [open, setOpen] = useState(false);
    const [check, setCheck] = useState<{ source: string; result: RulesCheck } | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const hasRules = value.trim().length > 0;
    const result = hasRules && check?.source === value ? check.result : null;

    useEffect(() => {
        if (!value.trim()) return;

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const response = await fetch("/api/team-rules", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ rules: value }),
                    signal: controller.signal,
                });
                if (response.ok) {
                    setCheck({ source: value, result: await response.json() });
                }
            } catch {
                // The preview is optional; the generator still reports on every rule.
            }
        }, 400);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [value]);

    const update = (next: string) => onChange(next.slice(0, MAX_TEAM_RULES_LENGTH));

    const handleDownload = () => {
        const url = URL.createObjectURL(new Blob([value], { type: "text/markdown" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = lang === "es" ? "mis-reglas.md" : "my-rules.md";
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) update(await file.text());
    };

    return (
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800">
            <button
                type="button"
                onClick={() => setOpen((current) => !current)}
                aria-expanded={open}
                aria-controls="team-rules-panel"
                className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium"
            >
                <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t("rules.title")}</span>
                {result && result.understood > 0 && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {t("rules.active", { count: String(result.understood) })}
                    </span>
                )}
                {result && result.issues.length > 0 && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                        {t("rules.toFix", { count: String(result.issues.length) })}
                    </span>
                )}
                <ChevronDown
                    className={`ml-auto h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
                    aria-hidden="true"
                />
            </button>

            {open && (
                <div id="team-rules-panel" className="space-y-3 border-t border-zinc-200 p-3 dark:border-zinc-800">
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("rules.help")}</p>
                    <Textarea
                        value={value}
                        onChange={(event) => update(event.target.value)}
                        aria-label={t("rules.title")}
                        placeholder={TEAM_RULES_EXAMPLE[lang]}
                        spellCheck={false}
                        className="min-h-56 font-mono text-sm"
                    />
                    <div className="flex flex-wrap gap-2">
                        {!hasRules && (
                            <Button type="button" variant="outline" size="sm" onClick={() => update(TEAM_RULES_EXAMPLE[lang])}>
                                {t("rules.useExample")}
                            </Button>
                        )}
                        <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                            <Upload className="h-4 w-4" aria-hidden="true" />
                            {t("rules.import")}
                        </Button>
                        {hasRules && (
                            <>
                                <Button type="button" variant="outline" size="sm" onClick={handleDownload}>
                                    <Download className="h-4 w-4" aria-hidden="true" />
                                    {t("rules.download")}
                                </Button>
                                <Button type="button" variant="ghost" size="sm" onClick={() => update("")}>
                                    {t("rules.clear")}
                                </Button>
                            </>
                        )}
                        <input
                            ref={fileRef}
                            type="file"
                            accept=".md,.txt,text/markdown,text/plain"
                            onChange={handleFile}
                            className="hidden"
                        />
                    </div>

                    <div aria-live="polite">
                        {result && result.issues.length === 0 && result.understood > 0 && (
                            <p className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
                                <Check className="h-4 w-4" aria-hidden="true" />
                                {t("rules.allUnderstood", { count: String(result.understood) })}
                            </p>
                        )}
                        {result && result.issues.length > 0 && (
                            <ul className="space-y-1 text-sm text-amber-800 dark:text-amber-300">
                                {result.issues.map((issue) => (
                                    <li key={`${issue.line}-${issue.text}`} className="flex items-start gap-2">
                                        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span>
                                            {t("rules.line", { line: String(issue.line) })} “{issue.text}”:{" "}
                                            {t(`rules.issue.${issue.reason}`, { detail: issue.detail ?? "" })}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
