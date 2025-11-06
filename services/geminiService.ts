
import { GoogleGenAI } from "@google/genai";
import type { ExamConfig } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function generateExamPaper(config: ExamConfig): Promise<string> {
    const { pastPapersContent, examTopic, numQuestions, questionTypes } = config;

    if (!pastPapersContent.trim()) {
        throw new Error("Past exam paper content cannot be empty.");
    }
    if (!examTopic.trim()) {
        throw new Error("Exam topic cannot be empty.");
    }

    const model = 'gemini-2.5-pro';

    const prompt = `
      **System Instruction:** You are an expert educator and exam creator AI. Your task is to generate a new, high-quality exam paper based on the provided content from past papers and specific user instructions. The generated questions must be original and test the core concepts evident in the provided material.

      ---

      **Context from Past Exam Papers:**
      ${pastPapersContent}

      ---

      **Instructions for New Exam Paper Generation:**

      1.  **Primary Topic:** "${examTopic}"
      2.  **Number of Questions:** Generate exactly ${numQuestions} questions.
      3.  **Question Types:** The exam should include a mix of the following types: ${questionTypes.join(', ')}. Ensure a balanced distribution if multiple types are selected.
      4.  **Style and Difficulty:** The new paper should match the academic tone, style, and difficulty level of the provided past papers.
      5.  **Originality:** DO NOT copy questions from the provided context. Create new questions that assess the same concepts.
      6.  **Formatting:**
          -   Format the output in clean Markdown.
          -   Start with a title for the exam paper.
          -   Number each question clearly.
          -   For Multiple Choice questions, provide 4 options (A, B, C, D) and clearly indicate the correct answer at the end of the question, for example: "**Answer: C**".
          -   For Short Answer questions, provide a model answer.
          -   For Essay questions, provide a detailed rubric or key points the answer should cover.

      ---

      Begin generating the exam paper now.
    `;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error("Error generating content with Gemini API:", error);
        throw new Error("Failed to generate exam paper. The API may be unavailable or the request may have been blocked.");
    }
}
