import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Search, Sparkles, ArrowRight, Star, Zap, CreditCard, PiggyBank, Calendar, Percent, FileSpreadsheet, BarChart3, Receipt, Image, Globe, ExternalLink, ShieldCheck, Clock, FolderClock, File as FileIcon } from 'lucide-react';
import { MENU_SECTIONS } from './ToolsSidebar';
import { useCustomTools } from '@/hooks/useCustomTools';
import { useFavouriteTools } from '@/hooks/useFavouriteTools';
import type { ToolMetadata } from '@/services/toolMetadata';
import { ensureToolMetadataLoaded, useLazyToolMetadata } from '@/services/lazyToolMetadata';
import { activityTracker } from '@/services/ActivityTracker';
import { getRecentFiles, RECENT_FILES_EVENT, type RecentFileMeta } from '@/services/recentFilesStore';
import { deduplicateSearchableTools, rankToolSearch } from './toolSearch';
import { prefetchTool, prefetchSection } from '@/utils/lazyPrefetch';

interface ToolsHomeProps {
  onSelectTool: (tool: string, sectionId?: string) => void;
  onSelectSection: (section: string) => void;
}

export const ToolsHome: React.FC<ToolsHomeProps> = ({ onSelectTool, onSelectSection }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const { hiddenIds } = useCustomTools();
  const { favouriteIds, toggleFavourite } = useFavouriteTools();
  const [recentFiles, setRecentFiles] = useState<RecentFileMeta[]>(() => getRecentFiles());
  const [recentTools, setRecentTools] = useState(() => activityTracker.getStats().recentActivity);
  const hasQuery = searchQuery.trim().length > 0;
  const { ready: metaReady, getMeta } = useLazyToolMetadata(hasQuery);

  const refreshHistory = useCallback(() => {
    setRecentFiles(getRecentFiles());
    setRecentTools(activityTracker.getStats().recentActivity);
  }, []);

  useEffect(() => {
    refreshHistory();
    window.addEventListener(RECENT_FILES_EVENT, refreshHistory);
    window.addEventListener('riq-activity-changed', refreshHistory);
    window.addEventListener('storage', refreshHistory);
    return () => {
      window.removeEventListener(RECENT_FILES_EVENT, refreshHistory);
      window.removeEventListener('riq-activity-changed', refreshHistory);
      window.removeEventListener('storage', refreshHistory);
    };
  }, [refreshHistory]);

  // Filter out hidden sections/items
  const visibleSections = useMemo(() => {
    return MENU_SECTIONS.map(section => {
      if (section.id === 'home') return null; // skip Home itself
      if (hiddenIds.includes(section.id)) return null;
      const visibleItems = section.items.filter(item => !hiddenIds.includes(item.id));
      return { ...section, items: visibleItems };
    }).filter(Boolean) as typeof MENU_SECTIONS;
  }, [hiddenIds]);

  // Lightweight lookup map for instant icon/label resolution (Pinned Favorites & Recent History)
  const toolLookupById = useMemo(() => {
    const map = new Map<
      string,
      { id: string; label: string; icon: React.FC<any>; sectionId: string; sectionLabel: string }
    >();
    visibleSections.forEach((section) => {
      if (section.items.length > 0) {
        section.items.forEach((item) => {
          if (!map.has(item.id)) {
            map.set(item.id, {
              id: item.id,
              label: item.label,
              icon: item.icon,
              sectionId: section.id,
              sectionLabel: section.label,
            });
          }
        });
      } else if (!map.has(section.id)) {
        map.set(section.id, {
          id: section.id,
          label: section.label,
          icon: section.icon,
          sectionId: section.id,
          sectionLabel: section.label,
        });
      }
    });
    return map;
  }, [visibleSections]);

  // Resolved Pinned Favorites (persisted in localStorage via useFavouriteTools)
  const pinnedTools = useMemo(() => {
    return favouriteIds
      .map((id) => toolLookupById.get(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, [favouriteIds, toolLookupById]);

  // Deduplicated recently used tools
  const uniqueRecentTools = useMemo(() => {
    const seen = new Set<string>();
    return recentTools.filter((ev) => {
      if (!ev.toolId || seen.has(ev.toolId)) return false;
      seen.add(ev.toolId);
      return true;
    });
  }, [recentTools]);

  // Flattened deduplicated list of all visible tools for searching (built lazily only when searching)
  const allVisibleTools = useMemo(() => {
    if (!hasQuery) return [];
    const raw: {
      id: string;
      label: string;
      icon: React.FC<any>;
      sectionId: string;
      sectionLabel: string;
      meta?: ToolMetadata;
    }[] = [];
    visibleSections.forEach(section => {
      if (section.items.length > 0) {
        section.items.forEach(item => {
          raw.push({
            id: item.id,
            label: item.label,
            icon: item.icon,
            sectionId: section.id,
            sectionLabel: section.label,
            meta: getMeta(item.id),
          });
        });
      } else {
        raw.push({
          id: section.id,
          label: section.label,
          icon: section.icon,
          sectionId: section.id,
          sectionLabel: section.label,
          meta: getMeta(section.id),
        });
      }
    });
    return deduplicateSearchableTools(raw);
  }, [visibleSections, hasQuery, metaReady, getMeta]);

  // Relevance-ranked search results (exact & prefix matches first, zero mid-word noise)
  const searchResults = useMemo(() => {
    return rankToolSearch(allVisibleTools, searchQuery);
  }, [searchQuery, allVisibleTools]);

  useEffect(() => {
    if (searchResults[0]) prefetchTool(searchResults[0].id);
  }, [searchResults]);

  const quickAccessTools = useMemo(() => [
    { id: 'precious-metals-calculator', sectionId: 'investments', label: 'Gold & Silver Rates', icon: Sparkles, color: 'text-amber-600 bg-amber-50' },
    { id: 'emi-calculator', sectionId: 'loans-emi', label: 'EMI Calculator', icon: CreditCard, color: 'text-emerald-600 bg-emerald-50' },
    { id: 'fd-calculator', sectionId: 'investments', label: 'FD Calculator', icon: PiggyBank, color: 'text-amber-600 bg-amber-50' },
    { id: 'dob-calculator', sectionId: 'utilities', label: 'DOB Calculator', icon: Calendar, color: 'text-blue-600 bg-blue-50' },
    { id: 'percentage-calculator', sectionId: 'utilities', label: 'Percentage', icon: Percent, color: 'text-indigo-600 bg-indigo-50' },
    { id: 'old-regime-tax', sectionId: 'business-tax', label: 'Old Regime Tax', icon: FileSpreadsheet, color: 'text-rose-600 bg-rose-50' },
    { id: 'new-regime-tax', sectionId: 'business-tax', label: 'New Regime Tax', icon: FileSpreadsheet, color: 'text-cyan-600 bg-cyan-50' },
    { id: 'tax-compare', sectionId: 'business-tax', label: 'Tax Compare', icon: BarChart3, color: 'text-purple-600 bg-purple-50' },
    { id: 'tds-calculator', sectionId: 'business-tax', label: 'TDS Calculator', icon: Receipt, color: 'text-teal-600 bg-teal-50' },
    { id: 'image-to-pdf', sectionId: 'convertors', label: 'Image to PDF', icon: Image, color: 'text-violet-600 bg-violet-50' }
  ], []);

  const handleNavigate = (sectionId: string, toolId: string) => {
    onSelectSection(sectionId);
    onSelectTool(toolId, sectionId);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-6 sm:space-y-8 animate-fade-in">
      {/* Premium Hero Banner */}
      <div className="bg-gradient-to-r from-primary via-indigo-600 to-violet-600 rounded-2xl sm:rounded-3xl p-5 sm:p-8 md:p-10 shadow-xl shadow-indigo-100/50 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]" />
        <div className="relative z-10 space-y-3 sm:space-y-4 max-w-3xl">

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black font-display tracking-tight leading-tight">
            Zezha Tools
          </h1>
          {/* Search Box in Hero */}
          <div className="relative max-w-md pt-1 sm:pt-2">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search across all tools and utilities..."
              value={searchQuery}
              onFocus={() => void ensureToolMetadataLoaded()}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-white text-slate-900 border border-transparent rounded-xl sm:rounded-2xl text-sm shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-white transition-all placeholder:text-slate-400 font-medium"
            />
          </div>
        </div>
      </div>

      {/* Conditional Rendering: Search Results vs Standard Sections Grid */}
      {searchQuery.trim() ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-slate-800 font-bold text-lg">Search Results ({searchResults.length})</h2>
            <button onClick={() => setSearchQuery('')} className="text-xs text-primary font-semibold hover:underline">Clear Search</button>
          </div>

          {searchResults.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
              <Search size={40} className="mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500 font-medium text-sm">No tools found matching "{searchQuery}"</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {searchResults.map(tool => {
                const Icon = tool.icon;
                const isFav = favouriteIds.includes(tool.id);
                return (
                  <div
                    key={`${tool.sectionId}-${tool.id}`}
                    onMouseEnter={() => prefetchTool(tool.id)}
                    onTouchStart={() => prefetchTool(tool.id)}
                    className="group bg-white rounded-2xl border border-slate-200/60 p-4 shadow-sm hover:shadow-md hover:border-primary/20 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 bg-primary/8 rounded-xl flex items-center justify-center text-primary group-hover:scale-105 transition-transform shrink-0">
                          <Icon size={20} />
                        </div>
                        <button
                          onClick={() => toggleFavourite(tool.id)}
                          className="text-slate-300 hover:text-amber-400 transition-colors p-1"
                          title={isFav ? "Remove from Favourites" : "Add to Favourites"}
                        >
                          <Star size={16} className={isFav ? "fill-amber-400 text-amber-400" : ""} />
                        </button>
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-sm group-hover:text-primary transition-colors">{tool.label}</h3>
                        <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-1">{tool.sectionLabel}</p>
                        {(() => {
                          const meta = getMeta(tool.id);
                          if (!meta) return null;
                          return (
                            <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed mt-0.5">
                              {meta.description}
                            </p>
                          );
                        })()}
                      </div>
                    </div>
                    <button
                      onClick={() => handleNavigate(tool.sectionId, tool.id)}
                      className="mt-4 flex items-center justify-between w-full text-xs font-semibold text-primary hover:text-primary-dark pt-2 border-t border-slate-50"
                    >
                      <span>Open Tool</span>
                      <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-10">
          {/* Pinned Favorites Strip */}
          {pinnedTools.length > 0 && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-amber-100 dark:border-amber-900/40 pb-2 gap-2">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-extrabold text-lg">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200/70 dark:border-amber-800 flex items-center justify-center text-amber-500">
                    <Star size={16} className="fill-amber-400 text-amber-500" />
                  </div>
                  <h2>Pinned Favorites</h2>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100/80 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                    {pinnedTools.length}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">
                  Click the star on any tool to pin or unpin
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {pinnedTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <div
                      key={`pin-${tool.id}`}
                      onMouseEnter={() => prefetchTool(tool.id)}
                      onTouchStart={() => prefetchTool(tool.id)}
                      onClick={() => handleNavigate(tool.sectionId, tool.id)}
                      className="group flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-br from-amber-50/50 via-white to-white dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-900 border border-amber-200/70 dark:border-amber-800/60 hover:border-amber-400 shadow-2xs hover:shadow-md transition-all cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-xl bg-amber-100/80 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100 group-hover:text-primary truncate">
                          {tool.label}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-400 truncate mt-0.5">
                          {tool.sectionLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavourite(tool.id);
                        }}
                        title="Unpin from Favorites"
                        aria-label={`Unpin ${tool.label}`}
                        className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-100/70 dark:hover:bg-amber-950 transition-colors shrink-0"
                      >
                        <Star size={15} className="fill-amber-400" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Access Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 gap-2">
              <div className="flex items-center gap-2 text-slate-800 font-extrabold text-lg">
                <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200/50 flex items-center justify-center text-slate-600">
                  <Zap size={16} className="text-amber-500 fill-amber-500" />
                </div>
                <h2>Quick Access</h2>
              </div>
              {pinnedTools.length === 0 && (
                <span className="text-[11px] font-medium text-slate-400 hidden sm:inline-flex items-center gap-1">
                  <Star size={12} className="text-amber-400" /> Star any tool to pin it here
                </span>
              )}
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-10 gap-3">
              {quickAccessTools.map(tool => {
                const Icon = tool.icon;
                const isFav = favouriteIds.includes(tool.id);
                return (
                  <div
                    key={tool.id}
                    onMouseEnter={() => prefetchTool(tool.id)}
                    onTouchStart={() => prefetchTool(tool.id)}
                    onClick={() => handleNavigate(tool.sectionId, tool.id)}
                    className="relative group bg-white rounded-2xl border border-slate-200/60 p-3 shadow-sm hover:shadow-md hover:border-primary/20 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col items-center justify-center text-center space-y-2"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavourite(tool.id);
                      }}
                      title={isFav ? 'Unpin from Favorites' : 'Pin to Favorites'}
                      aria-label={isFav ? `Unpin ${tool.label}` : `Pin ${tool.label}`}
                      className={`absolute top-1.5 right-1.5 p-1 rounded-md transition-opacity ${
                        isFav
                          ? 'opacity-100 text-amber-400'
                          : 'opacity-0 group-hover:opacity-100 text-slate-300 hover:text-amber-400'
                      }`}
                    >
                      <Star size={12} className={isFav ? 'fill-amber-400' : ''} />
                    </button>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tool.color} group-hover:scale-105 transition-transform shrink-0`}>
                      <Icon size={20} />
                    </div>
                    <span className="font-bold text-slate-700 text-xs group-hover:text-primary transition-colors line-clamp-2 leading-tight">
                      {tool.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Local History Strip: Recently Used Tools & Recent Files */}
          {(uniqueRecentTools.length > 0 || recentFiles.length > 0) && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 gap-2">
                <div className="flex items-center gap-2 text-slate-800 font-extrabold text-lg">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200/50 flex items-center justify-center text-indigo-600">
                    <Clock size={16} />
                  </div>
                  <h2>Recently Used</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectSection('recent')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  <span>View all</span>
                  <ArrowRight size={12} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {recentFiles.slice(0, 4).map((rf) => (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => rf.toolId ? handleNavigate(rf.sectionId || 'utilities', rf.toolId) : onSelectSection('recent')}
                    className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200/70 hover:border-primary/30 shadow-2xs text-left transition-all cursor-pointer group"
                  >
                    {rf.thumbnail ? (
                      <img src={rf.thumbnail} alt="" className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <FileIcon size={16} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-800 group-hover:text-primary truncate">{rf.name}</div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {rf.toolLabel || 'Local file'} · {(rf.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                  </button>
                ))}
                {uniqueRecentTools.slice(0, Math.max(0, 8 - Math.min(4, recentFiles.length))).map((ev, i) => {
                  const matched = toolLookupById.get(ev.toolId);
                  const TIcon = matched?.icon || FolderClock;
                  const isFav = favouriteIds.includes(ev.toolId);
                  return (
                    <div
                      key={`${ev.toolId}-${ev.timestamp}-${i}`}
                      onMouseEnter={() => prefetchTool(ev.toolId)}
                      onClick={() => handleNavigate(ev.sectionId || matched?.sectionId || 'utilities', ev.toolId)}
                      className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200/70 hover:border-primary/30 shadow-2xs text-left transition-all cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200/60 text-indigo-600 flex items-center justify-center shrink-0">
                        <TIcon size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-800 group-hover:text-primary truncate">
                          {ev.toolName || matched?.label || ev.toolId}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {ev.sectionName || matched?.sectionLabel || 'Recently used'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavourite(ev.toolId);
                        }}
                        title={isFav ? 'Unpin from Favorites' : 'Pin to Favorites'}
                        aria-label={isFav ? `Unpin ${ev.toolName || ev.toolId}` : `Pin ${ev.toolName || ev.toolId}`}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-amber-400 transition-colors shrink-0"
                      >
                        <Star size={14} className={isFav ? 'fill-amber-400 text-amber-400' : ''} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Main Grid: Grouped Sections */}
          {visibleSections.map(section => {
            const SectionIcon = section.icon;
            const isLarge = section.items.length > 12;
            const isExpanded = Boolean(expandedSections[section.id]);
            const shownItems = isLarge && !isExpanded ? section.items.slice(0, 8) : section.items;
            return (
              <div key={section.id} className="space-y-4 content-auto">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 gap-2">
                  <div className="flex items-center gap-2 text-slate-800 font-extrabold text-lg">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200/50 flex items-center justify-center text-slate-600">
                      <SectionIcon size={16} />
                    </div>
                    <h2>{section.label}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {section.items.length > 0 && (
                      <button
                        onClick={() => onSelectSection(section.id)}
                        className="text-xs text-slate-500 hover:text-primary font-medium bg-slate-50 hover:bg-primary/5 px-2.5 py-0.5 rounded-full border border-slate-100 transition-colors"
                      >
                        {section.items.length} {section.items.length === 1 ? 'tool' : 'tools'}
                      </button>
                    )}
                  </div>
                </div>

                {section.items.length > 0 ? (
                  <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {shownItems.map(item => {
                      const ToolIcon = item.icon;
                      const isFav = favouriteIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          onMouseEnter={() => prefetchTool(item.id)}
                          onTouchStart={() => prefetchTool(item.id)}
                          className="group bg-white rounded-2xl border border-slate-200/60 p-4 shadow-sm hover:shadow-md hover:border-primary/20 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="w-10 h-10 bg-primary/8 rounded-xl flex items-center justify-center text-primary group-hover:scale-105 transition-transform shrink-0">
                                <ToolIcon size={20} />
                              </div>
                              <button
                                onClick={() => toggleFavourite(item.id)}
                                className="text-slate-300 hover:text-amber-400 transition-colors p-1"
                                title={isFav ? "Remove from Favourites" : "Add to Favourites"}
                              >
                                <Star size={16} className={isFav ? "fill-amber-400 text-amber-400" : ""} />
                              </button>
                            </div>
                            <h3 className="font-bold text-slate-800 text-sm group-hover:text-primary transition-colors leading-tight">
                              {item.label}
                            </h3>
                          </div>
                          <button
                            onClick={() => handleNavigate(section.id, item.id)}
                            className="mt-4 flex items-center justify-between w-full text-xs font-semibold text-primary hover:text-primary-dark pt-2 border-t border-slate-50"
                          >
                            <span>Open Tool</span>
                            <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {isLarge && (
                    <div className="flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => setExpandedSections(prev => ({ ...prev, [section.id]: !isExpanded }))}
                        className="px-4 py-1.5 text-xs font-semibold text-primary bg-primary/5 hover:bg-primary/10 border border-primary/15 rounded-full transition-colors"
                      >
                        {isExpanded ? 'Show fewer' : `Show all ${section.items.length} ${section.label} tools`}
                      </button>
                    </div>
                  )}
                  </>
                ) : (
                  /* Standalone tool card e.g. govt-scheme-finder */
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    <div
                      className="group bg-white rounded-2xl border border-slate-200/60 p-4 shadow-sm hover:shadow-md hover:border-primary/20 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="w-10 h-10 bg-primary/8 rounded-xl flex items-center justify-center text-primary group-hover:scale-105 transition-transform shrink-0">
                            <SectionIcon size={20} />
                          </div>
                          <button
                            onClick={() => toggleFavourite(section.id)}
                            className="text-slate-300 hover:text-amber-400 transition-colors p-1"
                            title={favouriteIds.includes(section.id) ? "Remove from Favourites" : "Add to Favourites"}
                          >
                            <Star size={16} className={favouriteIds.includes(section.id) ? "fill-amber-400 text-amber-400" : ""} />
                          </button>
                        </div>
                        <h3 className="font-bold text-slate-800 text-sm group-hover:text-primary transition-colors leading-tight">
                          Launch {section.label}
                        </h3>
                      </div>
                      <button
                        onClick={() => {
                          if ((section as any).externalUrl) {
                            window.open((section as any).externalUrl, '_blank', 'noopener,noreferrer');
                          } else {
                            handleNavigate(section.id, section.id);
                          }
                        }}
                        className="mt-4 flex items-center justify-between w-full text-xs font-semibold text-primary hover:text-primary-dark pt-2 border-t border-slate-50"
                      >
                        <span>{(section as any).externalUrl ? 'Launch App' : 'Open Page'}</span>
                        {(section as any).externalUrl ? <ExternalLink size={12} /> : <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Official ZEZHA Corporate Brand Footer ── */}
      <footer className="mt-16 pt-10 pb-8 border-t border-slate-200/80 space-y-6">
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 md:p-8 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-indigo-200 tracking-wide">
              <ShieldCheck size={14} className="text-emerald-400" />
              <span>Official ZEZHA Technology Ecosystem</span>
            </div>
            <h3 className="text-xl md:text-2xl font-black font-display tracking-tight text-white">
              ZEZHA Technology Private Limited
            </h3>
            <p className="text-xs md:text-sm text-slate-300 max-w-xl">
              Building purposeful digital products, SaaS suites, and client-side browser tools. Explore our growing family of platforms.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
            <a
              href="https://zezha.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-slate-100 transition-colors shadow-sm"
            >
              <Globe size={14} className="text-primary" />
              <span>ZEZHA.IN</span>
              <ExternalLink size={12} className="text-slate-400" />
            </a>
            <a
              href="https://zezhatalent.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors border border-white/15"
            >
              <span>ZEZHA Talent</span>
              <ExternalLink size={12} className="text-slate-400" />
            </a>
            <a
              href="https://www.linkedin.com/company/zezha-technology"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600/30 hover:bg-blue-600/50 text-blue-100 text-xs font-bold transition-colors border border-blue-500/30"
            >
              <span>LinkedIn</span>
              <ExternalLink size={12} className="text-blue-300" />
            </a>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2 px-2">
          <p>© {new Date().getFullYear()} ZEZHA Technology Private Limited. Built by RajeshKanna S.</p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-slate-500">
            <a
              href="/contact"
              onMouseEnter={() => prefetchSection('contact')}
              onClick={(e) => {
                e.preventDefault();
                onSelectSection('contact');
              }}
              className="hover:text-primary transition-colors"
            >
              Contact
            </a>
            <span>•</span>
            <a
              href="/privacy"
              onMouseEnter={() => prefetchSection('privacy')}
              onClick={(e) => {
                e.preventDefault();
                onSelectSection('privacy');
              }}
              className="hover:text-primary transition-colors"
            >
              Privacy Center
            </a>
            <span>•</span>
            <a
              href="/settings"
              onMouseEnter={() => prefetchSection('settings')}
              onClick={(e) => {
                e.preventDefault();
                onSelectSection('settings');
              }}
              className="hover:text-primary transition-colors"
            >
              Settings
            </a>
            <span>•</span>
            <span className="text-primary font-semibold">ZEZHA Tools</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
