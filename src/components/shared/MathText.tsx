import katex from 'katex'
import { useMemo } from 'react'
import { cn } from '@/lib/utils'

interface Segment {
  type: 'text' | 'inline-math' | 'block-math'
  content: string
}

const MATH_TOKEN_REGEX = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)([^$\n]+?)(?<!\s)\$)/g

function parseMathSegments(input: string): Segment[] {
  const segments: Segment[] = []
  let lastIndex = 0

  for (const match of input.matchAll(MATH_TOKEN_REGEX)) {
    const start = match.index ?? 0
    if (start > lastIndex) {
      segments.push({ type: 'text', content: input.slice(lastIndex, start) })
    }

    const token = match[0]
    if (token.startsWith('$$') && token.endsWith('$$')) {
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
  const segments = useMemo(() => parseMathSegments(text || ''), [text])

  return (
    <span className={cn('leading-relaxed break-words', className)}>
      {segments.map((segment, index) => {
        if (segment.type === 'text') {
          return <span key={index}>{segment.content}</span>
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
                className="block my-2 overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            )
          }
          return <span key={index} dangerouslySetInnerHTML={{ __html: html }} />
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
  )
}
