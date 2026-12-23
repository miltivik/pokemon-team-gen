"use client";

import { useCallback } from "react";
import type { FormatId } from "@/config/formats";
import { useTranslation } from "@/lib/i18n";
import { useTeam } from "@/lib/team-context";
import type { TeamGenerationOptions } from "@/lib/team-generation-options";
import type { GeneratedTeamMember } from "@/lib/team-guide";

/** Puts a stored or shared team on screen and rebuilds its guide. */
export function useLoadTeam() {
  const { lang } = useTranslation();
  const {
    setFormat,
    setGameplan,
    setGameplanI18n,
    setGenerationOptions,
    setTeam,
    setTeamGuide,
    setTeamGuideI18n,
  } = useTeam();

  return useCallback(
    async (source: {
      team: GeneratedTeamMember[];
      format: FormatId;
      generationOptions: TeamGenerationOptions | null;
    }) => {
      const { attachMemberAnalyses, generateTeamGuide } = await import("@/lib/team-guide");
      const templateId = source.generationOptions?.templateId;
      const guideEn = generateTeamGuide(source.team, { format: source.format, templateId, lang: "en" });
      const guideEs = generateTeamGuide(source.team, { format: source.format, templateId, lang: "es" });
      const guide = lang === "es" ? guideEs : guideEn;

      setTeam(attachMemberAnalyses(source.team, guide));
      setFormat(source.format);
      setGameplan(guide.phases);
      setGameplanI18n({ en: guideEn.phases, es: guideEs.phases });
      setTeamGuide(guide);
      setTeamGuideI18n({ en: guideEn, es: guideEs });
      setGenerationOptions(source.generationOptions);
    },
    [lang, setFormat, setGameplan, setGameplanI18n, setGenerationOptions, setTeam, setTeamGuide, setTeamGuideI18n]
  );
}
