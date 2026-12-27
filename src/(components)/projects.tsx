'use client'

import { motion } from 'framer-motion'
import { useState, useEffect, useMemo } from 'react'
import { privateProjects } from '@/constants/projects'
import type { Project } from '@/types/project'
import ProjectFilter from './project-filter'
import ProjectCard from './project-card'
import { useGithubRepos } from '@/hooks/use-github-repos'

const getProjectCategories = (project: Project): string[] => {
  if (project.categories && project.categories.length > 0) return project.categories
  return project.category ? [project.category] : []
}

export default function Projects() {
  const [filter, setFilter] = useState('all')
  const [displayedProjects, setDisplayedProjects] = useState<Project[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 9
  const { repos: githubRepos, isLoading, isError, errorMessage } = useGithubRepos(100)

  // Combine featured case studies first, then all active GitHub repos
  const allProjects = useMemo(
    () => [...(privateProjects || []), ...(githubRepos || [])],
    [githubRepos]
  )

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allProjects.length }
    for (const project of allProjects) {
      for (const cat of getProjectCategories(project)) {
        counts[cat] = (counts[cat] || 0) + 1
      }
    }
    return counts
  }, [allProjects])

  const filteredProjects = useMemo(
    () =>
      filter === 'all'
        ? allProjects
        : allProjects.filter((project) => getProjectCategories(project).includes(filter)),
    [filter, allProjects]
  )

  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage)

  useEffect(() => {
    setCurrentPage(1)
  }, [filter])

  useEffect(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    setDisplayedProjects(filteredProjects.slice(startIndex, endIndex))
  }, [filteredProjects, currentPage])

  return (
    <section id="projects" className="py-20 gradient-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Featured Projects</h2>
          <p className="text-xl text-muted-foreground">
            {allProjects.length} case studies &amp; active GitHub repositories synced live
          </p>
        </motion.div>

        <ProjectFilter currentFilter={filter} onFilterChange={setFilter} counts={categoryCounts} />

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-8 mb-6">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500 mx-auto" />
            <p className="mt-3 text-sm text-muted-foreground">Loading GitHub repositories...</p>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="text-center py-6 mb-8">
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 max-w-md mx-auto">
              <p className="text-red-400 text-sm">
                Could not load live GitHub repositories
                {errorMessage && (
                  <span className="block mt-1 text-xs opacity-75">{errorMessage}</span>
                )}
              </p>
              <p className="text-gray-600 dark:text-gray-400 text-xs mt-2">
                Showing {privateProjects?.length || 0} featured case studies
              </p>
            </div>
          </div>
        )}

        {/* Projects Grid */}
        {displayedProjects.length > 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12"
          >
            {displayedProjects.map((project, index) => (
              <motion.div
                key={`${project.id}-${index}`}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.05, 0.3) }}
              >
                <ProjectCard project={project} />
              </motion.div>
            ))}
          </motion.div>
        ) : !isLoading ? (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">No projects found for the current filter.</p>
          </div>
        ) : null}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex flex-wrap justify-center items-center gap-3 mt-8">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 disabled:opacity-50 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              Previous
            </button>

            <div className="flex flex-wrap gap-2 justify-center">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-10 h-10 rounded-lg font-medium transition-all ${
                    currentPage === page
                      ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {page}
                </button>
              ))}
            </div>

            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 disabled:opacity-50 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
