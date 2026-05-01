import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, Upload, Smartphone, Laptop, Zap, Trash2, Loader2, Settings } from 'lucide-react';
import { db, type Book } from '../lib/db';
import ePub from 'epubjs';

import SettingsModal from './SettingsModal';

export default function Library() {
  const [isDragging, setIsDragging] = useState(false);
  const [books, setBooks] = useState<Book[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load books from DB on mount
  useEffect(() => {
    loadBooks();
  }, []);

  const loadBooks = async () => {
    const allBooks = await db.books.toArray();
    setBooks(allBooks.sort((a, b) => b.addedAt.getTime() - a.addedAt.getTime()));
  };

  const handleFileUpload = async (file: File) => {
    if (!file.name.endsWith('.epub')) {
      alert('Please upload an EPUB file.');
      return;
    }

    setIsUploading(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const book = ePub(arrayBuffer);
      const metadata = await book.loaded.metadata;
      
      // Try to get cover
      let coverBlob: Blob | undefined;
      try {
        const coverUrl = await book.coverUrl();
        if (coverUrl) {
          const response = await fetch(coverUrl);
          coverBlob = await response.blob();
        }
      } catch (e) {
        console.log('No cover found');
      }

      const newBook: Book = {
        title: metadata.title || file.name.replace('.epub', ''),
        author: metadata.creator || 'Unknown Author',
        data: arrayBuffer,
        addedAt: new Date(),
        progress: 0,
        cover: coverBlob
      };

      await db.books.add(newBook);
      await loadBooks();
    } catch (error) {
      console.error('Error uploading book:', error);
      alert('Failed to process EPUB file.');
    } finally {
      setIsUploading(false);
    }
  };

  const deleteBook = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this book?')) {
      await db.books.delete(id);
      await loadBooks();
    }
  };

  const openBook = (id: number) => {
    window.location.href = `/reader?id=${id}`;
  };

  return (
    <div className="min-h-screen p-6 md:p-12 max-w-7xl mx-auto selection:bg-[var(--accent)] selection:text-white">
      <header className="flex justify-between items-center mb-16">
        <div>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-[var(--primary)] mb-3 italic">
            Genz Reader
          </h1>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 bg-[var(--accent)]/10 text-[var(--accent)] text-xs font-bold rounded-full uppercase tracking-widest">
              Premium PWA
            </span>
            <p className="text-[var(--secondary)] text-sm">Welcome to your personal library.</p>
          </div>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setSettingsVisible(true)}
            className="p-3 rounded-2xl bg-[var(--card-bg)] hover:bg-[var(--accent)] hover:text-white transition-all shadow-sm"
          >
            <Settings size={22} />
          </button>
        </div>
      </header>

      <SettingsModal 
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
      />

      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".epub"
        onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
      />

      <main className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-10 items-stretch">
        {/* Upload Card */}
        <div 
          className={`genz-card border-2 border-dashed flex flex-col items-center justify-center min-h-[350px] cursor-pointer group relative overflow-hidden
            ${isDragging ? 'border-[var(--accent)] bg-[var(--accent)]/5' : 'border-[var(--secondary)]/20 hover:bg-[var(--accent)]/5'}`}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => { e.preventDefault(); setIsDragging(false); e.dataTransfer.files?.[0] && handleFileUpload(e.dataTransfer.files[0]); }}
          onClick={() => fileInputRef.current?.click()}
        >
          {isUploading ? (
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="animate-spin text-[var(--accent)]" size={48} />
              <p className="text-sm font-bold animate-pulse text-[var(--accent)]">UPLOADING...</p>
            </div>
          ) : (
            <>
              <div className="w-16 h-16 bg-[var(--accent)]/10 rounded-2xl flex items-center justify-center mb-6 text-[var(--accent)] group-hover:rotate-12 group-hover:scale-110 transition-all duration-500">
                <Upload size={32} />
              </div>
              <h3 className="text-xl font-bold mb-2">Add New Book</h3>
              <p className="text-[var(--secondary)] text-[10px] text-center px-6 leading-relaxed uppercase tracking-wider">
                Drag & Drop or Click to browse
              </p>
            </>
          )}
          <div className="absolute bottom-0 left-0 w-full h-1 bg-[var(--accent)] scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-500" />
        </div>

        {/* Book Cards */}
        {books.map((book) => (
          <div 
            key={book.id} 
            className="genz-card flex flex-col cursor-pointer relative group h-full"
            onClick={() => book.id && openBook(book.id)}
          >
            <div className="book-cover-container bg-[var(--bg)] border border-[var(--secondary)]/10 rounded-2xl mb-5 overflow-hidden relative shadow-sm group-hover:shadow-2xl transition-all duration-500">
              {book.cover ? (
                <img 
                  src={URL.createObjectURL(book.cover)} 
                  alt={book.title} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[var(--secondary)]/20 bg-gradient-to-br from-[var(--card-bg)] to-white">
                  <BookOpen size={48} strokeWidth={1} />
                  <span className="text-[8px] uppercase mt-2 tracking-widest font-bold">No Cover</span>
                </div>
              )}
              
              {/* Overlay on hover */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-4 backdrop-blur-[2px]">
                <button 
                  onClick={(e) => book.id && deleteBook(book.id, e)}
                  className="p-3 bg-white/20 hover:bg-red-500 rounded-xl text-white transition-all hover:scale-110 border border-white/20"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
            
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-base line-clamp-1 mb-1 group-hover:text-[var(--accent)] transition-colors">{book.title}</h3>
                <p className="text-[var(--secondary)] text-[10px] font-medium mb-4 uppercase tracking-tighter line-clamp-1">{book.author}</p>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex-1 h-1 bg-[var(--secondary)]/10 rounded-full overflow-hidden mr-4">
                  <div 
                    className="h-full bg-[var(--accent)] transition-all duration-1000" 
                    style={{ width: `${book.progress || 0}%` }} 
                  />
                </div>
                <span className="text-[10px] font-bold text-[var(--accent)]">{book.progress || 0}%</span>
              </div>
            </div>
          </div>
        ))}
      </main>

      {/* Feature Teasers for Empty State */}
      {books.length === 0 && !isUploading && (
        <section className="mt-24 grid grid-cols-1 md:grid-cols-2 gap-8 opacity-50">
          <div className="genz-card flex flex-col gap-4">
            <div className="flex items-center gap-3 text-[var(--accent)] font-semibold">
              <Zap size={20} />
              Bionic Reading
            </div>
            <p className="text-sm text-[var(--secondary)]">
              Train your brain to read faster with our AI-powered bionic engine. Pure speed, no compromise.
            </p>
          </div>

          <div className="genz-card flex flex-col gap-4">
            <div className="flex items-center gap-3 text-blue-500 font-semibold">
              <BookOpen size={20} />
              Privacy First
            </div>
            <p className="text-sm text-[var(--secondary)]">
              Everything stays in your browser. No accounts, no tracking, just you and your books.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
