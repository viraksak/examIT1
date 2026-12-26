import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'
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

const PREFIXED_QUESTION_START_RE = /^(?:Question|Q\.?|Câu|Bài)\s*(\d{1,3})\s*[.):-]\s+(.+)$/i
const QUESTION_START_RE = /^(?:(?:Question|Q\.?|Câu|Bài)\s*)?(\d{1,3})\s*[.):-]\s+(.+)$/i
const OPTION_START_RE = /^(?:[-•]\s+|\*{1,3}\s*|>>\s*)?\(?([A-Ha-h])\s*[.):-]\s+(.+)$/
const INLINE_ANSWER_RE =
  /^(?:Answer|Correct\s*Answer|Đáp\s*án)\s*[:-]\s*([A-H](?:\s*[,&/]\s*[A-H])*)$/i
const FILL_ANSWER_RE =
  /^(?:\*{1,3}\s*)?(?:Fill|Answer|Correct\s*Answer|Đáp\s*án(?:\s*đúng)?)\s*[:-]\s*(.+)$/i
const EXPLANATION_START_RE =
  /^(?:Explanation|Explain|Solution|How\s+to\s+solve|Giải\s*thích|Cách\s*giải|Lời\s*giải|Hướng\s*dẫn)\s*[:-]\s*(.*)$/i
const ANSWER_KEY_HEADER_RE = /^(?:answer\s+key|solutions?|corrig[eé]|đáp\s+án)\s*:?$/i
const DIVIDER_LINE_RE = /^[-=_*]{4,}$/
const MARKED_CORRECT_RE = /(?:^\*{2,3}\s*|\[\s*(?:ĐÁP\s*ÁN\s*ĐÚNG|CORRECT|ANSWER)\s*\]|\*{2,3}\s*$)/i

const SQL_CONTINUATION_RE =
  /^(?:SELECT|FROM|WHERE|JOIN|INNER\s+JOIN|LEFT\s+JOIN|RIGHT\s+JOIN|FULL\s+JOIN|NATURAL\s+JOIN|CROSS\s+JOIN|ON|GROUP\s+BY|HAVING|ORDER\s+BY|UNION|INTERSECT|EXCEPT|DELETE|UPDATE|SET|INSERT|INTO|VALUES|AND|OR|LIMIT|\(SELECT)\b/i

function cleanMarkedOptionText(raw) {
  return raw
    .replace(/\[\s*(?:ĐÁP\s*ÁN\s*ĐÚNG|CORRECT|ANSWER)\s*\]/gi, '')
    .replace(/\*{2,3}\s*$/gm, '')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trimEnd())
    .join('\n')
    .trim()
}

function resolveImageRefs(text, subjectName) {
  const resolveUrl = (rawPath) => {
    const trimmed = rawPath.trim().replace(/\\/g, '/').replace(/^\.\//, '')
    if (/^(https?:\/\/|data:|\/)/i.test(trimmed)) return trimmed
    const encodedSubject = encodeURIComponent(subjectName)
    const encodedSubPath = trimmed
      .split('/')
      .filter(Boolean)
      .map((part) => encodeURIComponent(part))
      .join('/')
    return `/exams/${encodedSubject}/${encodedSubPath}`
  }

  return text
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => `![${alt}](${resolveUrl(url)})`)
    .replace(/\[(?:img|image)\s*:\s*([^\]]+)\]/gi, (_, url) => `![Exam diagram](${resolveUrl(url)})`)
}

function formatQuestionLinesWithTables(lines) {
  const output = []
  let i = 0
  while (i < lines.length) {
    if (lines[i].trim().startsWith('```')) {
      const fenceLines = [lines[i].trimEnd()]
      i += 1
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        fenceLines.push(lines[i])
        i += 1
      }
      if (i < lines.length) {
        fenceLines.push(lines[i].trim())
        i += 1
      }
      output.push(`\n${fenceLines.join('\n')}\n`)
      continue
    }

    if (lines[i].includes('|')) {
      const tableRows = []
      while (i < lines.length && lines[i].includes('|') && !lines[i].trim().startsWith('```')) {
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
  return output
    .join(' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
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
    const fillAnswers = current.fillAnswers

    if (
      options.length === 0 &&
      (fillAnswers.length > 0 ||
        /\b(fill\s+in\s+the\s+blank|short\s+answer|điền\s+đáp\s+án|điền\s+vào\s+chỗ\s+trống)\b/i.test(
          text,
        ) ||
        /_{3,}/.test(text))
    ) {
      type = 'fill_blank'
    } else if (options.length === 0 && /\b(true\s+or\s+false|đúng\s+hay\s+sai)\b/i.test(text)) {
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

    if (type !== 'fill_blank' && detected.length > 1) {
      type = 'multiple_select'
    }

    drafts.push({
      questionNumber: current.questionNumber,
      text,
      type,
      options,
      sourcePage: current.sourcePage,
      detectedAnswerLabels: type === 'fill_blank' ? [] : detected,
      acceptedTextAnswers: fillAnswers,
      explanation: current.explanationLines.join('\n').trim() || undefined,
      verifiedFromMarker: current.markedAnswers.length > 0 || fillAnswers.length > 0,
    })
    current = null
  }

  let inAnswerKeySection = false

  // If the document uses explicit question prefixes (e.g. "Câu 1:", "Question 1:"),
  // require that prefix so numbered sub-statements ("1. ...", "2. ...") inside a question
  // are never mistaken for new questions.
  const hasExplicitPrefixes = pages.some((p) =>
    p.text.split(/\r?\n/).some((l) => PREFIXED_QUESTION_START_RE.test(l.trim())),
  )
  const activeQuestionRe = hasExplicitPrefixes ? PREFIXED_QUESTION_START_RE : QUESTION_START_RE

  let inCodeFence = false

  for (const page of pages) {
    const rawLines = page.text
      .split(/\r?\n/)
      .filter((raw) => {
        const trimmed = raw.trim()
        if (!trimmed) return inCodeFence
        return trimmed !== String(page.pageNumber) && !DIVIDER_LINE_RE.test(trimmed)
      })

    for (const rawLine of rawLines) {
      const line = rawLine.trim()

      if (line.startsWith('```')) {
        inCodeFence = !inCodeFence
        if (current) {
          if (current.inExplanation) {
            current.explanationLines.push(line)
          } else if (current.options.length > 0) {
            const lastOpt = current.options[current.options.length - 1]
            lastOpt.text = `${lastOpt.text}\n${line}`
          } else {
            current.lines.push(line)
          }
        }
        continue
      }

      if (inCodeFence) {
        if (current) {
          if (current.inExplanation) {
            current.explanationLines.push(rawLine.trimEnd())
          } else if (current.options.length > 0) {
            const lastOpt = current.options[current.options.length - 1]
            lastOpt.text = `${lastOpt.text}\n${rawLine.trimEnd()}`
          } else {
            current.lines.push(rawLine.trimEnd())
          }
        }
        continue
      }

      if (ANSWER_KEY_HEADER_RE.test(line)) {
        flushCurrent()
        inAnswerKeySection = true
        continue
      }
      if (inAnswerKeySection) continue

      const ansMatch = line.match(INLINE_ANSWER_RE)
      if (ansMatch && current && current.options.length > 0) {
        current.inlineAnswers = ansMatch[1]
          .toUpperCase()
          .split(/[,&/\s]+/)
          .filter(Boolean)
        continue
      }

      const fillMatch = line.match(FILL_ANSWER_RE)
      if (fillMatch && current && current.options.length === 0) {
        const cleaned = cleanMarkedOptionText(fillMatch[1])
        const variants = cleaned
          .split('|')
          .map((v) => v.trim())
          .filter(Boolean)
        if (variants.length > 0) {
          current.fillAnswers.push(...variants)
        }
        continue
      }

      const qMatch = line.match(activeQuestionRe)
      if (qMatch) {
        flushCurrent()
        current = {
          questionNumber: Number.parseInt(qMatch[1], 10),
          lines: [qMatch[2].trim()],
          options: [],
          sourcePage: page.pageNumber,
          inlineAnswers: [],
          markedAnswers: [],
          fillAnswers: [],
          explanationLines: [],
          inExplanation: false,
        }
        continue
      }

      const expMatch = line.match(EXPLANATION_START_RE)
      if (expMatch && current) {
        current.inExplanation = true
        const firstLine = expMatch[1].trim()
        if (firstLine) current.explanationLines.push(firstLine)
        continue
      }

      const optMatch = line.match(OPTION_START_RE)
      if (optMatch && current && !current.inExplanation) {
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
        if (current.inExplanation) {
          current.explanationLines.push(line)
        } else if (current.options.length > 0) {
          const lastOpt = current.options[current.options.length - 1]
          if (MARKED_CORRECT_RE.test(line) && !current.markedAnswers.includes(lastOpt.label)) {
            current.markedAnswers.push(lastOpt.label)
          }
          const shouldBreakLine =
            SQL_CONTINUATION_RE.test(line) ||
            lastOpt.text.trimEnd().endsWith(';') ||
            lastOpt.text.includes('\n')
          lastOpt.text = cleanMarkedOptionText(
            `${lastOpt.text}${shouldBreakLine ? '\n' : ' '}${line}`,
          )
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

// Pure-Node PNG encoder (zero external deps) for saving extracted PDF diagrams
const CRC_TABLE = (() => {
  const tbl = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    tbl[n] = c >>> 0
  }
  return tbl
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const lenBuf = Buffer.alloc(4)
  lenBuf.writeUInt32BE(data.length, 0)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf])
}

function encodePngFromPdfImage(imgObj) {
  const { width, height, data, kind } = imgObj
  if (!width || !height || !data) return null

  const rgba = Buffer.alloc(width * height * 4)
  if (kind === 3 || data.length === width * height * 4) {
    // RGBA_32BPP
    rgba.set(data.subarray(0, width * height * 4))
  } else if (kind === 2 || data.length === width * height * 3) {
    // RGB_24BPP
    for (let i = 0, j = 0; i < width * height; i += 1, j += 3) {
      rgba[i * 4] = data[j]
      rgba[i * 4 + 1] = data[j + 1]
      rgba[i * 4 + 2] = data[j + 2]
      rgba[i * 4 + 3] = 255
    }
  } else if (kind === 1) {
    // GRAYSCALE_1BPP
    const rowBytes = Math.ceil(width / 8)
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const byte = data[y * rowBytes + (x >> 3)] ?? 0
        const bit = (byte >> (7 - (x & 7))) & 1
        const val = bit ? 255 : 0
        const idx = (y * width + x) * 4
        rgba[idx] = val
        rgba[idx + 1] = val
        rgba[idx + 2] = val
        rgba[idx + 3] = 255
      }
    }
  } else if (data.length === width * height) {
    // 8-bit grayscale
    for (let i = 0; i < width * height; i += 1) {
      const val = data[i]
      rgba[i * 4] = val
      rgba[i * 4 + 1] = val
      rgba[i * 4 + 2] = val
      rgba[i * 4 + 3] = 255
    }
  } else {
    return null
  }

  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0 // filter type 0 (None)
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

function multiplyMatrix(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ]
}

function getPdfObjAsync(objs, name) {
  return new Promise((resolve) => {
    try {
      objs.get(name, (val) => resolve(val))
    } catch {
      resolve(null)
    }
  })
}

/**
 * Extracts text lines with bounding boxes, detects PDF highlight annotations
 * overlapping answer option rows, AND auto-extracts embedded diagram images
 * (e.g., UML diagrams, figures) mapped to their corresponding question/option.
 */
async function extractPdfPagesAndHighlights(filePath, subjectName, examSlug) {
  const bytes = new Uint8Array(fs.readFileSync(filePath))
  const pdf = await pdfjsLib.getDocument({ data: bytes, verbosity: 0 }).promise
  const pages = []
  const highlightedAnswersByQ = new Map() // questionNumber -> Set<optionLabel>
  const extractedImagesByTarget = new Map() // `${qNum}` or `${qNum}:${label}` -> string[] (URLs)
  let extractedImageCount = 0

  const imagesDir = path.join(EXAMS_PUBLIC_DIR, subjectName, 'images')
  const OPS = pdfjsLib.OPS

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

    // Track anchor positions of questions & options on this page for diagram placement
    const anchorsOnPage = []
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
        anchorsOnPage.push({
          y: rec.y,
          questionNumber: activeQuestionNumber,
          optionLabel: null,
        })
      } else {
        const optMatch = trimmed.match(OPTION_START_RE)
        if (optMatch && activeQuestionNumber !== null) {
          activeOptionLabel = optMatch[1].toUpperCase()
          anchorsOnPage.push({
            y: rec.y,
            questionNumber: activeQuestionNumber,
            optionLabel: activeOptionLabel,
          })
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

    // Extract embedded diagram images on this page via Operator List
    try {
      const opList = await page.getOperatorList()
      let ctm = [1, 0, 0, 1, 0, 0]
      const stack = []
      let pageImgIndex = 0

      for (let i = 0; i < opList.fnArray.length; i += 1) {
        const fn = opList.fnArray[i]
        const args = opList.argsArray[i]
        if (fn === OPS.save) {
          stack.push([...ctm])
        } else if (fn === OPS.restore) {
          ctm = stack.pop() ?? [1, 0, 0, 1, 0, 0]
        } else if (fn === OPS.transform && Array.isArray(args)) {
          ctm = multiplyMatrix(ctm, args)
        } else if (
          fn === OPS.paintImageXObject ||
          fn === OPS.paintInlineImageXObject ||
          fn === OPS.paintImageXObjectRepeat
        ) {
          const imgObj =
            fn === OPS.paintInlineImageXObject
              ? args[0]
              : await getPdfObjAsync(page.objs, args[0])

          if (!imgObj || (imgObj.width ?? 0) < 40 || (imgObj.height ?? 0) < 40) {
            continue
          }

          const pngBuffer = encodePngFromPdfImage(imgObj)
          if (!pngBuffer) continue

          pageImgIndex += 1
          extractedImageCount += 1
          fs.mkdirSync(imagesDir, { recursive: true })
          const imgFileName = `${examSlug}_p${p}_img${pageImgIndex}.png`
          fs.writeFileSync(path.join(imagesDir, imgFileName), pngBuffer)

          const imgUrl = `/exams/${encodeURIComponent(subjectName)}/images/${encodeURIComponent(imgFileName)}`
          const imgTopY = ctm[5] + Math.abs(ctm[3])

          // Attach to the nearest anchor above this image on the same page (in PDF coords, higher Y = higher on page)
          const preceding = anchorsOnPage
            .filter((a) => a.y >= imgTopY - 12)
            .sort((a, b) => a.y - b.y)
          const anchor = preceding[0] ?? anchorsOnPage[anchorsOnPage.length - 1]
          const targetQ = anchor?.questionNumber ?? activeQuestionNumber
          const targetOpt = anchor?.optionLabel ?? null

          if (targetQ !== null) {
            const key = targetOpt ? `${targetQ}:${targetOpt}` : String(targetQ)
            if (!extractedImagesByTarget.has(key)) extractedImagesByTarget.set(key, [])
            extractedImagesByTarget.get(key).push(imgUrl)
          }
        }
      }
    } catch {
      // Non-fatal: continue even if a page has unsupported image streams
    }

    pages.push({ pageNumber: p, text: pageLinesText.join('\n') })
  }

  return { pages, highlightedAnswersByQ, extractedImagesByTarget, extractedImageCount }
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
  let totalDiagramsExtracted = 0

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
      let extractedImagesByTarget = new Map()
      let isScanned = !isPdf && !isTextFile

      if (isPdf) {
        try {
          const pdfResult = await extractPdfPagesAndHighlights(
            fullPath,
            subjectName,
            slugify(title),
          )
          extractedPages = pdfResult.pages
          highlightedAnswersByQ = pdfResult.highlightedAnswersByQ
          extractedImagesByTarget = pdfResult.extractedImagesByTarget
          totalDiagramsExtracted += pdfResult.extractedImageCount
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
        const options = draft.options.map((opt, idx) => {
          const optImgs = extractedImagesByTarget.get(`${draft.questionNumber}:${opt.label}`) ?? []
          const imgSuffix = optImgs.map((u) => `\n![Option ${opt.label} diagram](${u})`).join('')
          return {
            id: `${qId}_opt_${opt.label.toLowerCase()}`,
            questionId: qId,
            label: opt.label,
            text: `${resolveImageRefs(opt.text, subjectName)}${imgSuffix}`,
            orderIndex: idx,
          }
        })

        const pdfHighlightSet = highlightedAnswersByQ.get(draft.questionNumber)
        const highlightLabels = pdfHighlightSet ? Array.from(pdfHighlightSet).sort() : []
        const fromHighlight = highlightLabels.length > 0
        const fromMarker = Boolean(draft.verifiedFromMarker)
        const isVerifiedKey = fromHighlight || fromMarker
        const finalLabels = fromHighlight ? highlightLabels : draft.detectedAnswerLabels

        const acceptedTextAnswers = draft.acceptedTextAnswers ?? []
        const isFillBlank = draft.type === 'fill_blank'

        const correctIds = isFillBlank
          ? []
          : options.filter((o) => finalLabels.includes(o.label)).map((o) => o.id)
        const hasAnswerKey = isFillBlank ? acceptedTextAnswers.length > 0 : correctIds.length > 0

        if (isVerifiedKey && hasAnswerKey) {
          verifiedCount += 1
          totalHighlightVerified += 1
        }

        const finalType =
          !isFillBlank && correctIds.length > 1 && draft.type !== 'multiple_select'
            ? 'multiple_select'
            : draft.type

        const qImgs = extractedImagesByTarget.get(String(draft.questionNumber)) ?? []
        const qImgSuffix = qImgs.map((u) => `\n![Question ${draft.questionNumber} diagram](${u})`).join('')

        questions.push({
          id: qId,
          examId,
          documentId: docId,
          questionNumber: draft.questionNumber,
          text: `${resolveImageRefs(draft.text, subjectName)}${qImgSuffix}`,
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
            acceptedTextAnswers: isFillBlank ? acceptedTextAnswers : undefined,
            explanation: draft.explanation
              ? resolveImageRefs(draft.explanation, subjectName)
              : undefined,
            isVerified: isVerifiedKey,
            verifiedBy: fromHighlight ? 'PDF Highlight' : fromMarker ? 'Exam File Marker' : undefined,
            verifiedAt: isVerifiedKey ? createdAt : undefined,
            sourceNote: fromHighlight
              ? 'Detected from PDF highlight annotation.'
              : fromMarker
                ? 'Detected from marked correct answer in exam file.'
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
    `[sync-exams] Synced ${subjects.length} subject(s), ${exams.length} exam(s), ${questions.length} question(s) (${totalHighlightVerified} verified, ${totalDiagramsExtracted} PDF diagram(s) extracted).`,
  )
}

main().catch((err) => {
  console.error('[sync-exams] Failed:', err)
  process.exit(1)
})
