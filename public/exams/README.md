# Project Exam Documents (`public/exams/`)

Drop your examination `.txt`, `.md`, `.pdf`, or image files into a subject folder here, then commit and push!

## Folder Structure

```text
public/exams/
  Machine Learning/
    ML Cuoi ky 2022.txt
  Software Engineering/
    images/
      uml_usecase_q1.png
      class_diagram_q5.jpg
    SE Midterm 2025.txt
```

- **Folder name** = Subject name shown on the website (e.g. `Machine Learning`, `Software Engineering`).
- **Diagram Images (UML, ERD, Flowcharts, etc.)**:
  1. Put your diagram image inside `public/exams/<Subject>/images/` (for example `images/uml_usecase_q1.png`).
  2. Reference it anywhere in a question or answer option using either:
     - `[img: images/uml_usecase_q1.png]`
     - or Markdown: `![UML Use Case](images/uml_usecase_q1.png)`
  3. Students see the diagram inline with a click-to-zoom lightbox in Question Explorer, Practice Mode, Exam Mode, Results, and Mistake Notebook.
- **Auto-sync**: While `npm run dev` is running, any file change inside `public/exams/` syncs automatically. You can also run `npm run sync-exams` manually.
