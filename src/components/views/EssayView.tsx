import type { BlogPost } from '../../data/blogPosts'
import type { ShellText } from '../../data/shellText'
import { fill } from '../../data/shellText'
import type { Language } from '../../data/translations'
import { readingMinutes } from '../../lib/content'
import { DocBody, DocTitle, PrevNext } from '../doc/Doc'

interface EssayViewProps {
  post: BlogPost
  /** Published essays, newest first */
  posts: BlogPost[]
  lang: Language
  shell: ShellText
}

/** blog/<id>.md: calm long-form reading. */
export default function EssayView({ post, posts, lang, shell }: EssayViewProps) {
  const index = posts.indexOf(post)
  const newer = posts[index - 1]
  const older = posts[index + 1]

  return (
    <DocBody>
      <DocTitle
        title={post.title}
        kicker={`${post.date} · ${post.category} · ${fill(shell.minRead, { n: readingMinutes(post, lang) })}`}
      >
        <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-muted">
          {post.tags.map((tag) => (
            <span key={tag}>#{tag.replace(/\s+/g, '-').toLowerCase()}</span>
          ))}
        </p>
      </DocTitle>

      <div className="prose-body max-w-[64ch] border-t border-line pt-8">
        {post.paragraphs.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>

      <PrevNext
        prev={older && { to: { view: 'essay', id: older.id }, label: older.title, caption: shell.older }}
        next={newer && { to: { view: 'essay', id: newer.id }, label: newer.title, caption: shell.newer }}
      />
    </DocBody>
  )
}
