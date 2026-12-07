import React, { useRef, useMemo, useState, useEffect, useCallback, Suspense } from 'react';
import {
    Download,
    Upload,
    AlertTriangle,
    Info,
    ShieldCheck,
    EyeOff,
    Eye,
    RotateCcw,
    HardDrive,
    Star,
    Sun,
    Moon,
    Monitor,
    Calendar,
    Hash,
    Type,
    Keyboard,
    Layout,
    Volume2,
    VolumeX,
    Zap,
    ZapOff,
    Globe,
    Home,
    Minus,
    Trash2,
    Clock,
    FolderOpen,
    File as FileIcon,
    PanelLeft,
    Search,
    Mail,
    ArrowRight,
    CopyCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { MENU_SECTIONS } from '../ToolsSidebar';
import { useCustomTools } from '@/hooks/useCustomTools';
import { useFavouriteTools } from '@/hooks/useFavouriteTools';
import { useAppPreferences, type FontSize, type DateFormat, type ThemeMode } from '@/hooks/useAppPreferences';
import { TOOL_DOMAINS } from '../ToolsDomainLanding';
import { activityTracker } from '@/services/ActivityTracker';

const CloudBackupSection = React.lazy(() =>
    import('./CloudBackupSection').then((m) => ({ default: m.CloudBackupSection }))
);
import {
    getRecentFiles,
    clearRecentFiles,
    getRecentFileCopy,
    getIndexedDbStats,
    getLocalStorageBytes,
    eraseAllLocalData,
    RECENT_FILES_EVENT,
    type RecentFileMeta,
} from '@/services/recentFilesStore';
import { isForbiddenObjectKey } from '@/utils/security';

interface GlobalSettingsProps {
    onNavigateSection?: (sectionId: string) => void;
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

/* ═══════════════════════════════════════════════════════════════
   Reusable toggle switch
   ═══════════════════════════════════════════════════════════════ */
const ToggleSwitch: React.FC<{
    on: boolean;
    onChange: () => void;
    size?: 'sm' | 'md';
    ariaLabel?: string;
}> = ({ on, onChange, size = 'md', ariaLabel }) => {
    const w = size === 'sm' ? 'w-8 h-[18px]' : 'w-10 h-5';
    const dot = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
    const onPos = size === 'sm' ? 'left-[15px]' : 'left-[22px]';
    return (
        <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={ariaLabel}
            onClick={onChange}
            className={`relative ${w} rounded-full transition-colors duration-200 shrink-0 cursor-pointer ${
                on ? 'bg-gradient-to-r from-indigo-500 to-violet-500' : 'bg-slate-200'
            }`}
        >
            <span
                className={`absolute top-0.5 ${dot} rounded-full bg-white shadow-sm transition-all duration-200 ${
                    on ? onPos : 'left-0.5'
                }`}
            />
        </button>
    );
};

/* ═══════════════════════════════════════════════════════════════
   Reusable option card for radio-style selections
   ═══════════════════════════════════════════════════════════════ */
const OptionCard: React.FC<{
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
    label: string;
    description?: string;
}> = ({ active, onClick, icon, label, description }) => (
    <button
        type="button"
        onClick={onClick}
        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer ${
            active
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm shadow-indigo-100'
                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
        }`}
    >
        <div className={`shrink-0 ${active ? 'text-indigo-500' : 'text-slate-400'}`}>{icon}</div>
        <div className="min-w-0">
            <span className={`text-xs font-semibold block ${active ? 'text-indigo-700' : 'text-slate-700'}`}>
                {label}
            </span>
            {description && <span className="text-[10px] text-slate-400 block mt-0.5">{description}</span>}
        </div>
    </button>
);

/* ═══════════════════════════════════════════════════════════════
   Visual theme swatch card (Light / Dark / System)
   ═══════════════════════════════════════════════════════════════ */
const ThemePreviewCard: React.FC<{
    mode: ThemeMode;
    active: boolean;
    onClick: () => void;
    label: string;
    icon: React.ReactNode;
}> = ({ mode, active, onClick, label, icon }) => (
    <button
        type="button"
        onClick={onClick}
        className={`flex flex-col items-center gap-2 p-2.5 rounded-xl border transition-all duration-200 cursor-pointer ${
            active
                ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/40'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
        }`}
    >
        <div data-preserve-light="true" className="w-full h-9 rounded-lg border border-slate-200/80 overflow-hidden flex shadow-2xs">
            {mode === 'light' && (
                <>
                    <div className="w-1/3 border-r border-slate-200" style={{ backgroundColor: '#f1f5f9' }} />
                    <div className="flex-1" style={{ backgroundColor: '#ffffff' }} />
                </>
            )}
            {mode === 'dark' && (
                <>
                    <div className="w-1/3 border-r border-slate-800" style={{ backgroundColor: '#0f172a' }} />
                    <div className="flex-1" style={{ backgroundColor: '#020617' }} />
                </>
            )}
            {mode === 'system' && (
                <>
                    <div className="w-1/2 border-r border-slate-300" style={{ backgroundColor: '#ffffff' }} />
                    <div className="w-1/2" style={{ backgroundColor: '#0f172a' }} />
                </>
            )}
        </div>
        <div
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                active ? 'text-indigo-700' : 'text-slate-700'
            }`}
        >
            {icon}
            <span>{label}</span>
        </div>
    </button>
);

export const GlobalSettings: React.FC<GlobalSettingsProps> = ({ onNavigateSection }) => {
    const fileRef = useRef<HTMLInputElement>(null);
    const { hiddenIds, toggleItem, resetVisibility, isLoaded } = useCustomTools();
    const { favouriteIds, toggleFavourite, resetFavourites } = useFavouriteTools();
    const { prefs, updatePref, resetPrefs } = useAppPreferences();

    const [recentFiles, setRecentFiles] = useState<RecentFileMeta[]>(() => getRecentFiles());
    const [activityStats, setActivityStats] = useState(() => activityTracker.getStats());
    const [localStorageBytes, setLocalStorageBytes] = useState<number>(() => getLocalStorageBytes());
    const [idbStats, setIdbStats] = useState<{ bytes: number; copiesCount: number }>({ bytes: 0, copiesCount: 0 });
    const [favQuery, setFavQuery] = useState('');
    const [availQuery, setAvailQuery] = useState('');
    const [isErasing, setIsErasing] = useState(false);

    const refreshLocalStats = useCallback(async () => {
        setRecentFiles(getRecentFiles());
        setActivityStats(activityTracker.getStats());
        setLocalStorageBytes(getLocalStorageBytes());
        const idb = await getIndexedDbStats();
        setIdbStats(idb);
    }, []);

    useEffect(() => {
        refreshLocalStats();
        const handler = () => {
            refreshLocalStats();
        };
        window.addEventListener(RECENT_FILES_EVENT, handler);
        window.addEventListener('riq-activity-changed', handler);
        window.addEventListener('riq-prefs-changed', handler);
        window.addEventListener('storage', handler);
        return () => {
            window.removeEventListener(RECENT_FILES_EVENT, handler);
            window.removeEventListener('riq-activity-changed', handler);
            window.removeEventListener('riq-prefs-changed', handler);
            window.removeEventListener('storage', handler);
        };
    }, [refreshLocalStats]);

    const handleDownloadRecentCopy = async (item: RecentFileMeta) => {
        const blob = await getRecentFileCopy(item.id);
        if (!blob) {
            toast.error('Saved file copy is no longer in browser IndexedDB.');
            refreshLocalStats();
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

    const handleClearRecentFiles = async () => {
        await clearRecentFiles();
        await refreshLocalStats();
        toast.success('Recent files cleared from browser storage');
    };

    const handleClearToolHistory = () => {
        activityTracker.clear();
        refreshLocalStats();
        toast.success('Recently used tool history cleared');
    };

    const handleEraseAllLocalData = async () => {
        if (
            !window.confirm(
                'Erase ALL local browser data for Zezha Tools? This removes preferences, favourite tools, hidden tools, recent files, IndexedDB copies, tool history, and local tool records permanently.'
            )
        ) {
            return;
        }
        setIsErasing(true);
        try {
            await eraseAllLocalData();
            resetPrefs();
            await refreshLocalStats();
            toast.success('All local browser data erased.');
        } finally {
            setIsErasing(false);
        }
    };

    const handleExport = () => {
        try {
            const data: Record<string, unknown> = {};
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key) {
                    try {
                        data[key] = JSON.parse(localStorage.getItem(key) || 'null');
                    } catch {
                        data[key] = localStorage.getItem(key);
                    }
                }
            }

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `zezha-tools-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            toast.success('Zezha Tools backup exported successfully!');
        } catch (err) {
            console.error(err);
            toast.error('Failed to export data');
        }
    };

    const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Backup file is too large (maximum 5 MB).');
            if (fileRef.current) fileRef.current.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target?.result as string);
                if (typeof data !== 'object' || data === null || Array.isArray(data)) {
                    throw new Error('Invalid backup file structure');
                }

                const entries = Object.entries(data).filter(
                    ([key]) =>
                        typeof key === 'string' &&
                        key.length > 0 &&
                        key.length <= 128 &&
                        !isForbiddenObjectKey(key) &&
                        !key.startsWith('sb-')
                );
                if (entries.length === 0 || entries.length > 500) {
                    throw new Error('Invalid backup entry count');
                }

                if (
                    !window.confirm(
                        '⚠️ WARNING: This will overwrite ALL your current saved data (preferences, trackers, history, favourites). Are you sure you want to proceed?'
                    )
                ) {
                    if (fileRef.current) fileRef.current.value = '';
                    return;
                }

                entries.forEach(([key, value]) => {
                    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
                });

                toast.success('Backup imported successfully! Reloading page to apply...');
                setTimeout(() => window.location.reload(), 1200);
            } catch (err) {
                console.error(err);
                toast.error('Invalid backup file format');
            }
            if (fileRef.current) fileRef.current.value = '';
        };
        reader.onerror = () => {
            toast.error('Failed to read file');
            if (fileRef.current) fileRef.current.value = '';
        };
        reader.readAsText(file);
    };

    const allTools = useMemo(() => {
        const seen = new Set<string>();
        const tools: { id: string; label: string; sectionLabel: string; icon: React.FC<{ size?: number; className?: string }> }[] = [];
        MENU_SECTIONS.forEach((section) => {
            if (section.items.length > 0) {
                section.items.forEach((item) => {
                    if (seen.has(item.id)) return;
                    seen.add(item.id);
                    tools.push({ id: item.id, label: item.label, sectionLabel: section.label, icon: item.icon });
                });
            } else if (!seen.has(section.id)) {
                seen.add(section.id);
                tools.push({ id: section.id, label: section.label, sectionLabel: '', icon: section.icon });
            }
        });
        return tools;
    }, []);

    const totalTools = allTools.length;
    const visibleTools = totalTools - hiddenIds.length;

    const storageInfo = useMemo(() => {
        const maxBytes = 5 * 1024 * 1024;
        const totalAll = localStorageBytes + idbStats.bytes;
        return {
            usedBytes: localStorageBytes,
            totalAll,
            maxBytes,
            usedMB: (localStorageBytes / (1024 * 1024)).toFixed(2),
            percentage: Math.min(100, Math.round((localStorageBytes / maxBytes) * 100)),
        };
    }, [localStorageBytes, idbStats.bytes]);

    const filteredFavSections = useMemo(() => {
        const q = favQuery.trim().toLowerCase();
        return MENU_SECTIONS.filter((s) => s.items.length > 0)
            .map((section) => ({
                ...section,
                items: q
                    ? section.items.filter(
                          (item) =>
                              item.label.toLowerCase().includes(q) ||
                              section.label.toLowerCase().includes(q)
                      )
                    : section.items,
            }))
            .filter((section) => section.items.length > 0);
    }, [favQuery]);

    const filteredAvailSections = useMemo(() => {
        const q = availQuery.trim().toLowerCase();
        return MENU_SECTIONS.filter((s) => s.items.length > 0)
            .map((section) => ({
                ...section,
                items: q
                    ? section.items.filter(
                          (item) =>
                              item.label.toLowerCase().includes(q) ||
                              section.label.toLowerCase().includes(q)
                      )
                    : section.items,
            }))
            .filter((section) => section.items.length > 0 || section.label.toLowerCase().includes(q));
    }, [availQuery]);

    const shortcuts = [
        { keys: ['Ctrl', 'K'], description: 'Open Global Command Palette & Search' },
        { keys: ['Esc'], description: 'Close dialogs / Go back' },
        { keys: ['↑', '↓'], description: 'Navigate search results' },
        { keys: ['Enter'], description: 'Select search result / Confirm' },
    ];

    const goToSection = (sectionId: string, e?: React.MouseEvent) => {
        if (onNavigateSection) {
            e?.preventDefault();
            onNavigateSection(sectionId);
        }
    };

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 animate-fade-in">
            {/* Page Intro */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
                <div>
                    <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                        Settings
                    </h1>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-500">
                        Everything here is stored in this browser only. Preferences stay private on your device.
                    </p>
                </div>
                <a
                    href="/privacy"
                    onClick={(e) => goToSection('privacy', e)}
                    className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition-colors shrink-0"
                >
                    <ShieldCheck size={14} />
                    <span>Privacy Center</span>
                    <ArrowRight size={12} />
                </a>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                SECTION 1 — CORE BROWSER SETTINGS (Theme, Recent Files,
                Keep Copies, Sidebar, Tool History, Local Data)
               ═══════════════════════════════════════════════════════════ */}
            <section className="border border-slate-200/80 rounded-2xl overflow-hidden bg-white shadow-sm divide-y divide-slate-100">
                {/* 1. THEME */}
                <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-[1fr_290px] gap-4 items-center">
                    <div>
                        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                            THEME
                        </h2>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            Light is the default. Dark keeps crisp contrast and borders. System follows your device.
                        </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        <ThemePreviewCard
                            mode="light"
                            active={prefs.theme === 'light'}
                            onClick={() => updatePref('theme', 'light')}
                            label="Light"
                            icon={<Sun size={12} />}
                        />
                        <ThemePreviewCard
                            mode="dark"
                            active={prefs.theme === 'dark'}
                            onClick={() => updatePref('theme', 'dark')}
                            label="Dark"
                            icon={<Moon size={12} />}
                        />
                        <ThemePreviewCard
                            mode="system"
                            active={prefs.theme === 'system'}
                            onClick={() => updatePref('theme', 'system')}
                            label="System"
                            icon={<Monitor size={12} />}
                        />
                    </div>
                </div>

                {/* 2. RECENT FILES */}
                <div className="p-4 sm:p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                                RECENT FILES
                            </h2>
                            <p className="text-xs text-slate-500 mt-1">
                                Remember the names, sizes and small thumbnails of files you open inside browser tools.
                            </p>
                        </div>
                        <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-medium text-slate-600">
                                    {prefs.recentFilesEnabled ? 'On' : 'Off'}
                                </span>
                                <ToggleSwitch
                                    ariaLabel="Toggle recent files tracking"
                                    on={prefs.recentFilesEnabled}
                                    onChange={() => updatePref('recentFilesEnabled', !prefs.recentFilesEnabled)}
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleClearRecentFiles}
                                disabled={recentFiles.length === 0}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                            >
                                <Trash2 size={13} />
                                <span>Clear {recentFiles.length}</span>
                            </button>
                        </div>
                    </div>

                    {recentFiles.length > 0 && (
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 divide-y divide-slate-200/60 max-h-56 overflow-y-auto custom-scrollbar">
                            {recentFiles.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        {item.thumbnail ? (
                                            <img
                                                src={item.thumbnail}
                                                alt=""
                                                className="w-8 h-8 rounded-md object-cover border border-slate-200 shrink-0"
                                            />
                                        ) : (
                                            <div className="w-8 h-8 rounded-md bg-white border border-slate-200 flex items-center justify-center shrink-0">
                                                <FileIcon size={14} className="text-indigo-500" />
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <div className="font-semibold text-slate-800 truncate">{item.name}</div>
                                            <div className="text-[11px] text-slate-400">
                                                {formatBytes(item.size)} · {formatTimeAgo(item.lastOpenedAt)}
                                                {item.hasCopy && (
                                                    <span className="ml-1.5 text-emerald-600 font-semibold">
                                                        · Saved copy
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {item.hasCopy && (
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadRecentCopy(item)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-indigo-300 text-[11px] font-semibold text-indigo-600 shrink-0 cursor-pointer"
                                        >
                                            <Download size={11} />
                                            <span>Save Copy</span>
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* 3. KEEP COPIES OF RECENT FILES */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                            <span>KEEP COPIES OF RECENT FILES</span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500 normal-case">
                                IndexedDB &le; 25 MB
                            </span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                            Store a copy of each recent file (up to 25 MB) in this browser so it reopens in one click. Off by default.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <span className="text-xs font-medium text-slate-600">
                            {prefs.keepRecentFileCopies ? 'On' : 'Off'}
                        </span>
                        <ToggleSwitch
                            ariaLabel="Toggle saving copies of recent files"
                            on={prefs.keepRecentFileCopies}
                            onChange={() => updatePref('keepRecentFileCopies', !prefs.keepRecentFileCopies)}
                        />
                    </div>
                </div>

                {/* 4. SIDEBAR */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                            <PanelLeft size={13} className="text-indigo-500" />
                            <span>SIDEBAR</span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                            Collapse the sidebar to icons for more room. You can also toggle it directly from the sidebar header.
                        </p>
                    </div>
                    <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
                        <span className="text-xs font-medium text-slate-600">
                            {prefs.sidebarCollapsed ? 'Collapsed' : 'Expanded'}
                        </span>
                        <ToggleSwitch
                            ariaLabel="Toggle sidebar expanded or collapsed"
                            on={!prefs.sidebarCollapsed}
                            onChange={() => updatePref('sidebarCollapsed', !prefs.sidebarCollapsed)}
                        />
                    </div>
                </div>

                {/* 5. RECENTLY USED TOOLS */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                            <Clock size={13} className="text-indigo-500" />
                            <span>RECENTLY USED TOOLS</span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                            The list of tools you opened ({activityStats.totalUsages} opens across {activityStats.uniqueToolsUsed} tools), used to order search results and quick access.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClearToolHistory}
                        disabled={activityStats.totalUsages === 0}
                        className="self-end sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-slate-700 shrink-0 transition-colors cursor-pointer"
                    >
                        <Trash2 size={13} />
                        <span>Clear tool history</span>
                    </button>
                </div>

                {/* 6. LOCAL DATA */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-rose-50/20">
                    <div>
                        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                            <FolderOpen size={13} className="text-rose-500" />
                            <span>LOCAL DATA</span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                            <strong className="text-slate-700">{formatBytes(storageInfo.totalAll)}</strong> stored in this
                            browser across settings, recent files ({formatBytes(storageInfo.usedBytes)} localStorage),
                            and IndexedDB ({formatBytes(idbStats.bytes)}, {idbStats.copiesCount} saved copies).
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleEraseAllLocalData}
                        disabled={isErasing}
                        className="self-end sm:self-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-300 hover:border-rose-400 bg-white hover:bg-rose-50 text-rose-600 text-xs font-bold shrink-0 transition-colors cursor-pointer"
                    >
                        <Trash2 size={13} />
                        <span>{isErasing ? 'Erasing...' : 'Erase all local data'}</span>
                    </button>
                </div>
            </section>

            {/* ═══════════════════════════════════════════════════════════
                SECTION 2 — EXTRA DISPLAY PREFERENCES
               ═══════════════════════════════════════════════════════════ */}
            <div>
                <div className="flex items-center gap-2.5 mb-1">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-100 to-pink-100 flex items-center justify-center">
                        <Type size={16} className="text-violet-600" />
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">Display &amp; Interface</h2>
                </div>
                <p className="text-slate-400 text-xs ml-[42px] mb-4">
                    Fine-tune Zezha Tools typography, sidebar spacing, animations, and feedback.
                </p>

                <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white shadow-sm">
                    {/* Font size */}
                    <div className="p-4 border-b border-slate-100">
                        <label className="text-xs font-semibold text-slate-700 block mb-3">
                            <Type size={12} className="inline mr-1.5 -mt-0.5 text-slate-400" />
                            Text Size
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {(
                                [
                                    { val: 'compact' as FontSize, label: 'Compact', icon: <Minus size={14} /> },
                                    { val: 'default' as FontSize, label: 'Default', icon: <Type size={14} /> },
                                    { val: 'comfortable' as FontSize, label: 'Large', icon: <Type size={18} /> },
                                ]
                            ).map((opt) => (
                                <OptionCard
                                    key={opt.val}
                                    active={prefs.fontSize === opt.val}
                                    onClick={() => updatePref('fontSize', opt.val)}
                                    icon={opt.icon}
                                    label={opt.label}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Sidebar density */}
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <Layout size={15} className="text-slate-400 shrink-0" />
                            <div>
                                <span className="text-xs font-semibold text-slate-700 block">Compact Sidebar</span>
                                <span className="text-[10px] text-slate-400">
                                    Reduce sidebar padding for denser navigation
                                </span>
                            </div>
                        </div>
                        <ToggleSwitch
                            ariaLabel="Toggle compact sidebar"
                            on={prefs.sidebarDensity === 'compact'}
                            onChange={() =>
                                updatePref('sidebarDensity', prefs.sidebarDensity === 'compact' ? 'default' : 'compact')
                            }
                        />
                    </div>

                    {/* Animations */}
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            {prefs.animationsEnabled ? (
                                <Zap size={15} className="text-amber-500 shrink-0" />
                            ) : (
                                <ZapOff size={15} className="text-slate-400 shrink-0" />
                            )}
                            <div>
                                <span className="text-xs font-semibold text-slate-700 block">Animations</span>
                                <span className="text-[10px] text-slate-400">
                                    Micro-animations and transition effects
                                </span>
                            </div>
                        </div>
                        <ToggleSwitch
                            ariaLabel="Toggle animations"
                            on={prefs.animationsEnabled}
                            onChange={() => updatePref('animationsEnabled', !prefs.animationsEnabled)}
                        />
                    </div>

                    {/* Sound effects */}
                    <div className="p-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            {prefs.soundEffects ? (
                                <Volume2 size={15} className="text-emerald-500 shrink-0" />
                            ) : (
                                <VolumeX size={15} className="text-slate-400 shrink-0" />
                            )}
                            <div>
                                <span className="text-xs font-semibold text-slate-700 block">Sound Effects</span>
                                <span className="text-[10px] text-slate-400">
                                    Play subtle chimes on actions (export, save)
                                </span>
                            </div>
                        </div>
                        <ToggleSwitch
                            ariaLabel="Toggle sound effects"
                            on={prefs.soundEffects}
                            onChange={() => updatePref('soundEffects', !prefs.soundEffects)}
                        />
                    </div>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                SECTION 3 — FORMAT & LOCALE
               ═══════════════════════════════════════════════════════════ */}
            <div>
                <div className="flex items-center gap-2.5 mb-1">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-100 to-blue-100 flex items-center justify-center">
                        <Globe size={16} className="text-sky-600" />
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">Format &amp; Locale</h2>
                </div>
                <p className="text-slate-400 text-xs ml-[42px] mb-4">
                    Applies to Finance Calculators, Expense Tracker, Invoices, and Reports.
                </p>

                <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white shadow-sm">
                    {/* Date format */}
                    <div className="p-4 border-b border-slate-100">
                        <label className="text-xs font-semibold text-slate-700 block mb-3">
                            <Calendar size={12} className="inline mr-1.5 -mt-0.5 text-slate-400" />
                            Date Format
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {(
                                [
                                    { val: 'DD/MM/YYYY' as DateFormat, label: 'DD/MM/YYYY', desc: '08/04/2026' },
                                    { val: 'MM/DD/YYYY' as DateFormat, label: 'MM/DD/YYYY', desc: '04/08/2026' },
                                    { val: 'YYYY-MM-DD' as DateFormat, label: 'YYYY-MM-DD', desc: '2026-04-08' },
                                ]
                            ).map((opt) => (
                                <OptionCard
                                    key={opt.val}
                                    active={prefs.dateFormat === opt.val}
                                    onClick={() => updatePref('dateFormat', opt.val)}
                                    icon={<Calendar size={14} />}
                                    label={opt.label}
                                    description={opt.desc}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Number format */}
                    <div className="p-4 border-b border-slate-100">
                        <label className="text-xs font-semibold text-slate-700 block mb-3">
                            <Hash size={12} className="inline mr-1.5 -mt-0.5 text-slate-400" />
                            Number Format
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <OptionCard
                                active={prefs.numberFormat === 'indian'}
                                onClick={() => updatePref('numberFormat', 'indian')}
                                icon={<Hash size={14} />}
                                label="Indian"
                                description="12,34,567.00"
                            />
                            <OptionCard
                                active={prefs.numberFormat === 'international'}
                                onClick={() => updatePref('numberFormat', 'international')}
                                icon={<Hash size={14} />}
                                label="International"
                                description="1,234,567.00"
                            />
                        </div>
                    </div>

                    {/* Currency */}
                    <div className="p-4">
                        <label className="text-xs font-semibold text-slate-700 block mb-2">Currency Symbol</label>
                        <div className="flex flex-wrap gap-2">
                            {['₹', '$', '€', '£', '¥'].map((sym) => (
                                <button
                                    type="button"
                                    key={sym}
                                    onClick={() => updatePref('currencySymbol', sym)}
                                    className={`w-10 h-10 rounded-xl border text-sm font-bold transition-all duration-200 cursor-pointer ${
                                        prefs.currencySymbol === sym
                                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm'
                                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                                    }`}
                                >
                                    {sym}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                SECTION 4 — DEFAULT START PAGE
               ═══════════════════════════════════════════════════════════ */}
            <div>
                <div className="flex items-center gap-2.5 mb-1">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center">
                        <Home size={16} className="text-emerald-600" />
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">Default Start Page</h2>
                </div>
                <p className="text-slate-400 text-xs ml-[42px] mb-4">Choose which page opens by default.</p>

                <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white shadow-sm p-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <OptionCard
                            active={prefs.defaultDomainOnLogin === ''}
                            onClick={() => updatePref('defaultDomainOnLogin', '')}
                            icon={<Home size={14} />}
                            label="Home"
                            description="Default landing"
                        />
                        <OptionCard
                            active={prefs.defaultDomainOnLogin === 'tools'}
                            onClick={() => updatePref('defaultDomainOnLogin', 'tools')}
                            icon={<Layout size={14} />}
                            label="All Tools"
                            description="Domain selector"
                        />
                        {TOOL_DOMAINS.slice(0, 4).map((d) => {
                            const DIcon = d.icon;
                            return (
                                <OptionCard
                                    key={d.id}
                                    active={prefs.defaultDomainOnLogin === d.id}
                                    onClick={() => updatePref('defaultDomainOnLogin', d.id)}
                                    icon={<DIcon size={14} />}
                                    label={d.label.split(' ')[0]}
                                    description={d.tags[0]}
                                />
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                SECTION 5 — FAVOURITE TOOLS
               ═══════════════════════════════════════════════════════════ */}
            <div>
                <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center">
                            <Star size={16} className="text-amber-600" />
                        </div>
                        <h2 className="text-lg font-bold text-slate-900">Favourite Tools</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400 font-medium">{favouriteIds.length} pinned</span>
                        {favouriteIds.length > 0 && (
                            <button
                                type="button"
                                onClick={resetFavourites}
                                className="flex items-center gap-1 text-[11px] text-amber-600 hover:text-amber-700 font-semibold px-2 py-1 rounded-md hover:bg-amber-50 transition-colors cursor-pointer"
                            >
                                <RotateCcw size={11} /> Clear All
                            </button>
                        )}
                    </div>
                </div>
                <p className="text-slate-400 text-xs ml-[42px] mb-3">
                    Star your most-used tools for quick access in the sidebar.
                </p>

                {favouriteIds.length > 0 && (
                    <div className="border border-amber-200/60 rounded-xl bg-amber-50/40 p-3 mb-3">
                        <div className="flex flex-wrap gap-1.5">
                            {favouriteIds.map((id) => {
                                const tool = allTools.find((t) => t.id === id);
                                if (!tool) return null;
                                return (
                                    <button
                                        type="button"
                                        key={id}
                                        onClick={() => toggleFavourite(id)}
                                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 text-xs font-medium text-amber-700 hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-all group cursor-pointer"
                                        title="Click to remove"
                                    >
                                        <Star
                                            size={11}
                                            className="fill-amber-400 text-amber-400 group-hover:fill-red-400 group-hover:text-red-400"
                                        />
                                        {tool.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                <div className="mb-2 relative">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={favQuery}
                        onChange={(e) => setFavQuery(e.target.value)}
                        placeholder="Filter tools to pin or unpin..."
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    />
                </div>

                <div className="border border-slate-200/80 rounded-xl bg-white shadow-sm overflow-hidden max-h-[280px] overflow-y-auto custom-scrollbar">
                    {filteredFavSections.map((section) => {
                        const SIcon = section.icon;
                        return (
                            <div key={section.id} className="border-b border-slate-50 last:border-0">
                                <div className="px-3 py-2 bg-slate-50/80 flex items-center gap-2">
                                    <SIcon size={12} className="text-slate-400" />
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                        {section.label}
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-50">
                                    {section.items.map((tool) => {
                                        const isFav = favouriteIds.includes(tool.id);
                                        const ToolIcon = tool.icon;
                                        return (
                                            <button
                                                type="button"
                                                key={tool.id}
                                                onClick={() => toggleFavourite(tool.id)}
                                                className={`flex items-center gap-2 px-3 py-2 text-xs transition-all cursor-pointer ${
                                                    isFav
                                                        ? 'bg-amber-50 text-amber-700 font-semibold'
                                                        : 'bg-white text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                <Star
                                                    size={11}
                                                    className={isFav ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
                                                />
                                                <ToolIcon
                                                    size={12}
                                                    className={isFav ? 'text-amber-600' : 'text-slate-400'}
                                                />
                                                <span className="truncate">{tool.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                SECTION 6 — DATA & BACKUP (JSON Export / Import)
               ═══════════════════════════════════════════════════════════ */}
            <div>
                <div className="flex items-center gap-2.5 mb-1">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
                        <HardDrive size={16} className="text-indigo-600" />
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">Backup &amp; Restore</h2>
                </div>
                <p className="text-slate-400 text-xs ml-[42px] mb-4">
                    Export or restore your local browser configuration as JSON.
                </p>

                <div className="border border-slate-200/80 rounded-xl bg-white shadow-sm p-4 mb-3">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-700">Browser localStorage Meter</span>
                        <span
                            className={`text-[11px] font-bold ${
                                storageInfo.percentage > 80
                                    ? 'text-red-500'
                                    : storageInfo.percentage > 50
                                    ? 'text-amber-500'
                                    : 'text-emerald-600'
                            }`}
                        >
                            {storageInfo.usedMB} MB / ~5 MB
                        </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                            className={`h-full rounded-full transition-all duration-500 ${
                                storageInfo.percentage > 80
                                    ? 'bg-gradient-to-r from-red-400 to-red-500'
                                    : storageInfo.percentage > 50
                                    ? 'bg-gradient-to-r from-amber-400 to-amber-500'
                                    : 'bg-gradient-to-r from-emerald-400 to-teal-500'
                            }`}
                            style={{ width: `${storageInfo.percentage}%` }}
                        />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1.5">
                        Regular JSON exports protect saved trackers, invoices, and custom layouts if you clear site cache.
                    </p>
                </div>

                <div className="bg-amber-50/80 border border-amber-200/60 rounded-xl p-3.5 flex gap-3 text-xs text-amber-700 mb-3">
                    <Info className="shrink-0 mt-0.5 text-amber-500" size={15} />
                    <div>
                        <strong>Privacy Notice:</strong> Preferences and tool states stay locally in your browser.{' '}
                        <strong>Take periodic exports</strong> if you depend on saved invoices or trackers.
                    </div>
                </div>

                <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white shadow-sm">
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-4 border-b border-slate-100">
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center shrink-0">
                                <Download size={18} className="text-emerald-600" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-sm font-semibold text-slate-800">Export All Data</h3>
                                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                                    Downloads a JSON snapshot of settings, favourites, trackers, and history.
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleExport}
                            className="shrink-0 flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-lg text-xs font-bold shadow-sm hover:shadow-md transition-all cursor-pointer"
                        >
                            <Download size={13} /> Export
                        </button>
                    </div>

                    <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-50/30">
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-50 to-rose-50 flex items-center justify-center shrink-0">
                                <Upload size={18} className="text-red-500" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                                    Import Backup
                                    <span className="bg-red-100 text-red-600 text-[9px] uppercase font-bold px-1.5 py-0.5 rounded">
                                        Danger
                                    </span>
                                </h3>
                                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                                    <AlertTriangle size={10} className="inline text-amber-500 -mt-0.5 mr-0.5" />
                                    Overwrites current browser data with your exported JSON file.
                                </p>
                            </div>
                        </div>
                        <div>
                            <input
                                type="file"
                                accept=".json"
                                ref={fileRef}
                                onChange={handleImport}
                                className="hidden"
                            />
                            <button
                                type="button"
                                onClick={() => fileRef.current?.click()}
                                className="shrink-0 flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 hover:border-slate-300 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50 transition-all cursor-pointer"
                            >
                                <Upload size={13} /> Import
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                SECTION 7 — CLOUD BACKUP (Google Drive)
               ═══════════════════════════════════════════════════════════ */}
            <Suspense fallback={<div className="h-24 rounded-xl border border-slate-200/80 bg-white animate-pulse" />}>
                <CloudBackupSection />
            </Suspense>

            {/* ═══════════════════════════════════════════════════════════
                SECTION 8 — KEYBOARD SHORTCUTS
               ═══════════════════════════════════════════════════════════ */}
            <div>
                <div className="flex items-center gap-2.5 mb-1">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-100 to-zinc-100 flex items-center justify-center">
                        <Keyboard size={16} className="text-slate-600" />
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">Keyboard Shortcuts</h2>
                </div>
                <p className="text-slate-400 text-xs ml-[42px] mb-4">Quick reference for fast navigation.</p>

                <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white shadow-sm divide-y divide-slate-50">
                    {shortcuts.map((s, i) => (
                        <div key={i} className="px-4 py-3 flex items-center justify-between gap-2">
                            <span className="text-xs text-slate-600 font-medium">{s.description}</span>
                            <div className="flex gap-1 shrink-0">
                                {s.keys.map((k, j) => (
                                    <React.Fragment key={j}>
                                        {j > 0 && <span className="text-slate-300 text-[10px] self-center">+</span>}
                                        <kbd className="px-2 py-1 bg-slate-100 border border-slate-200 rounded-md text-[11px] font-mono font-bold text-slate-600 shadow-sm">
                                            {k}
                                        </kbd>
                                    </React.Fragment>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                SECTION 9 — TOOLS AVAILABILITY
               ═══════════════════════════════════════════════════════════ */}
            <div>
                <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-100 to-fuchsia-100 flex items-center justify-center">
                            <CopyCheck size={16} className="text-violet-600" />
                        </div>
                        <h2 className="text-lg font-bold text-slate-900">Tools Availability</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400 font-medium">
                            {visibleTools}/{totalTools} visible
                        </span>
                        {hiddenIds.length > 0 && (
                            <button
                                type="button"
                                onClick={resetVisibility}
                                className="flex items-center gap-1 text-[11px] text-violet-600 hover:text-violet-700 font-semibold px-2 py-1 rounded-md hover:bg-violet-50 transition-colors cursor-pointer"
                            >
                                <RotateCcw size={11} /> Reset All
                            </button>
                        )}
                    </div>
                </div>
                <p className="text-slate-400 text-xs ml-[42px] mb-3">
                    Show or hide categories and individual tools in your sidebar.
                </p>

                {hiddenIds.length > 0 && (
                    <div className="border border-violet-200/60 rounded-xl bg-violet-50/40 p-3 mb-3">
                        <div className="flex flex-wrap gap-1.5">
                            {hiddenIds.map((id) => {
                                const tool = allTools.find((t) => t.id === id);
                                const section = MENU_SECTIONS.find((s) => s.id === id);
                                const label = tool?.label || section?.label;
                                if (!label) return null;
                                return (
                                    <button
                                        type="button"
                                        key={id}
                                        onClick={() => toggleItem(id, true)}
                                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-violet-200 text-xs font-medium text-violet-700 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600 transition-all group cursor-pointer"
                                        title="Click to show"
                                    >
                                        <EyeOff size={11} className="text-violet-400 group-hover:hidden" />
                                        <Eye size={11} className="text-emerald-400 hidden group-hover:block" />
                                        {label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                <div className="mb-2 relative">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={availQuery}
                        onChange={(e) => setAvailQuery(e.target.value)}
                        placeholder="Search categories or tools to show/hide..."
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    />
                </div>

                {isLoaded && (
                    <div className="border border-slate-200/80 rounded-xl bg-white shadow-sm overflow-hidden max-h-[320px] overflow-y-auto custom-scrollbar">
                        {filteredAvailSections.map((section) => {
                            const isCategoryHidden = hiddenIds.includes(section.id);
                            const SectionIcon = section.icon;
                            const hiddenToolCount = section.items.filter((t) => hiddenIds.includes(t.id)).length;
                            return (
                                <div key={section.id} className="border-b border-slate-50 last:border-0">
                                    <div className="px-3 py-2 bg-slate-50/80 flex items-center gap-2 justify-between">
                                        <div className="flex items-center gap-2">
                                            <SectionIcon
                                                size={12}
                                                className={isCategoryHidden ? 'text-slate-300' : 'text-slate-400'}
                                            />
                                            <span
                                                className={`text-[10px] font-bold uppercase tracking-wider ${
                                                    isCategoryHidden ? 'text-slate-300 line-through' : 'text-slate-500'
                                                }`}
                                            >
                                                {section.label}
                                            </span>
                                            {!isCategoryHidden && hiddenToolCount > 0 && (
                                                <span className="text-[9px] text-amber-600 font-semibold bg-amber-50 px-1.5 py-0.5 rounded-full">
                                                    {hiddenToolCount} hidden
                                                </span>
                                            )}
                                        </div>
                                        <ToggleSwitch
                                            ariaLabel={`Toggle visibility for ${section.label}`}
                                            on={!isCategoryHidden}
                                            onChange={() => toggleItem(section.id, !isCategoryHidden)}
                                            size="sm"
                                        />
                                    </div>
                                    {!isCategoryHidden && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-50">
                                            {section.items.map((tool) => {
                                                const isToolHidden = hiddenIds.includes(tool.id);
                                                const ToolIcon = tool.icon;
                                                return (
                                                    <button
                                                        type="button"
                                                        key={tool.id}
                                                        onClick={() => toggleItem(tool.id, !isToolHidden)}
                                                        className={`flex items-center gap-2 px-3 py-2 text-xs transition-all cursor-pointer ${
                                                            isToolHidden
                                                                ? 'bg-slate-50/50 text-slate-400'
                                                                : 'bg-white text-slate-600 hover:bg-slate-50'
                                                        }`}
                                                    >
                                                        {isToolHidden ? (
                                                            <EyeOff size={11} className="text-slate-300" />
                                                        ) : (
                                                            <Eye size={11} className="text-emerald-400" />
                                                        )}
                                                        <ToolIcon
                                                            size={12}
                                                            className={isToolHidden ? 'text-slate-300' : 'text-slate-400'}
                                                        />
                                                        <span className={`truncate ${isToolHidden ? 'line-through' : ''}`}>
                                                            {tool.label}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Footer quick links */}
            <footer className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 text-xs text-slate-500">
                <span>Need help or want a new browser tool added?</span>
                <a
                    href="/contact"
                    onClick={(e) => goToSection('contact', e)}
                    className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:text-indigo-700"
                >
                    <Mail size={13} />
                    <span>Contact RajeshKanna S</span>
                    <ArrowRight size={12} />
                </a>
            </footer>
        </div>
    );
};
