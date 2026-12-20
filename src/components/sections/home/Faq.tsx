"use client";

import AccentText from "@/components/ui/AccentText";
import { useState } from "react";
import { homeContent } from "@/content/home";
import { Plus, Minus, ChevronDown } from "lucide-react";

export default function Faq() {
  const { faq } = homeContent;
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [showAll, setShowAll] = useState(false);

  const toggleOpen = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const initialItems = faq.items.slice(0, 5);
  const remainingItems = faq.items.slice(5);

  const renderFaqItem = (item: typeof faq.items[0], index: number) => {
    const isOpen = openIndex === index;

    return (
      <div 
        key={index} 
        className={`border rounded-2xl transition-colors duration-300 ${
          isOpen ? 'border-primary/20 bg-blue-50/30' : 'border-zinc-200 bg-white hover:border-zinc-300 shadow-sm hover:shadow-md'
        }`}
      >
        <button
          aria-expanded={isOpen}
          onClick={() => toggleOpen(index)}
          className="w-full flex items-center justify-between text-left px-5 py-4 sm:px-6 sm:py-5 focus-visible:outline-none cursor-pointer"
        >
          <span className={`text-base sm:text-lg font-medium pr-8 transition-colors duration-300 ${
            isOpen ? 'text-primary' : 'text-zinc-900'
          }`}>
            {item.question}
          </span>
          
          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-300 shadow-sm ${
            isOpen ? 'bg-primary text-white' : 'bg-zinc-50 border border-zinc-200 text-zinc-500'
          }`}>
            {isOpen ? <Minus className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          </div>
        </button>
        
        <div inert={!isOpen} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
          <div className="min-h-0 overflow-hidden">
            <div className="px-6 sm:px-8 pb-8 pt-0 text-zinc-500 leading-relaxed max-w-3xl">
              {item.answer}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section id="faq" aria-label="Frequently asked questions" className="w-full bg-white pt-8 sm:pt-12 lg:pt-14 pb-8 sm:pb-12 lg:pb-14 overflow-hidden relative font-poppins">
      {/* Background ambient grids matching the rest of the site's light mode */}
      <div className="absolute top-10 left-10 w-96 h-96 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] bg-[size:32px_32px] opacity-10 z-0 pointer-events-none [mask-image:radial-gradient(circle,white,transparent_70%)]" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-[linear-gradient(to_right,#60a5fa_1px,transparent_1px),linear-gradient(to_bottom,#60a5fa_1px,transparent_1px)] bg-[size:32px_32px] opacity-[0.05] z-0 pointer-events-none [mask-image:radial-gradient(circle,white,transparent_70%)]" />

      <div className="max-w-[1000px] mx-auto px-6 lg:px-12 relative z-10">
        
        {/* Header (matching WhyChoose & Analytics styling) */}
        <div className="flex flex-col items-center text-center mb-8 sm:mb-10 relative z-20">
          <span className="text-sm font-semibold tracking-widest text-primary uppercase mb-4 flex items-center gap-4 before:h-px before:w-8 before:bg-blue-200 after:h-px after:w-8 after:bg-blue-200">
            {faq.label}
          </span>
          <h2 className="font-poppins normal-case text-3xl sm:text-4xl lg:text-6xl font-bold tracking-tight text-zinc-900 mb-6">
            <AccentText text={faq.headline} accent="Questions" />
          </h2>
        </div>

        {/* Accordion Container */}
        <div className="flex flex-col gap-4">
          {initialItems.map((item, index) => renderFaqItem(item, index))}

        </div>
        <div inert={!showAll} className={`grid transition-[grid-template-rows,opacity] duration-[350ms] ease-in-out ${showAll ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
          <div className="min-h-0 overflow-hidden">
            <div className="flex flex-col gap-4 pt-4">
              {remainingItems.map((item, relIndex) => renderFaqItem(item, initialItems.length + relIndex))}
            </div>
          </div>
        </div>

        {/* Expand / Collapse Button */}
        {faq.items.length > 5 && (
          <div className="flex justify-center mt-8">
            <button
              aria-expanded={showAll}
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300 text-zinc-800 text-sm font-semibold shadow-sm hover:shadow transition-all duration-300 group cursor-pointer"
            >
              <span>{showAll ? "View Less" : "View More Questions"}</span>
              <div className={`flex items-center justify-center transition-transform duration-300 ${showAll ? "rotate-180" : ""}`}>
                <ChevronDown className="w-4 h-4 text-zinc-500 group-hover:text-zinc-900 transition-colors" />
              </div>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
