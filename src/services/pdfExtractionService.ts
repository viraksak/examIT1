import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { generateId } from '@/lib/utils'
import type {
  ExamDocument,
  ExamPage,
  Question,
  QuestionOption,
  QuestionSolution,
  QuestionType,
} from '@/types/exam'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl

export const ACCEPTED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
])

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024 // 25 MB

export interface FileValidationResult {
  valid: boolean
  error?: string
}

export function validateUploadFile(file: File): FileValidationResult {
  const lower = file.name.toLowerCase()
  const extOk =
    lower.endsWith('.pdf') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png')
  if (!ACCEPTED_MIME_TYPES.has(file.type) && !extOk) {
    return {
      valid: false,
      error: `Unsupported file type "${file.name}". Please upload PDF, JPG, JPEG, or PNG.`,
    }
  }
  if (file.size <= 0) {
    return { valid: false, error: `"${file.name}" is empty.` }
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: `"${file.name}" exceeds the 25 MB file limit.` }
  }
  return { valid: true }
}

export interface ParsedQuestionDraft {
  questionNumber: number
  text: string
  type: QuestionType
  options: Array<{ label: string; text: string }>
  sourcePage: number
  detectedAnswerLabels: string[]
  confidence: number
}

/**
 * Pure, deterministic QCM parser for extracted exam text.
 * Never fabricates answers or explanations.
 * Only extracts answer keys if explicitly present in the document text.
 */
export function parseQcmFromPages(
  pages: Array<{ pageNumber: number; text: string }>,
): ParsedQuestionDraft[] {
  // Check for an explicit Answer Key section (e.g., "Answer Key: 1. A, 2. C" or "1: B")
  const globalAnswerKey = new Map<number, string[]>()
  const fullText = pages.map((p) => p.text).join('\n')
  const answerKeyMatch = fullText.match(/(?:answer\s+key|solutions?|corrig[eé])\s*:?([\s\S]{0,2000})$/i)
  if (answerKeyMatch) {
    const keyBlock = answerKeyMatch[1]
    const pairRegex = /(\d{1,3})\s*[.):-]\s*([A-F](?:\s*[,&/]\s*[A-F])*)/gi
    for (const m of keyBlock.matchAll(pairRegex)) {
      const qNum = Number.parseInt(m[1], 10)
      const labels = m[2]
        .toUpperCase()
        .split(/[,&/\s]+/)
        .filter(Boolean)
      if (!Number.isNaN(qNum) && labels.length > 0) {
        globalAnswerKey.set(qNum, labels)
      }
    }
  }

  const drafts: ParsedQuestionDraft[] = []
  let current: {
    questionNumber: number
    lines: string[]
    options: Array<{ label: string; text: string }>
    sourcePage: number
    inlineAnswers: string[]
  } | null = null

  const flushCurrent = () => {
    if (!current) return
    const text = current.lines.join(' ').replace(/\s+/g, ' ').trim()
    if (!text) {
      current = null
      return
    }

    let options = current.options
    let type: QuestionType = 'multiple_choice'

    if (options.length === 0 && /\b(true\s+or\s+false|vrai\s+ou\s+faux)\b/i.test(text)) {
      type = 'true_false'
      options = [
        { label: 'A', text: 'True' },
        { label: 'B', text: 'False' },
      ]
    } else if (
      options.length === 2 &&
      options.every((o) => /^(true|false|vrai|faux)$/i.test(o.text.trim()))
    ) {
      type = 'true_false'
    } else if (/\b(select\s+all|all\s+that\s+apply|multiple\s+correct)\b/i.test(text)) {
      type = 'multiple_select'
    }

    const detected =
      current.inlineAnswers.length > 0
        ? current.inlineAnswers
        : (globalAnswerKey.get(current.questionNumber) ?? [])

    if (detected.length > 1) {
      type = 'multiple_select'
    }

    drafts.push({
      questionNumber: current.questionNumber,
      text,
      type,
      options,
      sourcePage: current.sourcePage,
      detectedAnswerLabels: detected,
      confidence: options.length >= 2 ? 0.92 : 0.72,
    })
    current = null
  }

  const questionStartRe = /^(?:(?:Question|Q\.?|Exercice|Ex\.?)\s*)?(\d{1,3})\s*[.):-]\s+(.+)$/i
  const optionStartRe = /^\(?([A-F])\s*[.):-]\s+(.+)$/
  const inlineAnswerRe = /^(?:Answer|Correct\s*Answer|Réponse)\s*[:-]\s*([A-F](?:\s*[,&/]\s*[A-F])*)/i
  const answerKeyHeaderRe = /^(?:answer\s+key|solutions?|corrig[eé])\s*:?$/i

  let inAnswerKeySection = false

  for (const page of pages) {
    const rawLines = page.text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    for (const line of rawLines) {
      if (answerKeyHeaderRe.test(line)) {
        flushCurrent()
        inAnswerKeySection = true
        continue
      }
      if (inAnswerKeySection) continue

      const ansMatch = line.match(inlineAnswerRe)
      if (ansMatch && current) {
        current.inlineAnswers = ansMatch[1]
          .toUpperCase()
          .split(/[,&/\s]+/)
          .filter(Boolean)
        continue
      }

      const qMatch = line.match(questionStartRe)
      if (qMatch) {
        flushCurrent()
        current = {
          questionNumber: Number.parseInt(qMatch[1], 10),
          lines: [qMatch[2].trim()],
          options: [],
          sourcePage: page.pageNumber,
          inlineAnswers: [],
        }
        continue
      }

      const optMatch = line.match(optionStartRe)
      if (optMatch && current) {
        current.options.push({
          label: optMatch[1].toUpperCase(),
          text: optMatch[2].trim(),
        })
        continue
      }

      if (current) {
        if (current.options.length > 0) {
          const lastOpt = current.options[current.options.length - 1]
          lastOpt.text = `${lastOpt.text} ${line}`.trim()
        } else {
          current.lines.push(line)
        }
      }
    }
  }

  flushCurrent()
  return drafts
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`))
    reader.readAsDataURL(file)
  })
}

export interface ExtractionPipelineResult {
  documents: ExamDocument[]
  pages: ExamPage[]
  questions: Question[]
  solutions: Record<string, QuestionSolution>
  isScannedDetected: boolean
  warnings: string[]
}

export async function processUploadedFiles(
  examId: string,
  files: File[],
  onProgress?: (stage: string, percent: number) => void,
): Promise<ExtractionPipelineResult> {
  const documents: ExamDocument[] = []
  const pages: ExamPage[] = []
  const textPagesForParser: Array<{ pageNumber: number; text: string; documentId: string }> = []
  const warnings: string[] = []
  let isScannedDetected = false
  let runningPageNumber = 1

  onProgress?.('Validating files…', 10)

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i]
    const validation = validateUploadFile(file)
    if (!validation.valid) {
      throw new Error(validation.error)
    }

    const docId = generateId('doc')
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')

    if (isPdf) {
      onProgress?.(`Reading PDF "${file.name}"…`, 25 + Math.round((i / files.length) * 35))
      const arrayBuffer = await file.arrayBuffer()
      const objectUrl = URL.createObjectURL(file)
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
      let totalChars = 0

      for (let p = 1; p <= pdf.numPages; p += 1) {
        const page = await pdf.getPage(p)
        const textContent = await page.getTextContent()
        const lines: string[] = []
        let currentLine = ''
        let lastY: number | null = null

        for (const item of textContent.items) {
          if (!('str' in item)) continue
          const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
            if (currentLine.trim()) lines.push(currentLine.trim())
            currentLine = item.str
          } else {
            currentLine += (currentLine && !currentLine.endsWith(' ') ? ' ' : '') + item.str
          }
          lastY = y
        }
        if (currentLine.trim()) lines.push(currentLine.trim())

        const pageText = lines.join('\n')
        totalChars += pageText.trim().length

        pages.push({
          id: generateId('page'),
          documentId: docId,
          pageNumber: runningPageNumber,
          extractedText: pageText,
          confidence: pageText.trim().length > 40 ? 0.94 : 0.4,
        })
        textPagesForParser.push({
          pageNumber: runningPageNumber,
          text: pageText,
          documentId: docId,
        })
        runningPageNumber += 1
      }

      const avgCharsPerPage = pdf.numPages > 0 ? totalChars / pdf.numPages : 0
      const scanned = avgCharsPerPage < 30
      if (scanned) {
        isScannedDetected = true
        warnings.push(
          `"${file.name}" appears to be a scanned PDF (${Math.round(avgCharsPerPage)} chars/page). Run the Python OCR worker (PyMuPDF + Tesseract) or transcribe/edit questions manually in Document Studio.`,
        )
      }

      documents.push({
        id: docId,
        examId,
        fileName: file.name,
        mimeType: 'application/pdf',
        fileSize: file.size,
        pageCount: pdf.numPages,
        isScanned: scanned,
        ocrApplied: false,
        localDataUrl: objectUrl,
        uploadedAt: new Date().toISOString(),
      })
    } else {
      // Image file (JPG/PNG)
      onProgress?.(`Loading image "${file.name}"…`, 35 + Math.round((i / files.length) * 35))
      const dataUrl = await fileToDataUrl(file)
      isScannedDetected = true
      warnings.push(
        `Image "${file.name}" attached on page ${runningPageNumber}. Browser-only mode preserves the image for side-by-side manual editing; connect the Python Tesseract OCR worker for automated image text extraction.`,
      )
      pages.push({
        id: generateId('page'),
        documentId: docId,
        pageNumber: runningPageNumber,
        extractedText: '',
        confidence: 0,
        imageDataUrl: dataUrl,
      })
      textPagesForParser.push({
        pageNumber: runningPageNumber,
        text: '',
        documentId: docId,
      })
      documents.push({
        id: docId,
        examId,
        fileName: file.name,
        mimeType: file.type || 'image/png',
        fileSize: file.size,
        pageCount: 1,
        isScanned: true,
        ocrApplied: false,
        localDataUrl: dataUrl,
        uploadedAt: new Date().toISOString(),
      })
      runningPageNumber += 1
    }
  }

  onProgress?.('Detecting questions & answer options…', 80)

  const drafts = parseQcmFromPages(textPagesForParser)
  const now = new Date().toISOString()
  const questions: Question[] = []
  const solutions: Record<string, QuestionSolution> = {}

  for (const draft of drafts) {
    const qId = generateId('q')
    const pageMeta = textPagesForParser.find((p) => p.pageNumber === draft.sourcePage)
    const options: QuestionOption[] = draft.options.map((opt, idx) => ({
      id: generateId('opt'),
      questionId: qId,
      label: opt.label,
      text: opt.text,
      orderIndex: idx,
    }))

    const matchedCorrectIds = options
      .filter((o) => draft.detectedAnswerLabels.includes(o.label))
      .map((o) => o.id)

    const hasAnswerKey = matchedCorrectIds.length > 0

    questions.push({
      id: qId,
      examId,
      documentId: pageMeta?.documentId,
      questionNumber: draft.questionNumber,
      text: draft.text,
      type: draft.type,
      options,
      topics: [],
      sourcePage: draft.sourcePage,
      // Never assume extracted answers are verified automatically
      verificationStatus: hasAnswerKey ? 'needs_review' : 'unverified',
      hasAnswerKey,
      extractionConfidence: draft.confidence,
      createdAt: now,
      updatedAt: now,
    })

    if (hasAnswerKey) {
      solutions[qId] = {
        id: generateId('sol'),
        questionId: qId,
        correctOptionIds: matchedCorrectIds,
        isVerified: false,
        sourceNote: 'Extracted from document answer key — requires manual verification.',
      }
    }
  }

  onProgress?.('Finalizing extracted questions…', 100)

  return {
    documents,
    pages,
    questions,
    solutions,
    isScannedDetected,
    warnings,
  }
}
