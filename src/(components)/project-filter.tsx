'use client'

import { motion } from 'framer-motion'

export interface FilterOption {
  id: string
  label: string
  count?: number
}

interface ProjectFilterProps {
  currentFilter: string
  onFilterChange: (filter: string) => void
  counts?: Record<string, number>
}

const filters: FilterOption[] = [
  { id: 'all', label: 'All Projects' },
  { id: 'fullstack', label: 'Full Stack' },
  { id: 'web', label: 'Web App' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'api', label: 'API & Backend' },
  { id: 'ai', label: 'AI & LLM' },
  { id: 'web3', label: 'Web3' },
  { id: 'robotics-iot', label: 'Robotics & IoT' },
  { id: 'cli-tools', label: 'Tools & CLI' },
]

export default function ProjectFilter({ currentFilter, onFilterChange, counts }: ProjectFilterProps) {
  return (
    <div className="flex flex-wrap justify-center gap-3 mb-12">
      {filters.map((filter) => {
        const count = counts?.[filter.id]
        if (filter.id !== 'all' && counts && !count) return null
        return (
          <motion.button
            key={filter.id}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onFilterChange(filter.id)}
            className={`px-5 py-2 rounded-full glass-effect transition-all text-sm font-medium flex items-center gap-2 ${
              currentFilter === filter.id
                ? 'bg-purple-600/25 text-purple-300 border border-purple-500/40'
                : 'hover:bg-purple-500/10 text-gray-700 dark:text-gray-300'
            }`}
          >
            <span>{filter.label}</span>
            {typeof count === 'number' && (
              <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-black/10 dark:bg-white/10">
                {count}
              </span>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}
