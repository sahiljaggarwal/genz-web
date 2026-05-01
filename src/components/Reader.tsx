import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '@nanostores/react';
import ePub, { type Rendition } from 'epubjs';
import { db } from '../lib/db';
import { ChevronLeft, ChevronRight, Settings, Sparkles, Zap, List, Bookmark } from 'lucide-react';
import { bionicHook } from '../lib/bionic';
import { explainText } from '../lib/ai';
import { $settings } from '../stores/settings';
import AIBox from './AIBox';
import SettingsModal from './SettingsModal';
import NavigationModal from './NavigationModal';

interface ReaderProps {
  bookId: string;
}

export default function Reader({ bookId }: ReaderProps) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const settings = useStore($settings);

  const [rendition, setRendition] = useState<Rendition | null>(null);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [uiVisible, setUiVisible] = useState(true);

  // Navigation & Bookmarks
  const [toc, setToc] = useState<any[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [navVisible, setNavVisible] = useState(false);
  const [currentCfi, setCurrentCfi] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);

  // AI States
  const [aiVisible, setAiVisible] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [explanation, setExplanation] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  // Modal States
  const [settingsVisible, setSettingsVisible] = useState(false);

  useEffect(() => {
    const initReader = async () => {
      let idStr = bookId;
      if (!idStr) {
        const urlParams = new URLSearchParams(window.location.search);
        idStr = urlParams.get('id') || '';
      }

      const id = parseInt(idStr);
      const bookData = await db.books.get(id);

      if (!bookData) {
        alert('Book not found');
        window.location.href = '/';
        return;
      }

      setTitle(bookData.title);
      setBookmarks(bookData.bookmarks || []);

      const book = ePub(bookData.data);
      const newRendition = book.renderTo(viewerRef.current!, {
        width: '100%',
        height: '100%',
        flow: 'paginated',
        manager: 'default',
        allowScriptedContent: true, // Attempt to allow scripts to reduce warnings
        spread: settings.pageLayout === 'auto' ? undefined : settings.pageLayout === 'double' ? 'always' : 'none'
      });

      // Get TOC
      book.loaded.navigation.then((nav) => setToc(nav.toc));

      // Apply Bionic Hook
      if (settings.bionicEnabled) {
        newRendition.hooks.content.register(bionicHook);
      }

      // Tap/Touch to Flip & UI Toggle Logic
      const handleTap = (clientX: number) => {
        // Check for active selection inside the EPUB iframe
        const contents = newRendition.getContents();
        let hasSelection = false;
        contents.forEach((content: any) => {
          if (content.window.getSelection()?.toString().length > 0) hasSelection = true;
        });

        // If user is selecting text, DO NOT flip or toggle UI
        if (hasSelection) return;

        const width = window.innerWidth;
        if (clientX < width * 0.3) {
          newRendition.prev();
        } else if (clientX > width * 0.7) {
          newRendition.next();
        } else {
          // Center tap: Toggle UI visibility
          setUiVisible(prev => {
            const next = !prev;
            // If we are hiding UI, also hide AI Box
            if (!next) setAiVisible(false);
            return next;
          });
        }
      };

      newRendition.on('click', (e: MouseEvent) => {
        // Use clientX from the event to determine tap zone
        handleTap(e.clientX);
      });

      // Mobile Touch Handling
      newRendition.hooks.content.register((contents: any) => {
        const body = contents.window.document.body;
        body.addEventListener('touchstart', (e: TouchEvent) => {
          const startX = e.changedTouches[0].clientX;
          const startY = e.changedTouches[0].clientY;

          body.addEventListener('touchend', (endEv: TouchEvent) => {
            const endX = endEv.changedTouches[0].clientX;
            const endY = endEv.changedTouches[0].clientY;

            // If it's a simple tap (not a swipe)
            if (Math.abs(endX - startX) < 10 && Math.abs(endY - startY) < 10) {
              handleTap(endX);
            }
          }, { once: true });
        });
      });

      // Handle Selection for AI
      newRendition.on('selected', (cfiRange: string, contents: any) => {
        const text = contents.window.getSelection().toString();
        if (text && text.trim().length > 5) {
          setSelectedText(text);
          handleAIExplain(text, settings.languageMode);
        }
      });

      // Flag: only update progress AFTER locations are fully generated
      let locationsReady = false;

      // Update progress on page change
      newRendition.on('relocated', async (location: any) => {
        const cfi = location.start.cfi;
        setCurrentCfi(cfi);

        // ALWAYS save CFI immediately — this is the exact reading position
        // Don't wait for locations, CFI alone is enough to restore position
        await db.books.update(id, {
          currentLocation: cfi,
          lastRead: new Date()
        });

        // Only update progress % after locations are ready (avoids jump/skip)
        if (locationsReady && book.locations && book.locations.length() > 0) {
          try {
            const p = book.locations.percentageFromCfi(cfi);
            const prog = Math.floor(p * 100);
            setProgress(prog);

            // Update actual page index (consistent, non-jumping)
            const loc = book.locations.locationFromCfi(cfi);
            setCurrentPage(loc);

            await db.books.update(id, { progress: prog });
          } catch (e) {
            console.warn('Progress calc failed', e);
          }
        }
      });

      // Step 1: Display the book FIRST so user sees content immediately
      await book.ready;
      const initialCfi = currentCfi || bookData.currentLocation || bookData.currentCfi;
      await newRendition.display(initialCfi || undefined);

      // Book is visible now — show it
      setRendition(newRendition);
      setLoading(false);

      // Step 2: Generate locations in the BACKGROUND (non-blocking)
      // This populates page numbers & progress bar after book is already shown
      book.locations.generate(1024).then(() => {
        setTotalPages(book.locations.length());
        locationsReady = true; // Now safe to persist position on page change

        // Now update progress and PAGE for the current location immediately
        if (newRendition.location) {
          const cfi = newRendition.location.start.cfi;
          const p = book.locations.percentageFromCfi(cfi);
          setProgress(Math.floor(p * 100));
          
          const loc = book.locations.locationFromCfi(cfi);
          setCurrentPage(loc);

          // Also save the EXACT current position now that we have accurate data
          const prog = Math.floor(p * 100);
          db.books.update(id, {
            currentLocation: cfi,
            progress: prog,
            lastRead: new Date()
          });
        }
      });
    };

    initReader();
  }, [bookId]);

  // Reactive theme/settings update
  useEffect(() => {
    if (!rendition) return;

    // Register and select themes
    const themes = {
      light: { body: { color: '#000000', background: '#ffffff' } },
      dark: { body: { color: '#ffffff', background: '#0A0A0A' } },
      sepia: { body: { color: '#5b4636', background: '#f4ecd8' } },
      oled: { body: { color: '#ffffff', background: '#000000' } }
    };

    Object.entries(themes).forEach(([name, styles]) => {
      rendition.themes.register(name, styles);
    });

    rendition.themes.select(settings.theme);

    // Force layout change
    if (settings.pageLayout === 'single') rendition.spread('none');
    else if (settings.pageLayout === 'double') rendition.spread('always');
    else rendition.spread('auto');

    // Dynamic overrides (font, margin, etc.)
    rendition.themes.default({
      body: {
        'font-family': "'Outfit', sans-serif !important",
        'font-size': `${settings.fontSize}px !important`,
        'line-height': `${settings.lineHeight} !important`,
        'padding': `0 ${settings.margin}px !important`,
        'opacity': `${settings.textOpacity} !important`,
        'filter': `sepia(${settings.warmth}%) !important`
      },
      'p': { 'margin-bottom': '1em !important' },
      '::selection': {
        'background': '#8B5CF6 !important',
        'color': 'white !important'
      }
    });

    if (currentCfi) rendition.display(currentCfi);
  }, [rendition, settings.theme, settings.fontSize, settings.lineHeight, settings.textOpacity, settings.warmth, settings.margin, settings.pageLayout]);

  // Keyboard Navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') rendition?.prev();
      if (e.key === 'ArrowRight') rendition?.next();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [rendition]);

  const toggleBookmark = async () => {
    if (!currentCfi) return;
    const id = parseInt(bookId || new URLSearchParams(window.location.search).get('id') || '');
    let newBookmarks = [...bookmarks];
    if (newBookmarks.includes(currentCfi)) {
      newBookmarks = newBookmarks.filter(b => b !== currentCfi);
    } else {
      newBookmarks.push(currentCfi);
    }
    setBookmarks(newBookmarks);
    await db.books.update(id, { bookmarks: newBookmarks });
  };

  const handleFullPageTranslate = async () => {
    if (!rendition) return;

    // Prevent UI from jumping/closing
    setUiVisible(true);
    setAiVisible(true);
    setAiLoading(true);
    setExplanation(null);

    // Get ONLY visible text from the current page range
    const location = rendition.location;
    if (location && location.start && location.end) {
      try {
        // Precise range extraction (AWAIT IT)
        const range = await rendition.book.getRange(location.start.cfi, location.end.cfi);
        const visibleText = range ? range.toString().trim() : '';

        if (!visibleText) {
          // Fallback 1: Try current chapter text
          const contents = rendition.getContents();
          let fallbackText = '';
          contents.forEach((content: any) => {
            fallbackText += content.document.body.innerText;
          });
          const cleanText = fallbackText.trim().slice(0, 2000);
          if (!cleanText) throw new Error('No text found on page');
          setSelectedText(cleanText);
          await handleAIExplain(cleanText, settings.languageMode);
        } else {
          const cleanText = visibleText.slice(0, 2000);
          setSelectedText(cleanText);
          await handleAIExplain(cleanText, settings.languageMode);
        }
      } catch (e) {
        console.error('Range extraction failed:', e);
        setExplanation('Error: Could not extract text from this page. Try selecting text manually.');
        setAiLoading(false);
      }
    } else {
      setExplanation('Error: Reader not ready. Please wait a moment.');
      setAiLoading(false);
    }
  };

  const resizeTimeoutRef = React.useRef<any>(null);
  const handleAIBoxResize = (width: number, height: number) => {
    if (resizeTimeoutRef.current) clearTimeout(resizeTimeoutRef.current);
    resizeTimeoutRef.current = setTimeout(() => {
      $settings.set({ ...settings, aiBoxWidth: width, aiBoxHeight: height });
    }, 200);
  };

  const handleAIExplain = async (text: string, lang: 'hinglish' | 'hindi') => {
    if (!text || text.includes('[object Promise]')) return;

    setAiVisible(true);
    setAiLoading(true);
    setExplanation(null);

    try {
      const result = await explainText(text, {
        provider: settings.provider,
        apiKey: settings.apiKey,
        model: (settings as any).model // Backward compatibility for users with model set
      }, lang, lang === 'hindi' ? settings.customHindiPrompt : settings.customHinglishPrompt);
      setExplanation(result);
    } catch (error: any) {
      setExplanation(`Error: ${error.message || 'AI API Error'}`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleLanguageChange = (lang: 'hinglish' | 'hindi') => {
    $settings.set({ ...settings, languageMode: lang });
    if (selectedText) handleAIExplain(selectedText, lang);
  };



  const toggleBionic = () => {
    $settings.set({ ...settings, bionicEnabled: !settings.bionicEnabled });
    window.location.reload();
  };

  const next = () => rendition?.next();
  const prev = () => rendition?.prev();

  return (
    <div className="flex flex-col h-screen bg-[var(--bg)] text-[var(--text)] overflow-hidden">
      {/* Reader Header */}
      <header className={`px-4 py-3 flex justify-between items-center border-b border-[var(--primary)]/5 glass z-50 transition-all duration-500 ${uiVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'}`}>
        <div className="flex items-center gap-4">
          <button onClick={() => window.location.href = '/'} className="p-2 hover:bg-[var(--primary)]/5 rounded-xl text-[var(--secondary)]">
            <ChevronLeft size={24} />
          </button>
          <h1 className="font-bold italic text-lg truncate max-w-[150px] md:max-w-md">{title}</h1>
        </div>

        <div className="flex items-center gap-1 md:gap-2">
          <button
            onClick={() => setNavVisible(true)}
            className="p-2 hover:bg-[var(--primary)]/5 rounded-xl text-[var(--secondary)]"
            title="Index & Bookmarks"
          >
            <List size={20} />
          </button>
          <button
            onClick={toggleBookmark}
            className={`p-2 rounded-xl transition-all ${currentCfi && bookmarks.includes(currentCfi) ? 'text-[var(--accent)] bg-[var(--accent)]/10' : 'text-[var(--secondary)] hover:bg-[var(--primary)]/5'}`}
            title="Bookmark"
          >
            <Bookmark size={20} fill={currentCfi && bookmarks.includes(currentCfi) ? "currentColor" : "none"} />
          </button>
          <button
            onClick={handleFullPageTranslate}
            className="p-2 hover:bg-[var(--primary)]/5 rounded-xl text-[var(--secondary)]"
            title="AI Friend"
          >
            <Sparkles size={20} />
          </button>
          <button
            onClick={toggleBionic}
            className={`p-2 rounded-xl transition-all ${settings.bionicEnabled ? 'bg-[var(--accent)]/10 text-[var(--accent)] shadow-inner' : 'hover:bg-[var(--primary)]/5 text-[var(--secondary)]'}`}
            title="Bionic Reading"
          >
            <Zap size={18} />
          </button>
          <button
            onClick={() => setSettingsVisible(true)}
            className="p-2 hover:bg-[var(--primary)]/5 rounded-xl text-[var(--secondary)]"
            title="Settings"
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative flex items-center justify-center overflow-hidden">
        {loading && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-[var(--bg)]">
            <div className="w-12 h-12 border-4 border-[var(--accent)]/20 border-t-[var(--accent)] rounded-full animate-spin"></div>
          </div>
        )}

        <div
          ref={viewerRef}
          className="w-full h-full"
          style={{
            backgroundColor: settings.theme === 'light' ? '#ffffff' :
              settings.theme === 'dark' ? '#0A0A0A' :
                settings.theme === 'sepia' ? '#f4ecd8' : '#000000'
          }}
        />

        <button
          onClick={prev}
          className={`absolute left-4 top-1/2 -translate-y-1/2 p-4 glass rounded-full z-20 transition-all duration-300 hidden md:flex ${uiVisible ? 'opacity-100' : 'opacity-0'}`}
        >
          <ChevronLeft size={32} />
        </button>

        <button
          onClick={next}
          className={`absolute right-4 top-1/2 -translate-y-1/2 p-4 glass rounded-full z-20 transition-all duration-300 hidden md:flex ${uiVisible ? 'opacity-100' : 'opacity-0'}`}
        >
          <ChevronRight size={32} />
        </button>
      </main>

      {/* Reader Footer (Progress Slider) */}
      <footer className={`px-6 py-4 glass border-t border-[var(--primary)]/5 z-50 transition-all duration-500 ${uiVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'}`}>
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-4 md:gap-8">
          <div className="flex items-center gap-4">
            <button onClick={prev} className="p-2 hover:bg-[var(--primary)]/5 rounded-lg text-[var(--secondary)]"><ChevronLeft size={20} /></button>
            <div className="flex flex-col items-center min-w-[80px]">
              {/* Use actual location index from epubjs — no jumping */}
              <span className="font-bold text-sm">{totalPages > 0 ? (currentPage || '--') : '--'}</span>
              <span className="text-[10px] uppercase font-bold opacity-30">Page of {totalPages || '--'}</span>
            </div>
            <button onClick={next} className="p-2 hover:bg-[var(--primary)]/5 rounded-lg text-[var(--secondary)]"><ChevronRight size={20} /></button>
          </div>

          <div className="flex-1 w-full space-y-2">
            <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest opacity-50">
              <span>{progress}% Completed</span>
              <span className="italic">{totalPages > 0 ? 'Location Sync' : 'Generating...'}</span>
            </div>
            {/* 
              KEY FIX: Use onPointerUp + onTouchEnd instead of onChange.
              This prevents the slider from snapping back during drag.
              Navigation fires ONLY when user releases the slider.
            */}
            <input
              type="range" min="0" max="100"
              defaultValue={progress}
              key={progress} // Re-mount when progress updates from relocated event
              className="w-full accent-[var(--accent)] h-1 bg-[var(--primary)]/10 rounded-full appearance-none cursor-pointer"
              onPointerUp={(e) => {
                const pct = parseInt((e.target as HTMLInputElement).value) / 100;
                if (rendition && rendition.book.locations.length() > 0) {
                  const cfi = rendition.book.locations.cfiFromPercentage(pct);
                  if (cfi) rendition.display(cfi);
                }
              }}
              onTouchEnd={(e) => {
                const pct = parseInt((e.target as HTMLInputElement).value) / 100;
                if (rendition && rendition.book.locations.length() > 0) {
                  const cfi = rendition.book.locations.cfiFromPercentage(pct);
                  if (cfi) rendition.display(cfi);
                }
              }}
            />
          </div>
        </div>
      </footer>

      {/* Modals */}
      <NavigationModal
        visible={navVisible}
        onClose={() => setNavVisible(false)}
        toc={toc}
        bookmarks={bookmarks}
        onNavigate={(cfi) => rendition?.display(cfi)}
        onRemoveBookmark={(cfi) => {
          const newBookmarks = bookmarks.filter(b => b !== cfi);
          setBookmarks(newBookmarks);
          db.books.update(parseInt(bookId || ''), { bookmarks: newBookmarks });
        }}
      />

      <AIBox 
        visible={aiVisible}
        text={selectedText}
        explanation={explanation}
        loading={aiLoading}
        onClose={() => setAiVisible(false)}
        languageMode={settings.languageMode}
        onLanguageChange={handleLanguageChange}
        settings={settings}
        onResize={handleAIBoxResize}
      />

      <SettingsModal
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
      />
    </div>
  );
}
