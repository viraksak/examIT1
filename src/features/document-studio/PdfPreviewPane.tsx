import { ChevronLeft, ChevronRight, FileText, ZoomIn, ZoomOut } from 'lucide-react'
import * as pdfjsLib from 'pdfjs-dist'
import { useEffect, useRef, useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { Exam } from '@/types/exam'

export function PdfPreviewPane({
  exam,
  pageNumber,
  onPageChange,
}: {
  exam: Exam
  pageNumber: number
  onPageChange: (page: number) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [scale, setScale] = useState(1.1)
  const [renderError, setRenderError] = useState<string | null>(null)
  const [isRendering, setIsRendering] = useState(false)

  const totalPages = Math.max(
    1,
    exam.pages.length || exam.documents.reduce((sum, d) => sum + d.pageCount, 0),
  )
  const clampedPage = Math.min(Math.max(1, pageNumber), totalPages)
  const currentPageMeta = exam.pages.find((p) => p.pageNumber === clampedPage)
  const pdfDoc = exam.documents.find(
    (d) => d.mimeType === 'application/pdf' && Boolean(d.localDataUrl || d.storageUrl),
  )
  const pdfSourceUrl = pdfDoc?.localDataUrl || pdfDoc?.storageUrl

  useEffect(() => {
    let cancelled = false
    if (!pdfSourceUrl || !canvasRef.current) return

    const renderPdfPage = async () => {
      setIsRendering(true)
      setRenderError(null)
      try {
        const loadingTask = pdfjsLib.getDocument({ url: pdfSourceUrl })
        const pdf = await loadingTask.promise
        if (cancelled) return
        const safePage = Math.min(Math.max(1, clampedPage), pdf.numPages)
        const page = await pdf.getPage(safePage)
        if (cancelled) return

        const viewport = page.getViewport({ scale })
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        canvas.height = viewport.height
        canvas.width = viewport.width
        await page.render({ canvasContext: ctx, viewport, canvas }).promise
      } catch (err) {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : 'Unable to render PDF page.')
        }
      } finally {
        if (!cancelled) setIsRendering(false)
      }
    }

    void renderPdfPage()
    return () => {
      cancelled = true
    }
  }, [pdfSourceUrl, clampedPage, scale])

  return (
    <Card padding="none" className="overflow-hidden flex flex-col h-full">
      <div className="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--surface-subtle)]">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 text-[var(--primary-strong)] shrink-0" />
          <span className="text-xs font-semibold truncate">
            {exam.documents[0]?.fileName ?? 'Exam Document'}
          </span>
          <Badge tone="neutral" size="sm">
            Page {clampedPage} / {totalPages}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            size="xs"
            variant="outline"
            disabled={clampedPage <= 1}
            onClick={() => onPageChange(clampedPage - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="xs"
            variant="outline"
            disabled={clampedPage >= totalPages}
            onClick={() => onPageChange(clampedPage + 1)}
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
          {pdfSourceUrl ? (
            <>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => setScale((s) => Math.min(2.0, Number((s + 0.15).toFixed(2))))}
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </Button>
            </>
          ) : null}
        </div>
      </div>

      <div className="p-4 overflow-auto flex-1 min-h-[340px] max-h-[680px] bg-[var(--bg)] flex flex-col items-center">
        {pdfSourceUrl ? (
          <div className="relative">
            {isRendering ? (
              <div className="text-xs text-[var(--muted)] py-8">Rendering page {clampedPage}…</div>
            ) : null}
            {renderError ? (
              <div className="text-xs text-[var(--danger-strong)] py-4">{renderError}</div>
            ) : null}
            <canvas
              ref={canvasRef}
              className="rounded-xl shadow-md max-w-full h-auto bg-white"
            />
          </div>
        ) : currentPageMeta?.imageDataUrl ? (
          <img
            src={currentPageMeta.imageDataUrl}
            alt={`Exam page ${clampedPage}`}
            className="rounded-xl shadow-md max-w-full h-auto object-contain"
          />
        ) : (
          <div className="w-full max-w-lg soft-card p-5 space-y-3 text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Extracted Page {clampedPage} Text Reference
              </span>
              {exam.isSample ? <Badge tone="secondary">Sample Reference</Badge> : null}
            </div>
            <pre className="whitespace-pre-wrap font-sans text-sm text-[var(--text)] leading-relaxed">
              {currentPageMeta?.extractedText ||
                'No raw text available for this page. Upload a PDF or image in this session to preview the rendered canvas.'}
            </pre>
          </div>
        )}
      </div>
    </Card>
  )
}
