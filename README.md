# Exam Paper Generator AI

An intelligent web application that leverages the power of Google's Gemini Pro to generate new, high-quality exam papers from the content of past exams. This tool is designed to assist educators and curriculum developers by automating the creation of relevant and challenging assessment materials.

![Exam Paper Generator AI Screenshot](https://storage.googleapis.com/aistudio-ux-team-public/sample_app_screenshots/exam_generator_screenshot.png)

---

## ✨ Features

- **AI-Powered Generation**: Utilizes a powerful generative AI model to create original questions that match the style, tone, and difficulty of provided source materials.
- **PDF Upload & Processing**: Users can directly upload past exam papers in PDF format. The application extracts the text content on the client-side for analysis.
- **Customizable Exams**: Tailor the generated exam by specifying the primary topic, the total number of questions, and the desired question types.
- **Multiple Question Types**: Supports a variety of question formats, including:
  - Multiple Choice (with answers)
  - Short Answer (with model answers)
  - Essay Questions (with detailed rubrics)
- **Rich Output Formatting**: Displays the generated exam in clean, readable Markdown with clear headings, bolded text, and code snippets.
- **Multiple Export Options**: Download the generated exam paper as a `.txt` file or a professionally formatted `.pdf` document.
- **Local Persistence**: Save generated exams directly to the browser's local storage for later use.
- **Responsive & Intuitive UI**: A clean, modern interface built with Tailwind CSS that works seamlessly on all devices.

## 🚀 How It Works

1.  **Train the AI**: Upload one or more past exam papers in PDF format. The application uses the `pdf.js` library to extract text content directly in the browser.
2.  **Configure**: Set the parameters for the new exam, including the topic, the number of questions, and the types of questions to include.
3.  **Generate**: The extracted text and your configuration are sent to the Google Gemini API with a carefully crafted prompt.
4.  **Review & Export**: The AI generates a new exam paper based on your inputs. You can then review the paper, copy it to your clipboard, save it, or export it as a text or PDF file.

## 🛠️ Technology Stack

-   **Frontend**: [React](https://reactjs.org/), [TypeScript](https://www.typescriptlang.org/), [Tailwind CSS](https://tailwindcss.com/)
-   **AI Model**: [Google Gemini Pro](https://ai.google.dev/) via the `@google/genai` SDK
-   **PDF Text Extraction**: [PDF.js](https://mozilla.github.io/pdf.js/)
-   **PDF Generation**: [jsPDF](https://github.com/parallax/jsPDF)
-   **Icons**: Custom SVG components

## 📂 Project Structure

```
.
├── index.html          # Main HTML entry point, loads libraries
├── index.tsx           # React application root
├── App.tsx             # Main App component, manages state
├── services/
│   └── geminiService.ts # Handles all interactions with the Gemini API
├── components/
│   ├── Header.tsx      # Application header
│   ├── InputPanel.tsx  # Handles file uploads and exam configuration
│   ├── OutputPanel.tsx # Displays and manages the generated exam
│   ├── Loader.tsx      # Reusable loading spinner component
│   └── icons/          # SVG icon components
└── types.ts            # Shared TypeScript type definitions
```

## ⚙️ Running the Application

This application is designed to run in a web environment where the Google Gemini API key is provided as an environment variable.

1.  **API Key**: Ensure that the `API_KEY` environment variable is set. The application uses `process.env.API_KEY` to authenticate with the Gemini API.
2.  **Dependencies**: All required libraries (`react`, `@google/genai`, `pdf.js`, `jspdf`) are loaded via CDN scripts in `index.html`, so no `npm install` is necessary.
3.  **Launch**: Serve the `index.html` file using a local web server or deploy it to a static hosting service.
