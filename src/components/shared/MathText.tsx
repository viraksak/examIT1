import katex from 'katex'
import { ImageOff, X, ZoomIn } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { ErdDiagram } from '@/components/shared/ErdDiagram'
import { cn } from '@/lib/utils'

interface Segment {
  type: 'text' | 'inline-math' | 'block-math' | 'image' | 'code-block' | 'inline-code' | 'erd'
  content: string
  alt?: string
  lang?: string
}

// Matches fenced code blocks (```sql, ```erd, ```), Markdown images ![alt](url),
// shorthand [img: url], KaTeX math delimiters, and inline code `...`
const RICH_TOKEN_REGEX =
  /(```([a-zA-Z0-9_-]*)\s*\n?([\s\S]*?)```|!\[([^\]]*)\]\(([^)\s]+)\)|\[(?:img|image)\s*:\s*([^\]]+)\]|(?:\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)([^$\n]+?)(?<!\s)\$)|`([^`\n]+)`)/gi

const SQL_START_RE = /^\s*(?:\(?\s*SELECT|DELETE|UPDATE|INSERT|CREATE|ALTER|DROP|WITH|GRANT|REVOKE|DENY|REMOVE)\b/i

const SQL_KEYWORD_RE =
  /\b(SELECT|DISTINCT|FROM|WHERE|NATURAL\s+JOIN|INNER\s+JOIN|LEFT\s+JOIN|RIGHT\s+JOIN|FULL\s+JOIN|CROSS\s+JOIN|JOIN|ON|GROUP\s+BY|HAVING|ORDER\s+BY|UNION|INTERSECT|EXCEPT|MINUS|DELETE|UPDATE|SET|INSERT|INTO|VALUES|AND|OR|NOT|IN|EXISTS|ALL|ANY|AS|IS|NULL|LIKE|BETWEEN|ASC|DESC|LIMIT|CREATE|TABLE|ALTER|DROP|PRIMARY\s+KEY|GRANT|REVOKE|DENY|REMOVE|WITH\s+GRANT\s+OPTION|CASCADE|PUBLIC|TO|VIEW|COUNT|SUM|AVG|MIN|MAX|YEAR|GETDATE)\b/gi

function formatSqlReadable(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed.includes('\n')) {
    return trimmed
  }

  // Split multiple SQL statements separated by ';' onto separate lines
  let formatted = trimmed.replace(/;\s+(?=(?:SELECT|DELETE|UPDATE|INSERT|CREATE|ALTER|DROP)\b)/gi, ';\n\n')

  // Break top-level SQL clauses onto clean lines (avoiding breaking inside parentheses)
  let depth = 0
  let result = ''
  let i = 0
  const clauses = [
    'FROM ',
    'WHERE ',
    'GROUP BY ',
    'HAVING ',
    'ORDER BY ',
    'NATURAL JOIN ',
    'INNER JOIN ',
    'LEFT JOIN ',
    'RIGHT JOIN ',
    'JOIN ',
    'SET ',
    'VALUES ',
  ]

  while (i < formatted.length) {
    const ch = formatted[i]
    if (ch === '(') depth += 1
    else if (ch === ')' && depth > 0) depth -= 1

    if (depth === 0 && i > 0 && formatted[i - 1] === ' ') {
      const rest = formatted.slice(i)
      const upperRest = rest.toUpperCase()
      const matchedClause = clauses.find((c) => upperRest.startsWith(c))
      if (matchedClause) {
        result = result.trimEnd() + '\n' + rest.slice(0, matchedClause.length)
        i += matchedClause.length
        continue
      }
    }

    result += ch
    i += 1
  }

  return result
}

function renderHighlightedSql(code: string): ReactNode {
  const parts: ReactNode[] = []
  let lastIndex = 0
  let key = 0

  for (const match of code.matchAll(SQL_KEYWORD_RE)) {
    const start = match.index ?? 0
    if (start > lastIndex) {
      parts.push(<span key={key++}>{code.slice(lastIndex, start)}</span>)
    }
    parts.push(
      <span key={key++} className="font-bold text-[var(--accent)]">
        {match[0]}
      </span>,
    )
    lastIndex = start + match[0].length
  }

  if (lastIndex < code.length) {
    parts.push(<span key={key++}>{code.slice(lastIndex)}</span>)
  }

  return parts
}

function SqlCodeBlock({ code, isSql }: { code: string; isSql: boolean }) {
  const formatted = isSql ? formatSqlReadable(code) : code.trim()
  return (
    <pre className="block my-2 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] px-3.5 py-2.5 text-xs sm:text-[13px] font-mono leading-relaxed overflow-x-auto text-[var(--fg)] whitespace-pre text-left">
      <code>{isSql ? renderHighlightedSql(formatted) : formatted}</code>
    </pre>
  )
}

function ExamImage({
  src,
  alt,
  onZoom,
}: {
  src: string
  alt: string
  onZoom: () => void
}) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <span className="inline-flex items-center gap-2 my-2 px-3 py-2 rounded-xl bg-[var(--surface-subtle)] border border-dashed border-[var(--border)] text-xs text-[var(--muted)]">
        <ImageOff className="h-3.5 w-3.5 shrink-0" />
        <span>Diagram image missing: {src}</span>
      </span>
    )
  }

  return (
    <span className="block my-3">
      <span className="relative inline-block max-w-full rounded-2xl border border-[var(--border)] bg-white p-2 shadow-sm group">
        <img
          src={src}
          alt={alt}
          loading="eager"
          decoding="sync"
          onError={() => setFailed(true)}
          className="max-h-[260px] sm:max-h-[320px] max-w-full h-auto rounded-xl object-contain mx-auto"
        />
        <button
          type="button"
          aria-label="Zoom diagram"
          title="View full size"
          onClick={(e) => {
            e.stopPropagation()
            onZoom()
          }}
          className="print:hidden absolute top-3 right-3 h-8 w-8 rounded-xl bg-black/60 text-white flex items-center justify-center opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
      </span>
    </span>
  )
}

function parseRichSegments(input: string): Segment[] {
  const segments: Segment[] = []
  let lastIndex = 0

  for (const match of input.matchAll(RICH_TOKEN_REGEX)) {
    const start = match.index ?? 0
    if (start > lastIndex) {
      segments.push({ type: 'text', content: input.slice(lastIndex, start) })
    }

    const token = match[0]
    if (token.startsWith('```')) {
      const lang = (match[2] || '').trim().toLowerCase()
      const body = (match[3] || '').trim()
      if (lang === 'erd') {
        segments.push({ type: 'erd', content: body })
      } else {
        segments.push({ type: 'code-block', lang, content: body })
      }
    } else if (match[5]) {
      // Markdown image: ![alt](url)
      segments.push({
        type: 'image',
        content: match[5].trim(),
        alt: (match[4] || 'Exam diagram').trim(),
      })
    } else if (match[6]) {
      // Shorthand: [img: url] or [image: url]
      segments.push({
        type: 'image',
        content: match[6].trim(),
        alt: 'Exam diagram',
      })
    } else if (match[8] !== undefined) {
      segments.push({ type: 'inline-code', content: match[8] })
    } else if (token.startsWith('$$') && token.endsWith('$$')) {
      segments.push({ type: 'block-math', content: token.slice(2, -2).trim() })
    } else if (token.startsWith('\\[') && token.endsWith('\\]')) {
      segments.push({ type: 'block-math', content: token.slice(2, -2).trim() })
    } else if (token.startsWith('\\(') && token.endsWith('\\)')) {
      segments.push({ type: 'inline-math', content: token.slice(2, -2).trim() })
    } else if (token.startsWith('$') && token.endsWith('$')) {
      segments.push({ type: 'inline-math', content: token.slice(1, -1).trim() })
    }

    lastIndex = start + token.length
  }

  if (lastIndex < input.length) {
    segments.push({ type: 'text', content: input.slice(lastIndex) })
  }

  return segments
}

export function MathText({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  const segments = useMemo(() => parseRichSegments(text || ''), [text])
  const [zoomedImg, setZoomedImg] = useState<{ src: string; alt: string } | null>(null)

  // If the entire text is a standalone SQL query (e.g. an answer option like SELECT ... FROM ...),
  // render it directly as a formatted SQL code block.
  const isStandaloneSql =
    segments.length === 1 &&
    segments[0].type === 'text' &&
    SQL_START_RE.test(segments[0].content) &&
    /\b(?:FROM|SET|INTO|TABLE|TO|ON)\b/i.test(segments[0].content)

  if (isStandaloneSql) {
    return (
      <span className={cn('block w-full', className)}>
        <SqlCodeBlock code={segments[0].content} isSql />
      </span>
    )
  }

  return (
    <>
      <span className={cn('leading-relaxed break-words whitespace-pre-line', className)}>
        {segments.map((segment, index) => {
          if (segment.type === 'text') {
            return <span key={index}>{segment.content}</span>
          }

          if (segment.type === 'erd') {
            return <ErdDiagram key={index} spec={segment.content} />
          }

          if (segment.type === 'code-block') {
            const isSql =
              segment.lang === 'sql' ||
              (!segment.lang && SQL_START_RE.test(segment.content))
            return <SqlCodeBlock key={index} code={segment.content} isSql={isSql} />
          }

          if (segment.type === 'inline-code') {
            return (
              <code
                key={index}
                className="px-1.5 py-0.5 rounded-md bg-[var(--surface-subtle)] border border-[var(--border)] text-[0.88em] font-mono text-[var(--fg)]"
              >
                {segment.content}
              </code>
            )
          }

          if (segment.type === 'image') {
            const alt = segment.alt || 'Exam diagram'
            return (
              <ExamImage
                key={index}
                src={segment.content}
                alt={alt}
                onZoom={() => setZoomedImg({ src: segment.content, alt })}
              />
            )
          }

          try {
            const html = katex.renderToString(segment.content, {
              displayMode: segment.type === 'block-math',
              throwOnError: false,
              strict: 'ignore',
            })
            if (segment.type === 'block-math') {
              return (
                <span
                  key={index}
                  className="block my-2 max-w-full overflow-x-auto"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              )
            }
            const isLongFormula = segment.content.length > 26
            return (
              <span
                key={index}
                className={
                  isLongFormula
                    ? 'inline-block max-w-full overflow-x-auto align-middle py-0.5'
                    : undefined
                }
                dangerouslySetInnerHTML={{ __html: html }}
              />
            )
          } catch {
            return (
              <code
                key={index}
                className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-xs font-mono"
              >
                {segment.content}
              </code>
            )
          }
        })}
      </span>

      {/* Full-size Diagram Lightbox */}
      {zoomedImg ? (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={zoomedImg.alt}
          onClick={(e) => {
            e.stopPropagation()
            setZoomedImg(null)
          }}
        >
          <button
            type="button"
            aria-label="Close diagram preview"
            onClick={(e) => {
              e.stopPropagation()
              setZoomedImg(null)
            }}
            className="fixed top-4 right-4 h-10 w-10 rounded-xl bg-white/90 text-[#292B36] flex items-center justify-center shadow-lg cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={zoomedImg.src}
            alt={zoomedImg.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[95vw] rounded-2xl bg-white p-2 shadow-2xl object-contain"
          />
        </div>
      ) : null}
    </>
  )
}
