import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { remark } from 'remark'
import html from 'remark-html'

const BLOG_DIR = path.join(process.cwd(), 'src', 'content', 'blog')

export interface PostMeta {
  slug: string
  title: string
  description: string
  date: string
  tags: string[]
}

export interface Post extends PostMeta {
  contentHtml: string
}

export function getAllSlugs(): string[] {
  if (!fs.existsSync(BLOG_DIR)) return []
  return fs
    .readdirSync(BLOG_DIR)
    .filter((file) => file.endsWith('.md'))
    .map((file) => file.replace(/\.md$/, ''))
}

export async function getPostMetas(): Promise<PostMeta[]> {
  const slugs = getAllSlugs()
  const posts = slugs.map((slug) => {
    const filePath = path.join(BLOG_DIR, `${slug}.md`)
    const raw = fs.readFileSync(filePath, 'utf8')
    const { data } = matter(raw)

    return {
      slug,
      title: String(data.title ?? slug),
      description: String(data.description ?? ''),
      date: data.date ? new Date(String(data.date)).toISOString() : '',
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    }
  })

  return posts.sort((a, b) => {
    const dateA = a.date ? new Date(a.date).getTime() : 0
    const dateB = b.date ? new Date(b.date).getTime() : 0
    return dateB - dateA
  })
}

export async function getPost(slug: string): Promise<Post | null> {
  const filePath = path.join(BLOG_DIR, `${slug}.md`)
  if (!fs.existsSync(filePath)) return null

  const raw = fs.readFileSync(filePath, 'utf8')
  const { data, content } = matter(raw)
  const processed = await remark().use(html).process(content)

  return {
    slug,
    title: String(data.title ?? slug),
    description: String(data.description ?? ''),
    date: data.date ? new Date(String(data.date)).toISOString() : '',
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    contentHtml: processed.toString(),
  }
}

export function formatDate(isoDate: string): string {
  if (!isoDate) return ''
  return new Date(isoDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function readingTime(contentHtml: string): string {
  const words = contentHtml.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length
  return `${Math.max(1, Math.round(words / 200))} min read`
}
