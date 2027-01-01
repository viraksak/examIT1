import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { copyTextToClipboard } from '@/lib/clipboard'
import type { Question } from '@/types/exam'

interface CopyQuestionButtonProps {
  question: Question
  displayNumber: number
  orderedOptions?: Question['options']
  className?: string
}

export function CopyQuestionButton({
  question,
  displayNumber,
  orderedOptions,
  className,
}: CopyQuestionButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const opts = orderedOptions ?? question.options
    const lines = [
      `Question #${displayNumber}: ${question.text}`,
      ...opts.map((opt, optIdx) => `${String.fromCharCode(65 + optIdx)}. ${opt.text}`),
    ]
    const ok = await copyTextToClipboard(lines.join('\n'))
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <Button
      size="xs"
      variant="ghost"
      onClick={() => void handleCopy()}
      aria-label={`Copy question ${displayNumber}`}
      title={`Copy question #${displayNumber}`}
      className={className ? `shrink-0 ${className}` : 'shrink-0'}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[var(--success-strong)]" />
          <span className="text-[var(--success-strong)]">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          Copy
        </>
      )}
    </Button>
  )
}
