'use client'

import { motion } from 'framer-motion'
import { useState, useEffect, useCallback } from 'react'
import {
  Code2,
  Github,
  Loader2,
  LayoutGrid,
  List,
  Folder,
  FileCode2,
  ArrowLeft,
  ExternalLink,
  BookOpen,
  Star,
  GitFork,
  Copy,
  Check,
  Terminal,
} from 'lucide-react'
import { useGithubRepos } from '@/hooks/use-github-repos'
import type { Project } from '@/types/project'

type ViewMode = 'list' | 'grid'
type PanelTab = 'readme' | 'files'

interface RepoEntry {
  name: string
  path: string
  type: 'file' | 'dir' | 'symlink' | 'submodule'
  size: number
  download_url: string | null
  html_url: string
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: 'bg-blue-400',
  JavaScript: 'bg-yellow-400',
  Python: 'bg-green-400',
  Dart: 'bg-sky-400',
  PHP: 'bg-purple-400',
  'C++': 'bg-pink-400',
  Rust: 'bg-amber-600',
  Shell: 'bg-emerald-400',
  HTML: 'bg-orange-400',
  CSS: 'bg-indigo-400',
  Go: 'bg-cyan-400',
  Java: 'bg-red-400',
}

const USERNAME = process.env.NEXT_PUBLIC_GITHUB_USERNAME || 'jrcity'

function decodeBase64Utf8(b64: string): string {
  try {
    const cleaned = b64.replace(/\s/g, '')
    const binary = atob(cleaned)
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    return new TextDecoder('utf-8').decode(bytes)
  } catch {
    return ''
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function Sandbox() {
  const { repos, isLoading } = useGithubRepos(100)
  const [selectedRepo, setSelectedRepo] = useState<Project | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [tab, setTab] = useState<PanelTab>('readme')
  const [searchQuery, setSearchQuery] = useState('')

  const [readme, setReadme] = useState<string | null>(null)
  const [readmeLoading, setReadmeLoading] = useState(false)

  const [currentPath, setCurrentPath] = useState('')
  const [entries, setEntries] = useState<RepoEntry[]>([])
  const [entriesLoading, setEntriesLoading] = useState(false)
  const [activeFile, setActiveFile] = useState<{ name: string; path: string; content: string; url: string } | null>(null)
  const [fileLoading, setFileLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  useEffect(() => {
    if (repos.length > 0 && !selectedRepo) {
      setSelectedRepo(repos[0])
    }
  }, [repos, selectedRepo])

  // Allow ProjectCard "Explore" button to jump directly to a repo
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ repoName?: string }>).detail
      if (!detail?.repoName) return
      const target = repos.find((r) => r.repoName === detail.repoName)
      if (target) {
        setSelectedRepo(target)
        setTab('readme')
      }
    }
    window.addEventListener('sandbox:select-repo', handler)
    return () => window.removeEventListener('sandbox:select-repo', handler)
  }, [repos])

  const loadReadme = useCallback(async (repoName: string) => {
    setReadmeLoading(true)
    setReadme(null)
    setApiError(null)
    try {
      const res = await fetch(`https://api.github.com/repos/${USERNAME}/${repoName}/readme`, {
        headers: { Accept: 'application/vnd.github+json' },
      })
      if (res.status === 404) {
        setReadme(null)
        return
      }
      if (!res.ok) {
        throw new Error(`GitHub API returned ${res.status}`)
      }
      const data = await res.json()
      setReadme(data.content ? decodeBase64Utf8(data.content) : null)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to load README')
    } finally {
      setReadmeLoading(false)
    }
  }, [])

  const loadDirectory = useCallback(async (repoName: string, path: string) => {
    setEntriesLoading(true)
    setActiveFile(null)
    setApiError(null)
    try {
      const encoded = path
        ? `/${path.split('/').map(encodeURIComponent).join('/')}`
        : ''
      const res = await fetch(
        `https://api.github.com/repos/${USERNAME}/${repoName}/contents${encoded}`,
        { headers: { Accept: 'application/vnd.github+json' } }
      )
      if (!res.ok) {
        throw new Error(`GitHub API returned ${res.status}`)
      }
      const data = await res.json()
      if (Array.isArray(data)) {
        const sorted = [...data].sort((a, b) => {
          if (a.type === 'dir' && b.type !== 'dir') return -1
          if (a.type !== 'dir' && b.type === 'dir') return 1
          return a.name.localeCompare(b.name)
        })
        setEntries(sorted)
        setCurrentPath(path)
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to load repository files')
      setEntries([])
    } finally {
      setEntriesLoading(false)
    }
  }, [])

  const loadFile = useCallback(async (repoName: string, entry: RepoEntry) => {
    setFileLoading(true)
    setApiError(null)
    try {
      if (entry.size > 250_000) {
        setActiveFile({
          name: entry.name,
          path: entry.path,
          content: `File is ${formatBytes(entry.size)} (too large for inline preview). Open it directly on GitHub.`,
          url: entry.html_url,
        })
        return
      }
      const encoded = entry.path.split('/').map(encodeURIComponent).join('/')
      const res = await fetch(
        `https://api.github.com/repos/${USERNAME}/${repoName}/contents/${encoded}`,
        { headers: { Accept: 'application/vnd.github+json' } }
      )
      if (!res.ok) throw new Error(`GitHub API returned ${res.status}`)
      const data = await res.json()
      setActiveFile({
        name: entry.name,
        path: entry.path,
        content: data.content ? decodeBase64Utf8(data.content) : '(Binary or empty file)',
        url: entry.html_url,
      })
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to load file')
    } finally {
      setFileLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!selectedRepo?.repoName) return
    setCurrentPath('')
    setActiveFile(null)
    loadReadme(selectedRepo.repoName)
    loadDirectory(selectedRepo.repoName, '')
  }, [selectedRepo, loadReadme, loadDirectory])

  const handleGoUp = () => {
    if (!selectedRepo?.repoName) return
    if (activeFile) {
      setActiveFile(null)
      return
    }
    const parts = currentPath.split('/').filter(Boolean)
    parts.pop()
    loadDirectory(selectedRepo.repoName, parts.join('/'))
  }

  const handleCopy = async () => {
    const text = activeFile?.content || readme || ''
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable
    }
  }

  const getLangColor = (stack: string[]) => {
    for (const lang of stack) {
      if (LANG_COLORS[lang]) return LANG_COLORS[lang]
    }
    return 'bg-gray-400'
  }

  const filteredRepos = repos.filter((r) => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return (
      r.title.toLowerCase().includes(q) ||
      (r.repoName || '').toLowerCase().includes(q) ||
      r.stack.some((s) => s.toLowerCase().includes(q)) ||
      r.tags.some((t) => t.toLowerCase().includes(q))
    )
  })

  const repoName = selectedRepo?.repoName || ''
  const isWebRunnable =
    selectedRepo?.categories?.some((c) => ['web', 'fullstack', 'mobile'].includes(c)) &&
    !selectedRepo?.stack.includes('C++') &&
    !selectedRepo?.stack.includes('Rust') &&
    !selectedRepo?.stack.includes('Python')

  return (
    <section id="sandbox" className="py-20 bg-white dark:bg-gray-900/50 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Live Repository Explorer</h2>
          <p className="text-xl text-muted-foreground">
            Browse READMEs and source code directly in your browser — no sign-in required.
          </p>
        </motion.div>

        <div className="flex flex-col lg:flex-row gap-6 h-[720px]">
          {/* Repo Sidebar */}
          <div className="w-full lg:w-1/3 flex flex-col gap-3 bg-white dark:bg-gray-900/80 border border-purple-500/20 rounded-2xl p-4 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <Github className="w-5 h-5 text-purple-400" />
                <h3 className="text-lg font-bold">
                  Repositories <span className="text-xs font-normal text-muted-foreground">({filteredRepos.length})</span>
                </h3>
              </div>
              <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                <button
                  onClick={() => setViewMode('list')}
                  title="List view"
                  className={`p-1.5 rounded-md transition-all ${
                    viewMode === 'list' ? 'bg-purple-600 text-white shadow' : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  title="Grid view"
                  className={`p-1.5 rounded-md transition-all ${
                    viewMode === 'grid' ? 'bg-purple-600 text-white shadow' : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter repos or tech stack..."
              className="w-full px-3 py-2 text-sm rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="w-7 h-7 text-purple-500 animate-spin" />
                </div>
              ) : viewMode === 'list' ? (
                <div className="space-y-2">
                  {filteredRepos.map((repo) => (
                    <button
                      key={repo.id}
                      onClick={() => {
                        setSelectedRepo(repo)
                        setTab('readme')
                      }}
                      className={`w-full text-left p-3.5 rounded-xl transition-all flex flex-col gap-1.5 ${
                        selectedRepo?.id === repo.id
                          ? 'bg-purple-600/20 border border-purple-500/50 shadow-lg'
                          : 'bg-gray-100 dark:bg-gray-800/50 border border-transparent hover:bg-gray-200 dark:hover:bg-gray-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm truncate" title={repo.title}>
                          {repo.title}
                        </span>
                        <div className={`w-2 h-2 rounded-full shrink-0 ${getLangColor(repo.stack)}`} />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {repo.stack.slice(0, 3).map((tech, i) => (
                          <span
                            key={i}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-white dark:bg-gray-900/60 text-gray-600 dark:text-gray-400"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {filteredRepos.map((repo) => (
                    <button
                      key={repo.id}
                      onClick={() => {
                        setSelectedRepo(repo)
                        setTab('readme')
                      }}
                      className={`text-left p-3 rounded-xl transition-all flex flex-col gap-1.5 ${
                        selectedRepo?.id === repo.id
                          ? 'bg-purple-600/20 border border-purple-500/50 shadow-lg'
                          : 'bg-gray-100 dark:bg-gray-800/50 border border-transparent hover:bg-gray-200 dark:hover:bg-gray-800'
                      }`}
                    >
                      <div className={`w-2.5 h-2.5 rounded-full ${getLangColor(repo.stack)}`} />
                      <span className="text-xs font-semibold leading-tight line-clamp-2">{repo.title}</span>
                      {repo.stack[0] && (
                        <span className="text-[10px] text-gray-500">{repo.stack[0]}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Explorer Panel */}
          <div className="w-full lg:w-2/3 glass-effect rounded-2xl border border-blue-500/20 flex flex-col overflow-hidden bg-[#0d1117] text-gray-200">
            {/* Top Bar */}
            <div className="bg-gray-900/95 px-4 py-3 border-b border-gray-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Code2 className="w-5 h-5 text-purple-400 shrink-0" />
                <span className="font-bold text-sm truncate">
                  {selectedRepo ? `${USERNAME}/${repoName}` : 'Select a repository'}
                </span>
                {selectedRepo?.stats && (
                  <div className="hidden sm:flex items-center gap-2.5 text-xs text-gray-400 ml-2">
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-yellow-400" />
                      {selectedRepo.stats.stars ?? 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5 text-blue-400" />
                      {selectedRepo.stats.forks ?? 0}
                    </span>
                  </div>
                )}
              </div>

              {selectedRepo && (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={handleCopy}
                    title="Copy contents"
                    className="px-2.5 py-1.5 rounded-lg text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 flex items-center gap-1.5 transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  {selectedRepo.demo && (
                    <a
                      href={selectedRepo.demo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg text-xs bg-purple-600 hover:bg-purple-500 text-white flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Live
                    </a>
                  )}
                  <a
                    href={`https://github.dev/${USERNAME}/${repoName}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg text-xs bg-gray-800 hover:bg-gray-700 text-gray-200 flex items-center gap-1.5 transition-colors"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    VS Code Web
                  </a>
                  {isWebRunnable && (
                    <a
                      href={`https://stackblitz.com/github/${USERNAME}/${repoName}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg text-xs bg-blue-600/20 border border-blue-500/40 hover:bg-blue-600/30 text-blue-300 flex items-center gap-1.5 transition-colors"
                    >
                      StackBlitz
                    </a>
                  )}
                  <a
                    href={selectedRepo.github || `https://github.com/${USERNAME}/${repoName}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg text-xs bg-gray-800 hover:bg-gray-700 text-gray-200 flex items-center gap-1.5 transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" />
                    GitHub
                  </a>
                </div>
              )}
            </div>

            {/* Tabs */}
            <div className="bg-gray-900/60 px-4 border-b border-gray-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setTab('readme')}
                  className={`px-4 py-2.5 text-xs font-medium flex items-center gap-1.5 border-b-2 transition-colors ${
                    tab === 'readme'
                      ? 'border-purple-500 text-purple-300'
                      : 'border-transparent text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  README
                </button>
                <button
                  onClick={() => setTab('files')}
                  className={`px-4 py-2.5 text-xs font-medium flex items-center gap-1.5 border-b-2 transition-colors ${
                    tab === 'files'
                      ? 'border-purple-500 text-purple-300'
                      : 'border-transparent text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <Folder className="w-3.5 h-3.5" />
                  Files
                </button>
              </div>

              {tab === 'files' && (currentPath || activeFile) && (
                <button
                  onClick={handleGoUp}
                  className="text-xs text-purple-300 hover:text-purple-200 flex items-center gap-1 py-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-5 font-mono text-xs leading-relaxed">
              {apiError && (
                <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 font-sans text-xs">
                  {apiError} — you can still browse the full repo via the GitHub or VS Code Web buttons above.
                </div>
              )}

              {tab === 'readme' ? (
                readmeLoading ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 font-sans">
                    <Loader2 className="w-6 h-6 animate-spin text-purple-400 mb-2" />
                    Loading README...
                  </div>
                ) : readme ? (
                  <pre className="whitespace-pre-wrap break-words text-gray-300 font-mono text-[12px] leading-6">
                    {readme}
                  </pre>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500 font-sans text-center space-y-2">
                    <BookOpen className="w-10 h-10 opacity-40" />
                    <p>No README found for this repository.</p>
                    <button
                      onClick={() => setTab('files')}
                      className="text-purple-400 hover:underline text-sm"
                    >
                      Browse source files instead →
                    </button>
                  </div>
                )
              ) : fileLoading ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 font-sans">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-400 mb-2" />
                  Loading file...
                </div>
              ) : activeFile ? (
                <div>
                  <div className="mb-3 pb-2 border-b border-gray-800 flex items-center justify-between text-gray-400 font-sans">
                    <span className="truncate">{activeFile.path}</span>
                    <a
                      href={activeFile.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-400 hover:underline shrink-0 ml-3"
                    >
                      Open on GitHub →
                    </a>
                  </div>
                  <pre className="overflow-x-auto text-[12px] leading-5">
                    {activeFile.content.split('\n').map((line, i) => (
                      <div key={i} className="flex hover:bg-white/5">
                        <span className="select-none w-10 pr-3 text-right text-gray-600 shrink-0">
                          {i + 1}
                        </span>
                        <code className="whitespace-pre text-gray-200">{line}</code>
                      </div>
                    ))}
                  </pre>
                </div>
              ) : entriesLoading ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 font-sans">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-400 mb-2" />
                  Loading directory...
                </div>
              ) : (
                <div className="space-y-1 font-sans">
                  {currentPath && (
                    <div className="text-xs text-gray-500 pb-2 mb-2 border-b border-gray-800">
                      /{currentPath}
                    </div>
                  )}
                  {entries.map((entry) => (
                    <button
                      key={entry.path}
                      onClick={() =>
                        entry.type === 'dir'
                          ? loadDirectory(repoName, entry.path)
                          : loadFile(repoName, entry)
                      }
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/5 text-left transition-colors"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        {entry.type === 'dir' ? (
                          <Folder className="w-4 h-4 text-blue-400 shrink-0" />
                        ) : (
                          <FileCode2 className="w-4 h-4 text-gray-400 shrink-0" />
                        )}
                        <span className="text-sm text-gray-200 truncate">{entry.name}</span>
                      </span>
                      {entry.type !== 'dir' && (
                        <span className="text-[11px] text-gray-500 shrink-0 ml-2">
                          {formatBytes(entry.size)}
                        </span>
                      )}
                    </button>
                  ))}
                  {entries.length === 0 && (
                    <p className="text-gray-500 text-sm text-center py-8">No files found.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
