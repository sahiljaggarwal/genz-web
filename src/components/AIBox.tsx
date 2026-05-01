import React from 'react';
import { X, Sparkles } from 'lucide-react';
import { applyBionic } from '../lib/bionicUtils';

interface AIBoxProps {
  visible: boolean;
  onClose: () => void;
  text: string;
  explanation: string | null;
  loading: boolean;
  languageMode: 'hinglish' | 'hindi';
  onLanguageChange: (mode: 'hinglish' | 'hindi') => void;
  settings: any;
  onResize: (width: number, height: number) => void;
}

export default function AIBox({ visible, text, explanation, loading, onClose, languageMode, onLanguageChange, settings, onResize }: AIBoxProps) {
  const boxRef = React.useRef<HTMLDivElement>(null);

  // Set initial dimensions only once when opened
  React.useEffect(() => {
    if (visible && boxRef.current && window.innerWidth > 768) {
      boxRef.current.style.width = `${settings.aiBoxWidth}px`;
      boxRef.current.style.height = `${settings.aiBoxHeight}px`;
    }
  }, [visible]);

  React.useEffect(() => {
    if (!boxRef.current || !visible) return;

    const observer = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 300 && height > 300) {
          onResize(width, height);
        }
      }
    });

    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[110] flex items-end md:items-center justify-center p-0 md:p-6">
      {/* Backdrop for mobile */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm pointer-events-auto md:hidden animate-in fade-in duration-300" 
        onClick={onClose}
      />
      
      <div 
        ref={boxRef}
        className={`
          relative w-full md:w-[600px] h-[95vh] md:h-[600px] 
          bg-[var(--bg)] shadow-2xl pointer-events-auto flex flex-col
          rounded-t-[20px] md:rounded-[20px] border-t md:border border-[var(--primary)]/10
          animate-in slide-in-from-bottom-20 duration-500
          overflow-hidden resize md:resize-both
          transition-opacity duration-300
        `}
      >
        {/* Resize Handle for Desktop */}
        <div className="absolute bottom-0 right-0 w-6 h-6 cursor-nwse-resize z-50 md:block hidden" />

        {/* Mobile Handle */}
        <div className="w-10 h-1 bg-[var(--primary)]/10 rounded-full mx-auto mt-3 mb-1 md:hidden" />

        <header className="px-4 py-3 flex justify-between items-center border-b border-[var(--primary)]/5 shrink-0 gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 bg-[var(--accent)] rounded-lg flex items-center justify-center text-white">
              <Sparkles size={14} />
            </div>
            <h3 className="font-bold italic text-base hidden sm:block" style={{ color: 'var(--primary)' }}>Genz Friend</h3>
          </div>

          {/* S/M/L/Full Size Presets — Desktop only */}
          <div className="hidden md:flex items-center bg-[var(--primary)]/5 p-1 rounded-xl gap-0.5">
            {([
              { label: 'S', w: 400, h: 350 },
              { label: 'M', w: 600, h: 500 },
              { label: 'L', w: 800, h: 650 },
              { label: '⛶', w: window.innerWidth - 80, h: window.innerHeight - 80 }
            ] as const).map(({ label, w, h }) => (
              <button
                key={label}
                onClick={() => {
                  if (boxRef.current) {
                    boxRef.current.style.width = `${w}px`;
                    boxRef.current.style.height = `${h}px`;
                    onResize(w, h);
                  }
                }}
                className="px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all hover:bg-[var(--accent)] hover:text-white text-[var(--secondary)]"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex bg-[var(--primary)]/5 p-1 rounded-xl">
              <button 
                onClick={() => onLanguageChange('hinglish')}
                className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all ${languageMode === 'hinglish' ? 'bg-[var(--accent)] text-white shadow-md' : 'text-[var(--secondary)] hover:bg-[var(--primary)]/5'}`}
              >
                Hinglish
              </button>
              <button 
                onClick={() => onLanguageChange('hindi')}
                className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all ${languageMode === 'hindi' ? 'bg-[var(--accent)] text-white shadow-md' : 'text-[var(--secondary)] hover:bg-[var(--primary)]/5'}`}
              >
                Hindi
              </button>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-[var(--primary)]/5 rounded-full text-[var(--secondary)]">
              <X size={20} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-[var(--secondary)] opacity-50">Original Context</label>
            <p 
              className="italic border-l-2 border-[var(--accent)]/30 pl-4 py-1 leading-relaxed"
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: `${settings.fontSize * 0.8}px`,
                lineHeight: settings.lineHeight,
                opacity: settings.textOpacity * 0.7,
                color: 'var(--primary)'
              }}
            >
              "{text}"
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent)]">Genz Explanation</label>
            <div className="bg-[var(--accent)]/5 p-6 rounded-2xl min-h-[150px] relative overflow-hidden group border border-[var(--accent)]/10">
              {loading ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                  <div className="w-8 h-8 border-4 border-[var(--accent)]/20 border-t-[var(--accent)] rounded-full animate-spin" />
                  <p className="text-[10px] font-bold uppercase tracking-widest animate-pulse text-[var(--accent)]">Thinking...</p>
                </div>
              ) : (
                <div 
                  className="animate-in fade-in slide-in-from-top-2 duration-500 whitespace-pre-wrap"
                  style={{
                    fontFamily: "'Outfit', sans-serif",
                    fontSize: `${settings.fontSize}px`,
                    lineHeight: settings.lineHeight,
                    opacity: settings.textOpacity,
                    filter: settings.warmth > 0 ? `sepia(${settings.warmth}%)` : 'none',
                    color: 'var(--primary)'
                  }}
                  dangerouslySetInnerHTML={{ 
                    // Bionic mode breaks Devanagari conjuncts — only apply to Hinglish (Latin) output
                    __html: settings.bionicEnabled && languageMode !== 'hindi' && explanation 
                      ? applyBionic(explanation) 
                      : (explanation || 'Let me help you understand this! ✨') 
                  }}
                />
              )}
            </div>
          </div>
        </div>

        <footer className="p-4 bg-[var(--primary)]/5 text-center shrink-0">
          <p className="text-[9px] uppercase font-bold tracking-[0.2em] text-[var(--secondary)] opacity-40">
            Powered by Gen-Z Intelligence
          </p>
        </footer>
      </div>
    </div>
  );
}
