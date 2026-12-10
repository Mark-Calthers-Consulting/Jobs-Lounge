import Image from 'next/image'

import styles from './CareerInsightsListing.module.css'

export default function CareerInsightsHero() {
  return (
    <header className="relative isolate overflow-hidden bg-[#071a3d] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden md:block">
        <Image
          src="/career-insights-hero.webp"
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 100vw, 1px"
          className="object-cover object-top"
        />
      </div>
      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className={`${styles.introduction} max-w-[42.5rem] md:w-3/5`}>
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <span aria-hidden="true" className="size-2 rounded-full bg-[#e23845]" />
            Career insights
          </p>
          <h1 className="mt-3 max-w-[42.5rem] text-balance bg-linear-to-r from-white to-slate-300 bg-clip-text text-3xl font-semibold text-transparent sm:text-4xl">
            Make your next career move count.
          </h1>
          <p className="mt-3 max-w-xl text-pretty text-base text-slate-200">
            Practical advice for your job search, stronger applications and a more confident working life.
          </p>
        </div>
      </div>
    </header>
  )
}
