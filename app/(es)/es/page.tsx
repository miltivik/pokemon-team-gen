import type { Metadata } from "next";
import { HomeInfo } from "@/components/home/HomeInfo";
import { MainMenu } from "@/components/home/MainMenu";
import { getHomeCopy } from "@/lib/home-copy";

const SPANISH_DESCRIPTION =
  "Genera equipos Pokémon competitivos para Pokémon Showdown con datos del meta, sinergia de tipos, movimientos optimizados y exportación inmediata.";

export const metadata: Metadata = {
  title: "Generador de Equipos Pokémon Competitivos",
  description: SPANISH_DESCRIPTION,
  alternates: {
    canonical: "https://poketeambuilder.com/es",
    languages: {
      en: "https://poketeambuilder.com",
      es: "https://poketeambuilder.com/es",
      "x-default": "https://poketeambuilder.com",
    },
  },
  openGraph: {
    type: "website",
    locale: "es_ES",
    alternateLocale: "en_US",
    url: "https://poketeambuilder.com/es",
    title: "Generador de Equipos Pokémon Competitivos",
    description: SPANISH_DESCRIPTION,
    images: ["/og-image.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Generador de Equipos Pokémon Competitivos",
    description: SPANISH_DESCRIPTION,
    images: ["/og-image.png"],
  },
};

export default function SpanishHomePage() {
  const t = getHomeCopy("es");

  return (
    <main lang="es" className="container mx-auto flex flex-col items-center gap-10 px-4 py-6">
      <MainMenu />
      <HomeInfo t={t} />
    </main>
  );
}
