import { AdBanner, AdInline } from "@/components/monetization/Ads";
import { ExploreSection, InfoSection, TrendingTeamsSection } from "@/components/home/HeroSection";
import { MainMenu } from "@/components/home/MainMenu";
import { PopularPokemonSection } from "@/components/home/PopularPokemonSection";

export default function Home() {
    return (
        <div className="min-h-screen font-sans">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
            >
                Skip to main content
            </a>

            <main id="main-content" className="container mx-auto flex flex-col items-center gap-10 px-4 py-6">
                <MainMenu />

                <div className="home-below-fold flex w-full justify-center">
                    <InfoSection />
                </div>

                <section className="w-full flex justify-center">
                    <AdInline />
                </section>

                <div className="home-below-fold flex w-full justify-center">
                    <TrendingTeamsSection />
                </div>

                <div className="home-below-fold flex w-full justify-center">
                    <PopularPokemonSection />
                </div>

                <div className="home-below-fold flex w-full justify-center">
                    <ExploreSection />
                </div>

                <section className="w-full flex justify-center py-4">
                    <AdBanner />
                </section>
            </main>
        </div>
    );
}
