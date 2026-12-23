"use client";

import React from "react";
import Image from "next/image";
import { CoverflowCarousel, CoverflowSlide } from "@/components/ui/coverflow-carousel";

interface Photo {
  src: string;
  alt: string;
}

export interface ProjectStage {
  id: string;
  title: string;
  summary: string;
  scope: string[];
  photos: Photo[];
}

/**
 * Real site photos from ongoing and recently completed works, ordered by the
 * project execution sequence. Photos live in /public/service-img.
 */
export const PROJECT_STAGES: ProjectStage[] = [
  {
    id: "floor",
    title: "Floor works",
    summary: "Industrial epoxy flooring with colour-zoned machine bays.",
    scope: [
      "Surface preparation",
      "Epoxy floor coating / finishing",
      "Industrial floor protection",
      "Work-zone colour segregation",
      "Floor marking / demarcation",
    ],
    photos: [
      { src: "/service-img/floor-epoxy-01.jpg", alt: "Blue epoxy floor with colour-zoned machine bays in an industrial workshop" },
      { src: "/service-img/floor-epoxy-02.jpg", alt: "Finished epoxy floor coating around CNC machinery with zone segregation" },
    ],
  },
  {
    id: "ceiling",
    title: "Ceiling works",
    summary: "Ceiling-level ductwork, fan coil units and service routing in open shell spaces.",
    scope: [
      "Ceiling-level ductwork and fan coil unit installation",
      "Overhead service routing above the ceiling line",
      "Support framing and hangers",
      "Ceiling services coordination",
    ],
    photos: [
      { src: "/service-img/ceiling-01.jpg", alt: "Ductwork, fan coil units and fire piping installed at ceiling level in a shell building" },
      { src: "/service-img/ceiling-02.jpg", alt: "Ceiling-level mechanical services across an open floor plate" },
    ],
  },
  {
    id: "electrical",
    title: "Electrical",
    summary: "Containment, conduit routing and ceiling-level power distribution.",
    scope: [
      "Electrical conduit routing",
      "Cable tray and containment installation",
      "Ceiling-level electrical distribution",
      "Power supply to lighting and equipment",
    ],
    photos: [
      { src: "/service-img/electrical-01.jpg", alt: "Cable tray and electrical containment running beside mechanical services" },
      { src: "/service-img/electrical-02.jpg", alt: "Surface conduit routing and distribution on a workshop ceiling" },
    ],
  },
  {
    id: "mep",
    title: "MEP",
    summary: "Mechanical and electrical services installed and coordinated overhead.",
    scope: [
      "Mechanical and electrical service coordination",
      "Overhead service routing",
      "Pipe / conduit supports",
      "MEP installation in industrial facilities",
      "Ceiling services coordination",
    ],
    photos: [
      { src: "/service-img/mep-01.jpg", alt: "Coordinated overhead MEP services above an industrial machine hall" },
      { src: "/service-img/mep-02.jpg", alt: "MEP services installed across the ceiling of a commercial shell space" },
    ],
  },
  {
    id: "fire",
    title: "Fire systems",
    summary: "Firefighting piping networks installed and supported to standard.",
    scope: [
      "Firefighting / sprinkler piping installation",
      "Pipe supports and hangers",
      "Branch piping distribution",
      "Fire protection network installation",
    ],
    photos: [
      { src: "/service-img/fire-01.jpg", alt: "Red fire protection piping with branch distribution across a workshop ceiling" },
      { src: "/service-img/fire-02.jpg", alt: "Fire protection riser with pipe supports and hangers at ceiling level" },
    ],
  },
  {
    id: "lighting",
    title: "Lighting",
    summary: "High-bay LED lighting laid out and commissioned in working facilities.",
    scope: [
      "LED industrial lighting installation",
      "Lighting fixture installation",
      "Lighting layout and final installation",
    ],
    photos: [
      { src: "/service-img/lighting-01.jpg", alt: "Completed LED high-bay lighting over a workshop with floor markings" },
      { src: "/service-img/lighting-02.jpg", alt: "Industrial lighting layout commissioned above a machine hall" },
    ],
  },
  {
    id: "finishes",
    title: "Finishes",
    summary: "Natural stone wall cladding set, aligned and finished on site.",
    scope: [
      "Natural stone wall cladding",
      "Stone panel setting and alignment",
      "Jointing, pointing and cleaning",
      "External wall finishes",
    ],
    photos: [
      { src: "/service-img/finishes-01.jpg", alt: "Completed natural stone cladding on an external wall" },
      { src: "/service-img/finishes-02.jpg", alt: "Finished stone cladding across a block wall" },
      { src: "/service-img/finishes-03.jpg", alt: "Stone cladding panel being set within a timber frame on scaffolding" },
      { src: "/service-img/finishes-04.jpg", alt: "Stone pieces being levelled and aligned during cladding works" },
    ],
  },
];

interface SiteClip {
  src: string;
  poster: string;
  title: string;
}

const SITE_CLIPS: SiteClip[] = [
  { src: "/site-clips/site-piling.mp4", poster: "/site-clips/site-piling.jpg", title: "Piling and site works" },
  { src: "/site-clips/electrical-trenching.mp4", poster: "/site-clips/electrical-trenching.jpg", title: "Cable trenching" },
  { src: "/site-clips/mep-interior.mp4", poster: "/site-clips/mep-interior.jpg", title: "MEP shell walkthrough" },
  { src: "/site-clips/stone-finishes.mp4", poster: "/site-clips/stone-finishes.jpg", title: "Stone cladding works" },
];

// Curated by scene, not filename: several source photos show the same view
// from slightly different angles and would look repeated in the carousel.
const CAROUSEL_PHOTOS = new Set([
  "/service-img/floor-epoxy-01.jpg",
  "/service-img/ceiling-01.jpg",
  "/service-img/mep-02.jpg",
  "/service-img/lighting-01.jpg",
  "/service-img/finishes-01.jpg",
  "/service-img/finishes-03.jpg",
  "/service-img/finishes-04.jpg",
]);

const RECENT_SITE_PHOTOS: CoverflowSlide[] = [
  {
    src: "/WhatsApp Image 2026-12-17 at 3.51.40 PM.jpeg",
    alt: "Site team installing concrete kerbs along a palm-lined road",
    title: "Kerb installation",
    subtitle: "Concrete kerbs being set and aligned along the roadside.",
  },
  {
    src: "/WhatsApp Image 2026-12-17 at 3.51.39 PM.jpeg",
    alt: "Workers cutting exposed reinforcement around a concrete base with electrical cables",
    title: "Concrete base works",
    subtitle: "Site team working around an existing concrete base and cable conduits.",
  },
  {
    src: "/WhatsApp Image 2026-12-17 at 3.51.39 PM (1).jpeg",
    alt: "Close-up of reinforcement cutting beside anchor bolts and cable conduits",
    title: "Concrete base works",
    subtitle: "Reinforcement cutting and preparation around the existing base.",
  },
  {
    src: "/WhatsApp Image 2026-12-17 at 3.51.42 PM.jpeg",
    alt: "Workers laying concrete bedding and positioning kerbstones beside a footpath",
    title: "Kerb installation",
    subtitle: "Concrete bedding and kerbstone placement beside the footpath.",
  },
  {
    src: "/WhatsApp Image 2026-12-17 at 3.51.42 PM (1).jpeg",
    alt: "Kerbstones arranged along a prepared trench beside an industrial facility",
    title: "External works",
    subtitle: "Setting out the kerb line around the facility grounds.",
  },
  {
    src: "/WhatsApp Image 2026-12-17 at 3.51.42 PM (2).jpeg",
    alt: "Alfa Gulf site team excavating ground beside the road",
    title: "Ground preparation",
    subtitle: "Excavation and ground preparation for external works.",
  },
  {
    src: "/WhatsApp Image 2026-12-17 at 3.51.43 PM.jpeg",
    alt: "Worker preparing a long trench alongside a paved parking area",
    title: "Trenching works",
    subtitle: "Preparing the trench along the edge of the paved area.",
  },
  {
    src: "/WhatsApp Image 2026-12-17 at 3.51.43 PM (1).jpeg",
    alt: "Site team aligning a new kerb line beside an existing walkway",
    title: "Kerb alignment",
    subtitle: "Kerbstones being aligned and set along the walkway.",
  },
  {
    src: "/WhatsApp Image 2026-12-17 at 3.51.43 PM (2).jpeg",
    alt: "Newly installed concrete kerb line around the industrial site",
    title: "External works",
    subtitle: "Progress on the new kerb line around the facility.",
  },
  {
    src: "/WhatsApp Image 2026-12-17 at 3.51.44 PM.jpeg",
    alt: "Two site team members discussing works beside an excavated trench",
    title: "Site coordination",
    subtitle: "On-site coordination during groundwork and kerb installation.",
  },
];

export const ALFA_GULF_PROJECTS: CoverflowSlide[] = [
  ...RECENT_SITE_PHOTOS,
  ...PROJECT_STAGES.flatMap((stage) =>
  stage.photos.filter((photo) => CAROUSEL_PHOTOS.has(photo.src)).map((photo) => ({
    src: photo.src,
    alt: photo.alt,
    title: stage.title,
    subtitle: stage.summary,
  })),
  ),
];

function SiteClipCard({ clip }: { clip: SiteClip }) {
  const ref = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.4 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <figure className="flex flex-col">
      <div className="relative aspect-9/16 w-full rounded-md overflow-hidden bg-zinc-100">
        <video
          ref={ref}
          src={clip.src}
          poster={clip.poster}
          muted
          loop
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <figcaption className="mt-3 text-sm font-medium text-zinc-800">{clip.title}</figcaption>
    </figure>
  );
}

export function ProjectsCoverflowSection() {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const stage = PROJECT_STAGES[activeIdx];
  const detailRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      const panel = detailRef.current;
      if (!panel || document.hidden) return;
      const bounds = panel.getBoundingClientRect();
      if (bounds.top < window.innerHeight && bounds.bottom > 0) {
        setActiveIdx((index) => (index + 1) % PROJECT_STAGES.length);
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, [activeIdx]);

  return (
    <section id="projects" className="scroll-mt-24 section-space relative w-full bg-white text-zinc-900 overflow-hidden  border-zinc-100/70">
      <div className="site-container mb-2">

        <div className="max-w-3xl">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-zinc-900">
            Ongoing and recently completed works
          </h2>
          <p className="mt-4 text-zinc-600 text-base sm:text-lg leading-relaxed">
            Real photos and footage from our sites: groundwork, kerb installation,
            floor, ceiling, electrical, MEP, fire systems, lighting and finishes.
          </p>
        </div>
      </div>

      {/* Photo carousel */}
      <div className="w-full">
        <CoverflowCarousel
          slides={ALFA_GULF_PROJECTS}
          label="Project photos"
          pauseOnHover={false}
          autoPlayInterval={1500}
          cardWidth="clamp(220px, 25vw, 360px)"
          rotate={40}
          depth={0.65}
          perspective={2.8}
          gap={0.08}
          showCaption={true}
          showNavigation={true}
          showPagination={false}
          cardClassName="shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] ring-1 ring-black/5 hover:ring-sky-500/40 transition-shadow duration-300"
        />
      </div>

      {/* Stage selector */}
      <div
        ref={detailRef}
        className="site-container content-gap-top"
      >
        <div
          role="group"
          aria-label="Project categories"
          className="flex flex-wrap items-center gap-2 pb-4"
        >
          {PROJECT_STAGES.map((s, idx) => {
            const isActive = idx === activeIdx;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveIdx(idx)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand text-white"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900"
                }`}
              >
                {s.title}
              </button>
            );
          })}
        </div>

        {/* Stage detail */}
        <div key={stage.id} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 animate-in fade-in duration-300">
          <div className="lg:col-span-7 grid grid-cols-2 gap-3">
            {stage.photos.map((photo) => (
              <div key={photo.src} className="relative aspect-4/3 w-full rounded-md overflow-hidden bg-zinc-100">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(max-width: 1024px) 50vw, 30vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>

          <div className="lg:col-span-5">
            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">{stage.title}</h3>
            <p className="mt-3 text-base text-zinc-600 leading-relaxed">{stage.summary}</p>

            <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Scope of works
            </p>
            <ul className="mt-3 space-y-2.5">
              {stage.scope.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[15px] text-zinc-800 leading-snug">
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Site footage */}
      <div className="site-container content-gap-top">
        <div className="max-w-3xl mb-8">
          <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900">From the site</h3>
          <p className="mt-2 text-zinc-600 leading-relaxed">
            Short clips recorded by our teams during execution.
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {SITE_CLIPS.map((clip) => (
            <SiteClipCard key={clip.src} clip={clip} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default ProjectsCoverflowSection;
