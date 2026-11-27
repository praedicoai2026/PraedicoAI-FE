import { InteractiveHero } from "@/components/sections/interactive-hero";
import { HomePathways } from "@/components/sections/home-pathways";
import {
  HomeFinalCta,
  HomeEcosystem,
  HomeIndustrySolutions,
  HomeLearningPrograms,
  HomePillars,
  HomeServices,
  HomeValueAndWhy,
} from "@/components/sections/homepage-sections";
import { IncorporationCertificateModal } from "@/components/sections/incorporation-certificate-modal";

export default function Home() {
  return (
    <>
      <IncorporationCertificateModal />
      <InteractiveHero />
      <HomePillars />
      <HomePathways />
      <HomeIndustrySolutions />
      <HomeServices />
      <HomeEcosystem />
      <HomeLearningPrograms />
      <HomeValueAndWhy />
      <HomeFinalCta />
    </>
  );
}
