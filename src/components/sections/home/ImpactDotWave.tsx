import styles from "./ImpactMotion.module.css";

export default function ImpactDotWave({ dark = false }: { dark?: boolean }) {
  return <div className={`${styles.dotWave} ${dark ? styles.darkDots : ""}`} aria-hidden="true" />;
}
