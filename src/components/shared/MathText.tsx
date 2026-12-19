import katex from 'katex'
import { X, ZoomIn } from 'lucide-react'
import { useMemo, useState } from 'react'
import { cn } from '@/lib/utils'

interface Segment {
  type: 'text' | 'inline-math' | 'block-math' | 'image'
  content: string
  alt?: string
}

// Matches Markdown images ![alt](url), shorthand [img: url], and KaTeX math delimiters
const RICH_TOKEN_REGEX =
  /(!\[([^\]]*)\]\(([^)\s]+)\)|\[(?:img|image)\s*:\s*([^\]]+)\]|(?:\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)([^$\n]+?)(?<!\s)\$))/gi

function parseRichSegments(input: string): Segment[] {
  const segments: Segment[] = []
  let lastIndex = 0

  for (const match of input.matchAll(RICH_TOKEN_REGEX)) {
    const start = match.index ?? 0
    if (start > lastIndex) {
      segments.push({ type: 'text', content: input.slice(lastIndex, start) })
    }

    const token = match[0]
    if (match[3]) {
      // Markdown image: ![alt](url)
      segments.push({
        type: 'image',
        content: match[3].trim(),
        alt: (match[2] || 'Exam diagram').trim(),
      })
    } else if (match[4]) {
      // Shorthand: [img: url] or [image: url]
      segments.push({
        type: 'image',
        content: match[4].trim(),
        alt: 'Exam diagram',
      })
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

  return (
    <>
      <span className={cn('leading-relaxed break-words', className)}>
        {segments.map((segment, index) => {
          if (segment.type === 'text') {
            return <span key={index}>{segment.content}</span>
          }

          if (segment.type === 'image') {
            const alt = segment.alt || 'Exam diagram'
            return (
              <span key={index} className="block my-3">
                <span className="relative inline-block max-w-full rounded-2xl border border-[var(--border)] bg-white p-2 shadow-sm group">
                  <img
                    src={segment.content}
                    alt={alt}
                    loading="lazy"
                    className="max-h-[260px] sm:max-h-[320px] max-w-full h-auto rounded-xl object-contain mx-auto"
                  />
                  <button
                    type="button"
                    aria-label="Zoom diagram"
                    title="View full size"
                    onClick={(e) => {
                      e.stopPropagation()
                      setZoomedImg({ src: segment.content, alt })
                    }}
                    className="absolute top-3 right-3 h-8 w-8 rounded-xl bg-black/60 text-white flex items-center justify-center opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </span>
              </span>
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
