import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Loader2, Send, Copy, Download, Check, History, Trash2, Calendar, Share2, Image as ImageIcon, Wand2, ExternalLink, Hash, RefreshCw, X, BarChart3, FileSpreadsheet, Film, Play, Pause, Video, RotateCcw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CircuitField } from './components/CircuitField';
import { PulseGraph, Metric } from './components/PulseGraph';

import { VisualCalendar, ScheduledItem } from './components/VisualCalendar';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type VisualType = 'standard' | 'infographic' | 'cheatsheet' | 'animation';

interface PlatformContent {
  name: string;
  content: string;
  imagePrompt?: string;
  infographicPrompt?: string;
  cheatsheetPrompt?: string;
  animationPrompt?: string;
  imageUrl?: string;
  infographicUrl?: string;
  cheatsheetUrl?: string;
  animationUrl?: string;
  hashtags?: string[];
}

interface HistoryItem {
  id: string;
  date: number;
  topics: string;
  brandVoice: string;
  platform?: string;
  targetAudience?: string;
  result: string;
  platforms?: PlatformContent[];
  tags?: string[];
  metrics: Metric[];
}

const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore in restricted iframe
    }
  },
};

export default function App() {
  const [topics, setTopics] = useState('');
  const [brandVoice, setBrandVoice] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [platformsResult, setPlatformsResult] = useState<PlatformContent[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<string>('');
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = safeStorage.getItem('trend_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [error, setError] = useState('');
  const [scanUrl, setScanUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [companyContext, setCompanyContext] = useState('');
  const [toneFormality, setToneFormality] = useState(50);
  const [toneProfessionalism, setToneProfessionalism] = useState(50);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [platform, setPlatform] = useState('All Platforms');
  const [targetAudience, setTargetAudience] = useState('');
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [generatingImage, setGeneratingImage] = useState<string | null>(null);
  const [selectedVisualType, setSelectedVisualType] = useState<Record<string, VisualType>>({});
  const [customPrompts, setCustomPrompts] = useState<Record<string, string>>({});
  const [isPlayingMotionFx, setIsPlayingMotionFx] = useState<Record<string, boolean>>({});
  const [copiedPromptKey, setCopiedPromptKey] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [viewingImage, setViewingImage] = useState<{ url: string; platform: string; prompt: string; visualType?: string } | null>(null);
  const [copiedHashtags, setCopiedHashtags] = useState<string | null>(null);
  const [copiedFullPost, setCopiedFullPost] = useState<string | null>(null);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledItem[]>(() => {
    try {
      const saved = safeStorage.getItem('scheduled_posts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [accessState, setAccessState] = useState<'active' | 'blocked' | 'unlocked'>(() => {
    const saved = safeStorage.getItem('aetheris_access');
    if (saved === 'unlocked') return 'unlocked';
    if (saved === 'blocked') return 'blocked';
    return 'active';
  });
  const [timeLeft, setTimeLeft] = useState<number>(() => {
    if (safeStorage.getItem('aetheris_access') === 'unlocked') return 0;
    const saved = safeStorage.getItem('aetheris_time_left');
    return saved ? parseInt(saved, 10) : 300; // 5 minutes
  });
  const [sessionNum, setSessionNum] = useState<number>(() => {
    const saved = safeStorage.getItem('aetheris_session');
    return saved ? parseInt(saved, 10) : 1;
  });
  const [accessInput, setAccessInput] = useState('');
  const [accessError, setAccessError] = useState('');

  useEffect(() => {
    if (accessState === 'unlocked' || accessState === 'blocked') return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setAccessState('blocked');
          return 0;
        }
        safeStorage.setItem('aetheris_time_left', (prev - 1).toString());
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [accessState]);

  useEffect(() => {
    safeStorage.setItem('aetheris_access', accessState);
  }, [accessState]);

  useEffect(() => {
    safeStorage.setItem('aetheris_session', sessionNum.toString());
  }, [sessionNum]);

  const handleAccessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = accessInput.trim();
    if (!input) return;

    if (input === '9822') {
      setAccessState('unlocked');
      setAccessError('');
    } else if (input.includes('@') && input.includes('.')) {
      if (sessionNum === 1) {
        setSessionNum(2);
        setTimeLeft(300);
        setAccessState('active');
        setAccessError('');
        setAccessInput('');
      } else {
        setAccessError('Trial limit reached. Please purchase full access or enter an access code.');
      }
    } else {
      setAccessError('Please enter a valid email or access code.');
    }
  };

  useEffect(() => {
    safeStorage.setItem('trend_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    safeStorage.setItem('scheduled_posts', JSON.stringify(scheduledPosts));
  }, [scheduledPosts]);

  const getContentToExport = () => {
    if (platformsResult && platformsResult.length > 0) {
      if (activeTab) {
        const p = platformsResult.find(p => p.name === activeTab);
        return p ? p.content : '';
      }
      return platformsResult.map(p => `### ${p.name}\n${p.content}`).join('\n\n');
    }
    return result;
  };

  const handleCopy = async () => {
    const textToCopy = getContentToExport();
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleDirectShare = async () => {
    const textToCopy = getContentToExport();
    if (!textToCopy) return;
    
    // Always copy to clipboard first just in case
    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch(e) {}

    const encodedText = encodeURIComponent(textToCopy);
    
    if (activeTab === 'X' || activeTab === 'X (Twitter)') {
      window.open(`https://twitter.com/intent/tweet?text=${encodedText}`, '_blank');
    } else if (activeTab === 'LinkedIn') {
      window.open(`https://www.linkedin.com/feed/?shareActive=true`, '_blank');
      setShareNotice("Post copied to clipboard! Paste it into the LinkedIn post creator.");
      setTimeout(() => setShareNotice(null), 4000);
    } else {
      setShareNotice("Post content copied to clipboard!");
      setTimeout(() => setShareNotice(null), 3000);
    }
  };

  const handleGenerateImage = async (platformName: string, typeOverride?: VisualType) => {
    const currentPlatform = platformsResult.find(p => p.name === platformName);
    if (!currentPlatform) return;

    const vType = typeOverride || selectedVisualType[platformName] || 'standard';
    
    // Check if user entered a custom prompt in the custom prompt area
    const customPromptVal = customPrompts[`${platformName}-${vType}`]?.trim();
    
    // Choose appropriate prompt
    let promptToUse = customPromptVal || '';
    if (!promptToUse) {
      if (vType === 'animation') {
        promptToUse = currentPlatform.animationPrompt || `Cinematic dynamic motion video for ${currentPlatform.name} highlighting trend motion, camera dolly sweep, and glowing kinetic lighting.`;
      } else if (vType === 'infographic') {
        promptToUse = currentPlatform.infographicPrompt || `Data-driven infographic breakdown for ${currentPlatform.name} highlighting trend analysis, key metrics, and strategic comparisons.`;
      } else if (vType === 'cheatsheet') {
        promptToUse = currentPlatform.cheatsheetPrompt || `1-page executive cheat sheet and quick-reference framework card with numbered rules and action checklist for ${currentPlatform.name}.`;
      } else {
        promptToUse = currentPlatform.imagePrompt || `High-impact digital visual asset for ${currentPlatform.name}`;
      }
    }

    if (!promptToUse) return;

    setGeneratingImage(`${platformName}-${vType}`);
    setImageError(null);

    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptToUse,
          platform: platformName,
          visualType: vType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate visual asset');
      }

      const updateKey = vType === 'animation' ? 'animationUrl' : vType === 'infographic' ? 'infographicUrl' : vType === 'cheatsheet' ? 'cheatsheetUrl' : 'imageUrl';

      setPlatformsResult(prev =>
        prev.map(p => (p.name === platformName ? { ...p, [updateKey]: data.imageUrl } : p))
      );

      // Also persist in latest history item
      setHistory(prev =>
        prev.map((item, idx) => {
          if (idx === 0 && item.platforms) {
            return {
              ...item,
              platforms: item.platforms.map(p =>
                p.name === platformName ? { ...p, [updateKey]: data.imageUrl } : p
              ),
            };
          }
          return item;
        })
      );
    } catch (err: any) {
      console.error("Failed to generate visual:", err);
      setImageError(err.message || 'Visual generation failed');
    } finally {
      setGeneratingImage(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!result) return;
    setIsDownloading(true);
    try {
      const html2pdf = (await import('html2pdf.js')).default;
      const element = document.getElementById('result-content');
      if (element) {
        const opt = {
          margin:       0.5,
          filename:     'trend-strategy.pdf',
          image:        { type: 'jpeg' as const, quality: 0.98 },
          html2canvas:  { scale: 2, useCORS: true, logging: false },
          jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' as const }
        };
        // Use a wrapper to apply a light theme for the PDF if needed, 
        // or just rely on current styles (the dark theme text might need background).
        // Aetheris dark theme has dark background, so PDF needs to keep it.
        // html2pdf will capture the visual appearance.
        await html2pdf().set(opt).from(element).save();
      }
    } catch (err) {
      console.error('Failed to generate PDF: ', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleAddToCalendar = () => {
    if (!scheduleDate || !scheduleTime) return;
    const textToExport = getContentToExport();
    
    const newItem: ScheduledItem = {
      id: Date.now().toString(),
      date: scheduleDate,
      time: scheduleTime,
      topics: topics || 'Strategy',
      content: textToExport,
    };
    
    setScheduledPosts([...scheduledPosts, newItem]);
    setIsScheduleOpen(false);
  };

  const handleGoogleCalendar = () => {
    if (!scheduleDate || !scheduleTime) return;
    const start = new Date(`${scheduleDate}T${scheduleTime}`);
    const end = new Date(start.getTime() + 30 * 60000); // +30 mins

    const formatGCalDate = (d: Date) => d.toISOString().replace(/-|:|\.\d\d\d/g, "");

    const textToExport = getContentToExport();

    const url = new URL("https://calendar.google.com/calendar/render");
    url.searchParams.append("action", "TEMPLATE");
    url.searchParams.append("text", `Post: ${topics || 'Strategy'}`);
    url.searchParams.append("dates", `${formatGCalDate(start)}/${formatGCalDate(end)}`);
    url.searchParams.append("details", textToExport.substring(0, 5000));

    window.open(url.toString(), '_blank');
    setIsScheduleOpen(false);
  };

  const handleIcsDownload = () => {
    if (!scheduleDate || !scheduleTime) return;
    const start = new Date(`${scheduleDate}T${scheduleTime}`);
    const end = new Date(start.getTime() + 30 * 60000); // +30 mins

    const formatIcsDate = (d: Date) => d.toISOString().replace(/-|:|\.\d\d\d/g, "");

    const textToExport = getContentToExport();

    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      `DTSTART:${formatIcsDate(start)}`,
      `DTEND:${formatIcsDate(end)}`,
      `SUMMARY:Post: ${topics || 'Strategy'}`,
      `DESCRIPTION:${textToExport.replace(/\n/g, "\\n").substring(0, 5000)}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\n");

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'post-reminder.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setIsScheduleOpen(false);
  };

  const handleScanUrl = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!scanUrl.trim()) return;

    setScanning(true);
    setScanSuccess(false);
    setError('');

    try {
      const res = await fetch('/api/scan-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: scanUrl })
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to scan URL');
      }

      if (data.topics) setTopics(data.topics);
      if (data.brandVoice) setBrandVoice(data.brandVoice);
      if (data.companyContext) setCompanyContext(data.companyContext);
      
      setScanSuccess(true);
      setTimeout(() => setScanSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setScanning(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topics.trim() || !brandVoice.trim()) return;

    setLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          topics, 
          brand_voice: brandVoice, 
          companyContext,
          formality: toneFormality,
          professionalism: toneProfessionalism,
          platform,
          targetAudience
        })
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate content');
      }

      setResult(data.analysis || data.markdown || '');
      setPlatformsResult(data.platforms || []);
      setTags(data.tags || []);
      if (data.platforms && data.platforms.length > 0) {
        setActiveTab(data.platforms[0].name);
      } else {
        setActiveTab('');
      }
      setMetrics(data.metrics || []);

      const newItem: HistoryItem = {
        id: crypto.randomUUID(),
        date: Date.now(),
        topics,
        brandVoice,
        platform,
        targetAudience,
        result: data.analysis || data.markdown || '',
        platforms: data.platforms || [],
        tags: data.tags || [],
        metrics: data.metrics || []
      };

      setHistory(prev => [newItem, ...prev]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground font-mono overflow-hidden">
      {/* Zoom Bar */}
      <div className="fixed top-0 left-0 w-full bg-background border-b border-line z-[60] px-4 py-2 flex items-center justify-center shadow-md">
        <div className="flex items-center gap-4 w-full max-w-md">
          <span className="text-xs text-dim uppercase tracking-widest">Zoom</span>
          <input 
            type="range" min="50" max="150" value={zoom} onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 h-1 bg-line rounded-lg appearance-none cursor-pointer accent-amber"
          />
          <span className="text-xs text-amber w-8 text-right">{zoom}%</span>
        </div>
      </div>

      {/* Ambient Backgrounds */}
      <div className="depth-bg fixed inset-0 z-[-2]" />
      <CircuitField className="fixed inset-0 z-[-1] opacity-85 mix-blend-screen" />

      <div 
        className="relative z-0 max-w-6xl mx-auto px-4 py-16 sm:px-6 lg:px-8 flex flex-col min-h-screen"
        style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center', transition: 'transform 0.1s ease-out' }}
      >
        
        {/* Header Options */}
        <div className="absolute top-4 right-4 z-10 flex gap-2">
          <button
            onClick={() => setIsHistoryOpen(!isHistoryOpen)}
            className="p-2 bg-line text-foreground hover:bg-amber hover:text-black rounded-md transition-colors flex items-center justify-center min-w-[36px]"
            title="Toggle History"
          >
            <History className="w-5 h-5" />
          </button>
        </div>

        {/* System Brain Status */}
        <div className="absolute top-4 left-4 z-10 flex gap-3 opacity-60 pointer-events-none">
          <div className="flex items-center gap-2 text-xs font-mono bg-line/50 px-3 py-1.5 rounded-full border border-line">
            <Sparkles className="w-3 h-3 text-amber animate-pulse" />
            <span>High Thinking</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono bg-line/50 px-3 py-1.5 rounded-full border border-line">
            <span className="w-2 h-2 rounded-full bg-teal animate-ping" />
            <span>Search Grounding</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono bg-line/50 px-3 py-1.5 rounded-full border border-line">
            <span className="w-2 h-2 rounded-full bg-blue-400" />
            <span>Multi-Modal Features</span>
          </div>
        </div>

        {/* Logo Header */}
        <header className="mb-12 text-center">
          <p className="text-xs uppercase tracking-widest text-dim mb-2">Trend Analysis Engine</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight uppercase">
            Social Trend <span className="gold-text">Strategist</span>
          </h1>
          <hr className="gold-hairline my-6 max-w-xl mx-auto" />
          <p className="text-sm text-dim max-w-2xl mx-auto font-mono">
            Synthesize real-time trends into platform-optimized brand assets. Define your niche, set your voice, and generate high-conversion content.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 flex-grow mb-16">
          
          {/* Form Section */}
          <div className="lg:col-span-5">
            <div className="bench-card p-6 sm:p-8 sticky top-8">
              <form onSubmit={handleGenerate} className="space-y-6">

                <div className="p-4 border border-line rounded-md bg-black/40 mb-6">
                  <label htmlFor="scanUrl" className="block text-xs uppercase tracking-widest text-amber mb-2">
                    Auto-Extract from Website
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="scanUrl"
                      type="url"
                      placeholder="https://example.com"
                      className="flex-1 px-3 py-2 text-sm rounded-md border border-line bg-background text-foreground placeholder-ghost focus:outline-none focus:ring-1 focus:ring-amber focus:border-amber transition-colors font-mono"
                      value={scanUrl}
                      onChange={(e) => setScanUrl(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={handleScanUrl}
                      disabled={scanning || !scanUrl.trim()}
                      className={cn(
                        "px-4 py-2 rounded-md text-xs uppercase tracking-widest transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[80px]",
                        scanSuccess 
                          ? "bg-teal text-black" 
                          : "bg-line text-foreground hover:bg-amber hover:text-black"
                      )}
                    >
                      {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : scanSuccess ? "Success!" : 'Scan'}
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-dim font-mono">Input URL to auto-fill Topics & Voice.</p>
                </div>
                
                <div>
                  <label htmlFor="topics" className="block text-xs uppercase tracking-widest text-dim mb-2">
                    Topics / Interest Pillars
                  </label>
                  <input
                    id="topics"
                    type="text"
                    required
                    placeholder="e.g., AI Productivity Tools, Remote Work"
                    className="w-full px-4 py-3 rounded-md border border-line bg-background text-foreground placeholder-ghost focus:outline-none focus:ring-1 focus:ring-amber focus:border-amber transition-colors font-mono"
                    value={topics}
                    onChange={(e) => setTopics(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="brandVoice" className="block text-xs uppercase tracking-widest text-dim mb-2">
                    Brand Voice
                  </label>
                  <input
                    id="brandVoice"
                    type="text"
                    required
                    placeholder="e.g., Sarcastic tech bro, Empathetic coach"
                    className="w-full px-4 py-3 rounded-md border border-line bg-background text-foreground placeholder-ghost focus:outline-none focus:ring-1 focus:ring-amber focus:border-amber transition-colors font-mono"
                    value={brandVoice}
                    onChange={(e) => setBrandVoice(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="companyContext" className="block text-xs uppercase tracking-widest text-dim mb-2">
                    Company Context (Optional)
                  </label>
                  <textarea
                    id="companyContext"
                    rows={3}
                    placeholder="Brief summary of company identity or paste context here..."
                    className="w-full px-4 py-3 rounded-md border border-line bg-background text-foreground placeholder-ghost focus:outline-none focus:ring-1 focus:ring-amber focus:border-amber transition-colors font-mono resize-y"
                    value={companyContext}
                    onChange={(e) => setCompanyContext(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="targetAudience" className="block text-xs uppercase tracking-widest text-dim mb-2">
                      Target Audience (Optional)
                    </label>
                    <input
                      id="targetAudience"
                      type="text"
                      placeholder="e.g., Gen Z Devs, B2B Founders"
                      className="w-full px-4 py-3 rounded-md border border-line bg-background text-foreground placeholder-ghost focus:outline-none focus:ring-1 focus:ring-amber focus:border-amber transition-colors font-mono"
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="platform" className="block text-xs uppercase tracking-widest text-dim mb-2">
                      Target Platform
                    </label>
                    <div className="relative">
                      <select
                        id="platform"
                        className="w-full appearance-none px-4 py-3 rounded-md border border-line bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-amber focus:border-amber transition-colors font-mono"
                        value={platform}
                        onChange={(e) => setPlatform(e.target.value)}
                      >
                        <option value="All Platforms">All Platforms</option>
                        <option value="LinkedIn">LinkedIn</option>
                        <option value="X (Twitter)">X (Twitter)</option>
                        <option value="Instagram">Instagram</option>
                        <option value="TikTok">TikTok</option>
                        <option value="Substack">Substack</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-dim">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6 pt-2 pb-2">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-xs uppercase tracking-widest text-dim">Formality</label>
                      <span className="text-xs font-mono text-amber">{toneFormality}</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="100" 
                      value={toneFormality}
                      onChange={(e) => setToneFormality(parseInt(e.target.value))}
                      className="w-full h-1 bg-line rounded-lg appearance-none cursor-pointer accent-amber"
                    />
                    <div className="flex justify-between text-[10px] text-dim uppercase tracking-wider mt-2 font-mono">
                      <span>Formal</span>
                      <span>Casual</span>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-xs uppercase tracking-widest text-dim">Professionalism</label>
                      <span className="text-xs font-mono text-amber">{toneProfessionalism}</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="100" 
                      value={toneProfessionalism}
                      onChange={(e) => setToneProfessionalism(parseInt(e.target.value))}
                      className="w-full h-1 bg-line rounded-lg appearance-none cursor-pointer accent-amber"
                    />
                    <div className="flex justify-between text-[10px] text-dim uppercase tracking-wider mt-2 font-mono">
                      <span>Bold</span>
                      <span>Professional</span>
                    </div>
                  </div>
                </div>



                <button
                  type="submit"
                  disabled={loading}
                  className="bench-btn w-full inline-flex items-center justify-center gap-2 px-6 py-4 uppercase tracking-widest text-sm"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Searching Trends & Synthesizing...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Generate Strategy
                    </>
                  )}
                </button>

                {error && (
                  <div className="p-4 bg-red-950/40 text-red-200 border border-red-500/30 rounded-md text-xs font-mono mt-4 leading-relaxed">
                    <span className="font-bold text-red-400 block mb-1">[ERROR]</span>
                    {error}
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* Results Section */}
          <div className="lg:col-span-7">
            <div className="h-full min-h-[500px] bench-card p-6 sm:p-8">
              {!result && !loading && platformsResult.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-12">
                  <div className="w-16 h-16 rounded-full border border-line flex items-center justify-center mb-2">
                    <Sparkles className="w-8 h-8 text-dim" />
                  </div>
                  <p className="text-sm font-mono text-dim uppercase tracking-widest max-w-xs">
                    System standing by.<br/>Awaiting parameters.
                  </p>
                </div>
              )}
              
              {loading && !result && platformsResult.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center py-12 space-y-6">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-full animate-gold-glow-pulse"></div>
                    <Loader2 className="w-10 h-10 animate-spin text-amber relative z-10" />
                  </div>
                  <div className="space-y-2 text-center text-sm font-mono text-dim uppercase tracking-widest">
                    <p className="text-amber">Scanning real-time signals...</p>
                    <p>Identifying trend logic...</p>
                    <p>Applying linguistic mirroring...</p>
                  </div>
                </div>
              )}

              {(result || platformsResult.length > 0) && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col h-full"
                >
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-line">
                    <h2 className="text-sm font-mono uppercase tracking-widest text-amber">Market Intelligence</h2>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleDownloadPdf}
                        disabled={isDownloading}
                        className="p-2 bg-line text-foreground hover:bg-amber hover:text-black rounded-md transition-colors flex items-center justify-center min-w-[36px] disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Download PDF"
                      >
                        {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {metrics && metrics.length > 0 && <PulseGraph metrics={metrics} />}
                  
                  {result && (
                    <div className="mt-6 prose prose-invert max-w-none prose-headings:font-display prose-headings:text-amber prose-a:text-teal hover:prose-a:text-amber-glow prose-strong:text-foreground prose-p:font-mono prose-li:font-mono prose-hr:border-line bg-background p-6 rounded-lg border border-line flex-1">
                      <ReactMarkdown>{result}</ReactMarkdown>
                    </div>
                  )}
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* Social Platforms & Assets Section */}
        {(platformsResult.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bench-card p-6 sm:p-8"
          >
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-line">
              <h2 className="text-sm font-mono uppercase tracking-widest text-amber">Generated Content & Assets</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="p-2 bg-line text-foreground hover:bg-amber hover:text-black rounded-md transition-colors flex items-center justify-center min-w-[36px]"
                  title="Copy to clipboard"
                >
                  {copySuccess ? <Check className="w-4 h-4 text-teal" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  onClick={handleDirectShare}
                  className="p-2 bg-line text-foreground hover:bg-amber hover:text-black rounded-md transition-colors flex items-center justify-center min-w-[36px]"
                  title="Direct Share"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsScheduleOpen(true)}
                  className="p-2 bg-line text-foreground hover:bg-amber hover:text-black rounded-md transition-colors flex items-center justify-center min-w-[36px]"
                  title="Schedule Post"
                >
                  <Calendar className="w-4 h-4" />
                </button>
              </div>
            </div>

            {tags && tags.length > 0 && (
              <div className="mb-6">
                <h3 className="text-xs uppercase tracking-widest text-dim mb-3">Suggested Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag, idx) => (
                    <button
                      key={idx}
                      onClick={async () => {
                        try {
                          const tagText = tag.startsWith('#') ? tag : `#${tag}`;
                          await navigator.clipboard.writeText(tagText);
                          setCopiedTag(tagText);
                          setTimeout(() => setCopiedTag(null), 2000);
                        } catch (e) {}
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded-full border border-line bg-background hover:border-amber transition-colors"
                    >
                      <span>{tag.startsWith('#') ? tag : `#${tag}`}</span>
                      {copiedTag === (tag.startsWith('#') ? tag : `#${tag}`) ? <Check className="w-3 h-3 text-teal" /> : <Copy className="w-3 h-3 text-dim" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            <div className="flex flex-col h-full border border-line rounded-lg overflow-hidden bg-background">
              <div className="flex overflow-x-auto border-b border-line bg-line/20 p-2 gap-2 hide-scrollbar">
                {platformsResult.map((p) => (
                  <button
                    key={p.name}
                    onClick={() => setActiveTab(p.name)}
                    className={cn(
                      "px-4 py-2 text-sm font-mono tracking-widest uppercase transition-colors rounded-md whitespace-nowrap flex items-center gap-2",
                      activeTab === p.name 
                        ? "bg-amber text-black font-bold" 
                        : "text-dim hover:text-foreground hover:bg-line/50"
                    )}
                  >
                    <span>{p.name}</span>
                    {p.imageUrl && (
                      <span className="w-2 h-2 rounded-full bg-teal" title="Visual asset generated" />
                    )}
                  </button>
                ))}
              </div>

              {/* Post Content */}
              <div id="result-content" className="p-6 prose prose-invert max-w-none prose-headings:font-display prose-headings:text-amber prose-a:text-teal hover:prose-a:text-amber-glow prose-strong:text-foreground prose-p:font-mono prose-li:font-mono prose-hr:border-line flex-1">
                <ReactMarkdown>{platformsResult.find(p => p.name === activeTab)?.content || ''}</ReactMarkdown>
              </div>

              {/* Platform Hashtags Section */}
              {(() => {
                const currentPlatform = platformsResult.find(p => p.name === activeTab);
                const platformTags = (currentPlatform?.hashtags && currentPlatform.hashtags.length > 0)
                  ? currentPlatform.hashtags
                  : tags.map(t => t.startsWith('#') ? t : `#${t}`);

                if (!platformTags || platformTags.length === 0) return null;

                return (
                  <div className="bg-line/10 px-6 py-4 border-t border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-amber shrink-0">
                      <Hash className="w-3.5 h-3.5" />
                      <span>{currentPlatform?.name || 'Platform'} Hashtags:</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 flex-1 justify-start md:justify-end">
                      {platformTags.map((tag, idx) => (
                        <button
                          key={idx}
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(tag);
                              setCopiedTag(tag);
                              setTimeout(() => setCopiedTag(null), 2000);
                            } catch (e) {}
                          }}
                          className="px-2.5 py-1 text-xs font-mono rounded bg-background border border-line hover:border-amber transition-colors flex items-center gap-1.5"
                          title="Click to copy hashtag"
                        >
                          <span className="text-amber-300">{tag}</span>
                          {copiedTag === tag ? (
                            <Check className="w-3 h-3 text-teal" />
                          ) : (
                            <Copy className="w-2.5 h-2.5 text-dim" />
                          )}
                        </button>
                      ))}
                      <button
                        onClick={async () => {
                          try {
                            const allTags = platformTags.join(' ');
                            await navigator.clipboard.writeText(allTags);
                            setCopiedHashtags(activeTab);
                            setTimeout(() => setCopiedHashtags(null), 2000);
                          } catch (e) {}
                        }}
                        className="px-3 py-1 text-xs font-mono uppercase tracking-wider rounded bg-line/40 text-foreground hover:bg-amber hover:text-black transition-colors flex items-center gap-1.5 shrink-0"
                        title="Copy all hashtags for this post"
                      >
                        {copiedHashtags === activeTab ? <Check className="w-3 h-3 text-teal" /> : <Copy className="w-3 h-3" />}
                        <span>Copy All Tags</span>
                      </button>
                      <button
                        onClick={async () => {
                          try {
                            const fullText = `${currentPlatform?.content || ''}\n\n${platformTags.join(' ')}`;
                            await navigator.clipboard.writeText(fullText);
                            setCopiedFullPost(activeTab);
                            setTimeout(() => setCopiedFullPost(null), 2000);
                          } catch (e) {}
                        }}
                        className="px-3 py-1 text-xs font-mono uppercase tracking-wider rounded bg-amber/20 text-amber hover:bg-amber hover:text-black transition-colors flex items-center gap-1.5 shrink-0 font-bold"
                        title="Copy post body with hashtags appended"
                      >
                        {copiedFullPost === activeTab ? <Check className="w-3 h-3 text-teal" /> : <Copy className="w-3 h-3" />}
                        <span>Copy Post + Tags</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* AI Visual & Motion Studio Card (Hero Visual, Infographic, Cheat Sheet, Animates) */}
              {(() => {
                const currentPlatform = platformsResult.find(p => p.name === activeTab);
                if (!currentPlatform) return null;

                const currentVType: VisualType = selectedVisualType[activeTab] || 'standard';
                const isGenerating = generatingImage === `${activeTab}-${currentVType}` || generatingImage === activeTab;
                const promptKey = `${activeTab}-${currentVType}`;

                // Determine default AI prompt
                let defaultPrompt = '';
                let activeUrl: string | undefined;
                let typeLabel = 'Standard Hero Visual';
                let typeRatio = activeTab.toLowerCase().includes('tiktok') ? '9:16' : activeTab.toLowerCase().includes('instagram') ? '1:1' : '16:9';

                if (currentVType === 'animation') {
                  activeUrl = currentPlatform.animationUrl;
                  defaultPrompt = currentPlatform.animationPrompt || `Cinematic dynamic motion video for ${activeTab}. Dynamic camera dolly sweep, dramatic atmospheric volumetric lighting, subtle glowing particle physics, professional 60fps pacing.`;
                  typeLabel = 'Animates / Motion Video';
                  typeRatio = (activeTab.toLowerCase().includes('tiktok') || activeTab.toLowerCase().includes('instagram')) ? '9:16' : '16:9';
                } else if (currentVType === 'infographic') {
                  activeUrl = currentPlatform.infographicUrl;
                  defaultPrompt = currentPlatform.infographicPrompt || `Data-driven infographic breakdown for ${activeTab} with key trend metrics and chart callouts.`;
                  typeLabel = 'Data Infographic';
                  typeRatio = activeTab.toLowerCase().includes('tiktok') ? '9:16' : activeTab.toLowerCase().includes('instagram') ? '4:3' : '16:9';
                } else if (currentVType === 'cheatsheet') {
                  activeUrl = currentPlatform.cheatsheetUrl;
                  defaultPrompt = currentPlatform.cheatsheetPrompt || `1-page executive cheat sheet / reference card with framework steps and best practices.`;
                  typeLabel = 'Executive Cheat Sheet';
                  typeRatio = activeTab.toLowerCase().includes('tiktok') ? '9:16' : activeTab.toLowerCase().includes('instagram') ? '3:4' : '16:9';
                } else {
                  activeUrl = currentPlatform.imageUrl;
                  defaultPrompt = currentPlatform.imagePrompt || `High-impact digital asset for ${activeTab}.`;
                  typeLabel = 'Standard Hero Visual';
                  typeRatio = activeTab.toLowerCase().includes('tiktok') ? '9:16' : activeTab.toLowerCase().includes('instagram') ? '1:1' : '16:9';
                }

                // Custom prompt handling
                const customPromptVal = customPrompts[promptKey];
                const activePrompt = customPromptVal !== undefined ? customPromptVal : defaultPrompt;
                const isCustomized = customPromptVal !== undefined && customPromptVal.trim() !== defaultPrompt.trim() && customPromptVal.trim().length > 0;
                const isMotionPlaying = !!isPlayingMotionFx[activeTab];

                // Quick modifier preset chips
                const getPresetChips = () => {
                  if (currentVType === 'animation') {
                    return [
                      '🎬 4K Dolly Zoom In',
                      '⚡ Kinetic Speed-Ramp',
                      '🔄 360° Orbit Pan',
                      '✨ Volumetric Glow & Dust',
                      '🌊 Liquid Particle Flow',
                      '📊 Animated Metric Count-up',
                      '📱 9:16 Vertical Reel',
                    ];
                  }
                  if (currentVType === 'infographic') {
                    return [
                      '📊 Step-by-Step Flowchart',
                      '📈 Key Metric Stat Callouts',
                      '⚡ High-Contrast Dark Matrix',
                      '📐 Minimalist Vector Icons',
                    ];
                  }
                  if (currentVType === 'cheatsheet') {
                    return [
                      '📋 5-Step Action Checklist',
                      '🔢 Numbered Rulebook Card',
                      '💼 Executive Decision Matrix',
                      '💡 Summary Cheat Grid',
                    ];
                  }
                  return [
                    '📸 Cinematic Studio Lighting',
                    '💎 Obsidian & Gold Grade',
                    '🔮 Photorealistic 8K',
                    '🎨 Moody Depth of Field',
                  ];
                };

                const appendModifier = (modifier: string) => {
                  const cleanedMod = modifier.replace(/^[^\w\s]+\s*/, '').trim();
                  const currentText = activePrompt.trim();
                  const newText = currentText.endsWith('.') || currentText.endsWith(',')
                    ? `${currentText} ${cleanedMod}.`
                    : `${currentText}, ${cleanedMod}.`;
                  setCustomPrompts(prev => ({ ...prev, [promptKey]: newText }));
                };

                return (
                  <div className="bg-line/20 p-5 sm:p-6 border-t border-line space-y-5">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line/60">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Wand2 className="w-4 h-4 text-amber" />
                          <span className="text-xs font-mono uppercase tracking-widest text-amber font-bold">
                            AI Visual & Motion Studio
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-line text-dim">
                            Ratio: {typeRatio}
                          </span>
                          {currentVType === 'animation' && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber/20 text-amber font-bold flex items-center gap-1">
                              <Film className="w-3 h-3" /> Veo 3 Ready
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-dim">
                          Generate visuals and animates: choose a format, edit custom prompt instructions, and synthesize
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                        {activeUrl ? (
                          <>
                            <a
                              download={`trend-${currentVType}-${activeTab.toLowerCase().replace(/[^a-z0-9]/g, '-')}.jpg`}
                              href={activeUrl}
                              className="px-3 py-1.5 bg-line text-foreground hover:bg-amber hover:text-black rounded text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                              title="Download high-resolution image"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>
                            <button
                              onClick={() => handleGenerateImage(activeTab, currentVType)}
                              disabled={isGenerating}
                              className="px-3 py-1.5 border border-line text-dim hover:text-amber rounded text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 transition-colors disabled:opacity-50"
                              title="Regenerate with current prompt"
                            >
                              <RefreshCw className={cn("w-3.5 h-3.5", isGenerating && "animate-spin text-amber")} />
                              <span>{isGenerating ? 'Generating...' : 'Regenerate'}</span>
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleGenerateImage(activeTab, currentVType)}
                            disabled={isGenerating}
                            className="px-4 py-2 bg-gradient-to-r from-amber to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold uppercase tracking-widest text-xs rounded shadow-gold flex items-center gap-2 transition-all disabled:opacity-50"
                          >
                            {isGenerating ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Generating {typeLabel}...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4" />
                                <span>{isCustomized ? `Create ${typeLabel} (Custom)` : `Create ${typeLabel}`}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Format Selector Tabs (4 Formats) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {/* Hero Visual Tab */}
                      <button
                        type="button"
                        onClick={() => setSelectedVisualType(prev => ({ ...prev, [activeTab]: 'standard' }))}
                        className={cn(
                          "p-3 rounded-lg border text-left transition-all relative flex flex-col justify-between",
                          currentVType === 'standard'
                            ? "bg-amber/10 border-amber text-amber shadow-sm"
                            : "bg-background/60 border-line hover:border-amber/40 text-dim hover:text-foreground"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-mono font-bold flex items-center gap-1.5 truncate">
                            <ImageIcon className="w-3.5 h-3.5 shrink-0" /> Hero Visual
                          </span>
                          {currentPlatform.imageUrl && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-teal/20 text-teal font-bold shrink-0">
                              ✓ Ready
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-mono text-dim leading-snug line-clamp-2">
                          Cinematic editorial visual for feed engagement
                        </p>
                      </button>

                      {/* Infographic Tab */}
                      <button
                        type="button"
                        onClick={() => setSelectedVisualType(prev => ({ ...prev, [activeTab]: 'infographic' }))}
                        className={cn(
                          "p-3 rounded-lg border text-left transition-all relative flex flex-col justify-between",
                          currentVType === 'infographic'
                            ? "bg-amber/10 border-amber text-amber shadow-sm"
                            : "bg-background/60 border-line hover:border-amber/40 text-dim hover:text-foreground"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-mono font-bold flex items-center gap-1.5 truncate">
                            <BarChart3 className="w-3.5 h-3.5 shrink-0" /> Infographic
                          </span>
                          {currentPlatform.infographicUrl && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-teal/20 text-teal font-bold shrink-0">
                              ✓ Ready
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-mono text-dim leading-snug line-clamp-2">
                          Data breakdown, metrics comparison & flowchart
                        </p>
                      </button>

                      {/* Cheat Sheet Tab */}
                      <button
                        type="button"
                        onClick={() => setSelectedVisualType(prev => ({ ...prev, [activeTab]: 'cheatsheet' }))}
                        className={cn(
                          "p-3 rounded-lg border text-left transition-all relative flex flex-col justify-between",
                          currentVType === 'cheatsheet'
                            ? "bg-amber/10 border-amber text-amber shadow-sm"
                            : "bg-background/60 border-line hover:border-amber/40 text-dim hover:text-foreground"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-mono font-bold flex items-center gap-1.5 truncate">
                            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" /> Cheat Sheet
                          </span>
                          {currentPlatform.cheatsheetUrl && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-teal/20 text-teal font-bold shrink-0">
                              ✓ Ready
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-mono text-dim leading-snug line-clamp-2">
                          1-page framework guide, rules matrix & checklist
                        </p>
                      </button>

                      {/* Animates / Motion Video Tab */}
                      <button
                        type="button"
                        onClick={() => setSelectedVisualType(prev => ({ ...prev, [activeTab]: 'animation' }))}
                        className={cn(
                          "p-3 rounded-lg border text-left transition-all relative flex flex-col justify-between",
                          currentVType === 'animation'
                            ? "bg-amber/15 border-amber text-amber shadow-sm ring-1 ring-amber/30"
                            : "bg-background/60 border-line hover:border-amber/40 text-dim hover:text-foreground"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-mono font-bold flex items-center gap-1.5 truncate">
                            <Film className="w-3.5 h-3.5 text-amber shrink-0" /> Animates
                          </span>
                          {currentPlatform.animationUrl && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-teal/20 text-teal font-bold shrink-0">
                              ✓ Ready
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-mono text-dim leading-snug line-clamp-2">
                          Motion video concept, Veo prompt & dynamic kinetic FX
                        </p>
                      </button>
                    </div>

                    {/* Generation State */}
                    {isGenerating && (
                      <div className="py-12 border border-dashed border-amber/40 bg-black/40 rounded-lg flex flex-col items-center justify-center text-center p-6 space-y-3">
                        <div className="relative">
                          <div className="w-12 h-12 rounded-full border border-amber/30 animate-ping absolute inset-0" />
                          <Loader2 className="w-12 h-12 animate-spin text-amber relative z-10" />
                        </div>
                        <p className="text-sm font-mono text-amber font-bold uppercase tracking-wider">
                          Synthesizing {typeLabel}
                        </p>
                        <p className="text-xs font-mono text-dim max-w-md">
                          Rendering custom asset optimized for {activeTab} ({typeRatio}) using Gemini Image... (~3-4s)
                        </p>
                      </div>
                    )}

                    {/* Rendered Asset Display */}
                    {activeUrl && !isGenerating && (
                      <div className="space-y-3">
                        <div 
                          className="relative group overflow-hidden rounded-lg border border-line bg-black/50 cursor-pointer shadow-lg max-w-2xl mx-auto"
                          onClick={() => setViewingImage({
                            url: activeUrl!,
                            platform: activeTab,
                            prompt: activePrompt,
                            visualType: typeLabel,
                          })}
                        >
                          <img
                            src={activeUrl}
                            alt={`${activeTab} ${typeLabel}`}
                            className={cn(
                              "w-full max-h-[480px] object-contain rounded-lg transition-all duration-700",
                              isMotionPlaying && currentVType === 'animation' && "scale-105 filter brightness-110 drop-shadow-[0_0_30px_rgba(212,175,55,0.4)]"
                            )}
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <span className="px-3.5 py-2 bg-black/80 backdrop-blur-md rounded-full border border-amber/50 text-xs font-mono text-amber flex items-center gap-2 shadow-xl">
                              <ExternalLink className="w-4 h-4" /> Click to view full resolution
                            </span>
                          </div>
                        </div>

                        {/* Motion Controls & Animate Actions */}
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 bg-background/50 border border-line/40 rounded p-2.5">
                          <div className="flex items-center gap-2">
                            {currentVType === 'animation' ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setIsPlayingMotionFx(prev => ({ ...prev, [activeTab]: !prev[activeTab] }));
                                }}
                                className={cn(
                                  "px-3 py-1.5 rounded text-xs font-mono flex items-center gap-1.5 transition-all font-bold",
                                  isMotionPlaying
                                    ? "bg-amber text-black"
                                    : "bg-line hover:bg-amber/20 text-amber border border-amber/30"
                                )}
                              >
                                {isMotionPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                                <span>{isMotionPlaying ? 'Pause Motion FX' : '▶ Play Motion FX Preview'}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedVisualType(prev => ({ ...prev, [activeTab]: 'animation' }));
                                  const customAnimPrompt = `Dynamic video motion animation based on this ${typeLabel}: smooth 3D camera push-in, volumetric ambient golden lighting, subtle kinetic physics, and high-impact motion.`;
                                  setCustomPrompts(prev => ({ ...prev, [`${activeTab}-animation`]: customAnimPrompt }));
                                }}
                                className="px-3 py-1.5 bg-line hover:bg-amber/20 text-amber border border-amber/30 rounded text-xs font-mono flex items-center gap-1.5 transition-colors font-bold"
                                title="Generate an animation based on this visual"
                              >
                                <Film className="w-3.5 h-3.5" />
                                <span>🎬 Animate This Visual</span>
                              </button>
                            )}

                            {currentVType === 'animation' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const veoFormatted = `${activePrompt}\n\nCamera: Slow cinematic dolly zoom in, 60fps, 4K resolution.\nLighting: Volumetric ambient glow, cinematic contrast.\nAspect Ratio: ${typeRatio}`;
                                  try {
                                    await navigator.clipboard.writeText(veoFormatted);
                                    setCopiedPromptKey(`veo-${promptKey}`);
                                    setTimeout(() => setCopiedPromptKey(null), 2500);
                                  } catch (e) {}
                                }}
                                className="px-3 py-1.5 border border-line text-dim hover:text-teal rounded text-xs font-mono flex items-center gap-1.5 transition-colors"
                                title="Copy prompt formatted for Veo 3 / Runway / Sora"
                              >
                                {copiedPromptKey === `veo-${promptKey}` ? <Check className="w-3.5 h-3.5 text-teal" /> : <Video className="w-3.5 h-3.5" />}
                                <span>{copiedPromptKey === `veo-${promptKey}` ? 'Veo Prompt Copied!' : 'Copy Veo 3 Prompt'}</span>
                              </button>
                            )}
                          </div>

                          <div className="text-[10px] font-mono text-dim text-right">
                            {currentVType === 'animation' && "⚡ Kinetic motion simulation active"}
                            {currentVType === 'infographic' && "📊 Multi-stat data visualization"}
                            {currentVType === 'cheatsheet' && "📋 1-page executive framework card"}
                            {currentVType === 'standard' && "📸 High-impact feed stop visual"}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* CUSTOM PROMPT AREA (For Animates & Visuals) */}
                    <div className="bg-background/90 border border-line rounded-lg p-3 sm:p-4 space-y-3">
                      {/* Prompt Area Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-line/50">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono uppercase tracking-widest text-foreground font-bold flex items-center gap-1.5">
                            {currentVType === 'animation' ? <Film className="w-3.5 h-3.5 text-amber" /> : <Wand2 className="w-3.5 h-3.5 text-amber" />}
                            {typeLabel} Prompt
                          </span>
                          {isCustomized ? (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber/20 text-amber font-bold flex items-center gap-1">
                              ✏ Custom Prompt Active
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-line text-dim">
                              ✦ AI Default
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {isCustomized && (
                            <button
                              type="button"
                              onClick={() => {
                                setCustomPrompts(prev => {
                                  const copy = { ...prev };
                                  delete copy[promptKey];
                                  return copy;
                                });
                              }}
                              className="text-dim hover:text-amber text-[11px] font-mono flex items-center gap-1 px-2 py-0.5 rounded hover:bg-line/40 transition-colors"
                              title="Reset back to AI default prompt"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset to Default</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={async () => {
                              if (activePrompt) {
                                try {
                                  await navigator.clipboard.writeText(activePrompt);
                                  setCopiedPromptKey(promptKey);
                                  setTimeout(() => setCopiedPromptKey(null), 2000);
                                } catch (e) {}
                              }
                            }}
                            className="text-dim hover:text-teal transition-colors flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded hover:bg-line/40"
                            title="Copy prompt"
                          >
                            {copiedPromptKey === promptKey ? <Check className="w-3.5 h-3.5 text-teal" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedPromptKey === promptKey ? 'Copied' : 'Copy Prompt'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Editable Text Area for Custom Prompt */}
                      <div className="space-y-1.5">
                        <textarea
                          rows={3}
                          value={activePrompt}
                          onChange={(e) => setCustomPrompts(prev => ({ ...prev, [promptKey]: e.target.value }))}
                          placeholder={
                            currentVType === 'animation'
                              ? "Enter custom animation directions (camera dolly, zoom speed, lighting shift, motion physics, kinetic pacing, 60fps)..."
                              : currentVType === 'infographic'
                              ? "Enter custom infographic directives (data stats, comparison cards, flowchart steps, color accents)..."
                              : currentVType === 'cheatsheet'
                              ? "Enter custom cheat sheet matrix directives (numbered rules, checklist points, framework layout)..."
                              : "Enter custom visual asset directions (composition, studio lighting, materials, subject)..."
                          }
                          className="w-full bg-black/60 border border-line focus:border-amber focus:ring-1 focus:ring-amber/40 rounded-lg p-3 text-xs font-mono text-foreground placeholder:text-dim/50 leading-relaxed transition-all resize-y"
                        />
                        <div className="flex items-center justify-between text-[10px] font-mono text-dim px-1">
                          <span>
                            {currentVType === 'animation'
                              ? "Direct the animation & camera motion — edits take effect immediately upon generating."
                              : "Customize the visual prompt — click any preset chip below to append keywords."}
                          </span>
                          <span>{activePrompt.length} chars</span>
                        </div>
                      </div>

                      {/* Quick Modifier Chips */}
                      <div className="pt-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-dim shrink-0 mr-1">
                            Quick Chips:
                          </span>
                          {getPresetChips().map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => appendModifier(chip)}
                              className="px-2 py-1 text-[10px] font-mono rounded bg-line/60 text-dim hover:text-amber hover:bg-amber/15 border border-line hover:border-amber/40 transition-all flex items-center gap-1"
                              title={`Append "${chip}" to prompt`}
                            >
                              <span>+</span>
                              <span>{chip}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Image Error Notice */}
                    {imageError && (
                      <div className="p-3 bg-red-950/40 text-red-200 border border-red-500/30 rounded text-xs font-mono">
                        <span className="font-bold text-red-400 block mb-0.5">[GENERATION ERROR]</span>
                        {imageError}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </motion.div>
        )}

        <VisualCalendar
          items={scheduledPosts}
          onUpdateItem={(updatedItem) => setScheduledPosts(scheduledPosts.map(p => p.id === updatedItem.id ? updatedItem : p))}
          onDeleteItem={(id) => setScheduledPosts(scheduledPosts.filter(p => p.id !== id))}
        />

        {/* History Sidebar overlay */}
        {isHistoryOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsHistoryOpen(false)} />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              className="relative w-full max-w-sm bg-background border-l border-line shadow-2xl h-full flex flex-col p-6 overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-display uppercase tracking-widest text-amber">History</h2>
                <button 
                  onClick={() => setIsHistoryOpen(false)}
                  className="text-dim hover:text-white"
                >
                  Close
                </button>
              </div>

              {history.length === 0 ? (
                <p className="text-dim text-sm font-mono">No previous strategies found.</p>
              ) : (
                <div className="space-y-4">
                  {history.map((item) => (
                    <div 
                      key={item.id} 
                      className="p-4 border border-line rounded-lg hover:border-amber cursor-pointer transition-colors"
                      onClick={() => {
                        setTopics(item.topics);
                        setBrandVoice(item.brandVoice);
                        setPlatform(item.platform || 'All Platforms');
                        setTargetAudience(item.targetAudience || '');
                        setResult(item.result);
                        const restoredPlatforms = (item.platforms || []).map(p => ({
                          ...p,
                          infographicPrompt: p.infographicPrompt || `Data-driven infographic breakdown for ${p.name} with key trend metrics and chart callouts.`,
                          cheatsheetPrompt: p.cheatsheetPrompt || `1-page executive cheat sheet / reference card with framework steps and best practices for ${p.name}.`,
                          animationPrompt: p.animationPrompt || `Cinematic dynamic motion video for ${p.name} with camera dolly sweep, volumetric lighting, and particle motion.`,
                        }));
                        setPlatformsResult(restoredPlatforms);
                        setTags(item.tags || []);
                        if (item.platforms && item.platforms.length > 0) {
                          setActiveTab(item.platforms[0].name);
                        } else {
                          setActiveTab('');
                        }
                        setMetrics(item.metrics || []);
                        setIsHistoryOpen(false);
                      }}
                    >
                      <div className="text-xs text-dim mb-2 font-mono">
                        {new Date(item.date).toLocaleString()}
                      </div>
                      <div className="text-sm font-bold text-foreground mb-1 truncate">
                        {item.topics}
                      </div>
                      <div className="text-xs text-amber truncate font-mono">
                        Voice: {item.brandVoice}
                      </div>
                      <button
                        className="mt-3 text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setHistory(history.filter(h => h.id !== item.id));
                        }}
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}

        {/* Schedule Modal */}
        {isScheduleOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsScheduleOpen(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm bg-background border border-line shadow-2xl p-6 rounded-lg font-mono"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-display uppercase tracking-widest text-amber">Schedule Post</h2>
                <button onClick={() => setIsScheduleOpen(false)} className="text-dim hover:text-white">Close</button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs uppercase text-dim mb-2 tracking-widest">Date</label>
                  <input type="date" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} className="w-full bg-background border border-line rounded px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-amber focus:border-amber transition-colors" />
                </div>
                <div>
                  <label className="block text-xs uppercase text-dim mb-2 tracking-widest">Time</label>
                  <input type="time" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)} className="w-full bg-background border border-line rounded px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-amber focus:border-amber transition-colors" />
                </div>

                <div className="pt-4 flex flex-col gap-3">
                  <button 
                    onClick={handleAddToCalendar}
                    disabled={!scheduleDate || !scheduleTime}
                    className="w-full bench-btn px-6 py-3 font-bold uppercase tracking-widest text-sm text-center disabled:opacity-50 disabled:cursor-not-allowed border-teal text-teal hover:bg-teal hover:text-black"
                  >
                    Add to Visual Calendar
                  </button>
                  <button 
                    onClick={handleGoogleCalendar}
                    disabled={!scheduleDate || !scheduleTime}
                    className="w-full bench-btn px-6 py-3 font-bold uppercase tracking-widest text-sm text-center disabled:opacity-50 disabled:cursor-not-allowed border-amber text-amber hover:bg-amber hover:text-black"
                  >
                    Google Calendar
                  </button>
                  <button 
                    onClick={handleIcsDownload}
                    disabled={!scheduleDate || !scheduleTime}
                    className="w-full px-6 py-3 font-bold uppercase tracking-widest text-sm text-center bg-line text-foreground rounded-lg hover:bg-line/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Download .ics
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Full Image Preview Modal */}
        {viewingImage && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 bg-black/90 backdrop-blur-md" onClick={() => setViewingImage(null)}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative max-w-4xl w-full max-h-[90vh] bg-background border border-line rounded-xl shadow-2xl overflow-hidden flex flex-col font-mono"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b border-line bg-line/20">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-amber" />
                  <span className="text-sm font-bold uppercase tracking-wider text-amber">
                    {viewingImage.platform} · {viewingImage.visualType || 'Visual Asset'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    download={`trend-${(viewingImage.visualType || 'asset').toLowerCase().replace(/[^a-z0-9]/g, '-')}-${viewingImage.platform.toLowerCase().replace(/[^a-z0-9]/g, '-')}.jpg`}
                    href={viewingImage.url}
                    className="px-3 py-1.5 bg-amber text-black font-bold uppercase tracking-wider text-xs rounded hover:bg-amber-400 transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download {viewingImage.visualType || 'Asset'}
                  </a>
                  <button
                    onClick={() => setViewingImage(null)}
                    className="p-1.5 text-dim hover:text-white rounded-full bg-line/40 hover:bg-line transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-black/60">
                <img
                  src={viewingImage.url}
                  alt={`${viewingImage.platform} Full Visual Asset`}
                  className="max-h-[65vh] w-auto max-w-full object-contain rounded-lg border border-line/50 shadow-2xl"
                />
              </div>
              {viewingImage.prompt && (
                <div className="p-4 border-t border-line bg-background text-xs text-dim">
                  <span className="font-bold text-amber block mb-1">Visual Prompt:</span>
                  {viewingImage.prompt}
                </div>
              )}
            </motion.div>
          </div>
        )}

        {/* Floating Share Notice Toast */}
        {shareNotice && (
          <div className="fixed bottom-6 right-6 z-[130] bg-black/90 border border-teal text-teal-200 px-5 py-3 rounded-lg shadow-2xl text-xs font-mono flex items-center gap-2 animate-bounce">
            <Check className="w-4 h-4 text-teal" />
            <span>{shareNotice}</span>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-auto text-center pb-8">
          <hr className="gold-hairline max-w-sm mx-auto mb-6" />
          <p className="text-xs font-mono uppercase tracking-widest text-dim space-y-2">
            <span className="block hover:text-amber transition-colors">Aetheris.technology@outlook.com</span>
            <span className="block text-ghost font-bold mt-2">Aetheris.Technology.</span>
          </p>
        </footer>
      </div>
    </div>
  );
}
