import Link from "@/components/ui/SiteLink";
import { homeContent } from "@/content/home";
import type { HeroHeading } from "@/lib/site-seo/schema";
import HomeCityRuntime from "./HomeCityRuntime";
import "./HomeHero.css";

const assets = "/home-hero";
const platforms = [
  { name: "IoTRICs", caption: "Industrial IoT", href: "/platforms/iotrics", icon: "platforms/iotrics-icon.svg" },
  { name: "EVOLTICS", caption: "EV charging", href: "/platforms/evoltics", icon: "platforms/evoltics-icon.png" },
  { name: "cropifAI", caption: "Smart agriculture", href: "/platforms/cropifai", icon: "platforms/cropifai-icon.svg" },
  { name: "ioGreen", caption: "Carbon credits & ESG", href: "/contact#contact-form", icon: "iogreen/ioGreen-app-icon-forest-rounded.svg", soon: true },
];
const logos = [
  ["uaeaa_gov.webp", "UAE Accountability Authority"], ["du.webp", "du"], ["eand.webp", "e&"],
  ["idsuguLgbe.webp", "Dubai Mall"], ["almulagroup.svg", "Al Mulla Group"], ["radiantsquaregroup.webp", "Radiant Real Estate"],
  ["dubaitaxi.webp", "Dubai Taxi"], ["aramtec.webp", "Aramtec"], ["alrostamaniagroup.svg", "Al Rostamani Group"],
  ["nokia-com-wordmark.webp", "Nokia"], ["space42.webp", "Space42"], ["Thuraya_logo.webp", "Thuraya"],
  ["thedeepseofood.webp", "The Deep Seafood"], ["adaa_gov.webp", "ADAA"],
];
const tags = [
  { platform: 0, severity: "crit", location: "IoTRICs · Tower, level 14", status: "Water leak detected" },
  { platform: 1, severity: "crit", location: "EVOLTICS · Charger 04", status: "Faulted" },
  { platform: 2, severity: "warn", location: "cropifAI · Farm zone 3", status: "Soil moisture low" },
  { platform: 0, severity: "ok", location: "IoTRICs · Plant room", status: "Chiller running" },
];

function Arrow() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function Hero({ heading, headingAccent }: HeroHeading) {
  const { hero } = homeContent;
  const legacyHeading = heading === "Connected infrastructure for the UAE:";
  const legacyAccent = headingAccent === "industrial IoT, EV charging and smart agriculture.";

  return (
    <section className="najhum-home-hero no3d" id="hero" aria-label="Connected infrastructure">
      {/* Match the picture sources so only the current viewport downloads a preview. */}
      <link rel="preload" as="image" fetchPriority="high" href="/home-hero/city-mobile.v1.webp" media="(width <= 720px)" />
      <link rel="preload" as="image" fetchPriority="high" href="/home-hero/city-tablet.v1.webp" media="(720px < width <= 1080px)" />
      <link rel="preload" as="image" fetchPriority="high" href="/home-hero/city-desktop.v1.webp" media="(width > 1080px)" />
      <HomeCityRuntime />
      <div className="grid-bg" aria-hidden="true" />
      <div className="city-stage" aria-hidden="true">
        <canvas id="twin" />
        <picture>
          <source media="(max-width: 720px)" srcSet="/home-hero/city-mobile.v1.webp" />
          <source media="(max-width: 1080px)" srcSet="/home-hero/city-tablet.v1.webp" />
          {/* Static first frame stays visible until WebGL has drawn the city. */}
          <img src="/home-hero/city-desktop.v1.webp" alt="" fetchPriority="high" />
        </picture>
      </div>
      <div className="twin-fade" aria-hidden="true" />
      <div className="illu">Illustrative digital twin</div>
      <div className="wrap hero-in">
        <div className="copy">
          <span className="pill"><b>UAE &amp; GCC</b> Industrial IoT · EV charging · Smart agriculture · Sustainability</span>
          <h1>{(!legacyHeading && heading) || hero.titlePart1}{" "}<span className="hl">{(!legacyAccent && headingAccent) || hero.titlePart2}</span></h1>
          <p className="lede">We turn buildings, assets, vehicles and farms into <strong>live data, and that data into decisions.</strong> Spot anomalies early, run your EV charging, and turn the same data into <strong>carbon credits and ESG reports.</strong></p>
          <div className="cta-row">
            <Link className="btn btn-p" href={hero.primaryCta.href}>{hero.primaryCta.label} <Arrow /></Link>
            <Link className="btn btn-g" href={hero.secondaryCta.href}>{hero.secondaryCta.label}</Link>
          </div>
          <div className="plats" aria-label="Platforms">
            {platforms.map((platform, index) => (
              <a key={platform.name} className="plat" data-p={index} href={platform.href}>
                {/* The prototype uses unoptimized marks with their original colors. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <i className={platform.soon ? undefined : "lg"}><img src={`${assets}/${platform.icon}`} alt="" /></i>
                <div><span>{platform.name}{platform.soon && <> <em className="soon">Soon</em></>}</span><small>{platform.caption}</small></div>
              </a>
            ))}
          </div>
          <p className="hint">Click a platform to zoom in on the twin.</p>
        </div>
      </div>
      {tags.map((tag, index) => (
        <div key={tag.location} className={`tag ${tag.severity} off`} data-tag={index} data-p={tag.platform} aria-hidden="true">
          <span className="dot" /><div className="card"><small>{tag.location}</small><b>{tag.status}</b></div>
        </div>
      ))}
      <div className="detail" id="detail" aria-live="polite" inert>
        <div className="top"><small id="dk" /><button className="back" id="dback" type="button">← City view</button></div>
        <h3 id="dtt" /><div className="dt" id="drows" /><p id="dp" />
        <a className="go" id="dgo" href="/contact#contact-form"><span /><Arrow /></a>
      </div>
      <div className="route" aria-hidden="true"><span>Detected</span><span>Routed to site team</span><span>Acknowledged</span></div>
      <div className="trust">
        <div className="wrap trust-in">
          <p>Trusted by companies worldwide</p>
          <div className="marq"><div className="marq-t">
            {[...logos, ...logos].map(([file, name], index) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={`${file}-${index}`} src={`${assets}/logos/${file}`} alt={index < logos.length ? name : ""} aria-hidden={index >= logos.length ? true : undefined} decoding="async" loading="lazy" fetchPriority="low" />
            ))}
          </div></div>
        </div>
      </div>
    </section>
  );
}
