import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, X, ArrowRight, Command } from 'lucide-react';
import { MENU_SECTIONS } from './ToolsSidebar';
import type { ToolMetadata } from '@/services/toolMetadata';
import { useLazyToolMetadata } from '@/services/lazyToolMetadata';
import { useCustomTools } from '@/hooks/useCustomTools';
import { activityTracker } from '@/services/ActivityTracker';
import { deduplicateSearchableTools, rankToolSearch } from './toolSearch';
import { prefetchTool } from '@/utils/lazyPrefetch';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (sectionId: string, toolId: string, externalUrl?: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, onSelect }) => {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { hiddenIds } = useCustomTools();
  const { ready: metaReady, getMeta } = useLazyToolMetadata(isOpen);

  const allItems = useMemo(() => {
    const raw: {
      id: string;
      label: string;
      sectionId: string;
      sectionLabel: string;
      icon: React.FC<{ size?: number; className?: string }>;
      desc?: string;
      meta?: ToolMetadata;
      externalUrl?: string;
    }[] = [];
    for (const s of MENU_SECTIONS) {
      if (s.id === 'home' || hiddenIds.includes(s.id)) continue;
      if (s.items.length > 0) {
        for (const item of s.items) {
          if (hiddenIds.includes(item.id)) continue;
          const meta = getMeta(item.id);
          raw.push({
            id: item.id,
            label: item.label,
            sectionId: s.id,
            sectionLabel: s.label,
            icon: item.icon,
            desc: meta?.description,
            meta,
            externalUrl: item.externalUrl,
          });
        }
      } else {
        const meta = getMeta(s.id);
        raw.push({
          id: s.id,
          label: s.label,
          sectionId: s.id,
          sectionLabel: s.label,
          icon: s.icon,
          desc: meta?.description,
          meta,
          externalUrl: s.externalUrl,
        });
      }
    }
    return deduplicateSearchableTools(raw);
  }, [hiddenIds, metaReady, getMeta]);

  const results = useMemo(() => {
    const q = query.trim();
    const recentOrder = new Map<string, number>();
    activityTracker.getStats().recentActivity.forEach((ev, idx) => {
      if (!recentOrder.has(ev.toolId)) recentOrder.set(ev.toolId, idx);
    });
    if (!q) {
      const recents = allItems.filter((item) => recentOrder.has(item.id)).sort((a, b) => (recentOrder.get(a.id) ?? 999) - (recentOrder.get(b.id) ?? 999));
      const rest = allItems.filter((item) => !recentOrder.has(item.id));
      return [...recents, ...rest].slice(0, 18);
    }
    return rankToolSearch(allItems, q, { recentOrder, limit: 30 });
  }, [query, allItems, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const top = results[activeIdx];
    if (top && !top.externalUrl) prefetchTool(top.id);
  }, [isOpen, results, activeIdx]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      const chosen = results[activeIdx];
      onSelect(chosen.sectionId, chosen.id, chosen.externalUrl);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-start justify-center pt-[10vh] px-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
          <Search size={18} className="text-indigo-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${allItems.length}+ tools (PDF, image, audio, video, code, tax...)`}
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono font-semibold text-slate-500">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            aria-label="Close search"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto custom-scrollbar divide-y divide-slate-50">
          {results.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No tools matching &ldquo;{query}&rdquo;
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={`${item.sectionId}-${item.id}`}
                  type="button"
                  onMouseEnter={() => {
                    setActiveIdx(idx);
                    if (!item.externalUrl) prefetchTool(item.id);
                  }}
                  onClick={() => {
                    onSelect(item.sectionId, item.id, item.externalUrl);
                    onClose();
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                    isSelected ? 'bg-indigo-50/90' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}>
                    <Icon size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold truncate ${isSelected ? 'text-indigo-700' : 'text-slate-800'}`}>
                        {item.label}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 shrink-0">
                        {item.sectionLabel}
                      </span>
                    </div>
                    {item.desc && (
                      <p className="text-xs text-slate-400 truncate mt-0.5">{item.desc}</p>
                    )}
                  </div>
                  <ArrowRight size={14} className={`shrink-0 ${isSelected ? 'text-indigo-500' : 'text-slate-300'}`} />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <Command size={12} className="text-indigo-500" />
            <span>Use ↑ ↓ to navigate, Enter to open</span>
          </span>
          <span>{allItems.length} client-side tools</span>
        </div>
      </div>
    </div>
  );
};
