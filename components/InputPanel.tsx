import React, { useState, useCallback } from 'react';
import type { ExamConfig } from '../types';
import { UploadIcon } from './icons/UploadIcon';
import { FileIcon } from './icons/FileIcon';
import { TrashIcon } from './icons/TrashIcon';

// Augment the window object to include pdfjsLib for TypeScript
declare global {
  interface Window {
    pdfjsLib: any;
  }
}

interface InputPanelProps {
  onGenerate: (config: ExamConfig) => void;
  isLoading: boolean;
}

const QUESTION_TYPE_OPTIONS = ['Multiple Choice', 'Short Answer', 'Essay'];

export const InputPanel: React.FC<InputPanelProps> = ({ onGenerate, isLoading }) => {
  const [pastPapersContent, setPastPapersContent] = useState('');
  const [examTopic, setExamTopic] = useState('');
  const [numQuestions, setNumQuestions] = useState(10);
  const [questionTypes, setQuestionTypes] = useState<string[]>(['Multiple Choice']);
  const [error, setError] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [processingProgress, setProcessingProgress] = useState({ processed: 0, total: 0 });

  const handleQuestionTypeChange = (type: string) => {
    setQuestionTypes(prev =>
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const processFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    if (typeof window.pdfjsLib === 'undefined' || !window.pdfjsLib.getDocument) {
      setError("PDF processing library is not available. Please try refreshing the page.");
      console.error("pdf.js library is missing or not loaded correctly.");
      return;
    }
    
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

    const acceptedFiles = Array.from(files).filter(file => file.type === 'application/pdf');

    if (acceptedFiles.length === 0 && files.length > 0) {
        setError("Please upload supported file types: .pdf");
        return;
    }
    
    setError('');
    setIsProcessingFiles(true);
    setProcessingProgress({ processed: 0, total: acceptedFiles.length });

    const extractText = async (file: File): Promise<string> => {
        const fileReader = new FileReader();
        return new Promise((resolve, reject) => {
            fileReader.onload = async (event) => {
                try {
                    if (!event.target?.result) {
                        return reject(new Error("Failed to read file content."));
                    }
                    const typedarray = new Uint8Array(event.target.result as ArrayBuffer);
                    const pdfDoc = await window.pdfjsLib.getDocument({ data: typedarray }).promise;
                    
                    const pagePromises = [];
                    for (let i = 1; i <= pdfDoc.numPages; i++) {
                        pagePromises.push(pdfDoc.getPage(i));
                    }

                    const pages = await Promise.all(pagePromises);
                    const textContentPromises = pages.map(page => page.getTextContent());
                    const allTextContents = await Promise.all(textContentPromises);
                    
                    const pageTexts = allTextContents.map(textContent => 
                        textContent.items.map((item: any) => item.str).join(' ')
                    );

                    resolve(pageTexts.join('\n\n'));
                } catch (error) {
                    console.error(`Error parsing PDF ${file.name}:`, error);
                    reject(new Error(`Could not parse ${file.name}. It might be corrupted or protected.`));
                }
            };
            fileReader.onerror = () => {
                reject(new Error(`Error reading file: ${file.name}`));
            };
            fileReader.readAsArrayBuffer(file);
        });
    };

    const successfulFiles: File[] = [];
    const allContents: string[] = [];

    for (const file of acceptedFiles) {
        try {
            const content = await extractText(file);
            if (content.trim()) {
                successfulFiles.push(file);
                allContents.push(content);
            }
        } catch (err) {
            console.error(`Skipping file ${file.name} due to error:`, err);
        } finally {
            setProcessingProgress(prev => ({ ...prev, processed: prev.processed + 1 }));
        }
    }
    
    if (successfulFiles.length > 0) {
        setPastPapersContent(prev => (prev ? prev + '\n\n---\n\n' : '') + allContents.join('\n\n---\n\n'));
        setSelectedFiles(prev => [...prev, ...successfulFiles]);
    } else if (acceptedFiles.length > 0) {
        setError("Could not extract any text from the provided PDF(s). They may be image-based, empty, or corrupted.");
    }
    
    setIsProcessingFiles(false);

}, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processFiles(e.target.files);
  };
  
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!isProcessingFiles) {
      processFiles(e.dataTransfer.files);
    }
  }, [processFiles, isProcessingFiles]);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isProcessingFiles) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const clearFiles = () => {
    setSelectedFiles([]);
    setPastPapersContent('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationErrors: string[] = [];
    if (!pastPapersContent.trim()) {
      validationErrors.push('upload past papers with extractable text');
    }
    if (!examTopic.trim()) {
      validationErrors.push('specify an exam topic');
    }
    if (questionTypes.length === 0) {
      validationErrors.push('select at least one question type');
    }

    if (validationErrors.length > 0) {
      const errorMsg = `Please ${validationErrors.join(', and ')}.`;
      setError(errorMsg.charAt(0).toUpperCase() + errorMsg.slice(1));
      return;
    }

    setError('');
    onGenerate({
      pastPapersContent,
      examTopic,
      numQuestions,
      questionTypes,
    });
  };

  return (
    <div className="bg-slate-800/50 rounded-lg p-6 border border-slate-700 h-full flex flex-col">
      <h2 className="text-xl font-semibold mb-4 text-slate-100">1. Train the AI Model</h2>
      <p className="text-sm text-slate-400 mb-4">
        Upload past exam papers below. The AI will learn the topic, style, and difficulty from them. Supported files: .pdf
      </p>
      <form onSubmit={handleSubmit} className="flex-grow flex flex-col space-y-6">
        <div className="flex-grow flex flex-col">
          <div 
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            className={`relative flex-grow w-full p-4 bg-slate-900 border-2 border-dashed border-slate-600 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-all duration-200 text-slate-400 flex flex-col justify-center items-center ${isProcessingFiles ? 'cursor-default' : 'cursor-pointer hover:border-cyan-500'} ${isDragging ? 'border-cyan-500 bg-slate-800' : ''}`}
            onClick={() => !isProcessingFiles && document.getElementById('file-upload')?.click()}
          >
             {isProcessingFiles ? (
                <>
                    <svg className="animate-spin h-10 w-10 text-cyan-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="font-semibold">Processing PDFs...</p>
                    {processingProgress.total > 0 && (
                      <p className="text-sm text-slate-400 mt-1">
                          {`Processed ${processingProgress.processed} of ${processingProgress.total} files.`}
                      </p>
                    )}
                </>
            ) : (
                <>
                    <UploadIcon className="w-10 h-10 mb-2" />
                    <p className="font-semibold">Drag & drop PDF files here</p>
                    <p className="text-sm">or click to browse</p>
                </>
            )}
            <input 
              type="file" 
              id="file-upload" 
              multiple 
              className="hidden" 
              onChange={handleFileChange} 
              accept=".pdf,application/pdf"
              disabled={isProcessingFiles}
            />
          </div>
          {selectedFiles.length > 0 && (
            <div className="mt-4">
                <div className="flex justify-between items-center mb-2">
                    <h3 className="text-sm font-semibold text-slate-300">Uploaded Files:</h3>
                    <button type="button" onClick={clearFiles} className="text-xs text-slate-400 hover:text-red-400 transition-colors flex items-center space-x-1">
                        <TrashIcon className="w-3 h-3"/>
                        <span>Clear All</span>
                    </button>
                </div>
              <ul className="space-y-2 max-h-32 overflow-y-auto pr-2">
                {selectedFiles.map((file, index) => (
                  <li key={index} className="flex items-center bg-slate-800 p-2 rounded-md text-sm">
                    <FileIcon className="w-4 h-4 mr-2 text-slate-500 flex-shrink-0" />
                    <span className="text-slate-300 truncate">{file.name}</span>
                    <span className="ml-auto text-slate-500 text-xs">{(file.size / 1024).toFixed(2)} KB</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4 text-slate-100">2. Configure New Exam</h2>
          <div className="space-y-4">
            <div>
              <label htmlFor="exam-topic" className="block text-sm font-medium text-slate-300 mb-1">Exam Topic</label>
              <input
                id="exam-topic"
                type="text"
                value={examTopic}
                onChange={(e) => setExamTopic(e.target.value)}
                placeholder="e.g., Algebra II Mid-Term"
                className="w-full p-2 bg-slate-900 border border-slate-600 rounded-md focus:ring-2 focus:ring-cyan-500 focus:outline-none transition"
              />
            </div>
            <div>
              <label htmlFor="num-questions" className="block text-sm font-medium text-slate-300 mb-1">Number of Questions ({numQuestions})</label>
              <input
                id="num-questions"
                type="range"
                min="1"
                max="50"
                value={numQuestions}
                onChange={(e) => setNumQuestions(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Question Types</label>
              <div className="flex flex-wrap gap-2">
                {QUESTION_TYPE_OPTIONS.map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleQuestionTypeChange(type)}
                    className={`px-3 py-1 text-sm rounded-full transition-colors duration-200 ${
                      questionTypes.includes(type)
                        ? 'bg-cyan-500 text-white font-semibold'
                        : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        
        {error && <p className="text-red-400 text-sm mt-2">{error}</p>}

        <button
          type="submit"
          disabled={isLoading || isProcessingFiles}
          className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center space-x-2 shadow-lg shadow-cyan-900/50"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Generating...
            </>
          ) : isProcessingFiles ? (
            <>
               <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Processing Files...
            </>
          ) : (
            'Generate Exam Paper'
          )}
        </button>
      </form>
    </div>
  );
};