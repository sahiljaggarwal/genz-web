import React, { useState } from 'react';
import { useStore } from '@nanostores/react';
import { $settings, type Settings, DEFAULT_HINGLISH_PROMPT, DEFAULT_HINDI_PROMPT } from '../stores/settings';
import { X, Type, Sparkles, RefreshCw } from 'lucide-react';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

type Tab = 'appearance' | 'ai' | 'sync';

export default function SettingsModal({ visible, onClose }: SettingsModalProps) {
  const settings = useStore($settings);
  const [activeTab, setActiveTab] = useState<Tab>('appearance');

  if (!visible) return null;

  const updateSetting = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    $settings.set({ ...settings, [key]: value });
  };

  const resetPrompt = (mode: 'hindi' | 'hinglish') => {
    if (confirm(`Reset ${mode} prompt to default?`)) {
      if (mode === 'hindi') updateSetting('customHindiPrompt', DEFAULT_HINDI_PROMPT);
      else updateSetting('customHinglishPrompt', DEFAULT_HINGLISH_PROMPT);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-[100] p-4 font-sans">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-300" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl bg-[var(--bg)] rounded-[32px] shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-10 duration-500 border border-[var(--primary)]/10">
        <div className="flex h-[600px]">
          {/* Sidebar Tabs */}
          <div className="w-20 md:w-48 bg-[var(--card-bg)] border-r border-[var(--primary)]/5 flex flex-col p-4 gap-2">
            <TabButton active={activeTab === 'appearance'} onClick={() => setActiveTab('appearance')} icon={<Type size={20} />} label="Look" />
            <TabButton active={activeTab === 'ai'} onClick={() => setActiveTab('ai')} icon={<Sparkles size={20} />} label="AI Power" />
            <TabButton active={activeTab === 'sync'} onClick={() => setActiveTab('sync')} icon={<RefreshCw size={20} />} label="Sync" />
            
            <div className="mt-auto">
              <button onClick={onClose} className="w-full flex flex-col items-center gap-1 p-3 rounded-2xl hover:bg-red-500/10 text-red-500 transition-colors">
                <X size={20} />
                <span className="text-[10px] font-bold uppercase">Close</span>
              </button>
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <header className="p-6 border-b border-[var(--primary)]/5 flex justify-between items-center shrink-0">
              <h2 className="text-2xl font-bold italic tracking-tight">
                {activeTab === 'appearance' && 'Appearance'}
                {activeTab === 'ai' && 'AI Configuration'}
                {activeTab === 'sync' && 'Cross-Device Sync'}
              </h2>
            </header>

            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
              {activeTab === 'appearance' && (
                <div className="space-y-8 animate-in slide-in-from-right-4 duration-300 pb-10">
                  {/* Extreme Font Size */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <label className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">Text Size</label>
                      <span className="text-2xl font-bold text-[var(--accent)]">{settings.fontSize}px</span>
                    </div>
                    <input 
                      type="range" min="10" max="80" step="1"
                      value={settings.fontSize}
                      onChange={(e) => updateSetting('fontSize', parseInt(e.target.value))}
                      className="w-full accent-[var(--accent)] h-2 bg-[var(--primary)]/10 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  {/* Line Height */}
                  <div className="space-y-4">
                    <label className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">Line Spacing</label>
                    <div className="grid grid-cols-4 gap-2">
                      {[1.2, 1.4, 1.6, 2.0].map(val => (
                        <button 
                          key={val}
                          onClick={() => updateSetting('lineHeight', val)}
                          className={`py-2 rounded-xl text-xs font-bold border-2 transition-all ${settings.lineHeight === val ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-md' : 'border-[var(--primary)]/5 hover:border-[var(--accent)]/30'}`}
                        >
                          {val === 1.2 ? 'Tight' : val === 1.6 ? 'Perfect' : val === 2.0 ? 'Loose' : 'Normal'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Theme Selector */}
                  <div className="space-y-4">
                    <label className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">Theme Mode</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <ThemeCard id="light" label="Light" current={settings.theme} onClick={() => updateSetting('theme', 'light')} />
                      <ThemeCard id="dark" label="Dark" current={settings.theme} onClick={() => updateSetting('theme', 'dark')} />
                      <ThemeCard id="sepia" label="Sepia" current={settings.theme} onClick={() => updateSetting('theme', 'sepia')} />
                      <ThemeCard id="oled" label="OLED" current={settings.theme} onClick={() => updateSetting('theme', 'oled')} />
                    </div>
                  </div>

                  {/* Warmth Control */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <label className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">Eye Comfort (Warmth)</label>
                      <span className="text-sm font-bold text-orange-500">{settings.warmth}%</span>
                    </div>
                    <input 
                      type="range" min="0" max="100" step="1"
                      value={settings.warmth}
                      onChange={(e) => updateSetting('warmth', parseInt(e.target.value))}
                      className="w-full accent-orange-500 h-1.5 bg-[var(--primary)]/5 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  {/* Page Layout */}
                  <div className="space-y-4">
                    <label className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">Page Layout</label>
                    <div className="flex p-1 bg-[var(--primary)]/5 rounded-2xl gap-1">
                      {['auto', 'single', 'double'].map(layout => (
                        <button 
                          key={layout}
                          onClick={() => updateSetting('pageLayout', layout as any)}
                          className={`flex-1 py-3 text-xs font-bold rounded-xl capitalize transition-all ${settings.pageLayout === layout ? 'bg-[var(--accent)] text-white shadow-lg' : 'hover:bg-[var(--primary)]/5'}`}
                        >
                          {layout}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Margin Control */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <label className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">Page Margins</label>
                      <span className="text-sm font-bold text-[var(--accent)]">{settings.margin}px</span>
                    </div>
                    <input 
                      type="range" min="0" max="100" step="5"
                      value={settings.margin}
                      onChange={(e) => updateSetting('margin', parseInt(e.target.value))}
                      className="w-full accent-[var(--accent)] h-1.5 bg-[var(--primary)]/5 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'ai' && (
                <div className="space-y-8 animate-in slide-in-from-right-4 duration-300 pb-10">
                  <div className="space-y-4">
                    <label className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">AI Provider</label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {['gemini', 'openai', 'groq', 'deepseek', 'openrouter', 'nvidia'].map(p => (
                        <button 
                          key={p}
                          onClick={() => updateSetting('provider', p as any)}
                          className={`p-3 rounded-2xl text-[10px] font-bold border-2 capitalize transition-all ${settings.provider === p ? 'bg-[var(--accent)] text-white border-[var(--accent)]' : 'border-[var(--primary)]/5 hover:border-[var(--accent)]'}`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">API Key</label>
                    <input 
                      type="password"
                      placeholder="Enter your API Key..."
                      value={settings.apiKey}
                      onChange={(e) => updateSetting('apiKey', e.target.value)}
                      className="w-full p-4 rounded-2xl bg-[var(--primary)]/5 border-none outline-none focus:ring-4 ring-[var(--accent)]/20 transition-all text-sm"
                    />
                  </div>

                  {/* Dual Prompts */}
                  <div className="space-y-6 pt-4 border-t border-[var(--primary)]/5">
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">Hinglish System Prompt</label>
                        <button onClick={() => resetPrompt('hinglish')} className="text-[10px] font-bold text-[var(--accent)] uppercase flex items-center gap-1 hover:underline">
                          <RefreshCw size={10} /> Reset
                        </button>
                      </div>
                      <textarea 
                        value={settings.customHinglishPrompt}
                        onChange={(e) => updateSetting('customHinglishPrompt', e.target.value)}
                        className="w-full h-32 p-4 rounded-2xl bg-[var(--primary)]/5 border-none outline-none focus:ring-4 ring-[var(--accent)]/20 transition-all text-xs leading-relaxed custom-scrollbar resize-none"
                      />
                    </div>

                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold uppercase tracking-widest text-[var(--secondary)]">Hindi System Prompt</label>
                        <button onClick={() => resetPrompt('hindi')} className="text-[10px] font-bold text-[var(--accent)] uppercase flex items-center gap-1 hover:underline">
                          <RefreshCw size={10} /> Reset
                        </button>
                      </div>
                      <textarea 
                        value={settings.customHindiPrompt}
                        onChange={(e) => updateSetting('customHindiPrompt', e.target.value)}
                        className="w-full h-32 p-4 rounded-2xl bg-[var(--primary)]/5 border-none outline-none focus:ring-4 ring-[var(--accent)]/20 transition-all text-xs leading-relaxed custom-scrollbar resize-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'sync' && (
                <div className="h-full flex flex-col items-center justify-center text-center gap-6 animate-in slide-in-from-right-4 duration-300 pb-10">
                  <div className="w-20 h-20 bg-[var(--accent)]/10 rounded-[28px] flex items-center justify-center text-[var(--accent)] relative">
                    <RefreshCw size={40} className="animate-spin-slow" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2 italic">Device Sync (P2P)</h3>
                    <p className="text-xs text-[var(--secondary)] max-w-xs leading-relaxed">
                      Sync your library across devices without a server. No cloud, just pure peer-to-peer connection. Coming soon.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center md:flex-row md:gap-4 p-3 md:px-4 md:py-4 rounded-2xl transition-all duration-300 ${active ? 'bg-[var(--accent)] text-white shadow-lg shadow-[var(--accent)]/20' : 'hover:bg-[var(--primary)]/5 text-[var(--secondary)]'}`}
    >
      {icon}
      <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}

function ThemeCard({ id, label, current, onClick }: { id: string, label: string, current: string, onClick: () => void }) {
  const colors: Record<string, string> = {
    light: 'bg-white border-gray-200',
    dark: 'bg-black border-gray-800',
    sepia: 'bg-[#f4ecd8] border-[#e1d3b0]',
    oled: 'bg-black border-purple-900'
  };

  return (
    <button 
      onClick={onClick}
      className={`relative p-3 rounded-2xl border-2 transition-all group ${current === id ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/20' : 'border-[var(--primary)]/5 hover:border-[var(--accent)]/50'}`}
    >
      <div className={`w-full h-8 rounded-lg mb-2 ${colors[id]} shadow-inner`} />
      <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
      {current === id && <div className="absolute top-2 right-2 w-2 h-2 bg-[var(--accent)] rounded-full animate-ping" />}
    </button>
  );
}
