import { describe, expect, it } from 'vitest'
import { parseQcmFromPages, validateUploadFile } from '@/services/pdfExtractionService'

describe('PDF / Text QCM Parser', () => {
  it('extracts numbered questions, options, and explicit answer keys without fabricating missing ones', () => {
    const pages = [
      {
        pageNumber: 1,
        text: `
          1. What is the tight bound for Merge Sort in the worst case?
          A. $O(n)$
          B. $O(n \\log n)$
          C. $O(n^2)$
          D. $O(\\log n)$

          2. True or False: A binary heap supports $O(1)$ minimum extraction.
        `,
      },
      {
        pageNumber: 2,
        text: `
          3. Select all valid probability axioms:
          A. $P(A) \\ge 0$
          B. $P(\\Omega) = 1$
          C. $P(A) > 2$
          Answer: A, B

          Answer Key:
          1. B
        `,
      },
    ]

    const parsed = parseQcmFromPages(pages)
    expect(parsed).toHaveLength(3)

    expect(parsed[0].questionNumber).toBe(1)
    expect(parsed[0].options).toHaveLength(4)
    expect(parsed[0].detectedAnswerLabels).toEqual(['B'])
    expect(parsed[0].sourcePage).toBe(1)

    // Q2 has no answer key — must remain empty (never fabricated)
    expect(parsed[1].type).toBe('true_false')
    expect(parsed[1].options).toHaveLength(2)
    expect(parsed[1].detectedAnswerLabels).toEqual([])

    // Q3 has multiple answers
    expect(parsed[2].type).toBe('multiple_select')
    expect(parsed[2].detectedAnswerLabels).toEqual(['A', 'B'])
    expect(parsed[2].sourcePage).toBe(2)
  })

  it('validates supported PDF/image upload files and rejects unsupported types', () => {
    const goodPdf = new File(['%PDF-1.4 sample'], 'midterm.pdf', { type: 'application/pdf' })
    const badExe = new File(['binary'], 'malware.exe', { type: 'application/x-msdownload' })

    expect(validateUploadFile(goodPdf).valid).toBe(true)
    expect(validateUploadFile(badExe).valid).toBe(false)
  })
})
