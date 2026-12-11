"use client"

import React, { useState, useEffect, useRef } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger)
}

export interface BuildingForTheBestProps {
  className?: string
}

export const BuildingForTheBest: React.FC<BuildingForTheBestProps> = ({ className = "" }) => {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const buildingContainerRef = useRef<HTMLDivElement>(null)
  const buildingImgRef = useRef<HTMLImageElement>(null)

  // Grow upward from the section edge without exposing a gap underneath.
  useEffect(() => {
    if (!sectionRef.current || !buildingContainerRef.current || !buildingImgRef.current) return

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const ctx = gsap.context(() => {
      // 1. Scroll-driven parallax: building glides upward and expands as user scrolls
      gsap.fromTo(
        buildingContainerRef.current,
        {
          y: 180,
          scale: 0.84,
          transformOrigin: "50% 100%",
        },
        {
          y: 0,
          scale: 1.06,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 90%",
            end: "bottom 35%",
            scrub: 1.2,
            invalidateOnRefresh: true,
          },
        }
      )

    }, sectionRef)

    return () => ctx.revert()
  }, [])

  const interactiveItems = [
    {
      title: "Innovation",
      href: "#services",
      content:
        "Pioneering advanced engineering methodologies, sustainable building techniques, and smart construction technologies to build the future of the Kingdom with unmatched precision.",
    },
  ]

  const toggleAccordion = (idx: number) => {
    setExpandedIndex(expandedIndex === idx ? null : idx)
  }

  return (
    <section
      ref={sectionRef}
      className={cn(
        "relative w-full bg-[#e4e8f8] text-slate-900 section-space px-6 sm:px-10 lg:px-16 overflow-hidden select-none border-sky-200/60 min-h-[560px] sm:min-h-[620px] lg:min-h-[700px] flex flex-col justify-center",
        className
      )}
      style={{ background: "linear-gradient(135deg, #f1f3fc 0%, #e4e8f8 45%, #cdd4f1 100%)" }}
    >
      <div className="max-w-[1312px] mx-auto w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-start">
          {/* ── LEFT COLUMN: Heading, Editorial Copy & Interactive Links ──── */}
          <div className="lg:col-span-5 xl:col-span-4 z-10">
            <h2 className="text-4xl sm:text-5xl lg:text-[60px] xl:text-[68px] font-normal leading-[1.08] text-slate-900 tracking-tight">
              Building for<br />the best.
            </h2>

            <p className="mt-7 sm:mt-9 text-base xl:text-lg leading-relaxed text-slate-600 font-normal max-w-[390px]">
              To explore and go after new ways to build, we&apos;ve gathered the people, innovations, and partnerships that can anticipate and overcome new challenges.
            </p>

            {/* Interactive Feature Links / Accordion */}
            <div className="mt-10 sm:mt-14 space-y-0 max-w-[390px]">
              {interactiveItems.map((item, idx) => {
                const isOpen = expandedIndex === idx
                return (
                  <div
                    key={item.title}
                    className=" border-sky-900/20 py-3.5 group cursor-pointer transition-colors duration-150"
                    onClick={() => toggleAccordion(idx)}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "text-lg sm:text-xl font-normal tracking-tight transition-colors duration-150",
                          isOpen ? "text-brand font-medium" : "text-slate-900 group-hover:text-brand"
                        )}
                      >
                        {item.title}
                      </span>
                      <div className="flex items-center gap-1">
                        <ArrowUpRight
                          className={cn(
                            "w-4 h-4 text-brand transition-all duration-200",
                            isOpen
                              ? "text-brand rotate-45"
                              : "group-hover:text-brand group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          )}
                        />
                      </div>
                    </div>

                    {/* Smooth Expandable Content */}
                    <div
                      className={cn(
                        "grid transition-all duration-300 ease-out",
                        isOpen ? "grid-rows-[1fr] opacity-100 mt-2.5" : "grid-rows-[0fr] opacity-0 mt-0"
                      )}
                    >
                      <div className="overflow-hidden">
                        <p className="text-base leading-relaxed text-slate-600 pb-1">
                          {item.content}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── CENTER VISUAL: White Honeycomb Architectural Facade Rising from Bottom ── */}
      {/* Restore the facade's appearance on white without tinting its transparent surroundings. */}
      <svg width="0" height="0" aria-hidden="true" className="absolute pointer-events-none">
        <defs>
          <filter id="white-building-facade" colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncR type="linear" slope="0.4" intercept="0.6" />
              <feFuncG type="linear" slope="0.4" intercept="0.6" />
              <feFuncB type="linear" slope="0.4" intercept="0.6" />
              <feFuncA type="linear" slope="2.5" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>
      <div
        ref={buildingContainerRef}
        className="absolute bottom-0 left-1/2 -translate-x-1/2 pointer-events-none select-none z-0 w-[550px] sm:w-[750px] md:w-[900px] lg:w-[1050px] xl:w-[1200px] max-w-none will-change-transform"
      >
        <img
          ref={buildingImgRef}
          src="/building-facade.png"
          alt="Alfa Gulf Architectural Building Facade"
          style={{ filter: "url(#white-building-facade)" }}
          className="w-full h-auto object-bottom block will-change-transform"
        />
      </div>
    </section>
  )
}

export default BuildingForTheBest

