# Project Exam Documents (`public/exams/`)

Drop your examination `.txt`, `.md`, or `.pdf` files into a subject folder here, then commit and push!

## Folder Structure

```text
public/exams/
  Machine Learning/
    ML Cuoi ky 2022.txt
  Software Engineering/
    images/
      uml_usecase_q1.png
    SE Midterm 2025.txt
```

- **Folder name** = Subject name shown on the website.
- **Auto-sync**: While `npm run dev` is running, any file change inside `public/exams/` syncs automatically. On Netlify, `npm run build` syncs automatically too.

---

## `.txt` Question Formats

### 1. Single Choice (Circle)
```text
Câu 1: Question text here? (Select one)
a. Option A
*** b. Option B [ĐÁP ÁN ĐÚNG] ***
c. Option C
d. Option D
```

### 2. Multiple Choice (Square)
```text
Câu 2: Select all correct statements: (Select one or more)
*** a. Statement 1 [ĐÁP ÁN ĐÚNG] ***
b. Statement 2
*** c. Statement 3 [ĐÁP ÁN ĐÚNG] ***
```

### 3. Fill in the Blank (Typed Answer)
Omit `a.`/`b.`/`c.` options and add a `Fill:` / `Answer:` / `Đáp án:` line (separate multiple accepted answers with `|`):
```text
Câu 3: What activation function is defined as $f(x) = \max(0, x)$? (Fill in the blank)
Fill: ReLU | Rectified Linear Unit

Câu 4: Tính $P(A \mid B)$ khi $P(A \cap B) = 0.3$ và $P(B) = 0.4$:
Đáp án: 0.75 | 3/4
```

### 4. Diagram / UML Images
Put images in `public/exams/<Subject>/images/` and reference them with `[img: images/file.png]`:
```text
Câu 5: Look at the UML Use Case diagram below: (Select one)
[img: images/uml_usecase_q1.png]
a. Extend
*** b. Include [ĐÁP ÁN ĐÚNG] ***
```
