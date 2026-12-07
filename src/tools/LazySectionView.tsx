import React from 'react';
import { Image as ImageIcon, Video } from 'lucide-react';
import { SectionDashboard } from './SectionDashboard';
import { MENU_SECTIONS } from './ToolsSidebar';
import {
  CONVERTORS_TOOLS,
  BUSINESS_TAX_TOOLS,
  LOANS_EMI_TOOLS,
  INVESTMENTS_TOOLS,
  UTILITIES_TOOLS,
  DEV_TOOLKIT_TOOLS,
  IMAGE_TOOLS,
  MEDIA_TOOLS,
  DATA_TOOLS,
  TEXT_TOOLS,
  DESIGN_TOOLS,
  FILE_TOOLS,
  BUSINESS_TOOLS,
  SOCIAL_TOOLS,
  SECURITY_TOOLS,
  type DashboardTool,
} from './dashboardData';
import { getToolMetadata } from '@/services/toolMetadata';

const GET_IMG_VIDEO_TOOLS: DashboardTool[] = [
  { id: 'image-downloader', icon: ImageIcon, title: 'Image Downloader', desc: 'Search and download free high-quality images from Pexels', color: 'bg-pink-500' },
  { id: 'video-downloader', icon: Video, title: 'Video Downloader', desc: 'Search and download free high-quality videos from Pexels', color: 'bg-fuchsia-500' },
];

function buildSectionTools(sectionId: string, baseTools: DashboardTool[]): DashboardTool[] {
  const baseById = new Map(baseTools.map((t) => [t.id, t]));
  const sec = MENU_SECTIONS.find((s) => s.id === sectionId);
  if (!sec || sec.items.length === 0) return baseTools;
  const palette = ['bg-indigo-500', 'bg-violet-500', 'bg-blue-600', 'bg-emerald-600', 'bg-teal-500', 'bg-rose-500', 'bg-amber-500', 'bg-cyan-600'];
  return sec.items.map((item, idx) => {
    const existing = baseById.get(item.id);
    if (existing) return existing;
    const meta = getToolMetadata(item.id);
    return {
      id: item.id,
      icon: item.icon,
      title: item.label,
      desc: meta?.description || `${sec.label} utility running locally in your browser`,
      color: palette[idx % palette.length],
    };
  });
}

interface LazySectionViewProps {
  sectionId: string;
  onSelectTool: (toolId: string, preferredSectionId?: string) => void;
}

export const LazySectionView: React.FC<LazySectionViewProps> = ({ sectionId, onSelectTool }) => {
  switch (sectionId) {
    case 'convertors':
      return <SectionDashboard sectionId="convertors" title="Convertors & PDF Tools" subtitle="Fast, secure, browser-based document utilities" tools={buildSectionTools('convertors', CONVERTORS_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'convertors')} />;
    case 'business-tax':
      return <SectionDashboard sectionId="business-tax" title="Business & Tax Calculators" subtitle="Accurate Indian tax estimation & business valuation" tools={BUSINESS_TAX_TOOLS} onSelectTool={(t) => onSelectTool(t, 'business-tax')} />;
    case 'loans-emi':
      return <SectionDashboard sectionId="loans-emi" title="Loans & EMI Calculators" subtitle="Smart debt planning, EMI & loan comparisons" tools={LOANS_EMI_TOOLS} onSelectTool={(t) => onSelectTool(t, 'loans-emi')} />;
    case 'investments':
      return <SectionDashboard sectionId="investments" title="Investments & Wealth" subtitle="Live IBJA gold & silver rates, SIP, FD & RD calculators" tools={INVESTMENTS_TOOLS} onSelectTool={(t) => onSelectTool(t, 'investments')} />;
    case 'utilities':
      return <SectionDashboard sectionId="utilities" title="Daily Utilities" subtitle="Universal unit converters, currency & productivity tools" tools={buildSectionTools('utilities', UTILITIES_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'utilities')} />;
    case 'dev-toolkit':
      return <SectionDashboard sectionId="dev-toolkit" title="Developer Toolkit" subtitle="Formatters, encoders, diff checkers & developer utilities" tools={buildSectionTools('dev-toolkit', DEV_TOOLKIT_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'dev-toolkit')} />;
    case 'image-tools':
      return <SectionDashboard sectionId="image-tools" title="Image Studio" subtitle="Photo editor, filters, batch resize, format conversions & device mockups" tools={buildSectionTools('image-tools', IMAGE_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'image-tools')} />;
    case 'media-tools':
      return <SectionDashboard sectionId="media-tools" title="Audio & Video Studio" subtitle="Waveform editor, pitch/speed, video trim, GIF maker & webcam/screen recorder" tools={buildSectionTools('media-tools', MEDIA_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'media-tools')} />;
    case 'data-tools':
      return <SectionDashboard sectionId="data-tools" title="Data & CSV Studio" subtitle="CSV cleaner, chart visualizer, JSON viewer, schema generator & statistics" tools={buildSectionTools('data-tools', DATA_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'data-tools')} />;
    case 'text-tools':
      return <SectionDashboard sectionId="text-tools" title="Text & Markdown Studio" subtitle="Markdown editor, case converters, line transforms & text extractors" tools={buildSectionTools('text-tools', TEXT_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'text-tools')} />;
    case 'design-tools':
      return <SectionDashboard sectionId="design-tools" title="Design & CSS Generators" subtitle="Palettes, mesh gradients, shadows, glassmorphism, contrast & SVG tools" tools={buildSectionTools('design-tools', DESIGN_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'design-tools')} />;
    case 'file-tools':
      return <SectionDashboard sectionId="file-tools" title="Files & Archives" subtitle="Create & extract ZIP archives, detect MIME signatures & inspect hex bytes" tools={buildSectionTools('file-tools', FILE_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'file-tools')} />;
    case 'business-tools':
      return <SectionDashboard sectionId="business-tools" title="Business Suite" subtitle="Printable invoices, receipts, quotes, margin & advertising calculators" tools={buildSectionTools('business-tools', BUSINESS_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'business-tools')} />;
    case 'social-tools':
      return <SectionDashboard sectionId="social-tools" title="Social Media Studio" subtitle="Platform image templates, OG cards, caption formatters & thread splitters" tools={buildSectionTools('social-tools', SOCIAL_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'social-tools')} />;
    case 'security-tools':
      return <SectionDashboard sectionId="security-tools" title="Privacy & Security" subtitle="AES-GCM encryption, TOTP 2FA, RSA/SSH key pairs, EXIF removal & hashes" tools={buildSectionTools('security-tools', SECURITY_TOOLS)} onSelectTool={(t) => onSelectTool(t, 'security-tools')} />;
    case 'get-img-video':
      return <SectionDashboard sectionId="get-img-video" title="Image & Video Downloader" subtitle="Search and download high-resolution assets" tools={GET_IMG_VIDEO_TOOLS} onSelectTool={onSelectTool} />;
    default:
      return null;
  }
};
