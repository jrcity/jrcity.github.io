'use client'

import { motion } from 'framer-motion'
import { Users, Building2, Globe2, Briefcase, Quote } from 'lucide-react'
import testimonialsData from '@/data/testimonials.json'

const stats = [
  {
    label: 'Years of Experience',
    value: '5+',
    icon: <Briefcase className="w-6 h-6 text-purple-400" />
  },
  {
    label: 'Production Systems Shipped',
    value: '12+',
    icon: <Building2 className="w-6 h-6 text-blue-400" />
  },
  {
    label: 'Users Served (Global)',
    value: '500k+',
    icon: <Globe2 className="w-6 h-6 text-green-400" />
  },
  {
    label: 'Happy Clients',
    value: '20+',
    icon: <Users className="w-6 h-6 text-orange-400" />
  }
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

        {/* Verified Testimonials (snapshot synced from Neon DB) */}
        {testimonials.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="mt-16"
          >
            <div className={`grid grid-cols-1 ${testimonials.length >= 3 ? 'md:grid-cols-2 lg:grid-cols-3' : testimonials.length === 2 ? 'md:grid-cols-2' : 'max-w-3xl mx-auto'} gap-6`}>
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-xl border border-gray-100 dark:border-gray-700 relative flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-full bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mb-5">
                      <Quote className="w-4 h-4 text-purple-400" />
                    </div>
                    <p className="text-sm md:text-base text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line mb-6">
                      {t.message}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
                    <h4 className="font-bold text-gray-900 dark:text-white">{t.name}</h4>
                    <p className="text-sm text-purple-500">
                      {t.role}
                      {t.role && t.company ? ' · ' : ''}
                      {t.company}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
