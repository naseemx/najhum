import Image from "next/image";

/** Original marks retain their aspect ratios and a contrasting backdrop. */
export default function PlatformBrand({ platform }: { platform: "iotrics" | "evoltics" }) {
  return platform === "iotrics" ? (
    <span className="inline-flex w-fit items-center justify-center rounded-xl bg-white px-5 py-2.5 shadow-sm border border-slate-200/70">
      <Image src="/logo/iotrics-logo-primary.svg" alt="IoTRICs — Experience your data" width={268} height={100} className="w-[200px] sm:w-[220px] h-auto" />
    </span>
  ) : (
    <span className="inline-flex w-fit items-center justify-center rounded-2xl bg-[#0b1b33] p-2 border border-white/15">
      <Image src="/logo/v1/evoltics-logo.webp" alt="EVOLTICS — Powering sustainable mobility" width={622} height={600} className="w-[78px] sm:w-[90px] h-auto" />
    </span>
  );
}
