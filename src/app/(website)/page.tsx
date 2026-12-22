import { applyFixedPageCopy, getFixedPageOverrides, managedPageMetadata } from '@/lib/site-seo/server';
import { pageSchema } from "@/lib/seo";
import { pageSeo } from "@/content/page-seo";
import { pageSections } from "@/content/page-sections";
import StructuredData from "@/components/seo/StructuredData";
import HomeSections from "@/components/sections/home/HomeSections";
import Hero from "@/components/sections/home/Hero";

import About from "@/components/sections/home/About";
import Platforms from "@/components/sections/home/Platforms";
import Impact from "@/components/sections/home/Impact";
import WhyChoose from "@/components/sections/home/WhyChoose";
import Analytics from "@/components/sections/home/Analytics";
import Partners from "@/components/sections/home/Partners";
import Faq from "@/components/sections/home/Faq";
import Cta from "@/components/sections/home/Cta";

export const revalidate = 86400;

export async function generateMetadata() { return managedPageMetadata(pageSeo.home); }

export default async function Home() {
  const overrides = await getFixedPageOverrides(pageSeo.home.path);

  return (
    <><StructuredData data={pageSchema(applyFixedPageCopy(pageSeo.home, overrides), pageSections.home)} /><div className="flex flex-col w-full">
      <Hero heading={overrides?.heading} headingAccent={overrides?.headingAccent} />
      <HomeSections>
        <div className="relative z-10 bg-white">
          <About />
          <Platforms />
        </div>
        <div className="home-lower relative z-20 bg-white">
          <Impact />
          <WhyChoose />
          <Analytics />
          <Partners />
          <Faq />
          <Cta />
        </div>
      </HomeSections>
    </div></>
  );
}
