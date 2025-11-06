import React, { useState, useEffect, useRef } from 'react';
import { PaperIcon } from './icons/PaperIcon';
import { Loader } from './Loader';

// Declare jsPDF for TypeScript since it's loaded from a script tag.
declare const jspdf: any;

interface OutputPanelProps {
  generatedPaper: string;
  isLoading: boolean;
  error: string | null;
}

export const OutputPanel: React.FC<OutputPanelProps> = ({ generatedPaper, isLoading, error }) => {
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Effect to reset save status message after a short delay
  useEffect(() => {
    if (saveStatus !== 'idle') {
      const timer = setTimeout(() => {
        setSaveStatus('idle');
      }, 2500); // Show message for 2.5 seconds
      return () => clearTimeout(timer);
    }
  }, [saveStatus]);

  // Effect to close export menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
    
  const formattedPaper = generatedPaper
    .replace(/\*\*(.*?)\*\*/g, '<strong class="text-cyan-400">$1</strong>')
    .replace(/`(.*?)`/g, '<code class="bg-slate-700 text-amber-400 px-1 py-0.5 rounded">$1</code>')
    .replace(/^(# .*)[\r\n]/gm, '<h1 class="text-2xl font-bold mb-4 mt-6 text-slate-100">$1</h1>')
    .replace(/^(## .*)[\r\n]/gm, '<h2 class="text-xl font-semibold mb-3 mt-5 text-slate-200">$1</h2>')
    .replace(/^(### .*)[\r\n]/gm, '<h3 class="text-lg font-semibold mb-2 mt-4 text-slate-300">$1</h3>')
    .replace(/(\d+\.)/g, '<br><span class="font-semibold text-slate-100">$1</span>')
    .replace(/\n/g, '<br />');

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedPaper);
  };

  const handleSave = () => {
    if (!generatedPaper) return;
    try {
      // Using a specific key to store the paper in local storage
      localStorage.setItem('examGenerator_savedPaper', generatedPaper);
      setSaveStatus('success');
    } catch (e) {
      console.error("Failed to save to local storage:", e);
      setSaveStatus('error');
    }
  };

  const handleExportTXT = () => {
    if (!generatedPaper) return;
    const blob = new Blob([generatedPaper], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'exam-paper.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setIsExportMenuOpen(false);
  };

  const handleExportPDF = () => {
    if (!generatedPaper || typeof jspdf === 'undefined') {
      if (typeof jspdf === 'undefined') {
        console.error("jsPDF library not loaded. Make sure it's included in your HTML.");
      }
      return;
    }
    
    const { jsPDF } = jspdf;
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });

    // --- Style Constants ---
    const FONT_SIZES = { H1: 18, H2: 15, H3: 13, P: 11.5, CODE: 10.5 };
    const LINE_HEIGHT_FACTOR = 1.4;
    const COLORS = {
        TEXT: '#2d3748', // Dark Gray
        CODE_TEXT: '#2d3748',
        CODE_BG: '#edf2f7', // Light Gray
    };
    const MARGIN = 15;
    const USABLE_WIDTH = doc.internal.pageSize.getWidth() - 2 * MARGIN;
    let y = MARGIN;

    // --- Helper function for page breaks ---
    const checkPageBreak = (neededHeight: number = 0) => {
      if (y + neededHeight > doc.internal.pageSize.getHeight() - MARGIN) {
        doc.addPage();
        y = MARGIN;
      }
    };
    
    const lines = generatedPaper.split('\n');

    for (let line of lines) {
      if (line.trim() === '') {
          y += FONT_SIZES.P * 0.5 * LINE_HEIGHT_FACTOR; // Add some space for empty lines
          checkPageBreak();
          continue;
      }

      let fontSize = FONT_SIZES.P;
      let baseFontStyle = 'normal';
      let spacingAfter = 0;

      if (line.startsWith('# ')) {
        fontSize = FONT_SIZES.H1; baseFontStyle = 'bold'; line = line.substring(2); spacingAfter = 4;
      } else if (line.startsWith('## ')) {
        fontSize = FONT_SIZES.H2; baseFontStyle = 'bold'; line = line.substring(3); spacingAfter = 3;
      } else if (line.startsWith('### ')) {
        fontSize = FONT_SIZES.H3; baseFontStyle = 'bold'; line = line.substring(4); spacingAfter = 2;
      }
      
      const lineHeight = fontSize * 0.352778 * LINE_HEIGHT_FACTOR; // Convert pt to mm and apply factor

      const wrappedLines = doc.splitTextToSize(line, USABLE_WIDTH);
      checkPageBreak(wrappedLines.length * lineHeight + spacingAfter); 
      
      for (const wrappedLine of wrappedLines) {
          let currentX = MARGIN;
          // Regex to split by markdown tokens (bold, code) while keeping them
          const parts = wrappedLine.split(/(\*\*.*?\*\*|`.*?`)/g).filter(Boolean);

          for (let i = 0; i < parts.length; i++) {
              const part = parts[i];
              const isBold = part.startsWith('**') && part.endsWith('**');
              const isCode = part.startsWith('`') && part.endsWith('`');
              // For the very first part of a numbered line, keep it bold.
              const isNumberedListStart = i === 0 && /^\d+\./.test(part.trim());

              const text = isBold ? part.slice(2, -2) : isCode ? part.slice(1, -1) : part;

              let partStyle = isNumberedListStart ? 'bold' : baseFontStyle;
              if (isBold) partStyle = 'bold';
              
              doc.setFont('Helvetica', partStyle);
              doc.setFontSize(fontSize);
              doc.setTextColor(COLORS.TEXT);

              if (isCode) {
                  doc.setFont('Courier', 'normal');
                  doc.setFontSize(FONT_SIZES.CODE);

                  const codeTextWidth = doc.getStringUnitWidth(text) * doc.getFontSize() / doc.internal.scaleFactor;
                  const textMetrics = doc.getTextDimensions(text);

                  // Draw a light gray background rectangle for the code snippet
                  doc.setFillColor(COLORS.CODE_BG);
                  doc.rect(currentX, y - textMetrics.h + 2, codeTextWidth + 1, textMetrics.h, 'F');
                  
                  doc.setTextColor(COLORS.CODE_TEXT);
                  doc.text(text, currentX + 0.5, y);
                  
                  currentX += codeTextWidth + 1;

              } else {
                  doc.text(text, currentX, y);
                  currentX += doc.getStringUnitWidth(text) * doc.getFontSize() / doc.internal.scaleFactor;
              }
          }
          y += lineHeight; 
          checkPageBreak();
      }
      y += spacingAfter;
    }

    doc.save('exam-paper.pdf');
    setIsExportMenuOpen(false);
  };

  const renderContent = () => {
    if (isLoading) {
      return <Loader />;
    }
    if (error) {
      return (
        <div className="text-center text-red-400 p-8">
          <h3 className="font-bold text-lg">An Error Occurred</h3>
          <p className="mt-2">{error}</p>
        </div>
      );
    }
    if (generatedPaper) {
      return (
        <div className="prose prose-invert prose-sm md:prose-base max-w-none">
          <div dangerouslySetInnerHTML={{ __html: formattedPaper }} />
        </div>
      );
    }
    return (
      <div className="text-center text-slate-500 flex flex-col items-center justify-center h-full p-8">
        <PaperIcon className="w-16 h-16 mb-4" />
        <h3 className="font-semibold text-lg text-slate-400">Your generated exam will appear here.</h3>
        <p className="mt-1 text-sm">Fill in the details on the left and click "Generate" to start.</p>
      </div>
    );
  };
  
  const getSaveButtonText = () => {
    switch (saveStatus) {
      case 'success':
        return 'Saved!';
      case 'error':
        return 'Save Failed';
      default:
        return 'Save Exam Paper';
    }
  };

  return (
    <div className="bg-slate-800/50 rounded-lg p-6 border border-slate-700 h-full flex flex-col relative">
      {generatedPaper && !isLoading && (
        <div className="absolute top-4 right-4 flex items-center space-x-2">
          <button
            onClick={handleCopy}
            className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs font-bold py-1 px-3 rounded-md transition"
          >
            Copy
          </button>
          <button
            onClick={handleSave}
            disabled={saveStatus !== 'idle'}
            className={`text-xs font-bold py-1 px-3 rounded-md transition-colors duration-200 ${
                saveStatus === 'idle' ? 'bg-cyan-700 hover:bg-cyan-600 text-slate-100' :
                saveStatus === 'success' ? 'bg-green-600 text-white' :
                'bg-red-600 text-white'
            }`}
          >
            {getSaveButtonText()}
          </button>
          {/* Export Dropdown */}
          <div className="relative" ref={exportMenuRef}>
            <button
              onClick={() => setIsExportMenuOpen(prev => !prev)}
              className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs font-bold py-1 px-3 rounded-md transition"
            >
              Export
            </button>
            {isExportMenuOpen && (
              <div className="absolute right-0 mt-2 w-40 origin-top-right bg-slate-700 border border-slate-600 rounded-md shadow-lg z-20">
                <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                  <button
                    onClick={handleExportTXT}
                    className="block w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-600 transition-colors"
                    role="menuitem"
                  >
                    Download as .txt
                  </button>
                  <button
                    onClick={handleExportPDF}
                    className="block w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-600 transition-colors"
                    role="menuitem"
                  >
                    Download as .pdf
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      <div className="flex-grow overflow-y-auto pr-2">
        {renderContent()}
      </div>
    </div>
  );
};