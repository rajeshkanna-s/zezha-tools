import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Clock,
    File as FileIcon,
    Download,
    Trash2,
    ArrowRight,
    SlidersHorizontal,
    ShieldCheck,
    Flame,
    Sparkles,
    X,
    FolderClock,
} from 'lucide-react';
import { toast } from 'sonner';
import { MENU_SECTIONS } from '../ToolsSidebar';
import { activityTracker, type ActivityStats } from '@/services/ActivityTracker';
import { useAppPreferences } from '@/hooks/useAppPreferences';
import {
    getRecentFiles,
    getRecentFileCopy,
    clearRecentFiles,
    removeRecentFile,
    RECENT_FILES_EVENT,
    type RecentFileMeta,
} from '@/services/recentFilesStore';

interface RecentHistoryPageProps {
    onSelectTool: (toolId: string, sectionId?: string) => void;
    onNavigateSection: (sectionId: string) => void;
}

function formatBytes(bytes: number): string {
    if (bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTimeAgo(ts: number): string {
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return new Date(ts).toLocaleDateString();
}

export const RecentHistoryPage: React.FC<RecentHistoryPageProps> = ({
    onSelectTool,
    onNavigateSection,
}) => {
    const { prefs } = useAppPreferences();
    const [recentFiles, setRecentFiles] = useState<RecentFileMeta[]>(() => getRecentFiles());
    const [stats, setStats] = useState<ActivityStats>(() => activityTracker.getStats());

    const refresh = useCallback(() => {
        setRecentFiles(getRecentFiles());
        setStats(activityTracker.getStats());
    }, []);

    useEffect(() => {
        refresh();
        window.addEventListener(RECENT_FILES_EVENT, refresh);
        window.addEventListener('riq-activity-changed', refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener(RECENT_FILES_EVENT, refresh);
            window.removeEventListener('riq-activity-changed', refresh);
            window.removeEventListener('storage', refresh);
        };
    }, [refresh]);

    const toolLookup = useMemo(() => {
        const map = new Map<string, { label: string; sectionId: string; sectionLabel: string; icon: React.FC<{ size?: number; className?: string }> }>();
        for (const s of MENU_SECTIONS) {
            if (s.items.length > 0) {
                for (const item of s.items) {
                    if (!map.has(item.id)) {
                        map.set(item.id, { label: item.label, sectionId: s.id, sectionLabel: s.label, icon: item.icon });
                    }
                }
            } else if (s.id !== 'home' && !map.has(s.id)) {
                map.set(s.id, { label: s.label, sectionId: s.id, sectionLabel: s.label, icon: s.icon });
            }
        }
        return map;
    }, []);

    const handleDownloadCopy = async (item: RecentFileMeta) => {
        const blob = await getRecentFileCopy(item.id);
        if (!blob) {
            toast.error('Saved file copy is not stored for this item (enable in Settings → Keep copies of recent files).');
            return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = item.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success(`Downloaded copy of ${item.name}`);
    };

    const handleClearFiles = async () => {
        await clearRecentFiles();
        refresh();
        toast.success('Recent files cleared from local browser storage.');
    };

    const handleClearTools = () => {
        activityTracker.clear();
        refresh();
        toast.success('Tool usage history cleared from local browser storage.');
    };

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 space-y-8 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
                <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[11px] font-bold mb-2">
                        <ShieldCheck size={12} />
                        <span>Stored Locally Only · Never Uploaded</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                        Recent
                    </h1>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-500">
                        Your recently opened tools and local file history saved in browser <code className="px-1 py-0.5 rounded bg-slate-100 text-[11px]">localStorage</code> &amp; <code className="px-1 py-0.5 rounded bg-slate-100 text-[11px]">IndexedDB</code>.
                    </p>
                </div>

                <a
                    href="/settings"
                    onClick={(e) => {
                        e.preventDefault();
                        onNavigateSection('settings');
                    }}
                    className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors shrink-0"
                >
                    <SlidersHorizontal size={14} className="text-indigo-600" />
                    <span>History Settings</span>
                    <ArrowRight size={12} />
                </a>
            </div>

            {/* Quick Local Usage Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Recent Files</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">{recentFiles.length}</div>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Tools Used</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">{stats.uniqueToolsUsed}</div>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Today</div>
                    <div className="text-2xl font-black text-indigo-600 mt-1">{stats.todayUsages}</div>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Opens</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">{stats.totalUsages}</div>
                </div>
            </div>

            {/* Recent Files Section */}
            <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <FolderClock size={18} className="text-indigo-600" />
                        <h2 className="text-lg font-bold text-slate-900">Recent Files</h2>
                        {!prefs.recentFilesEnabled && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-semibold">
                                Tracking Paused
                            </span>
                        )}
                    </div>
                    {recentFiles.length > 0 && (
                        <button
                            type="button"
                            onClick={handleClearFiles}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-xs font-semibold text-slate-700 hover:text-red-600 transition-colors cursor-pointer"
                        >
                            <Trash2 size={13} />
                            <span>Clear files</span>
                        </button>
                    )}
                </div>

                {recentFiles.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-slate-200/80 p-8 text-center space-y-2">
                        <FolderClock size={32} className="mx-auto text-slate-300" />
                        <p className="text-sm font-semibold text-slate-700">No recent files recorded yet</p>
                        <p className="text-xs text-slate-500 max-w-md mx-auto">
                            Open an image, PDF, audio, video, CSV, or archive in any tool — file names, sizes, thumbnails, and optional offline copies (&le;25 MB) stay locally on your device.
                        </p>
                    </div>
                ) : (
                    <div className="rounded-2xl bg-white border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-2xs">
                        {recentFiles.map((item) => {
                            const toolMeta = item.toolId ? toolLookup.get(item.toolId) : undefined;
                            return (
                                <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 text-xs">
                                    <div className="flex items-center gap-3 min-w-0">
                                        {item.thumbnail ? (
                                            <img
                                                src={item.thumbnail}
                                                alt=""
                                                className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                                            />
                                        ) : (
                                            <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                                                <FileIcon size={16} className="text-indigo-500" />
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <div className="font-bold text-slate-900 truncate">{item.name}</div>
                                            <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                                                <span>{formatBytes(item.size)}</span>
                                                <span>·</span>
                                                <span>{formatTimeAgo(item.lastOpenedAt)}</span>
                                                {(item.toolLabel || toolMeta?.label) && (
                                                    <>
                                                        <span>·</span>
                                                        <span className="text-indigo-600 font-semibold">
                                                            {item.toolLabel || toolMeta?.label}
                                                        </span>
                                                    </>
                                                )}
                                                {item.hasCopy && (
                                                    <span className="px-1.5 py-0.2 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                                                        Saved copy
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                        {item.hasCopy && (
                                            <button
                                                type="button"
                                                onClick={() => handleDownloadCopy(item)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 text-[11px] font-semibold text-indigo-600 cursor-pointer"
                                            >
                                                <Download size={12} />
                                                <span>Save Copy</span>
                                            </button>
                                        )}
                                        {item.toolId && (
                                            <button
                                                type="button"
                                                onClick={() => onSelectTool(item.toolId!, item.sectionId || toolMeta?.sectionId)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-[11px] font-semibold text-indigo-700 cursor-pointer"
                                            >
                                                <span>Open Tool</span>
                                                <ArrowRight size={11} />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            aria-label={`Remove ${item.name} from recent files`}
                                            onClick={() => { void removeRecentFile(item.id); }}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                                        >
                                            <X size={13} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Recently Used Tools Section */}
            <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Clock size={18} className="text-indigo-600" />
                        <h2 className="text-lg font-bold text-slate-900">Recently Used Tools</h2>
                    </div>
                    {stats.recentActivity.length > 0 && (
                        <button
                            type="button"
                            onClick={handleClearTools}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-xs font-semibold text-slate-700 hover:text-red-600 transition-colors cursor-pointer"
                        >
                            <Trash2 size={13} />
                            <span>Clear tool history</span>
                        </button>
                    )}
                </div>

                {stats.recentActivity.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-slate-200/80 p-8 text-center space-y-2">
                        <Clock size={32} className="mx-auto text-slate-300" />
                        <p className="text-sm font-semibold text-slate-700">No tool activity yet</p>
                        <p className="text-xs text-slate-500">
                            Open any calculator, converter, PDF utility, or developer tool — your history is recorded right here on your device.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {stats.recentActivity.map((ev, idx) => {
                            const info = toolLookup.get(ev.toolId);
                            const ToolIcon = info?.icon || Sparkles;
                            const secId = ev.sectionId || info?.sectionId;
                            return (
                                <button
                                    key={`${ev.toolId}-${ev.timestamp}-${idx}`}
                                    type="button"
                                    onClick={() => onSelectTool(ev.toolId, secId)}
                                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-white border border-slate-200/80 hover:border-indigo-300 shadow-2xs hover:shadow-sm text-left transition-all cursor-pointer group"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                            <ToolIcon size={17} />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 truncate">
                                                {ev.toolName || info?.label || ev.toolId}
                                            </div>
                                            <div className="text-[10px] text-slate-500 truncate mt-0.5">
                                                {(ev.sectionName || info?.sectionLabel || secId || 'Tool')} · {formatTimeAgo(ev.timestamp)}
                                            </div>
                                        </div>
                                    </div>
                                    <ArrowRight size={13} className="text-slate-400 group-hover:text-indigo-600 shrink-0" />
                                </button>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Most Used Tools */}
            {stats.mostUsed.length > 0 && (
                <section className="space-y-3">
                    <div className="flex items-center gap-2">
                        <Flame size={18} className="text-amber-500" />
                        <h2 className="text-lg font-bold text-slate-900">Most Frequently Used</h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {stats.mostUsed.map((m) => {
                            const info = toolLookup.get(m.toolId);
                            return (
                                <button
                                    key={m.toolId}
                                    type="button"
                                    onClick={() => onSelectTool(m.toolId, info?.sectionId)}
                                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-semibold text-slate-800 shadow-2xs cursor-pointer transition-all"
                                >
                                    <span>{m.toolName || info?.label || m.toolId}</span>
                                    <span className="px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                        {m.count}×
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </section>
            )}
        </div>
    );
};
