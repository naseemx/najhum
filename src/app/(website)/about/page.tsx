import { applyFixedPageCopy, getFixedPageOverrides, managedPageMetadata } from '@/lib/site-seo/server';
import { pageSchema } from "@/lib/seo";
import { pageSeo } from "@/content/page-seo";
import { pageSections } from "@/content/page-sections";
import StructuredData from "@/components/seo/StructuredData";
import AboutHero from "@/components/sections/about/AboutHero";
import AboutIntro from "@/components/sections/about/AboutIntro";
import AboutPlatform from "@/components/sections/about/AboutPlatform";
import AboutMethodology from "@/components/sections/about/AboutMethodology";
import AboutDifferentiator from "@/components/sections/about/AboutDifferentiator";
import AboutTrust from "@/components/sections/about/AboutTrust";
import AboutPresence from "@/components/sections/about/AboutPresence";
import AboutCta from "@/components/sections/about/AboutCta";

export async function generateMetadata() { return managedPageMetadata(pageSeo.about); }

export default async function AboutPage() {
  const overrides = await getFixedPageOverrides(pageSeo.about.path);

  return (
    <><StructuredData data={pageSchema(applyFixedPageCopy(pageSeo.about, overrides), pageSections.about)} /><div className="flex flex-col w-full">
      <AboutHero heading={overrides?.heading} headingAccent={overrides?.headingAccent} />
      <AboutIntro />
      <AboutPlatform />
      {/* <AboutMethodology /> */}
      <AboutDifferentiator />
      <AboutTrust />
      {/* <AboutPresence /> */}
      <AboutCta />
    </div></>
  );
}
