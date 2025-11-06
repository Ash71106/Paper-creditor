
import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { OutputPanel } from './components/OutputPanel';
import { generateExamPaper } from './services/geminiService';
import type { ExamConfig } from './types';

const App: React.FC = () => {
  const [generatedPaper, setGeneratedPaper] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateExam = useCallback(async (config: ExamConfig) => {
    setIsLoading(true);
    setError(null);
    setGeneratedPaper('');

    try {
      const paper = await generateExamPaper(config);
      setGeneratedPaper(paper);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto p-4 md:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
          <InputPanel onGenerate={handleGenerateExam} isLoading={isLoading} />
          <OutputPanel generatedPaper={generatedPaper} isLoading={isLoading} error={error} />
        </div>
      </main>
    </div>
  );
};

export default App;
