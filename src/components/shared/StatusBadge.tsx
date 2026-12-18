import { AlertCircle, CheckCircle2, Clock, FileCheck2, HelpCircle, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import type { ProcessingStatus, VerificationStatus } from '@/types/exam'

export function ProcessingStatusBadge({ status }: { status: ProcessingStatus }) {
  switch (status) {
    case 'uploaded':
      return (
        <Badge tone="neutral">
          <Clock className="h-3 w-3" /> Uploaded
        </Badge>
      )
    case 'processing':
      return (
        <Badge tone="secondary">
          <Loader2 className="h-3 w-3 animate-spin" /> Processing
        </Badge>
      )
    case 'extracted':
      return (
        <Badge tone="primary">
          <FileCheck2 className="h-3 w-3" /> Extracted
        </Badge>
      )
    case 'needs_review':
      return (
        <Badge tone="warning">
          <AlertCircle className="h-3 w-3" /> Needs review
        </Badge>
      )
    case 'verified':
      return (
        <Badge tone="success">
          <CheckCircle2 className="h-3 w-3" /> Verified
        </Badge>
      )
    case 'failed':
      return (
        <Badge tone="danger">
          <AlertCircle className="h-3 w-3" /> Failed
        </Badge>
      )
  }
}

export function VerificationStatusBadge({
  status,
  hasAnswerKey,
}: {
  status: VerificationStatus
  hasAnswerKey?: boolean
}) {
  if (status === 'verified' && hasAnswerKey !== false) {
    return (
      <Badge tone="success">
        <CheckCircle2 className="h-3 w-3" /> Verified
      </Badge>
    )
  }
  if (status === 'needs_review') {
    return (
      <Badge tone="warning">
        <AlertCircle className="h-3 w-3" /> Needs review
      </Badge>
    )
  }
  return (
    <Badge tone="neutral">
      <HelpCircle className="h-3 w-3" /> {hasAnswerKey ? 'Unverified' : 'No answer key'}
    </Badge>
  )
}
