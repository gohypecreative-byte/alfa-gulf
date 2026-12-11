export function VideoScrollHero() {
  return (
    <section
      id="video-hero-section"
      aria-label="Alfa Gulf hero"
      className="relative isolate flex min-h-svh items-end overflow-hidden bg-slate-950"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[url('/alfa-hero-poster.webp')] bg-cover bg-center"
      >
        <video
          src="/ALF-cleaned.mp4"
          poster="/alfa-hero-poster.webp"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          className="h-full w-full object-cover motion-reduce:hidden"
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-28 bg-linear-to-b from-slate-950/55 to-transparent"
      />

    </section>
  )
}
