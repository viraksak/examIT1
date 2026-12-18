# Project Exam Documents (`public/exams/`)

Drop your examination PDFs or images into a subject folder here, then commit and push!

## Folder Structure

```text
public/exams/
  Machine Learning/
    Midterm_2025.pdf
    Final_2025.pdf
```

- **Folder name** = Subject name shown on the website (e.g. `Machine Learning`).
- **Files supported** = `.pdf`, `.jpg`, `.jpeg`, `.png` (plus optional `.txt` sidecar with same filename for scanned PDFs/images).
- **Sync command**: Run `npm run sync-exams` (also runs automatically on `npm run build`).
- **Git push**: Commit `public/exams/` and `src/data/exams/generatedExams.ts`, then `git push`.
