import React, { useState } from 'react';
import { X, Book, Bookmark, ChevronRight } from 'lucide-react';

interface NavigationModalProps {
  visible: boolean;
  onClose: () => void;
  toc: any[];
  bookmarks: string[];
  onNavigate: (cfi: string) => void;
  onRemoveBookmark: (cfi: string) => void;
}

export default function NavigationModal({ visible, onClose, toc, bookmarks, onNavigate, onRemoveBookmark }: NavigationModalProps) {
  const [activeTab, setActiveTab] = useState<'index' | 'bookmarks'>('index');

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-6">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl bg-[var(--bg)] rounded-[32px] shadow-2xl border border-[var(--primary)]/10 overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-300">
        <header className="p-6 border-b border-[var(--primary)]/5 flex justify-between items-center bg-[var(--primary)]/5">
          <div className="flex gap-4">
            <button 
              onClick={() => setActiveTab('index')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all ${activeTab === 'index' ? 'bg-[var(--accent)] text-white' : 'text-[var(--secondary)] hover:bg-[var(--primary)]/5'}`}
            >
              <Book size={18} />
              Index
            </button>
            <button 
              onClick={() => setActiveTab('bookmarks')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all ${activeTab === 'bookmarks' ? 'bg-[var(--accent)] text-white' : 'text-[var(--secondary)] hover:bg-[var(--primary)]/5'}`}
            >
              <Bookmark size={18} />
              Bookmarks
            </button>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-[var(--primary)]/10 rounded-full transition-colors">
            <X size={24} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
          {activeTab === 'index' ? (
            toc.map((item, i) => (
              <button 
                key={i}
                onClick={() => { onNavigate(item.href); onClose(); }}
                className="w-full flex items-center justify-between p-4 hover:bg-[var(--primary)]/5 rounded-2xl transition-all group border border-transparent hover:border-[var(--accent)]/20"
              >
                <span className="font-medium text-left truncate pr-4">{item.label}</span>
                <ChevronRight size={18} className="text-[var(--secondary)] opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
              </button>
            ))
          ) : (
            bookmarks.length > 0 ? (
              bookmarks.map((cfi, i) => (
                <div 
                  key={i}
                  className="w-full flex items-center justify-between p-4 bg-[var(--primary)]/5 rounded-2xl group border border-transparent hover:border-[var(--accent)]/20"
                >
                  <button 
                    onClick={() => { onNavigate(cfi); onClose(); }}
                    className="flex-1 text-left font-medium truncate pr-4 text-sm opacity-80"
                  >
                    Bookmark #{i + 1} - {cfi.slice(0, 20)}...
                  </button>
                  <button 
                    onClick={() => onRemoveBookmark(cfi)}
                    className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))
            ) : (
              <div className="py-20 text-center space-y-4">
                <Bookmark size={48} className="mx-auto text-[var(--secondary)] opacity-20" />
                <p className="text-[var(--secondary)] font-medium">No bookmarks yet. Save your favorite moments!</p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
