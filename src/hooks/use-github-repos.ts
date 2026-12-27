import { useState, useEffect } from 'react'
import type { Project } from '@/types/project'

interface UseGithubReposReturn {
  repos: Project[]
  isLoading: boolean
  isError: boolean
  errorMessage: string | null
  meta: {
    count: number
    rateLimit: {
      limit: string
      remaining: string
      reset: string
    }
  } | null
}

const KNOWN_CATEGORIES = new Set([
  'fullstack',
  'web',
  'mobile',
  'api',
  'ai',
  'web3',
  'robotics-iot',
  'cli-tools',
])

const EXCLUDED_REPOS = new Set([
  'my-portfolio',
  'jrcity.github.io',
  'jrcity',
  'scripture',
])

const TOPIC_DISPLAY_MAP: Record<string, string> = {
  nextjs: 'Next.js',
  nodejs: 'Node.js',
  nestjs: 'NestJS',
  reactjs: 'React',
  react: 'React',
  'react-native': 'React Native',
  typescript: 'TypeScript',
  javascript: 'JavaScript',
  python: 'Python',
  cpp: 'C++',
  php: 'PHP',
  rust: 'Rust',
  dart: 'Dart',
  flutter: 'Flutter',
  expo: 'Expo',
  firebase: 'Firebase',
  prisma: 'Prisma',
  sqlite: 'SQLite',
  docker: 'Docker',
  ros2: 'ROS 2',
  moveit2: 'MoveIt 2',
  esp32: 'ESP32-S3',
  'esp-now': 'ESP-NOW',
  mqtt: 'MQTT',
  leaflet: 'Leaflet',
  soroban: 'Soroban',
  stellar: 'Stellar',
  vite: 'Vite',
  llm: 'LLM',
  'local-llm': 'Local LLM',
  'computer-vision': 'Computer Vision',
  'smart-contracts': 'Smart Contracts',
  'offline-first': 'Offline-First',
  'camara-api': 'CAMARA API',
  hyprland: 'Hyprland',
  archlinux: 'Arch Linux',
  microservices: 'Microservices',
  'rest-api': 'REST API',
}

const formatTitle = (name: string): string =>
  name
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .replace(/\bRos\b/g, 'ROS')
    .replace(/\bDof\b/g, 'DOF')
    .replace(/\bApi\b/g, 'API')
    .replace(/\bRn\b/g, 'RN')
    .replace(/\bPpfn\b/g, 'PPFN')
    .replace(/\bWecs\b/g, 'WECS')
    .replace(/\bAdtc\b/g, 'ADTC')
    .replace(/\bVid\b/g, 'VID')
    .replace(/\bIq\b/g, 'IQ')

const transformGithubRepoToProject = (repo: any): Project => {
  const topics: string[] = Array.isArray(repo.topics)
    ? repo.topics.map((t: string) => String(t).toLowerCase())
    : []

  const getCategories = (): string[] => {
    const matched = topics.filter((t) => KNOWN_CATEGORIES.has(t))
    if (topics.includes('backend') && !matched.includes('api')) {
      matched.push('api')
    }
    if (matched.length > 0) return Array.from(new Set(matched))

    const desc = repo.description?.toLowerCase() || ''
    const name = repo.name.toLowerCase()
    const inferred: string[] = []
    if (desc.includes('api') || name.includes('api') || desc.includes('backend')) inferred.push('api')
    if (desc.includes('mobile') || repo.language === 'Dart' || name.includes('mobile')) inferred.push('mobile')
    if (repo.language === 'TypeScript' || repo.language === 'JavaScript') inferred.push('web')
    if (repo.language === 'Python') inferred.push('ai')
    if (repo.language === 'Rust') inferred.push('web3')
    if (repo.language === 'C++') inferred.push('robotics-iot')
    if (repo.language === 'Shell') inferred.push('cli-tools')
    return inferred.length > 0 ? Array.from(new Set(inferred)) : ['web']
  }

  const getTechStack = (): string[] => {
    const stack: string[] = []
    if (repo.language) stack.push(repo.language)

    for (const topic of topics) {
      if (KNOWN_CATEGORIES.has(topic)) continue
      const mapped = TOPIC_DISPLAY_MAP[topic]
      if (mapped) stack.push(mapped)
    }

    const name = repo.name.toLowerCase()
    if (stack.length <= 1) {
      if (name.includes('next')) stack.push('Next.js')
      if (name.includes('react')) stack.push('React')
      if (name.includes('node')) stack.push('Node.js')
      if (name.includes('nest')) stack.push('NestJS')
      if (name.includes('laravel')) stack.push('Laravel')
    }

    return Array.from(new Set(stack)).slice(0, 5)
  }

  const categories = getCategories()

  return {
    id: String(repo.id),
    repoName: repo.name,
    defaultBranch: repo.default_branch || 'main',
    title: formatTitle(repo.name),
    description:
      repo.description ||
      (topics.length > 0
        ? `Built with ${getTechStack().join(', ')}. Explore the architecture and source code inside the interactive sandbox.`
        : 'Open-source repository — inspect the README and source files in the interactive sandbox.'),
    image: `https://opengraph.githubassets.com/1/${repo.full_name}`,
    stack: getTechStack(),
    category: categories[0],
    categories,
    tags: topics,
    github: repo.html_url,
    demo: repo.homepage || null,
    featured: repo.stargazers_count > 0 || !repo.archived,
    stats: {
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      lastUpdated: repo.updated_at,
    },
  }
}

export const useGithubRepos = (limit: number = 100): UseGithubReposReturn => {
  const [repos, setRepos] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [meta, setMeta] = useState<UseGithubReposReturn['meta']>(null)

  useEffect(() => {
    const fetchRepos = async () => {
      try {
        setIsLoading(true)
        setIsError(false)

        const username = process.env.NEXT_PUBLIC_GITHUB_USERNAME || 'jrcity'
        const perPage = Math.min(Math.max(limit, 1), 100)
        const url = `https://api.github.com/users/${username}/repos?sort=updated&per_page=${perPage}`

        const response = await fetch(url, {
          headers: { Accept: 'application/vnd.github+json' },
        })

        if (!response.ok) {
          throw new Error(`GitHub API error! status: ${response.status}`)
        }

        const data = await response.json()

        const transformedRepos = data
          .filter(
            (repo: any) =>
              !repo.archived &&
              !repo.fork &&
              !EXCLUDED_REPOS.has(String(repo.name).toLowerCase())
          )
          .map(transformGithubRepoToProject)

        setRepos(transformedRepos)
        setMeta({
          count: transformedRepos.length,
          rateLimit: {
            limit: response.headers.get('x-ratelimit-limit') || '0',
            remaining: response.headers.get('x-ratelimit-remaining') || '0',
            reset: response.headers.get('x-ratelimit-reset') || '0',
          },
        })
      } catch (error) {
        setIsError(true)
        setErrorMessage(error instanceof Error ? error.message : 'Unknown error occurred')
      } finally {
        setIsLoading(false)
      }
    }

    fetchRepos()
  }, [limit])

  return { repos, isLoading, isError, errorMessage, meta }
}
