import Image from "next/image";
import styles from "./PartnerLogos.module.css";

export type PartnerLogo = { name: string; src: string; dark?: boolean };
export const HOME_PARTNERS: PartnerLogo[] = [
  { name: "Locator", src: "/logo/partners/locator.avif" },
  { name: "MITTCO", src: "/logo/v1/partners/mittco.webp" },
  { name: "Polfrost UAE", src: "/logo/v1/evoltics_client/polforest.webp" },
  { name: "Prestige Saudi Co. Ltd.", src: "/logo/v1/partners/prestigeSaudi.webp" },
  { name: "Space42", src: "/logo/partners/space42.svg", dark: true },
];
export const EVOLTICS_PARTNERS: PartnerLogo[] = [
  { name: "Sungrow", src: "/logo/evoltics_client/sungrow.svg" },
  { name: "Gargash", src: "/logo/evoltics_client/gargash.avif" },
  { name: "Lumetra", src: "/logo/v1/evoltics_client/lumetra.webp" },
  { name: "Taqon Electric", src: "/logo/v1/evoltics_client/taqon.webp" },
  { name: "Energy Solutions", src: "/logo/v1/evoltics_client/energy_solution.webp" },
  { name: "Copak", src: "/logo/v1/evoltics_client/copak.webp", dark: true },
  { name: "Forza Al Khaleej", src: "/logo/evoltics_client/forzaalkhaleej.jpg" },
  { name: "NeoTechniq", src: "/logo/evoltics_client/neotechniq.avif" },
  { name: "Polfrost Dubai", src: "/logo/v1/evoltics_client/polforest.webp" },
];

export default function PartnerLogos({ logos, compact = false }: { logos: PartnerLogo[]; compact?: boolean }) {
  return (
    <div className={`${styles.marquee} ${compact ? styles.compact : ""}`} tabIndex={0} role="group" aria-label="Partner logos. Hover or focus to pause scrolling.">
      <div className={styles.track}>
        {[0, 1].map(copy => (
          <ul key={copy} className={styles.group} aria-hidden={copy === 1 ? true : undefined}>
            {logos.map(logo => (
              <li key={logo.src} className={`${styles.tile} ${logo.dark ? styles.lightArtwork : ""}`}>
                <div className={styles.artwork}>
                  <Image src={logo.src} alt={copy === 0 ? logo.name : ""} fill sizes={compact ? "(max-width: 639px) 96px, 108px" : "(max-width: 639px) 138px, 180px"} className={styles.logo} />
                </div>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
