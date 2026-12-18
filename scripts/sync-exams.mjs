import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const EXAMS_PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'exams')
const OUTPUT_FILE = path.join(ROOT_DIR, 'src', 'data', 'exams', 'generatedExams.ts')

const SUPPORTED_EXTS = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.txt', '.md'])
const BINARY_EXTS = new Set(['.pdf', '.jpg', '.jpeg', '.png'])
const HIGHLIGHT_SUBTYPES = new Set(['Highlight', 'Underline', 'Squiggly', 'Square', 'Ink'])

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

function cleanTitle(fileName) {
  return fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
}

function guessExamType(title) {
  const lower = title.toLowerCase()
  if (lower.includes('midterm') || lower.includes('giua ky') || lower.includes('gk')) return 'Midterm'
  if (lower.includes('final') || lower.includes('cuoi ky') || lower.includes('ck')) return 'Final'
  if (lower.includes('quiz')) return 'Quiz'
  if (lower.includes('practice') || lower.includes('on tap')) return 'Practice'
  return 'Other'
}

function guessYear(title) {
  const match = title.match(/\b(20\d{2}(?:\s*-\s*20\d{2})?)\b/)
  return match ? match[1].replace(/\s+/g, '') : String(new Date().getFullYear())
}

const QUESTION_START_RE = /^(?:(?:Question|Q\.?|Câu|Bài)\s*)?(\d{1,3})\s*[.):-]\s+(.+)$/i
const OPTION_START_RE = /^(?:\*{1,3}\s*|>>\s*)?\(?([A-Fa-f])\s*[.):-]\s+(.+)$/
const INLINE_ANSWER_RE =
  /^(?:Answer|Correct\s*Answer|Đáp\s*án)\s*[:-]\s*([A-F](?:\s*[,&/]\s*[A-F])*)/i
const ANSWER_KEY_HEADER_RE = /^(?:answer\s+key|solutions?|corrig[eé]|đáp\s+án)\s*:?$/i
const DIVIDER_LINE_RE = /^[-=_*]{4,}$/
const MARKED_CORRECT_RE = /(?:^\*{2,3}\s*|\[\s*(?:ĐÁP\s*ÁN\s*ĐÚNG|CORRECT|ANSWER)\s*\]|\*{2,3}\s*$)/i

function cleanMarkedOptionText(raw) {
  return raw
    .replace(/\[\s*(?:ĐÁP\s*ÁN\s*ĐÚNG|CORRECT|ANSWER)\s*\]/gi, '')
    .replace(/\*{2,3}\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function formatQuestionLinesWithTables(lines) {
  const output = []
  let i = 0
  while (i < lines.length) {
    if (lines[i].includes('|')) {
      const tableRows = []
      while (i < lines.length && lines[i].includes('|')) {
        const cells = lines[i]
          .split('|')
          .map((c) => c.trim())
          .filter((_, idx, arr) => !(idx === 0 && arr[0] === '') && !(idx === arr.length - 1 && arr[arr.length - 1] === ''))
        if (cells.length >= 2) tableRows.push(cells)
        i += 1
      }
      if (tableRows.length >= 2) {
        const colCount = Math.max(...tableRows.map((r) => r.length))
        const colSpec = Array.from({ length: colCount }, () => 'c').join('|')
        const escapeCell = (cell) =>
          cell.replace(/\{/g, '\\{').replace(/\}/g, '\\}').replace(/_/g, '\\_')
        const header = tableRows[0].map((c) => `\\text{${escapeCell(c)}}`).join(' & ')
        const body = tableRows
          .slice(1)
          .map((row) => row.map((c) => `\\text{${escapeCell(c)}}`).join(' & '))
          .join(' \\\\ ')
        output.push(`$$\\begin{array}{${colSpec}} ${header} \\\\ \\hline ${body} \\end{array}$$`)
      } else {
        for (const r of tableRows) output.push(r.join(' | '))
      }
    } else {
      output.push(lines[i])
      i += 1
    }
  }
  return output.join(' ').replace(/\s+/g, ' ').trim()
}

function parseQcmFromPages(pages) {
  const globalAnswerKey = new Map()
  const fullText = pages.map((p) => p.text).join('\n')
  const answerKeyMatch = fullText.match(
    /(?:answer\s+key|solutions?|corrig[eé]|đáp\s+án)\s*:?([\s\S]{0,2000})$/i,
  )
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

  const drafts = []
  let current = null

  const flushCurrent = () => {
    if (!current) return
    const text = formatQuestionLinesWithTables(current.lines)
    if (!text) {
      current = null
      return
    }

    let options = current.options
    let type = 'multiple_choice'

    if (options.length === 0 && /\b(true\s+or\s+false|đúng\s+hay\s+sai)\b/i.test(text)) {
      type = 'true_false'
      options = [
        { label: 'A', text: 'True' },
        { label: 'B', text: 'False' },
      ]
    } else if (
      options.length === 2 &&
      options.every((o) => /^(true|false|đúng|sai)$/i.test(o.text.trim()))
    ) {
      type = 'true_false'
    } else if (
      /\b(select\s+all|select\s+one\s+or\s+more|all\s+that\s+apply|multiple\s+correct)\b/i.test(text)
    ) {
      type = 'multiple_select'
    }

    const detected =
      current.markedAnswers.length > 0
        ? current.markedAnswers
        : current.inlineAnswers.length > 0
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
      verifiedFromMarker: current.markedAnswers.length > 0,
    })
    current = null
  }

  let inAnswerKeySection = false

  for (const page of pages) {
    const rawLines = page.text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => Boolean(l) && l !== String(page.pageNumber) && !DIVIDER_LINE_RE.test(l))

    for (const line of rawLines) {
      if (ANSWER_KEY_HEADER_RE.test(line)) {
        flushCurrent()
        inAnswerKeySection = true
        continue
      }
      if (inAnswerKeySection) continue

      const ansMatch = line.match(INLINE_ANSWER_RE)
      if (ansMatch && current) {
        current.inlineAnswers = ansMatch[1]
          .toUpperCase()
          .split(/[,&/\s]+/)
          .filter(Boolean)
        continue
      }

      const qMatch = line.match(QUESTION_START_RE)
      if (qMatch) {
        flushCurrent()
        current = {
          questionNumber: Number.parseInt(qMatch[1], 10),
          lines: [qMatch[2].trim()],
          options: [],
          sourcePage: page.pageNumber,
          inlineAnswers: [],
          markedAnswers: [],
        }
        continue
      }

      const optMatch = line.match(OPTION_START_RE)
      if (optMatch && current) {
        const label = optMatch[1].toUpperCase()
        const isMarked = MARKED_CORRECT_RE.test(line)
        if (isMarked && !current.markedAnswers.includes(label)) {
          current.markedAnswers.push(label)
        }
        current.options.push({
          label,
          text: cleanMarkedOptionText(optMatch[2]),
        })
        continue
      }

      if (current) {
        if (current.options.length > 0) {
          const lastOpt = current.options[current.options.length - 1]
          if (MARKED_CORRECT_RE.test(line) && !current.markedAnswers.includes(lastOpt.label)) {
            current.markedAnswers.push(lastOpt.label)
          }
          lastOpt.text = cleanMarkedOptionText(`${lastOpt.text} ${line}`)
        } else {
          current.lines.push(line)
        }
      }
    }
  }

  flushCurrent()
  return drafts
}

function getAnnotationBoxes(annot) {
  const boxes = []
  if (Array.isArray(annot.quadPoints) && annot.quadPoints.length >= 8) {
    for (let i = 0; i + 7 < annot.quadPoints.length; i += 8) {
      const xs = [
        annot.quadPoints[i],
        annot.quadPoints[i + 2],
        annot.quadPoints[i + 4],
        annot.quadPoints[i + 6],
      ]
      const ys = [
        annot.quadPoints[i + 1],
        annot.quadPoints[i + 3],
        annot.quadPoints[i + 5],
        annot.quadPoints[i + 7],
      ]
      boxes.push({
        x1: Math.min(...xs),
        y1: Math.min(...ys),
        x2: Math.max(...xs),
        y2: Math.max(...ys),
      })
    }
    return boxes
  }
  if (Array.isArray(annot.rect) && annot.rect.length === 4) {
    const [x1, y1, x2, y2] = annot.rect
    boxes.push({
      x1: Math.min(x1, x2),
      y1: Math.min(y1, y2),
      x2: Math.max(x1, x2),
      y2: Math.max(y1, y2),
    })
  }
  return boxes
}

function boxesOverlap(a, b, padY = 2) {
  const horiz = a.x1 <= b.x2 + 2 && a.x2 >= b.x1 - 2
  const vert = a.y1 <= b.y2 + padY && a.y2 >= b.y1 - padY
  return horiz && vert
}

/**
 * Extracts text lines with bounding boxes AND detects PDF highlight annotations
 * overlapping answer option rows (e.g., a., b., c., d., e.).
 */
async function extractPdfPagesAndHighlights(filePath) {
  const bytes = new Uint8Array(fs.readFileSync(filePath))
  const pdf = await pdfjsLib.getDocument({ data: bytes, verbosity: 0 }).promise
  const pages = []
  const highlightedAnswersByQ = new Map() // questionNumber -> Set<optionLabel>

  let activeQuestionNumber = null
  let activeOptionLabel = null

  for (let p = 1; p <= pdf.numPages; p += 1) {
    const page = await pdf.getPage(p)
    const textContent = await page.getTextContent()
    const annotations = await page.getAnnotations()

    const highlightBoxes = []
    for (const annot of annotations) {
      if (HIGHLIGHT_SUBTYPES.has(annot.subtype)) {
        highlightBoxes.push(...getAnnotationBoxes(annot))
      }
    }

    // Group text items into visual lines with bounding boxes
    const lineRecords = []
    let currentLine = null

    for (const item of textContent.items) {
      if (!('str' in item) || !item.str) continue
      const x = Array.isArray(item.transform) ? item.transform[4] : 0
      const y = Array.isArray(item.transform) ? item.transform[5] : 0
      const h = Math.max(8, item.height || Math.abs(item.transform?.[3] ?? 10))
      const w = Math.max(2, item.width || item.str.length * 4)

      if (currentLine && Math.abs(y - currentLine.y) > 4) {
        lineRecords.push(currentLine)
        currentLine = null
      }

      if (!currentLine) {
        currentLine = {
          y,
          text: item.str,
          x1: x,
          y1: y - h * 0.2,
          x2: x + w,
          y2: y + h * 0.9,
        }
      } else {
        currentLine.text += (currentLine.text && !currentLine.text.endsWith(' ') ? ' ' : '') + item.str
        currentLine.x1 = Math.min(currentLine.x1, x)
        currentLine.x2 = Math.max(currentLine.x2, x + w)
        currentLine.y1 = Math.min(currentLine.y1, y - h * 0.2)
        currentLine.y2 = Math.max(currentLine.y2, y + h * 0.9)
      }
    }
    if (currentLine) lineRecords.push(currentLine)

    const pageLinesText = []
    for (const rec of lineRecords) {
      const trimmed = rec.text.trim()
      if (!trimmed) continue
      pageLinesText.push(trimmed)
      if (trimmed === String(p)) continue

      const qMatch = trimmed.match(QUESTION_START_RE)
      if (qMatch) {
        activeQuestionNumber = Number.parseInt(qMatch[1], 10)
        activeOptionLabel = null
      } else {
        const optMatch = trimmed.match(OPTION_START_RE)
        if (optMatch && activeQuestionNumber !== null) {
          activeOptionLabel = optMatch[1].toUpperCase()
        }
      }

      if (activeQuestionNumber !== null && activeOptionLabel !== null && highlightBoxes.length > 0) {
        const isHighlighted = highlightBoxes.some((hbox) => boxesOverlap(hbox, rec))
        if (isHighlighted) {
          if (!highlightedAnswersByQ.has(activeQuestionNumber)) {
            highlightedAnswersByQ.set(activeQuestionNumber, new Set())
          }
          highlightedAnswersByQ.get(activeQuestionNumber).add(activeOptionLabel)
        }
      }
    }

    pages.push({ pageNumber: p, text: pageLinesText.join('\n') })
  }

  return { pages, highlightedAnswersByQ }
}

async function main() {
  if (!fs.existsSync(EXAMS_PUBLIC_DIR)) {
    fs.mkdirSync(EXAMS_PUBLIC_DIR, { recursive: true })
  }

  const subjectsSet = new Set()
  const exams = []
  const questions = []
  const solutions = {}
  let totalHighlightVerified = 0

  const entries = fs.readdirSync(EXAMS_PUBLIC_DIR, { withFileTypes: true })
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const subjectName = entry.name.trim()
    if (!subjectName || subjectName.startsWith('.')) continue
    subjectsSet.add(subjectName)

    const subjectDir = path.join(EXAMS_PUBLIC_DIR, subjectName)
    const allDirFiles = fs
      .readdirSync(subjectDir, { withFileTypes: true })
      .filter((f) => f.isFile() && SUPPORTED_EXTS.has(path.extname(f.name).toLowerCase()))

    // Track binary basenames so a .txt sidecar next to a PDF/image isn't duplicated as a second exam
    const binaryBasenames = new Set(
      allDirFiles
        .filter((f) => BINARY_EXTS.has(path.extname(f.name).toLowerCase()))
        .map((f) => f.name.replace(/\.[^.]+$/, '').toLowerCase()),
    )

    const files = allDirFiles
      .filter((f) => {
        const ext = path.extname(f.name).toLowerCase()
        if (ext === '.txt' || ext === '.md') {
          const base = f.name.replace(/\.[^.]+$/, '').toLowerCase()
          return !binaryBasenames.has(base)
        }
        return true
      })
      .sort((a, b) => a.name.localeCompare(b.name))

    for (const fileEntry of files) {
      const fullPath = path.join(subjectDir, fileEntry.name)
      const stat = fs.statSync(fullPath)
      const ext = path.extname(fileEntry.name).toLowerCase()
      const isPdf = ext === '.pdf'
      const isTextFile = ext === '.txt' || ext === '.md'
      const title = cleanTitle(fileEntry.name)
      const examId = `exam_${slugify(subjectName)}_${slugify(title)}`
      const docId = `doc_${slugify(subjectName)}_${slugify(title)}`
      const publicUrl = `/exams/${encodeURIComponent(subjectName)}/${encodeURIComponent(fileEntry.name)}`
      const createdAt = stat.mtime.toISOString()

      let extractedPages = []
      let highlightedAnswersByQ = new Map()
      let isScanned = !isPdf && !isTextFile

      if (isPdf) {
        try {
          const pdfResult = await extractPdfPagesAndHighlights(fullPath)
          extractedPages = pdfResult.pages
          highlightedAnswersByQ = pdfResult.highlightedAnswersByQ
          const totalChars = extractedPages.reduce((sum, p) => sum + p.text.trim().length, 0)
          isScanned = extractedPages.length > 0 && totalChars / extractedPages.length < 30
        } catch (err) {
          console.warn(`[sync-exams] Could not parse PDF ${fileEntry.name}:`, err.message)
          extractedPages = [{ pageNumber: 1, text: '' }]
        }
      } else if (isTextFile) {
        const rawText = fs.readFileSync(fullPath, 'utf8')
        if (/^---PAGE\s+\d+---$/m.test(rawText)) {
          const chunks = rawText.split(/^---PAGE\s+(\d+)---$/m)
          for (let idx = 1; idx < chunks.length; idx += 2) {
            extractedPages.push({
              pageNumber: Number.parseInt(chunks[idx], 10) || 1,
              text: (chunks[idx + 1] ?? '').trim(),
            })
          }
        } else {
          extractedPages = [{ pageNumber: 1, text: rawText }]
        }
      } else {
        extractedPages = [{ pageNumber: 1, text: '' }]
      }

      // Support optional sidecar .txt next to a PDF/image for exact LaTeX or scanned docs
      if (!isTextFile) {
        const sidecarTxtPath = fullPath.replace(/\.[^.]+$/, '.txt')
        if (fs.existsSync(sidecarTxtPath)) {
          const sidecarText = fs.readFileSync(sidecarTxtPath, 'utf8')
          if (/^---PAGE\s+\d+---$/m.test(sidecarText)) {
            const chunks = sidecarText.split(/^---PAGE\s+(\d+)---$/m)
            const parsedSidecarPages = []
            for (let idx = 1; idx < chunks.length; idx += 2) {
              parsedSidecarPages.push({
                pageNumber: Number.parseInt(chunks[idx], 10) || 1,
                text: (chunks[idx + 1] ?? '').trim(),
              })
            }
            if (parsedSidecarPages.length > 0) {
              extractedPages = parsedSidecarPages
            }
          } else {
            extractedPages = [{ pageNumber: 1, text: sidecarText }]
          }
        }
      }

      const drafts = parseQcmFromPages(extractedPages)
      let verifiedCount = 0

      for (const draft of drafts) {
        const qId = `${examId}_q${draft.questionNumber}`
        const options = draft.options.map((opt, idx) => ({
          id: `${qId}_opt_${opt.label.toLowerCase()}`,
          questionId: qId,
          label: opt.label,
          text: opt.text,
          orderIndex: idx,
        }))

        const pdfHighlightSet = highlightedAnswersByQ.get(draft.questionNumber)
        const highlightLabels = pdfHighlightSet ? Array.from(pdfHighlightSet).sort() : []
        const fromHighlight = highlightLabels.length > 0
        const fromMarker = Boolean(draft.verifiedFromMarker)
        const isVerifiedKey = fromHighlight || fromMarker
        const finalLabels = fromHighlight ? highlightLabels : draft.detectedAnswerLabels

        const correctIds = options
          .filter((o) => finalLabels.includes(o.label))
          .map((o) => o.id)
        const hasAnswerKey = correctIds.length > 0

        if (isVerifiedKey && hasAnswerKey) {
          verifiedCount += 1
          totalHighlightVerified += 1
        }

        const finalType =
          correctIds.length > 1 && draft.type !== 'multiple_select'
            ? 'multiple_select'
            : draft.type

        questions.push({
          id: qId,
          examId,
          documentId: docId,
          questionNumber: draft.questionNumber,
          text: draft.text,
          type: finalType,
          options,
          topics: [],
          sourcePage: draft.sourcePage,
          verificationStatus:
            isVerifiedKey && hasAnswerKey
              ? 'verified'
              : hasAnswerKey
                ? 'needs_review'
                : 'unverified',
          hasAnswerKey,
          createdAt,
          updatedAt: createdAt,
        })

        if (hasAnswerKey) {
          solutions[qId] = {
            id: `sol_${qId}`,
            questionId: qId,
            correctOptionIds: correctIds,
            isVerified: isVerifiedKey,
            verifiedBy: fromHighlight ? 'PDF Highlight' : fromMarker ? 'Exam File Marker' : undefined,
            verifiedAt: isVerifiedKey ? createdAt : undefined,
            sourceNote: fromHighlight
              ? 'Detected from PDF highlight annotation.'
              : fromMarker
                ? 'Detected from marked correct option in exam file.'
                : 'Extracted from document answer key.',
          }
        }
      }

      exams.push({
        id: examId,
        ownerId: 'project',
        title,
        university: 'examIT1',
        subject: subjectName,
        academicYear: guessYear(title),
        semester: 'Main',
        examType: guessExamType(title),
        description: '',
        processingStatus:
          drafts.length > 0 && verifiedCount === drafts.length
            ? 'verified'
            : drafts.length > 0
              ? 'extracted'
              : 'uploaded',
        isPublic: true,
        isSample: false,
        questionCount: drafts.length,
        verifiedCount,
        documents: [
          {
            id: docId,
            examId,
            fileName: fileEntry.name,
            mimeType: isPdf
              ? 'application/pdf'
              : isTextFile
                ? 'text/plain'
                : `image/${ext.slice(1).replace('jpg', 'jpeg')}`,
            fileSize: stat.size,
            pageCount: extractedPages.length || 1,
            isScanned,
            ocrApplied: false,
            storageUrl: publicUrl,
            uploadedAt: createdAt,
          },
        ],
        pages: extractedPages.map((p) => ({
          id: `${docId}_p${p.pageNumber}`,
          documentId: docId,
          pageNumber: p.pageNumber,
          extractedText: p.text,
          imageDataUrl: !isPdf && !isTextFile ? publicUrl : undefined,
        })),
        createdAt,
        updatedAt: createdAt,
      })
    }
  }

  const subjects = Array.from(subjectsSet).sort((a, b) => a.localeCompare(b))
  const output = `// AUTO-GENERATED by scripts/sync-exams.mjs — do not edit manually.
// Drop PDFs/images into public/exams/<Subject Name>/ and run: npm run sync-exams
import type { Exam, Question, QuestionSolution } from '@/types/exam'

export const GENERATED_SUBJECTS: string[] = ${JSON.stringify(subjects, null, 2)}

export const GENERATED_EXAMS: Exam[] = ${JSON.stringify(exams, null, 2)}

export const GENERATED_QUESTIONS: Question[] = ${JSON.stringify(questions, null, 2)}

export const GENERATED_SOLUTIONS: Record<string, QuestionSolution> = ${JSON.stringify(solutions, null, 2)}
`

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true })
  fs.writeFileSync(OUTPUT_FILE, output, 'utf8')
  console.log(
    `[sync-exams] Synced ${subjects.length} subject(s), ${exams.length} exam(s), ${questions.length} question(s) (${totalHighlightVerified} verified via PDF highlights).`,
  )
}

main().catch((err) => {
  console.error('[sync-exams] Failed:', err)
  process.exit(1)
})
