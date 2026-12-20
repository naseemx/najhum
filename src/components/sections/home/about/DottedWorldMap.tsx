export default function DottedWorldMap() {
  return (
    <div className="relative w-full aspect-video md:aspect-square lg:aspect-[4/3] flex items-center justify-center scale-110 sm:scale-125 lg:scale-[1.4] transform-origin-center pointer-events-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/home-hero/world-map.v1.svg" alt="" loading="lazy" decoding="async" fetchPriority="low" className="w-full h-full object-contain" />
    </div>
  );
}
