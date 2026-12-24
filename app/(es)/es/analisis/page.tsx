import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AnalisisPageClient } from "@/app/(site)/analisis/analisis-page-client";
import { TEAM_PRESENCE_COOKIE_KEY } from "@/lib/team-storage";

export const metadata: Metadata = {
  title: "Análisis y estrategia del equipo",
  description:
    "Revisa cómo jugar tu equipo Pokémon competitivo: plan por fases, roles, debilidades y consejos contra cada tipo de rival.",
  alternates: {
    canonical: "/es/analisis",
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default async function SpanishAnalisisPage() {
  const cookieStore = await cookies();
  const expectsTeam = cookieStore.get(TEAM_PRESENCE_COOKIE_KEY)?.value === "1";

  return <AnalisisPageClient expectsTeam={expectsTeam} />;
}
