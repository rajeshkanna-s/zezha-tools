import React, { useRef, useState } from 'react';
import { Shield, Upload, Check, Copy } from 'lucide-react';
import { copyToClipboard } from './download';
import { recordRecentFile } from '@/services/recentFilesStore';

interface ToolShellProps {
  title: string;
  subtitle: string;
  icon: React.FC<{ size?: number; className?: string }>;
  gradient?: string;
  maxWidth?: 'max-w-3xl' | 'max-w-4xl' | 'max-w-5xl' | 'max-w-6xl';
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const ToolShell: React.FC<ToolShellProps> = ({
  title,
  subtitle,
  icon: Icon,
  gradient = 'from-indigo-500 to-violet-600 shadow-indigo-200',
  maxWidth = 'max-w-5xl',
  actions,
  children,
}) => {
  return (
    <div className={`${maxWidth} mx-auto px-3 sm:px-5 pb-12 pt-2 animate-fade-in`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 mt-1">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className={`w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br ${gradient} text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg`}>
            <Icon size={26} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 tracking-tight leading-tight truncate">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 line-clamp-2">{subtitle}</p>
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>

      <div className="space-y-5">{children}</div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-400">
        <Shield size={13} className="text-emerald-500 shrink-0" />
        <span>100% browser-based processing · Your files and data never leave your device</span>
      </div>
    </div>
  );
};

interface FileDropAreaProps {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  title?: string;
  hint?: string;
  badges?: string[];
  compact?: boolean;
}

export const FileDropArea: React.FC<FileDropAreaProps> = ({
  accept,
  multiple = false,
  onFiles,
  title = 'Drop files here or click to browse',
  hint = 'Processed locally in your browser',
  badges = [],
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const arr = Array.from(list);
    arr.slice(0, 3).forEach((f) => { void recordRecentFile(f); });
    onFiles(arr);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`group border-2 border-dashed rounded-2xl ${compact ? 'p-5 sm:p-6' : 'p-7 sm:p-10'} text-center cursor-pointer transition-all duration-200 ${
        dragOver
          ? 'border-indigo-500 bg-indigo-50/70 scale-[1.005]'
          : 'border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30 bg-gradient-to-b from-slate-50 to-white'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className={`mx-auto ${compact ? 'w-11 h-11 mb-2.5' : 'w-14 h-14 mb-3'} rounded-2xl flex items-center justify-center transition-all ${dragOver ? 'bg-indigo-100 text-indigo-600 scale-110' : 'bg-slate-100 text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-600'}`}>
        <Upload size={compact ? 20 : 24} />
      </div>
      <p className="text-sm font-bold text-slate-800">{title}</p>
      <p className="text-xs text-slate-400 mt-1">{hint}</p>
      {badges.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5 mt-3">
          {badges.map((b) => (
            <span key={b} className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
              {b}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export const CopyBtn: React.FC<{ text: string; label?: string; className?: string }> = ({
  text,
  label = 'Copy',
  className = '',
}) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      disabled={!text}
      onClick={async () => {
        if (!text) return;
        const ok = await copyToClipboard(text);
        if (ok) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }
      }}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all disabled:opacity-40 ${
        copied
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
      } ${className}`}
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {(copied || label) && <span>{copied ? 'Copied' : label}</span>}
    </button>
  );
};
