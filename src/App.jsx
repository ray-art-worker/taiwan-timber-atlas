import React, { useState } from 'react';
import {
  Grid2x2,
  Columns2,
  Layers,
  TreePine,
  Compass,
  ArrowUpRight,
} from 'lucide-react';
import {
  ARCHIVE_STATS,
  MERGED_WOODS,
  loadFlashcardProgress,
  loadUserNotes,
  saveFlashcardProgress,
  saveUserNote,
} from './utils/woodData';
import siteLinks from './data/site-links.json';
import AtlasView from './components/AtlasView';
import CompareView from './components/CompareView';
import FlashcardsView from './components/FlashcardsView';
import AcademyBanner from './components/AcademyBanner';

const NAV_TABS = [
  { id: 'atlas', label: '實拍圖鑑', sub: 'Atlas', icon: Grid2x2 },
  { id: 'compare', label: '雙材對照', sub: 'Compare', icon: Columns2 },
  { id: 'flashcards', label: '翻卡測驗', sub: 'Flashcards', icon: Layers },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('atlas');
  const [userNotes, setUserNotes] = useState(() => loadUserNotes());
  const [flashcardProgress, setFlashcardProgress] = useState(() =>
    loadFlashcardProgress()
  );
  const [compareSeedWood, setCompareSeedWood] = useState(null);

  const handleSaveNote = (woodName, text) => {
    const updated = saveUserNote(woodName, text);
    setUserNotes({ ...updated });
  };

  const handleSetCardStatus = (woodName, status) => {
    setFlashcardProgress((prev) => {
      const next = { ...prev, [woodName]: status };
      saveFlashcardProgress(next);
      return next;
    });
  };

  const handleResetProgress = () => {
    setFlashcardProgress({});
    saveFlashcardProgress({});
  };

  const handleCompareWith = (woodName) => {
    setCompareSeedWood(woodName);
    setActiveTab('compare');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasAcademyUrl =
    typeof siteLinks.primaryUrl === 'string' &&
    /^https?:\/\//i.test(siteLinks.primaryUrl.trim());

  const scrollToAcademy = () => {
    document
      .getElementById('symbiosis-academy')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="archive-grid-bg min-h-screen bg-[#0B0C0E] text-[#F5F5F4]">
      {/* Sticky Minimal Documentary Header */}
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#0B0C0E]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand Title */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#C89B6E]/35 bg-[#14161A] text-[#C89B6E]">
              <TreePine className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="font-serif text-base font-semibold tracking-wider text-[#F5F5F4] sm:text-lg">
                臺灣國產材實拍互動圖鑑
              </h1>
              <p className="font-mono text-[10px] tracking-widest text-[#71717A] uppercase">
                TAIWAN TIMBER ARCHIVE · {ARCHIVE_STATS.totalSpecies} SPECIES ·{' '}
                {ARCHIVE_STATS.totalImages} SPECIMEN PHOTOS
              </p>
            </div>
          </div>

          {/* Primary Module Navigation + Academy Shortcut */}
          <div className="flex flex-wrap items-center gap-2.5">
            <nav className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#14161A] p-1">
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                      isActive
                        ? 'bg-[#C89B6E]/18 text-[#F5E4D0] ring-1 ring-[#C89B6E]/45'
                        : 'text-[#A8A29E] hover:bg-white/[0.04] hover:text-[#F5F5F4]'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        isActive ? 'text-[#C89B6E]' : 'text-[#71717A]'
                      }`}
                    />
                    <span>{tab.label}</span>
                    <span className="hidden font-mono text-[10px] opacity-60 sm:inline">
                      {tab.sub}
                    </span>
                  </button>
                );
              })}
            </nav>

            {hasAcademyUrl ? (
              <a
                href={siteLinks.primaryUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C89B6E]/40 bg-[#14161A] px-3 py-2 text-xs font-medium text-[#EBD0B3] transition hover:border-[#C89B6E] hover:bg-[#C89B6E]/15"
              >
                <Compass className="h-3.5 w-3.5 text-[#C89B6E]" />
                <span>{siteLinks.brandName}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={scrollToAcademy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#14161A] px-3 py-2 text-xs text-[#D6D3D1] transition hover:border-[#C89B6E]/45 hover:text-[#F5E4D0]"
              >
                <Compass className="h-3.5 w-3.5 text-[#C89B6E]" />
                <span>{siteLinks.brandName}</span>
                <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9px] text-[#A8A29E]">
                  預備中
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="mx-auto max-w-[1520px] px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'atlas' && (
          <AtlasView
            woods={MERGED_WOODS}
            userNotes={userNotes}
            onSaveNote={handleSaveNote}
            onCompareWith={handleCompareWith}
          />
        )}

        {activeTab === 'compare' && (
          <CompareView
            woods={MERGED_WOODS}
            userNotes={userNotes}
            initialLeftName={compareSeedWood}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardsView
            woods={MERGED_WOODS}
            progress={flashcardProgress}
            onSetCardStatus={handleSetCardStatus}
            onResetProgress={handleResetProgress}
            userNotes={userNotes}
          />
        )}
      </main>

      {/* Symbiosis Academy Reserved Portal Section */}
      <AcademyBanner />

      {/* Subtle Documentary Footer */}
      <footer className="mt-8 border-t border-white/6 bg-[#090A0C]">
        <div className="mx-auto flex max-w-[1520px] flex-col items-center justify-between gap-2 px-4 py-5 text-[11px] text-[#71717A] sm:flex-row sm:px-6">
          <div>
            {siteLinks.brandName} 延伸教材 · 資料來源：{ARCHIVE_STATS.officialSource}（自動對應合併{' '}
            <code className="font-mono text-[#A8A29E]">woods-official-data.json</code> +{' '}
            <code className="font-mono text-[#A8A29E]">woods-metadata.json</code>）
          </div>
          <div className="font-mono">
            針葉樹 {ARCHIVE_STATS.coniferCount} 種 · 闊葉樹 {ARCHIVE_STATS.broadleafCount} 種 ·
            共 {ARCHIVE_STATS.totalImages} 張實拍附圖
          </div>
        </div>
      </footer>
    </div>
  );
}
