import type {
  Exam,
  Question,
  QuestionSolution,
} from '@/types/exam'

/**
 * Realistic university past-exam sample data.
 * Always clearly labeled as sample content (isSample: true) per Product Rule #10.
 * Unverified questions intentionally have no fabricated answers per Product Rules #3 & #4.
 */
export function createSampleDataset(ownerId: string): {
  exams: Exam[]
  questions: Question[]
  solutions: Record<string, QuestionSolution>
} {
  const now = new Date().toISOString()
  const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000).toISOString()
  const fiveDaysAgo = new Date(Date.now() - 5 * 86_400_000).toISOString()

  const exam1Id = 'sample_exam_prob_2025'
  const exam2Id = 'sample_exam_algo_2025'
  const doc1Id = 'sample_doc_prob_pdf'
  const doc2Id = 'sample_doc_algo_pdf'

  const q1: Question = {
    id: 'sample_q_prob_1',
    examId: exam1Id,
    documentId: doc1Id,
    questionNumber: 1,
    text: 'Let $X \\sim \\mathcal{N}(\\mu, \\sigma^2)$ be a normal random variable. Which integral equals $P(\\mu - \\sigma \\le X \\le \\mu + \\sigma)$?',
    type: 'multiple_choice',
    options: [
      {
        id: 'sample_q_prob_1_a',
        questionId: 'sample_q_prob_1',
        label: 'A',
        text: '$\\displaystyle \\frac{1}{\\sqrt{2\\pi}} \\int_{-1}^{1} e^{-z^2 / 2}\\,dz$',
        orderIndex: 0,
      },
      {
        id: 'sample_q_prob_1_b',
        questionId: 'sample_q_prob_1',
        label: 'B',
        text: '$\\displaystyle \\frac{1}{2\\pi} \\int_{-1}^{1} e^{-z^2}\\,dz$',
        orderIndex: 1,
      },
      {
        id: 'sample_q_prob_1_c',
        questionId: 'sample_q_prob_1',
        label: 'C',
        text: '$\\displaystyle \\int_{-\\sigma}^{\\sigma} e^{-x^2 / 2}\\,dx$',
        orderIndex: 2,
      },
      {
        id: 'sample_q_prob_1_d',
        questionId: 'sample_q_prob_1',
        label: 'D',
        text: '$\\displaystyle \\frac{1}{\\sqrt{\\pi}} \\int_{0}^{1} e^{-z^2 / 2}\\,dz$',
        orderIndex: 3,
      },
    ],
    topics: ['Continuous Distributions', 'Normal Distribution'],
    difficulty: 'medium',
    sourcePage: 1,
    verificationStatus: 'verified',
    hasAnswerKey: true,
    extractionConfidence: 0.97,
    createdAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
  }

  const q2: Question = {
    id: 'sample_q_prob_2',
    examId: exam1Id,
    documentId: doc1Id,
    questionNumber: 2,
    text: 'For two events $A$ and $B$ with $P(B) > 0$, Bayes’ theorem states that $P(A \\mid B)$ is equal to:',
    type: 'multiple_choice',
    options: [
      {
        id: 'sample_q_prob_2_a',
        questionId: 'sample_q_prob_2',
        label: 'A',
        text: '$\\dfrac{P(B \\mid A) P(A)}{P(B)}$',
        orderIndex: 0,
      },
      {
        id: 'sample_q_prob_2_b',
        questionId: 'sample_q_prob_2',
        label: 'B',
        text: '$\\dfrac{P(A \\cup B)}{P(B)}$',
        orderIndex: 1,
      },
      {
        id: 'sample_q_prob_2_c',
        questionId: 'sample_q_prob_2',
        label: 'C',
        text: '$P(A) \\cdot P(B \\mid A)$',
        orderIndex: 2,
      },
      {
        id: 'sample_q_prob_2_d',
        questionId: 'sample_q_prob_2',
        label: 'D',
        text: '$\\dfrac{P(B \\mid A) P(B)}{P(A)}$',
        orderIndex: 3,
      },
    ],
    topics: ['Conditional Probability', 'Bayes Theorem'],
    difficulty: 'easy',
    sourcePage: 1,
    verificationStatus: 'verified',
    hasAnswerKey: true,
    extractionConfidence: 0.99,
    createdAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
  }

  const q3: Question = {
    id: 'sample_q_prob_3',
    examId: exam1Id,
    documentId: doc1Id,
    questionNumber: 3,
    text: 'Let $X_1, X_2, \\dots, X_n$ be i.i.d. random variables with mean $\\mu$ and finite variance $\\sigma^2$. Select ALL statements that hold for the sample mean $\\bar{X}_n = \\frac{1}{n}\\sum_{i=1}^{n} X_i$:',
    type: 'multiple_select',
    options: [
      {
        id: 'sample_q_prob_3_a',
        questionId: 'sample_q_prob_3',
        label: 'A',
        text: '$\\mathbb{E}[\\bar{X}_n] = \\mu$',
        orderIndex: 0,
      },
      {
        id: 'sample_q_prob_3_b',
        questionId: 'sample_q_prob_3',
        label: 'B',
        text: '$\\operatorname{Var}(\\bar{X}_n) = \\dfrac{\\sigma^2}{n}$',
        orderIndex: 1,
      },
      {
        id: 'sample_q_prob_3_c',
        questionId: 'sample_q_prob_3',
        label: 'C',
        text: '$\\operatorname{Var}(\\bar{X}_n) = n\\sigma^2$',
        orderIndex: 2,
      },
      {
        id: 'sample_q_prob_3_d',
        questionId: 'sample_q_prob_3',
        label: 'D',
        text: '$\\dfrac{\\bar{X}_n - \\mu}{\\sigma / \\sqrt{n}} \\xrightarrow{d} \\mathcal{N}(0, 1)$ as $n \\to \\infty$',
        orderIndex: 3,
      },
    ],
    topics: ['Limit Theorems', 'Expectation & Variance'],
    difficulty: 'hard',
    sourcePage: 2,
    verificationStatus: 'verified',
    hasAnswerKey: true,
    extractionConfidence: 0.95,
    createdAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
  }

  const q4: Question = {
    id: 'sample_q_prob_4',
    examId: exam1Id,
    documentId: doc1Id,
    questionNumber: 4,
    text: 'True or False: If $\\operatorname{Cov}(X, Y) = 0$, then $X$ and $Y$ are necessarily independent.',
    type: 'true_false',
    options: [
      {
        id: 'sample_q_prob_4_a',
        questionId: 'sample_q_prob_4',
        label: 'A',
        text: 'True',
        orderIndex: 0,
      },
      {
        id: 'sample_q_prob_4_b',
        questionId: 'sample_q_prob_4',
        label: 'B',
        text: 'False',
        orderIndex: 1,
      },
    ],
    topics: ['Expectation & Variance', 'Independence'],
    difficulty: 'easy',
    sourcePage: 2,
    verificationStatus: 'verified',
    hasAnswerKey: true,
    extractionConfidence: 0.98,
    createdAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
  }

  const q5: Question = {
    id: 'sample_q_prob_5',
    examId: exam1Id,
    documentId: doc1Id,
    questionNumber: 5,
    text: 'Given the transition matrix $P = \\begin{pmatrix} 0.7 & 0.3 \\\\ 0.4 & 0.6 \\end{pmatrix}$ of a 2-state Markov chain, what is the stationary distribution $\\pi = (\\pi_1, \\pi_2)$?',
    type: 'multiple_choice',
    options: [
      {
        id: 'sample_q_prob_5_a',
        questionId: 'sample_q_prob_5',
        label: 'A',
        text: '$\\left(\\frac{4}{7}, \\frac{3}{7}\\right)$',
        orderIndex: 0,
      },
      {
        id: 'sample_q_prob_5_b',
        questionId: 'sample_q_prob_5',
        label: 'B',
        text: '$\\left(\\frac{3}{7}, \\frac{4}{7}\\right)$',
        orderIndex: 1,
      },
      {
        id: 'sample_q_prob_5_c',
        questionId: 'sample_q_prob_5',
        label: 'C',
        text: '$\\left(\\frac{1}{2}, \\frac{1}{2}\\right)$',
        orderIndex: 2,
      },
      {
        id: 'sample_q_prob_5_d',
        questionId: 'sample_q_prob_5',
        label: 'D',
        text: '$\\left(\\frac{7}{10}, \\frac{3}{10}\\right)$',
        orderIndex: 3,
      },
    ],
    topics: ['Markov Chains', 'Linear Algebra'],
    difficulty: 'medium',
    sourcePage: 3,
    verificationStatus: 'needs_review',
    hasAnswerKey: false,
    extractionConfidence: 0.89,
    createdAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
  }

  // Exam 2: Algorithms & Data Structures
  const a1: Question = {
    id: 'sample_q_algo_1',
    examId: exam2Id,
    documentId: doc2Id,
    questionNumber: 1,
    text: 'What is the tight asymptotic solution to the recurrence $T(n) = 2T(n/2) + n \\log n$?',
    type: 'multiple_choice',
    options: [
      {
        id: 'sample_q_algo_1_a',
        questionId: 'sample_q_algo_1',
        label: 'A',
        text: '$\\Theta(n \\log n)$',
        orderIndex: 0,
      },
      {
        id: 'sample_q_algo_1_b',
        questionId: 'sample_q_algo_1',
        label: 'B',
        text: '$\\Theta(n \\log^2 n)$',
        orderIndex: 1,
      },
      {
        id: 'sample_q_algo_1_c',
        questionId: 'sample_q_algo_1',
        label: 'C',
        text: '$\\Theta(n^2)$',
        orderIndex: 2,
      },
      {
        id: 'sample_q_algo_1_d',
        questionId: 'sample_q_algo_1',
        label: 'D',
        text: '$\\Theta(\\log^2 n)$',
        orderIndex: 3,
      },
    ],
    topics: ['Recurrences', 'Asymptotic Analysis'],
    difficulty: 'medium',
    sourcePage: 1,
    verificationStatus: 'verified',
    hasAnswerKey: true,
    extractionConfidence: 0.96,
    createdAt: fiveDaysAgo,
    updatedAt: fiveDaysAgo,
  }

  const a2: Question = {
    id: 'sample_q_algo_2',
    examId: exam2Id,
    documentId: doc2Id,
    questionNumber: 2,
    text: 'Which shortest-path algorithm correctly handles negative edge weights (assuming no negative-weight cycles)?',
    type: 'multiple_choice',
    options: [
      {
        id: 'sample_q_algo_2_a',
        questionId: 'sample_q_algo_2',
        label: 'A',
        text: 'Dijkstra’s algorithm with a binary heap',
        orderIndex: 0,
      },
      {
        id: 'sample_q_algo_2_b',
        questionId: 'sample_q_algo_2',
        label: 'B',
        text: 'Bellman–Ford algorithm',
        orderIndex: 1,
      },
      {
        id: 'sample_q_algo_2_c',
        questionId: 'sample_q_algo_2',
        label: 'C',
        text: 'Breadth-First Search (BFS)',
        orderIndex: 2,
      },
      {
        id: 'sample_q_algo_2_d',
        questionId: 'sample_q_algo_2',
        label: 'D',
        text: 'Prim’s algorithm',
        orderIndex: 3,
      },
    ],
    topics: ['Graph Algorithms', 'Shortest Paths'],
    difficulty: 'easy',
    sourcePage: 2,
    verificationStatus: 'verified',
    hasAnswerKey: true,
    extractionConfidence: 0.99,
    createdAt: fiveDaysAgo,
    updatedAt: fiveDaysAgo,
  }

  const a3: Question = {
    id: 'sample_q_algo_3',
    examId: exam2Id,
    documentId: doc2Id,
    questionNumber: 3,
    text: 'In a Red-Black Tree with $n$ internal nodes, the height $h$ is always bounded above by:',
    type: 'multiple_choice',
    options: [
      {
        id: 'sample_q_algo_3_a',
        questionId: 'sample_q_algo_3',
        label: 'A',
        text: '$\\log_2(n + 1)$',
        orderIndex: 0,
      },
      {
        id: 'sample_q_algo_3_b',
        questionId: 'sample_q_algo_3',
        label: 'B',
        text: '$2\\log_2(n + 1)$',
        orderIndex: 1,
      },
      {
        id: 'sample_q_algo_3_c',
        questionId: 'sample_q_algo_3',
        label: 'C',
        text: '$\\sqrt{n}$',
        orderIndex: 2,
      },
      {
        id: 'sample_q_algo_3_d',
        questionId: 'sample_q_algo_3',
        label: 'D',
        text: '$n / 2$',
        orderIndex: 3,
      },
    ],
    topics: ['Balanced Trees', 'Data Structures'],
    difficulty: 'medium',
    sourcePage: 3,
    verificationStatus: 'verified',
    hasAnswerKey: true,
    extractionConfidence: 0.94,
    createdAt: fiveDaysAgo,
    updatedAt: fiveDaysAgo,
  }

  const a4: Question = {
    id: 'sample_q_algo_4',
    examId: exam2Id,
    documentId: doc2Id,
    questionNumber: 4,
    text: 'True or False: Every comparison-based sorting algorithm requires $\\Omega(n \\log n)$ comparisons in the worst case.',
    type: 'true_false',
    options: [
      {
        id: 'sample_q_algo_4_a',
        questionId: 'sample_q_algo_4',
        label: 'A',
        text: 'True',
        orderIndex: 0,
      },
      {
        id: 'sample_q_algo_4_b',
        questionId: 'sample_q_algo_4',
        label: 'B',
        text: 'False',
        orderIndex: 1,
      },
    ],
    topics: ['Sorting', 'Lower Bounds'],
    difficulty: 'easy',
    sourcePage: 3,
    verificationStatus: 'unverified',
    hasAnswerKey: false,
    extractionConfidence: 0.91,
    createdAt: fiveDaysAgo,
    updatedAt: fiveDaysAgo,
  }

  const solutions: Record<string, QuestionSolution> = {
    sample_q_prob_1: {
      id: 'sol_prob_1',
      questionId: 'sample_q_prob_1',
      correctOptionIds: ['sample_q_prob_1_a'],
      explanation:
        'Standardizing with $Z = \\frac{X - \\mu}{\\sigma}$ maps $[\\mu - \\sigma, \\mu + \\sigma]$ to $[-1, 1]$, yielding $\\frac{1}{\\sqrt{2\\pi}}\\int_{-1}^{1} e^{-z^2/2}\\,dz \\approx 0.6827$.',
      isVerified: true,
      verifiedBy: 'Sample Answer Key',
      verifiedAt: twoDaysAgo,
    },
    sample_q_prob_2: {
      id: 'sol_prob_2',
      questionId: 'sample_q_prob_2',
      correctOptionIds: ['sample_q_prob_2_a'],
      explanation:
        'By definition of conditional probability, $P(A \\cap B) = P(B \\mid A)P(A) = P(A \\mid B)P(B)$, so $P(A \\mid B) = \\frac{P(B \\mid A)P(A)}{P(B)}$.',
      isVerified: true,
      verifiedBy: 'Sample Answer Key',
      verifiedAt: twoDaysAgo,
    },
    sample_q_prob_3: {
      id: 'sol_prob_3',
      questionId: 'sample_q_prob_3',
      correctOptionIds: ['sample_q_prob_3_a', 'sample_q_prob_3_b', 'sample_q_prob_3_d'],
      explanation:
        'Linearity of expectation gives $\\mathbb{E}[\\bar{X}_n] = \\mu$. Independence gives $\\operatorname{Var}(\\bar{X}_n) = \\frac{1}{n^2}(n\\sigma^2) = \\frac{\\sigma^2}{n}$, and the Central Limit Theorem gives asymptotic normality.',
      isVerified: true,
      verifiedBy: 'Sample Answer Key',
      verifiedAt: twoDaysAgo,
    },
    sample_q_prob_4: {
      id: 'sol_prob_4',
      questionId: 'sample_q_prob_4',
      correctOptionIds: ['sample_q_prob_4_b'],
      explanation:
        'Zero covariance implies no linear correlation, not independence. For example, $X \\sim \\mathcal{N}(0, 1)$ and $Y = X^2$ satisfy $\\operatorname{Cov}(X, Y) = 0$ yet $Y$ is completely determined by $X$.',
      isVerified: true,
      verifiedBy: 'Sample Answer Key',
      verifiedAt: twoDaysAgo,
    },
    sample_q_algo_1: {
      id: 'sol_algo_1',
      questionId: 'sample_q_algo_1',
      correctOptionIds: ['sample_q_algo_1_b'],
      explanation:
        'By the extended Master Theorem (Case 2 with $k = 1$), $a=2, b=2 \\Rightarrow n^{\\log_b a} = n$, and $f(n) = n\\log^1 n$, so $T(n) = \\Theta(n \\log^2 n)$.',
      isVerified: true,
      verifiedBy: 'Sample Answer Key',
      verifiedAt: fiveDaysAgo,
    },
    sample_q_algo_2: {
      id: 'sol_algo_2',
      questionId: 'sample_q_algo_2',
      correctOptionIds: ['sample_q_algo_2_b'],
      explanation:
        'Bellman–Ford relaxes all edges $|V| - 1$ times and handles negative edge weights, whereas Dijkstra requires non-negative weights.',
      isVerified: true,
      verifiedBy: 'Sample Answer Key',
      verifiedAt: fiveDaysAgo,
    },
    sample_q_algo_3: {
      id: 'sol_algo_3',
      questionId: 'sample_q_algo_3',
      correctOptionIds: ['sample_q_algo_3_b'],
      explanation:
        'A Red-Black Tree with $n$ internal nodes has height at most $2\\log_2(n + 1)$, guaranteeing $O(\\log n)$ search, insertion, and deletion.',
      isVerified: true,
      verifiedBy: 'Sample Answer Key',
      verifiedAt: fiveDaysAgo,
    },
  }

  const exams: Exam[] = [
    {
      id: exam1Id,
      ownerId,
      title: 'Probability & Stochastic Processes — Midterm Exam',
      university: 'Sample University (Demo)',
      subject: 'Probability & Statistics',
      academicYear: '2024-2025',
      semester: 'Fall',
      examType: 'Midterm',
      description:
        'Sample past examination paper illustrating KaTeX formula rendering, verified answer keys, and unverified extraction review.',
      processingStatus: 'needs_review',
      isPublic: true,
      isSample: true,
      questionCount: 5,
      verifiedCount: 4,
      documents: [
        {
          id: doc1Id,
          examId: exam1Id,
          fileName: 'MATH204_Probability_Midterm_2025_Sample.pdf',
          mimeType: 'application/pdf',
          fileSize: 428_500,
          pageCount: 3,
          isScanned: false,
          ocrApplied: false,
          uploadedAt: twoDaysAgo,
        },
      ],
      pages: [
        {
          id: 'sample_doc_prob_p1',
          documentId: doc1Id,
          pageNumber: 1,
          extractedText:
            'Question 1. Let X ~ N(mu, sigma^2)...\nQuestion 2. For two events A and B with P(B) > 0, Bayes theorem states...',
          confidence: 0.98,
        },
        {
          id: 'sample_doc_prob_p2',
          documentId: doc1Id,
          pageNumber: 2,
          extractedText:
            'Question 3. Let X_1, ..., X_n be i.i.d. random variables...\nQuestion 4. True or False: If Cov(X, Y) = 0...',
          confidence: 0.96,
        },
        {
          id: 'sample_doc_prob_p3',
          documentId: doc1Id,
          pageNumber: 3,
          extractedText:
            'Question 5. Given the transition matrix P = [[0.7, 0.3], [0.4, 0.6]] of a 2-state Markov chain...',
          confidence: 0.89,
        },
      ],
      createdAt: twoDaysAgo,
      updatedAt: now,
    },
    {
      id: exam2Id,
      ownerId,
      title: 'Algorithms & Data Structures — Final Examination',
      university: 'Sample University (Demo)',
      subject: 'Computer Science',
      academicYear: '2024-2025',
      semester: 'Spring',
      examType: 'Final',
      description:
        'Sample CS final QCM covering recurrences, shortest paths, balanced trees, and sorting lower bounds.',
      processingStatus: 'needs_review',
      isPublic: true,
      isSample: true,
      questionCount: 4,
      verifiedCount: 3,
      documents: [
        {
          id: doc2Id,
          examId: exam2Id,
          fileName: 'CS301_Algorithms_Final_2025_Sample.pdf',
          mimeType: 'application/pdf',
          fileSize: 612_000,
          pageCount: 3,
          isScanned: false,
          ocrApplied: false,
          uploadedAt: fiveDaysAgo,
        },
      ],
      pages: [
        {
          id: 'sample_doc_algo_p1',
          documentId: doc2Id,
          pageNumber: 1,
          extractedText: 'Question 1. What is the tight asymptotic solution to T(n) = 2T(n/2) + n log n?',
          confidence: 0.96,
        },
        {
          id: 'sample_doc_algo_p2',
          documentId: doc2Id,
          pageNumber: 2,
          extractedText: 'Question 2. Which shortest-path algorithm correctly handles negative edge weights?',
          confidence: 0.99,
        },
        {
          id: 'sample_doc_algo_p3',
          documentId: doc2Id,
          pageNumber: 3,
          extractedText:
            'Question 3. In a Red-Black Tree with n internal nodes...\nQuestion 4. True or False: Every comparison-based sorting algorithm...',
          confidence: 0.93,
        },
      ],
      createdAt: fiveDaysAgo,
      updatedAt: now,
    },
  ]

  return {
    exams,
    questions: [q1, q2, q3, q4, q5, a1, a2, a3, a4],
    solutions,
  }
}
