'use client'

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, Building2, Globe2, Briefcase, Quote, ChevronLeft, ChevronRight } from 'lucide-react'
import testimonialsData from '@/data/testimonials.json'

const stats = [
  {
    label: 'Years of Experience',
    value: '5+',
    icon: <Briefcase className="w-6 h-6 text-purple-400" />,
  },
  {
    label: 'Production Systems Shipped',
    value: '12+',
    icon: <Building2 className="w-6 h-6 text-blue-400" />,
  },
  {
    label: 'Users Served (Global)',
    value: '500k+',
    icon: <Globe2 className="w-6 h-6 text-green-400" />,
  },
  {
    label: 'Happy Clients',
    value: '20+',
    icon: <Users className="w-6 h-6 text-orange-400" />,
  },
]

type Testimonial = {
  id: string
  name: string
  role: string | null
  company: string | null
  message: string
  createdAt: string
}

const testimonials: Testimonial[] = testimonialsData

/**
 * Splits long testimonials cleanly at paragraph (or sentence) boundaries
 * so each page fits comfortably inside a 300px card with zero clipping.
 */
function paginateMessage(message: string, maxChars = 340): string[] {
  const paragraphs = message
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)

  if (paragraphs.length === 0) return ['']

  const pages: string[] = []

  for (const para of paragraphs) {
    if (para.length <= maxChars) {
      // Merge short consecutive paragraphs if they fit comfortably together
      if (pages.length > 0 && pages[pages.length - 1].length + 2 + para.length <= maxChars) {
        pages[pages.length - 1] += `\n\n${para}`
      } else {
        pages.push(para)
      }
      continue
    }

    // Fallback: split very long single paragraphs on sentence boundaries
    const sentences = para.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [para]
    let buffer = ''
    for (const sentence of sentences) {
      const s = sentence.trim()
      if (!s) continue
      if (buffer && buffer.length + 1 + s.length > maxChars) {
        pages.push(buffer)
        buffer = s
      } else {
        buffer = buffer ? `${buffer} ${s}` : s
      }
    }
    if (buffer) pages.push(buffer)
  }

  return pages
}

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  const pages = useMemo(() => paginateMessage(testimonial.message), [testimonial.message])
  const [page, setPage] = useState(0)
  const [direction, setDirection] = useState<1 | -1>(1)

  const hasMultiplePages = pages.length > 1
  const currentText = pages[page] ?? ''
  const isLastPage = page === pages.length - 1

  const goToPage = (next: number, dir: 1 | -1) => {
    setDirection(dir)
    setPage(next)
  }

  const handleNext = () => {
    if (!hasMultiplePages) return
    goToPage((page + 1) % pages.length, 1)
  }

  const handlePrev = () => {
    if (!hasMultiplePages) return
    goToPage((page - 1 + pages.length) % pages.length, -1)
  }

  const name = testimonial.name.trim()
  const role = testimonial.role?.trim()
  const company = testimonial.company?.trim()

  return (
    <div className="relative h-[300px] max-h-[300px] [perspective:1200px]">
      {/* Stacked paper layers behind multi-page testimonials */}
      {hasMultiplePages && (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-x-2 -bottom-1.5 top-2 rounded-2xl bg-gray-200/80 dark:bg-gray-800/70 border border-gray-300/70 dark:border-gray-700/70 shadow-sm pointer-events-none"
          />
          {pages.length > 2 && (
            <div
              aria-hidden="true"
              className="absolute inset-x-4 -bottom-3 top-4 rounded-2xl bg-gray-300/60 dark:bg-gray-800/45 border border-gray-300/50 dark:border-gray-700/50 pointer-events-none"
            />
          )}
        </>
      )}

      {/* Animated paper sheet */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={page}
          initial={{
            rotateY: direction > 0 ? 75 : -75,
            opacity: 0.35,
            scale: 0.98,
          }}
          animate={{
            rotateY: 0,
            opacity: 1,
            scale: 1,
          }}
          exit={{
            rotateY: direction > 0 ? -75 : 75,
            opacity: 0.25,
            scale: 0.98,
          }}
          transition={{ duration: 0.32, ease: [0.4, 0, 0.2, 1] }}
          style={{ transformOrigin: 'left center', backfaceVisibility: 'hidden' }}
          onClick={hasMultiplePages ? handleNext : undefined}
          role={hasMultiplePages ? 'button' : undefined}
          tabIndex={hasMultiplePages ? 0 : undefined}
          onKeyDown={
            hasMultiplePages
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
                    e.preventDefault()
                    handleNext()
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault()
                    handlePrev()
                  }
                }
              : undefined
          }
          aria-label={
            hasMultiplePages
              ? `Testimonial from ${name}, page ${page + 1} of ${pages.length}. Click to flip page.`
              : undefined
          }
          className={`relative z-10 h-[300px] max-h-[300px] bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-xl border border-gray-200 dark:border-gray-700 flex flex-col justify-between overflow-hidden select-none ${
            hasMultiplePages ? 'cursor-pointer hover:border-purple-500/40 transition-colors' : ''
          }`}
        >
          {/* Folded paper corner cue on multi-page cards */}
          {hasMultiplePages && (
            <div
              aria-hidden="true"
              className="absolute bottom-0 right-0 w-7 h-7 pointer-events-none"
              style={{
                background:
                  'linear-gradient(135deg, transparent 49%, rgba(168, 85, 247, 0.25) 50%, rgba(147, 51, 234, 0.45) 100%)',
                borderTopLeftRadius: '6px',
              }}
            />
          )}

          {/* Top row: quote icon + page counter */}
          <div className="flex items-center justify-between mb-3 shrink-0">
            <div className="w-8 h-8 rounded-full bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
              <Quote className="w-3.5 h-3.5 text-purple-400" />
            </div>

            {hasMultiplePages && (
              <span className="text-[11px] font-medium text-purple-500 dark:text-purple-300 bg-purple-500/10 border border-purple-500/20 px-2.5 py-0.5 rounded-full">
                {page + 1} / {pages.length}
              </span>
            )}
          </div>

          {/* Body text — scrollable safeguard on very narrow mobile screens */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 custom-scrollbar">
            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
              {page === 0 ? '“' : '…'}
              {currentText}
              {isLastPage ? '”' : '…'}
            </p>
          </div>

          {/* Footer: author + page turn controls */}
          <div className="pt-3 mt-3 border-t border-gray-100 dark:border-gray-700 flex items-end justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h4 className="font-bold text-sm text-gray-900 dark:text-white truncate">{name}</h4>
              <p className="text-xs text-purple-500 truncate">
                {role}
                {role && company ? ' · ' : ''}
                {company}
              </p>
            </div>

            {hasMultiplePages && (
              <div
                className="flex items-center gap-1 shrink-0 mr-3"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous page"
                  className="p-1 rounded-full bg-gray-100 dark:bg-gray-700/70 hover:bg-purple-500/20 text-gray-600 dark:text-gray-300 hover:text-purple-400 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Flip to next page"
                  className="px-2 py-1 rounded-full bg-purple-500/15 hover:bg-purple-500/25 text-purple-600 dark:text-purple-300 text-[11px] font-medium flex items-center gap-0.5 transition-colors"
                >
                  <span>{isLastPage ? 'Start' : 'Flip'}</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

export default function SocialProof() {
  return (
    <section className="py-20 relative overflow-hidden bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Proven <span className="text-gradient">Impact</span>
          </h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Metrics and recommendations from teams I&apos;ve shipped production systems with.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-16">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
              className="glass-effect rounded-2xl p-6 text-center group hover:bg-gray-100 dark:hover:bg-gray-800/80 transition-colors border border-gray-200 dark:border-gray-800"
            >
              <div className="mx-auto w-12 h-12 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center mb-4 shadow-sm border border-gray-100 dark:border-gray-700 group-hover:scale-110 transition-transform">
                {stat.icon}
              </div>
              <h3 className="text-3xl md:text-4xl font-bold mb-2 text-gray-900 dark:text-white">
                {stat.value}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Verified Testimonials (300px paper-flip cards, synced from Neon DB) */}
        {testimonials.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="mt-16"
          >
            <div
              className={`grid grid-cols-1 ${
                testimonials.length >= 3
                  ? 'md:grid-cols-2 lg:grid-cols-3'
                  : testimonials.length === 2
                    ? 'md:grid-cols-2'
                    : 'max-w-3xl mx-auto'
              } gap-8 pb-4`}
            >
              {testimonials.map((t) => (
                <TestimonialCard key={t.id} testimonial={t} />
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
