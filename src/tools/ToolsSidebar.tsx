import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
    ChevronDown, Search, X, PanelLeftClose, PanelLeft,
    Image, FileDown, Minimize2, Merge, FileImage, FileText, ScanText,
    Scissors, ArrowUpDown, Code2, Crop, Trash2,
    Receipt, TrendingUp, DollarSign, Percent, PiggyBank, Flame,
    Building2, FileSpreadsheet, FileBarChart, CreditCard, Landmark, Calendar,
    BarChart3, ClipboardList, FileOutput, BookOpen, FileSearch, FileScan,
    Wrench, Briefcase, Coins, WalletCards, Gauge,
    Mail, Send, MailCheck,
    Factory, Cog, Package, Tag, ArrowUpRight, ArrowRightLeft,
    RefreshCw, Clock, Target, ArrowDownRight, ArrowDownUp,
    Scale, RotateCcw, Banknote, Award, Wallet,
    HardHat, FileSignature, Layers, Zap, ShoppingCart, AlertTriangle,
    FileCheck, CalendarDays, Home, ListChecks,
    Truck, Fuel,
    Hammer, Ruler, KeyRound, CalendarMinus,
    Activity, Shield, GitCompare, UserCheck,
    Heart, CalendarCheck, GraduationCap, Armchair, PieChart,
    ClipboardCheck,
    Gift, Users,
    Braces, CheckCircle2, ArrowLeftRight, FileCode2, MousePointer, Layers3,
    Copy, Binary, Link, Database, Table2, Type, Timer,
    Hash, ShieldAlert, Fingerprint, Shuffle, Globe, Palette, Terminal, Compass, Calculator, Apple,
    MapPin, Map, Building, Car, Regex, Sparkles, ExternalLink, Brain, Download, WifiOff
} from 'lucide-react';
import { useCustomTools } from '@/hooks/useCustomTools';
import { useFavouriteTools } from '@/hooks/useFavouriteTools';
import { useAppPreferences } from '@/hooks/useAppPreferences';
import { Star, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import type { ToolMetadata } from '@/services/toolMetadata';
import { ensureToolMetadataLoaded, useLazyToolMetadata } from '@/services/lazyToolMetadata';
import { usePwa } from '@/hooks/usePwa';
import { getRecentFiles, RECENT_FILES_EVENT } from '@/services/recentFilesStore';
import { activityTracker } from '@/services/ActivityTracker';
import { resolveMenuIcon } from './toolIcons';
import { deduplicateSearchableTools, rankToolSearch } from './toolSearch';
import { prefetchTool, prefetchSection, prefetchCommandPalette } from '@/utils/lazyPrefetch';

export interface MenuItem { id: string; label: string; icon: React.FC<{ size?: number; className?: string }>; externalUrl?: string; }
export interface MenuSection {
    id: string; label: string;
    icon: React.FC<{ size?: number; className?: string }>;
    items: MenuItem[];
    externalUrl?: string;
}

const RAW_MENU_SECTIONS: MenuSection[] = [
    {
        id: 'home', label: 'Home', icon: Home, items: [],
    },
    {
        id: 'learn-ai', label: 'Learn AI', icon: Brain, items: [], externalUrl: 'https://zezhatalent.in/',
    },
    {
        id: 'convertors', label: 'Convertors', icon: Wrench,
        items: [
            { id: 'image-to-pdf', label: 'Image to PDF', icon: Image },
            { id: 'compress-pdf', label: 'Compress PDF', icon: FileDown },
            { id: 'edit-pdf', label: 'Edit PDF', icon: FileSignature },
            { id: 'compress-image', label: 'Compress Image', icon: Minimize2 },
            { id: 'merge-pdf', label: 'Merge PDF', icon: Merge },
            { id: 'pdf-to-image', label: 'PDF to Image', icon: FileImage },
            { id: 'word-to-pdf', label: 'Word to PDF', icon: FileText },
            { id: 'image-to-text', label: 'Image to Text', icon: ScanText },
            { id: 'split-pdf', label: 'Split PDF', icon: Scissors },
            { id: 'organize-pdf', label: 'Organize PDF', icon: ArrowUpDown },
            { id: 'html-to-pdf', label: 'HTML to PDF', icon: Code2 },
            { id: 'crop-pdf', label: 'Crop PDF', icon: Crop },
            { id: 'delete-pdf-pages', label: 'Delete PDF Pages', icon: Trash2 },
            { id: 'pdf-studio', label: 'PDF Studio', icon: FileText },
            { id: 'pdf-viewer', label: 'PDF Viewer', icon: FileText },
            { id: 'pdf-extract', label: 'Extract Pages', icon: FileText },
            { id: 'pdf-reorder', label: 'Reorder Pages', icon: FileText },
            { id: 'pdf-rotate', label: 'Rotate Pages', icon: FileText },
            { id: 'pdf-duplicate', label: 'Duplicate Pages', icon: FileText },
            { id: 'pdf-reverse', label: 'Reverse Pages', icon: FileText },
            { id: 'pdf-annotate', label: 'PDF Annotator', icon: FileText },
            { id: 'pdf-sign', label: 'Sign PDF', icon: FileText },
            { id: 'pdf-to-text', label: 'PDF to Text', icon: FileText },
            { id: 'pdf-inspector', label: 'PDF Metadata', icon: FileText },
            { id: 'pdf-remove-metadata', label: 'Remove PDF Metadata', icon: FileText },
            { id: 'pdf-size-analyzer', label: 'PDF Size Analyzer', icon: FileText },
            { id: 'pdf-watermark', label: 'Add Watermark', icon: FileText },
            { id: 'pdf-page-numbers', label: 'Add Page Numbers', icon: FileText },
            { id: 'pdf-images', label: 'Extract PDF Images', icon: FileText },
            { id: 'pdf-screenshot', label: 'PDF Screenshot', icon: FileText },
            { id: 'pdf-delete-blank', label: 'Remove Pages by Range', icon: FileText },
            { id: 'pdf-compare', label: 'Compare PDFs', icon: FileText },
            { id: 'pdf-redact', label: 'Redact PDF (secure)', icon: FileText },
            { id: 'pdf-header-footer', label: 'PDF Header & Footer', icon: FileText },
            { id: 'pdf-add-date', label: 'Add Date to PDF', icon: FileText },
            { id: 'pdf-bates', label: 'Bates Numbering', icon: FileText },
            { id: 'pdf-flatten', label: 'Flatten PDF Form', icon: FileText },
            { id: 'pdf-structure', label: 'PDF Structure Inspector', icon: FileText },
            { id: 'pdf-page-counter', label: 'PDF Page Counter', icon: FileText },
            { id: 'pdf-page-dimensions', label: 'PDF Page Size & Orientation', icon: FileText },
            { id: 'pdf-version', label: 'PDF Version Checker', icon: FileText },
            { id: 'pdf-fonts', label: 'PDF Font Inspector', icon: FileText },
            { id: 'pdf-attachments', label: 'PDF Attachment Extractor', icon: FileText },
            { id: 'pdf-color-space', label: 'PDF Color Space Inspector', icon: FileText },
            { id: 'text-to-pdf', label: 'Text to PDF', icon: FileText },
            { id: 'markdown-to-pdf', label: 'Markdown to PDF', icon: FileText },
            { id: 'pptx-to-pdf', label: 'PowerPoint to PDF', icon: FileText },
            { id: 'pdf-word-counter', label: 'PDF Word Counter', icon: FileText },
            { id: 'pdf-to-html', label: 'PDF to HTML', icon: FileText },
            { id: 'pdf-presentation', label: 'PDF Presentation Mode', icon: FileText },
            { id: 'pdf-to-webp', label: 'PDF to WebP', icon: FileText },
            { id: 'pdf-to-jpg', label: 'PDF to JPG', icon: FileText },
            { id: 'pdf-to-png', label: 'PDF to PNG', icon: FileText },
            { id: 'pdf-extract-odd-even', label: 'Extract Odd or Even Pages', icon: FileText },
            { id: 'pdf-unlock', label: 'Unlock PDF', icon: FileText },
            { id: 'pdf-protect', label: 'Protect PDF', icon: FileText },
            { id: 'pdf-change-password', label: 'Change PDF Password', icon: FileText },
            { id: 'pdf-restrict', label: 'Restrict PDF Permissions', icon: FileText },
            { id: 'pdf-n-up', label: 'N-up PDF (Pages per Sheet)', icon: FileText },
            { id: 'pdf-booklet', label: 'PDF Booklet Maker', icon: FileText },
            { id: 'pdf-resize', label: 'Resize PDF Pages', icon: FileText },
            { id: 'pdf-margins', label: 'Add Margins to PDF', icon: FileText },
            { id: 'pdf-interleave', label: 'Merge Front & Back Scans', icon: FileText },
            { id: 'latex-editor', label: 'LaTeX Editor', icon: FileText },
        ],
    },
    {
        id: 'business-tax', label: 'Business & Tax', icon: Building2,
        items: [
            { id: 'profit-loss-calculator', label: 'Profit & Loss', icon: TrendingUp },
            { id: 'roi-calculator', label: 'ROI Calculator', icon: BarChart3 },
            { id: 'break-even-calculator', label: 'Break-Even', icon: TrendingUp },
            { id: 'income-tax-estimator', label: 'Income Tax Estimator', icon: FileSpreadsheet },
            { id: 'old-regime-tax', label: 'Old Regime Tax', icon: FileSpreadsheet },
            { id: 'new-regime-tax', label: 'New Regime Tax', icon: FileSpreadsheet },
            { id: 'tax-compare', label: 'Tax Compare', icon: BarChart3 },
            { id: 'gst-vat-calculator', label: 'GST / VAT', icon: Receipt },
            { id: 'tds-calculator', label: 'TDS Calculator', icon: Receipt },
            { id: 'business-valuation', label: 'Business Valuation', icon: Building2 },
        ],
    },
    {
        id: 'loans-emi', label: 'Loans & EMI', icon: WalletCards,
        items: [
            { id: 'loan-calculator', label: 'Loan Calculator', icon: Landmark },
            { id: 'emi-calculator', label: 'EMI Calculator', icon: CreditCard },
            { id: 'loan-compare', label: 'Loan Compare Calculator', icon: GitCompare },
            { id: 'dti-calculator', label: 'DTI Calculator', icon: Percent },
            { id: 'ltv-calculator', label: 'LTV Calculator', icon: Landmark },
            { id: 'standard-calculator', label: 'Standard Calculator', icon: Calculator },
        ],
    },
    {
        id: 'investments', label: 'Investments', icon: Coins,
        items: [
            { id: 'pf-calculator', label: 'PF / EPF Calculator', icon: Landmark },
            { id: 'fd-calculator', label: 'FD Calculator', icon: PiggyBank },
            { id: 'rd-calculator', label: 'RD Calculator', icon: PiggyBank },
            { id: 'sip-calculator', label: 'SIP Calculator', icon: TrendingUp },
            { id: 'precious-metals-calculator', label: 'Gold & Silver Rates', icon: Sparkles },
        ],
    },
    {
        id: 'utilities', label: 'Utilities', icon: Gauge,
        items: [
            { id: 'unit-converter', label: 'Universal Unit Converter', icon: Calculator },
            { id: 'currency-calculator', label: 'Currency', icon: DollarSign },
            { id: 'percentage-calculator', label: 'Percentage', icon: Percent },
            { id: 'value-of-percentage', label: 'Value of %', icon: Percent },
            { id: 'dob-calculator', label: 'DOB Calculator', icon: Calendar },
            { id: 'find-day-calculator', label: 'Find Day', icon: Search },
            { id: 'startup-name-checker', label: 'Startup Name Checker', icon: Search },
            { id: 'festival-gift-planner', label: 'Festival Gift Planner', icon: Gift },
            { id: 'rent-vs-buy-calculator', label: 'Rent vs Buy Calculator', icon: Home },
            { id: 'marriage-budget-planner', label: 'Marriage Budget Planner', icon: Heart },
            { id: 'subscription-optimizer', label: 'Subscription Optimizer', icon: Wallet },
            { id: 'decision-matrix', label: 'Weighted Decision Matrix', icon: Scale },
            { id: 'time-boxer', label: 'Time-Boxer Planner', icon: Clock },
            { id: 'fire-calculator', label: 'FIRE Calculator', icon: Flame },
            { id: 'fitness-nutrition-planner', label: 'BMI & Nutrition Planner', icon: Apple },
            { id: 'body-fat-calculator', label: 'Body Fat % Calculator', icon: Activity },
            { id: 'aspect-ratio', label: 'Aspect Ratio Calculator', icon: Calculator },
            { id: 'scientific-calculator-pro', label: 'Scientific Calculator Pro', icon: Calculator },
            { id: 'length-converter', label: 'Length Converter', icon: Calculator },
            { id: 'weight-converter', label: 'Weight Converter', icon: Calculator },
            { id: 'temperature-converter', label: 'Temperature Converter', icon: Calculator },
            { id: 'speed-converter', label: 'Speed Converter', icon: Calculator },
            { id: 'area-converter', label: 'Area Converter', icon: Calculator },
            { id: 'volume-converter', label: 'Volume Converter', icon: Calculator },
            { id: 'bytes-converter', label: 'Bytes Converter', icon: Calculator },
            { id: 'percentage-change', label: 'Percentage Change', icon: Calculator },
            { id: 'ratio-calculator', label: 'Ratio Calculator', icon: Calculator },
            { id: 'compound-interest', label: 'Compound Interest', icon: Calculator },
            { id: 'cagr-calculator', label: 'CAGR Calculator', icon: Calculator },
            { id: 'discount-calculator', label: 'Discount Calculator', icon: Calculator },
            { id: 'tip-calculator', label: 'Tip Calculator', icon: Calculator },
            { id: 'time-calculator', label: 'Time Calculator', icon: Calculator },
            { id: 'date-difference', label: 'Date Difference', icon: Calculator },
            { id: 'timezone-converter', label: 'Time Zone Converter', icon: Calculator },
            { id: 'dpi-calculator', label: 'DPI & Print Size', icon: Calculator },
            { id: 'resolution-calculator', label: 'Resolution Calculator', icon: Calculator },
            { id: 'scientific-calculator', label: 'Scientific Calculator', icon: Calculator },
            { id: 'simple-interest', label: 'Simple Interest', icon: Calculator },
            { id: 'inflation-calculator', label: 'Inflation Calculator', icon: Calculator },
            { id: 'savings-goal', label: 'Savings Goal Calculator', icon: Calculator },
            { id: 'rule-of-72', label: 'Rule of 72', icon: Calculator },
            { id: 'unit-price', label: 'Unit Price Comparison', icon: Calculator },
            { id: 'vat-calculator', label: 'VAT / GST / Sales Tax', icon: Calculator },
            { id: 'average-calculator', label: 'Average Calculator', icon: Calculator },
            { id: 'weighted-average', label: 'Weighted Average', icon: Calculator },
            { id: 'prime-checker', label: 'Prime Number Checker', icon: Calculator },
            { id: 'gcd-lcm', label: 'GCD & LCM Calculator', icon: Calculator },
            { id: 'factorial-calculator', label: 'Factorial Calculator', icon: Calculator },
            { id: 'exponent-calculator', label: 'Exponent & Root Calculator', icon: Calculator },
            { id: 'logarithm-calculator', label: 'Logarithm Calculator', icon: Calculator },
            { id: 'modulo-calculator', label: 'Modulo Calculator', icon: Calculator },
            { id: 'quadratic-solver', label: 'Quadratic Equation Solver', icon: Calculator },
            { id: 'fraction-calculator', label: 'Fraction Calculator', icon: Calculator },
            { id: 'split-bill', label: 'Split Bill Calculator', icon: Calculator },
            { id: 'proportion-calculator', label: 'Proportion Calculator', icon: Calculator },
            { id: 'mortgage-calculator', label: 'Mortgage Calculator', icon: Calculator },
            { id: 'world-clock', label: 'World Clock', icon: Calculator },
            { id: 'qr-generator', label: 'QR Code Generator', icon: Calculator },
            { id: 'wifi-qr', label: 'Wi-Fi QR Code', icon: Calculator },
            { id: 'vcard-qr', label: 'Contact QR Code (vCard)', icon: Calculator },
            { id: 'qr-scanner', label: 'QR Code Scanner', icon: Calculator },
            { id: 'barcode-generator', label: 'Barcode Generator', icon: Calculator },
            { id: 'ean-barcode', label: 'EAN-13 Barcode', icon: Calculator },
            { id: 'upc-barcode', label: 'UPC-A Barcode', icon: Calculator },
            { id: 'week-number', label: 'Week Number', icon: Calculator },
            { id: 'iso-8601-formatter', label: 'ISO 8601 Formatter', icon: Calculator },
            { id: 'relative-time', label: 'Relative Time', icon: Calculator },
            { id: 'countdown-timer', label: 'Countdown', icon: Calculator },
            { id: 'duration-calculator', label: 'Duration Calculator', icon: Calculator },
            { id: 'working-days', label: 'Working Days Calculator', icon: Calculator },
            { id: 'add-days', label: 'Add / Subtract Days', icon: Calculator },
            { id: 'random-number', label: 'Random Number Generator', icon: Calculator },
            { id: 'random-color', label: 'Random Color Generator', icon: Calculator },
            { id: 'random-name', label: 'Random Name Generator', icon: Calculator },
            { id: 'random-picker', label: 'Random Picker', icon: Calculator },
            { id: 'dice-roller', label: 'Dice Roller & Coin Flip', icon: Calculator },
            { id: 'number-base-converter', label: 'Number Base Converter', icon: Calculator },
            { id: 'roman-numerals', label: 'Roman Numeral Converter', icon: Calculator },
            { id: 'number-to-words', label: 'Number to Words', icon: Calculator },
            { id: 'amount-in-words', label: 'Amount in Words (Cheque Writer)', icon: Calculator },
            { id: 'stopwatch', label: 'Stopwatch', icon: Calculator },
            { id: 'timer', label: 'Countdown Timer', icon: Calculator },
            { id: 'pomodoro-timer', label: 'Pomodoro Timer', icon: Calculator },
            { id: 'bmi-calculator', label: 'BMI Calculator', icon: Calculator },
            { id: 'calorie-calculator', label: 'Calorie Calculator (TDEE)', icon: Calculator },
            { id: 'fuel-cost-calculator', label: 'Fuel Cost Calculator', icon: Calculator },
            { id: 'electricity-cost-calculator', label: 'Electricity Cost Calculator', icon: Calculator },
            { id: 'pace-calculator', label: 'Running Pace Calculator', icon: Calculator },
            { id: 'dev-unix-timestamp', label: 'Unix Timestamp', icon: Timer },
            { id: 'loan-calculator', label: 'Loan Calculator', icon: Landmark },
            { id: 'emi-calculator', label: 'EMI Calculator', icon: CreditCard },
            { id: 'sip-calculator', label: 'SIP Calculator', icon: TrendingUp },
            { id: 'age-calculator', label: 'Age Calculator', icon: Calendar },
            { id: 'statistics-calculator', label: 'Statistics Calculator', icon: BarChart3 },
            { id: 'timestamp-converter', label: 'Timestamp Converter', icon: Timer },
            { id: 'px-to-rem', label: 'px ⇄ rem / em Converter', icon: Calculator },
            { id: 'viewport-calculator', label: 'Viewport Unit Calculator', icon: Calculator },
            { id: 'grid-calculator', label: '8px Grid Calculator', icon: Calculator },
            { id: 'golden-ratio', label: 'Golden Ratio Calculator', icon: Calculator },
            { id: 'tone-generator', label: 'Tone Generator', icon: Calculator },
            { id: 'noise-generator', label: 'White / Pink / Brown Noise', icon: Calculator },
            { id: 'metronome', label: 'Metronome', icon: Calculator },
            { id: 'salary-calculator', label: 'Hourly ↔ Annual Salary', icon: Receipt },
            { id: 'roi-calculator', label: 'ROI Calculator', icon: BarChart3 },
            { id: 'freelance-rate-calculator', label: 'Freelance Rate Calculator', icon: Receipt },
        ],
    },
    {
        id: 'govt-scheme-finder', label: 'Govt Scheme Finder', icon: Landmark, items: [],
    },

    {
        id: 'dev-toolkit', label: 'Developer Toolkit', icon: Terminal,
        items: [
            { id: 'dev-json-formatter', label: 'JSON Formatter', icon: Braces },
            { id: 'dev-json-minifier', label: 'JSON Minifier', icon: Minimize2 },
            { id: 'dev-json-validator', label: 'JSON Validator', icon: CheckCircle2 },
            { id: 'dev-json-comparator', label: 'JSON Comparator', icon: ArrowLeftRight },
            { id: 'dev-json-to-csv', label: 'JSON to CSV', icon: FileDown },
            { id: 'dev-json-to-xml', label: 'JSON to XML', icon: FileCode2 },
            { id: 'dev-json-path', label: 'JSON Path Finder', icon: MousePointer },
            { id: 'dev-json-flattener', label: 'JSON Flattener', icon: Layers3 },
            { id: 'dev-text-diff', label: 'Text Diff Checker', icon: FileText },
            { id: 'dev-code-diff', label: 'Code Diff', icon: Code2 },
            { id: 'dev-file-compare', label: 'File Comparator', icon: FileImage },
            { id: 'dev-duplicate-finder', label: 'Duplicate Finder', icon: Copy },
            { id: 'dev-word-frequency', label: 'Word Frequency', icon: BarChart3 },
            { id: 'dev-base64', label: 'Base64 Encode/Decode', icon: Binary },
            { id: 'dev-jwt-decoder', label: 'JWT Decoder', icon: KeyRound },
            { id: 'dev-url-encoder', label: 'URL Encoder/Decoder', icon: Link },
            { id: 'dev-image-base64', label: 'Image to Base64', icon: Image },
            { id: 'dev-sql-formatter', label: 'SQL Formatter', icon: Database },
            { id: 'dev-csv-to-json', label: 'CSV to JSON', icon: Table2 },
            { id: 'dev-string-case', label: 'String Case Convert', icon: Type },
            { id: 'dev-unix-timestamp', label: 'Unix Timestamp', icon: Timer },
            { id: 'dev-hash-generator', label: 'Hash Generator', icon: Hash },
            { id: 'dev-password-checker', label: 'Password Checker', icon: ShieldAlert },
            { id: 'dev-uuid-generator', label: 'UUID Generator', icon: Fingerprint },
            { id: 'dev-token-generator', label: 'Token Generator', icon: Shuffle },
            { id: 'dev-ssl-checker', label: 'SSL Cert Checker', icon: Globe },
            { id: 'dev-color-converter', label: 'Color Converter', icon: Palette },
            { id: 'dev-regex-tester', label: 'Regex Tester', icon: Regex },
            { id: 'dev-cron-builder', label: 'Cron Builder', icon: Clock },
            { id: 'dev-code-checker', label: 'Code Syntax Checker', icon: CheckCircle2 },
            { id: 'regex-library', label: 'Regex Patterns', icon: Terminal },
            { id: 'base64-decode', label: 'Base64 Decoder', icon: Terminal },
            { id: 'url-decoder', label: 'URL Decoder', icon: Terminal },
            { id: 'html-entities', label: 'HTML Encoder', icon: Terminal },
            { id: 'html-decode', label: 'HTML Decoder', icon: Terminal },
            { id: 'nanoid-generator', label: 'Nano ID Generator', icon: Terminal },
            { id: 'sql-minifier', label: 'SQL Minifier', icon: Terminal },
            { id: 'yaml-formatter', label: 'YAML Formatter', icon: Terminal },
            { id: 'yaml-json', label: 'YAML ⇄ JSON', icon: Terminal },
            { id: 'xml-formatter', label: 'XML Formatter', icon: Terminal },
            { id: 'xml-validator', label: 'XML Validator', icon: Terminal },
            { id: 'http-status', label: 'HTTP Status Codes', icon: Terminal },
            { id: 'mime-lookup', label: 'MIME Type Lookup', icon: Terminal },
            { id: 'user-agent', label: 'User-Agent Inspector', icon: Terminal },
            { id: 'browser-info', label: 'Browser Info', icon: Terminal },
            { id: 'keyboard-tester', label: 'Keyboard Inspector', icon: Terminal },
            { id: 'hex-encoder', label: 'Hex Encoder', icon: Terminal },
            { id: 'hex-decoder', label: 'Hex Decoder', icon: Terminal },
            { id: 'binary-converter', label: 'Text ⇄ Binary', icon: Terminal },
            { id: 'ascii-converter', label: 'Text ⇄ ASCII Codes', icon: Terminal },
            { id: 'octal-converter', label: 'Text ⇄ Octal', icon: Terminal },
            { id: 'unicode-converter', label: 'Unicode Escape Converter', icon: Terminal },
            { id: 'code-point-converter', label: 'Text ⇄ Unicode Code Points', icon: Terminal },
            { id: 'base32-encoder', label: 'Base32 Encode / Decode', icon: Terminal },
            { id: 'rot13', label: 'ROT13', icon: Terminal },
            { id: 'morse-code', label: 'Morse Code Translator', icon: Terminal },
            { id: 'unicode-inspector', label: 'Unicode Character Inspector', icon: Terminal },
            { id: 'json-sort-keys', label: 'JSON Sort Keys', icon: Terminal },
            { id: 'json-unflatten', label: 'JSON Unflatten', icon: Terminal },
            { id: 'json-escape', label: 'JSON Escape', icon: Terminal },
            { id: 'json-unescape', label: 'JSON Unescape', icon: Terminal },
            { id: 'json-to-typescript', label: 'JSON to TypeScript', icon: Terminal },
            { id: 'url-parser', label: 'URL Parser', icon: Terminal },
            { id: 'url-cleaner', label: 'URL Cleaner', icon: Terminal },
            { id: 'utm-cleaner', label: 'UTM Cleaner', icon: Terminal },
            { id: 'query-string-builder', label: 'Query String Builder', icon: Terminal },
            { id: 'query-string-parser', label: 'Query String Parser', icon: Terminal },
            { id: 'utm-builder', label: 'UTM Link Builder', icon: Terminal },
            { id: 'http-client', label: 'HTTP Client', icon: Terminal },
            { id: 'curl-converter', label: 'cURL Converter', icon: Terminal },
            { id: 'curl-generator', label: 'cURL Generator', icon: Terminal },
            { id: 'fetch-generator', label: 'fetch() Code Generator', icon: Terminal },
            { id: 'axios-generator', label: 'Axios Code Generator', icon: Terminal },
            { id: 'httpie-generator', label: 'HTTPie Command Generator', icon: Terminal },
            { id: 'http-headers-reference', label: 'HTTP Headers Reference', icon: Terminal },
            { id: 'git-commands', label: 'Git Command Reference', icon: Terminal },
            { id: 'ascii-table', label: 'ASCII Table', icon: Terminal },
            { id: 'gitignore-generator', label: 'Gitignore Generator', icon: Terminal },
            { id: 'conventional-commit', label: 'Conventional Commit Builder', icon: Terminal },
            { id: 'git-branch-name', label: 'Git Branch Name Generator', icon: Terminal },
            { id: 'semver-calculator', label: 'SemVer Calculator', icon: Terminal },
            { id: 'semver-parser', label: 'SemVer Parser', icon: Terminal },
            { id: 'github-url-parser', label: 'GitHub URL Parser', icon: Terminal },
            { id: 'csv-to-sql', label: 'CSV to SQL INSERT', icon: Terminal },
            { id: 'json-to-sql', label: 'JSON to SQL INSERT', icon: Terminal },
            { id: 'sql-insert-generator', label: 'SQL INSERT Generator', icon: Terminal },
            { id: 'sql-in-clause', label: 'SQL IN Clause Generator', icon: Terminal },
            { id: 'mock-data-generator', label: 'Mock Data Generator', icon: Terminal },
            { id: 'mock-json', label: 'Mock JSON Generator', icon: Terminal },
            { id: 'mock-csv', label: 'Mock CSV Generator', icon: Terminal },
            { id: 'html-formatter', label: 'HTML Formatter', icon: Terminal },
            { id: 'html-minifier', label: 'HTML Minifier', icon: Terminal },
            { id: 'css-formatter', label: 'CSS Formatter', icon: Terminal },
            { id: 'css-minifier', label: 'CSS Minifier', icon: Terminal },
            { id: 'html-playground', label: 'HTML / CSS / JS Playground', icon: Terminal },
            { id: 'css-playground', label: 'CSS Playground', icon: Terminal },
            { id: 'javascript-playground', label: 'JavaScript Playground', icon: Terminal },
            { id: 'regex-escape', label: 'Regex Escape', icon: Terminal },
            { id: 'regex-splitter', label: 'Regex Splitter', icon: Terminal },
            { id: 'regex-match-extractor', label: 'Regex Match Extractor', icon: Terminal },
            { id: 'jwt-generator', label: 'JWT Generator / Signer', icon: Terminal },
            { id: 'subnet-calculator', label: 'Subnet / CIDR Calculator', icon: Terminal },
            { id: 'cidr-splitter', label: 'Subnet Splitter', icon: Terminal },
            { id: 'ip-range-to-cidr', label: 'IP Range to CIDR', icon: Terminal },
            { id: 'ipv6-calculator', label: 'IPv6 Calculator', icon: Terminal },
            { id: 'ip-converter', label: 'IP Address Converter', icon: Terminal },
            { id: 'chmod-calculator', label: 'chmod Calculator', icon: Terminal },
            { id: 'code-to-image', label: 'Code to Image', icon: Terminal },
            { id: 'favicon-generator', label: 'Favicon Generator', icon: Terminal },
            { id: 'app-icon-generator', label: 'App Icon Generator', icon: Terminal },
            { id: 'sprite-sheet-generator', label: 'Sprite Sheet Generator', icon: Terminal },
            { id: 'placeholder-image', label: 'Placeholder Image Generator', icon: Terminal },
            { id: 'html-to-pdf', label: 'HTML to PDF', icon: Terminal },
            { id: 'json-studio', label: 'JSON Studio', icon: Terminal },
            { id: 'json-viewer', label: 'JSON Viewer', icon: Terminal },
            { id: 'json-schema', label: 'JSON Schema Generator', icon: Terminal },
            { id: 'camel-case', label: 'camelCase', icon: Terminal },
            { id: 'pascal-case', label: 'PascalCase', icon: Terminal },
            { id: 'snake-case', label: 'snake_case', icon: Terminal },
            { id: 'kebab-case', label: 'kebab-case', icon: Terminal },
            { id: 'slug-generator', label: 'Slug Generator', icon: Terminal },
            { id: 'whitespace-visualizer', label: 'Whitespace Visualizer', icon: Terminal },
            { id: 'constant-case', label: 'CONSTANT_CASE', icon: Terminal },
            { id: 'dot-case', label: 'dot.case', icon: Terminal },
            { id: 'path-case', label: 'path/case', icon: Terminal },
            { id: 'lowercase', label: 'lowercase', icon: Terminal },
            { id: 'uppercase', label: 'UPPERCASE', icon: Terminal },
            { id: 'title-case', label: 'Title Case', icon: Terminal },
            { id: 'sentence-case', label: 'Sentence case', icon: Terminal },
            { id: 'color-tools', label: 'Color Picker', icon: Palette },
            { id: 'contrast-checker', label: 'Contrast Checker', icon: Terminal },
            { id: 'clamp-generator', label: 'CSS clamp() Generator', icon: Terminal },
            { id: 'hex-viewer', label: 'Hex Viewer', icon: Terminal },
            { id: 'px-to-rem', label: 'px ⇄ rem / em Converter', icon: Terminal },
            { id: 'viewport-calculator', label: 'Viewport Unit Calculator', icon: Terminal },
            { id: 'grid-calculator', label: '8px Grid Calculator', icon: Terminal },
            { id: 'golden-ratio', label: 'Golden Ratio Calculator', icon: Terminal },
            { id: 'number-base-converter', label: 'Number Base Converter', icon: Terminal },
            { id: 'random-string', label: 'Random String Generator', icon: Terminal },
            { id: 'secret-generator', label: 'Secret Key Generator', icon: Terminal },
            { id: 'file-hash', label: 'File Hash / Checksum', icon: Terminal },
            { id: 'totp-generator', label: '2FA Code Generator (TOTP)', icon: Terminal },
            { id: 'key-pair-generator', label: 'Key Pair Generator', icon: Terminal },
            { id: 'ssh-key-generator', label: 'SSH Key Generator', icon: Terminal },
            { id: 'rsa-key-generator', label: 'RSA Key Generator', icon: Terminal },
            { id: 'og-image-maker', label: 'Open Graph Image (1200×630)', icon: Terminal },
        ]
    },
    {
        id: 'image-tools', label: 'Image Studio', icon: Image,
        items: [
            { id: 'photo-editor', label: 'Photo Editor', icon: Image },
            { id: 'screenshot-studio', label: 'Screenshot Studio', icon: Image },
            { id: 'image-convert', label: 'Image Converter', icon: Image },
            { id: 'image-resize', label: 'Image Resizer', icon: Image },
            { id: 'image-crop', label: 'Image Cropper', icon: Image },
            { id: 'image-rotate', label: 'Image Rotator', icon: Image },
            { id: 'image-metadata', label: 'Image Metadata', icon: Image },
            { id: 'remove-metadata', label: 'Remove Metadata', icon: Image },
            { id: 'image-optimizer', label: 'Image Optimizer', icon: Image },
            { id: 'batch-resize', label: 'Batch Resize', icon: Image },
            { id: 'batch-convert', label: 'Batch Converter', icon: Image },
            { id: 'batch-compress', label: 'Batch Compressor', icon: Image },
            { id: 'image-redact', label: 'Blur & Redact', icon: Image },
            { id: 'image-pixelate', label: 'Pixelate', icon: Image },
            { id: 'image-split', label: 'Image Splitter', icon: Image },
            { id: 'image-combine', label: 'Image Combiner', icon: Image },
            { id: 'contact-sheet', label: 'Contact Sheet', icon: Image },
            { id: 'color-extractor', label: 'Color Extractor', icon: Image },
            { id: 'image-palette', label: 'Palette from Image', icon: Image },
            { id: 'image-dimensions', label: 'Image Dimensions', icon: Image },
            { id: 'image-compare', label: 'Image Compare', icon: Image },
            { id: 'image-watermark', label: 'Image Watermark', icon: Image },
            { id: 'image-filters', label: 'Image Filters', icon: Image },
            { id: 'image-effects', label: 'Image Effects', icon: Image },
            { id: 'grayscale-image', label: 'Grayscale Image', icon: Image },
            { id: 'sepia-filter', label: 'Sepia Filter', icon: Image },
            { id: 'invert-image', label: 'Invert Colors', icon: Image },
            { id: 'duotone-generator', label: 'Duotone Effect', icon: Image },
            { id: 'posterize-image', label: 'Posterize Image', icon: Image },
            { id: 'threshold-image', label: 'Black & White Threshold', icon: Image },
            { id: 'emboss-image', label: 'Emboss Effect', icon: Image },
            { id: 'edge-detection', label: 'Edge Detection', icon: Image },
            { id: 'photo-to-sketch', label: 'Photo to Pencil Sketch', icon: Image },
            { id: 'halftone-generator', label: 'Halftone Generator', icon: Image },
            { id: 'pixel-art-maker', label: 'Pixelate Image', icon: Image },
            { id: 'colorize-image', label: 'Colorize Image', icon: Image },
            { id: 'vignette-effect', label: 'Vignette', icon: Image },
            { id: 'film-grain', label: 'Film Grain', icon: Image },
            { id: 'blur-image', label: 'Blur Image', icon: Image },
            { id: 'sharpen-image', label: 'Sharpen Image', icon: Image },
            { id: 'gamma-correction', label: 'Gamma Correction', icon: Image },
            { id: 'hue-shift', label: 'Hue Shift', icon: Image },
            { id: 'solarize-image', label: 'Solarize', icon: Image },
            { id: 'image-color-blindness', label: 'Color Blindness Check (Image)', icon: Image },
            { id: 'image-viewer', label: 'Image Viewer', icon: Image },
            { id: 'image-transform', label: 'Rotate, Flip & Crop (Batch)', icon: Image },
            { id: 'image-flip', label: 'Image Flipper', icon: Image },
            { id: 'batch-rotate', label: 'Batch Rotate', icon: Image },
            { id: 'batch-crop', label: 'Batch Crop to Ratio', icon: Image },
            { id: 'image-border', label: 'Add Border & Frame', icon: Image },
            { id: 'rounded-corners', label: 'Rounded Corners', icon: Image },
            { id: 'circle-crop', label: 'Circle Crop', icon: Image },
            { id: 'screenshot-stitch-vertical', label: 'Stitch Screenshots (Vertical)', icon: Image },
            { id: 'screenshot-stitch-horizontal', label: 'Stitch Images (Side by Side)', icon: Image },
            { id: 'browser-mockup', label: 'Browser Mockup', icon: Image },
            { id: 'macos-window-frame', label: 'macOS Window Frame', icon: Image },
            { id: 'windows-window-frame', label: 'Windows Window Frame', icon: Image },
            { id: 'phone-mockup', label: 'Phone Mockup', icon: Image },
            { id: 'laptop-mockup', label: 'Laptop Mockup', icon: Image },
            { id: 'jpg-to-png', label: 'JPG to PNG', icon: Image },
            { id: 'png-to-jpg', label: 'PNG to JPG', icon: Image },
            { id: 'jpg-to-webp', label: 'JPG to WebP', icon: Image },
            { id: 'png-to-webp', label: 'PNG to WebP', icon: Image },
            { id: 'webp-to-jpg', label: 'WebP to JPG', icon: Image },
            { id: 'webp-to-png', label: 'WebP to PNG', icon: Image },
            { id: 'avif-to-jpg', label: 'AVIF to JPG', icon: Image },
            { id: 'avif-to-png', label: 'AVIF to PNG', icon: Image },
            { id: 'bmp-to-png', label: 'BMP to PNG', icon: Image },
            { id: 'gif-to-png', label: 'GIF to PNG', icon: Image },
            { id: 'gif-maker', label: 'GIF Maker', icon: Image },
            { id: 'favicon-generator', label: 'Favicon Generator', icon: Image },
            { id: 'text-favicon', label: 'Letter / Emoji Favicon', icon: Image },
            { id: 'image-to-ico', label: 'Image to ICO', icon: Image },
            { id: 'app-icon-generator', label: 'App Icon Generator', icon: Image },
            { id: 'remove-background', label: 'Remove Solid Background', icon: Image },
            { id: 'remove-white-background', label: 'Remove White Background', icon: Image },
            { id: 'signature-extractor', label: 'Signature Extractor', icon: Image },
            { id: 'green-screen-remover', label: 'Green Screen Remover', icon: Image },
            { id: 'meme-generator', label: 'Meme Generator', icon: Image },
            { id: 'add-caption', label: 'Add Caption to Image', icon: Image },
            { id: 'add-text-to-image', label: 'Add Text to Image', icon: Image },
            { id: 'image-to-ascii', label: 'Image to ASCII Art', icon: Image },
            { id: 'sprite-sheet-generator', label: 'Sprite Sheet Generator', icon: Image },
            { id: 'placeholder-image', label: 'Placeholder Image Generator', icon: Image },
            { id: 'compress-image', label: 'Image Compressor', icon: Image },
            { id: 'dev-image-base64', label: 'Image to Base64', icon: Image },
            { id: 'batch-images', label: 'Batch Image Processor', icon: Image },
            { id: 'image-to-pdf', label: 'Images to PDF', icon: Image },
            { id: 'pdf-to-image', label: 'PDF to Images', icon: Image },
            { id: 'pdf-images', label: 'Extract PDF Images', icon: Image },
            { id: 'svg-to-png', label: 'SVG to PNG', icon: Image },
            { id: 'color-blindness-simulator', label: 'Color Blindness Simulator', icon: Image },
            { id: 'background-generator', label: 'Background Generator', icon: Image },
            { id: 'mesh-gradient-generator', label: 'Mesh Gradient Generator', icon: Image },
            { id: 'pattern-generator', label: 'Pattern Generator', icon: Image },
            { id: 'noise-texture-generator', label: 'Noise Texture Generator', icon: Image },
            { id: 'css-pattern-generator', label: 'CSS Pattern Generator', icon: Image },
            { id: 'gif-frames', label: 'GIF Frame Extractor', icon: Image },
            { id: 'webcam-photo', label: 'Webcam Photo', icon: Image },
        ],
    },
    {
        id: 'media-tools', label: 'Audio & Video', icon: Sparkles,
        items: [
            { id: 'audio-inspector', label: 'Audio Inspector', icon: Sparkles },
            { id: 'audio-waveform', label: 'Waveform Viewer', icon: Sparkles },
            { id: 'audio-trimmer', label: 'Audio Trimmer', icon: Sparkles },
            { id: 'video-inspector', label: 'Video Metadata', icon: Sparkles },
            { id: 'video-frames', label: 'Video Frame Extractor', icon: Sparkles },
            { id: 'video-thumbnails', label: 'Video Thumbnails', icon: Sparkles },
            { id: 'video-to-gif', label: 'Video to GIF', icon: Sparkles },
            { id: 'gif-frames', label: 'GIF Frame Extractor', icon: Sparkles },
            { id: 'audio-spectrogram', label: 'Audio Spectrogram', icon: Sparkles },
            { id: 'extract-audio', label: 'Extract Audio from Video', icon: Sparkles },
            { id: 'audio-volume', label: 'Change Audio Volume', icon: Sparkles },
            { id: 'audio-fade', label: 'Audio Fade In / Out', icon: Sparkles },
            { id: 'video-trim', label: 'Trim Video', icon: Sparkles },
            { id: 'video-crop', label: 'Crop Video', icon: Sparkles },
            { id: 'video-compress', label: 'Compress Video', icon: Sparkles },
            { id: 'video-resize', label: 'Resize Video', icon: Sparkles },
            { id: 'mute-video', label: 'Remove Audio from Video', icon: Sparkles },
            { id: 'gif-maker-media', label: 'Images to GIF', icon: Sparkles },
            { id: 'screen-recorder', label: 'Screen Recorder', icon: Sparkles },
            { id: 'webcam-recorder', label: 'Webcam Recorder', icon: Sparkles },
            { id: 'voice-recorder', label: 'Voice Recorder', icon: Sparkles },
            { id: 'webcam-photo', label: 'Webcam Photo', icon: Sparkles },
            { id: 'audio-speed', label: 'Change Audio Speed', icon: Sparkles },
            { id: 'audio-tempo', label: 'Change Tempo (Keep Pitch)', icon: Sparkles },
            { id: 'audio-pitch', label: 'Pitch Shifter', icon: Sparkles },
            { id: 'reverse-audio', label: 'Reverse Audio', icon: Sparkles },
            { id: 'normalize-audio', label: 'Normalize Audio', icon: Sparkles },
            { id: 'remove-silence', label: 'Remove Silence', icon: Sparkles },
            { id: 'stereo-to-mono', label: 'Stereo ↔ Mono', icon: Sparkles },
            { id: 'audio-converter', label: 'Audio to WAV Converter', icon: Sparkles },
            { id: 'audio-joiner', label: 'Audio Joiner', icon: Sparkles },
            { id: 'tone-generator', label: 'Tone Generator', icon: Sparkles },
            { id: 'noise-generator', label: 'White / Pink / Brown Noise', icon: Sparkles },
            { id: 'frequency-sweep', label: 'Frequency Sweep', icon: Sparkles },
            { id: 'binaural-beats', label: 'Binaural Beats', icon: Sparkles },
            { id: 'dtmf-generator', label: 'DTMF Tone Generator', icon: Sparkles },
            { id: 'metronome', label: 'Metronome', icon: Sparkles },
            { id: 'video-rotate', label: 'Rotate / Flip Video', icon: Sparkles },
            { id: 'video-speed', label: 'Change Video Speed', icon: Sparkles },
            { id: 'video-converter', label: 'Video Converter (WebM / MP4)', icon: Sparkles },
            { id: 'gif-maker', label: 'GIF Maker', icon: Sparkles },
        ],
    },
    {
        id: 'data-tools', label: 'Data & CSV', icon: Table2,
        items: [
            { id: 'csv-studio', label: 'CSV Studio', icon: Table2 },
            { id: 'json-studio', label: 'JSON Studio', icon: Table2 },
            { id: 'csv-analyzer', label: 'CSV Analyzer', icon: Table2 },
            { id: 'csv-cleaner', label: 'CSV Cleaner', icon: Table2 },
            { id: 'csv-chart', label: 'CSV Charts', icon: Table2 },
            { id: 'csv-duplicates', label: 'Duplicate Row Finder', icon: Table2 },
            { id: 'csv-missing', label: 'Missing Value Analyzer', icon: Table2 },
            { id: 'csv-split-column', label: 'Column Splitter', icon: Table2 },
            { id: 'csv-merge-columns', label: 'Column Merger', icon: Table2 },
            { id: 'csv-sort-filter', label: 'Sort & Filter Data', icon: Table2 },
            { id: 'json-viewer', label: 'JSON Viewer', icon: Table2 },
            { id: 'json-schema', label: 'JSON Schema Generator', icon: Table2 },
            { id: 'tsv-to-csv', label: 'TSV to CSV', icon: Table2 },
            { id: 'csv-to-tsv', label: 'CSV to TSV', icon: Table2 },
            { id: 'csv-delimiter-converter', label: 'CSV Delimiter Converter', icon: Table2 },
            { id: 'csv-validator', label: 'CSV Validator', icon: Table2 },
            { id: 'csv-formatter', label: 'CSV Formatter', icon: Table2 },
            { id: 'statistics-calculator', label: 'Statistics Calculator', icon: Table2 },
            { id: 'standard-deviation', label: 'Standard Deviation Calculator', icon: Table2 },
            { id: 'percentile-calculator', label: 'Percentile Calculator', icon: Table2 },
            { id: 'dev-csv-to-json', label: 'CSV to JSON', icon: Table2 },
            { id: 'dev-json-to-csv', label: 'JSON to CSV', icon: Table2 },
            { id: 'dev-json-formatter', label: 'JSON Formatter', icon: Table2 },
            { id: 'dev-json-validator', label: 'JSON Validator', icon: Table2 },
            { id: 'json-diff', label: 'JSON Diff', icon: Table2 },
            { id: 'yaml-json', label: 'YAML ⇄ JSON', icon: Table2 },
            { id: 'dev-json-minifier', label: 'JSON Minifier', icon: Table2 },
            { id: 'json-sort-keys', label: 'JSON Sort Keys', icon: Table2 },
            { id: 'dev-json-flattener', label: 'JSON Flatten', icon: Table2 },
            { id: 'json-unflatten', label: 'JSON Unflatten', icon: Table2 },
            { id: 'json-escape', label: 'JSON Escape', icon: Table2 },
            { id: 'json-unescape', label: 'JSON Unescape', icon: Table2 },
            { id: 'dev-json-path', label: 'JSONPath Tester', icon: Table2 },
            { id: 'json-to-typescript', label: 'JSON to TypeScript', icon: Table2 },
            { id: 'csv-to-sql', label: 'CSV to SQL INSERT', icon: Table2 },
            { id: 'json-to-sql', label: 'JSON to SQL INSERT', icon: Table2 },
            { id: 'mock-data-generator', label: 'Mock Data Generator', icon: Table2 },
            { id: 'mock-csv', label: 'Mock CSV Generator', icon: Table2 },
        ],
    },
    {
        id: 'text-tools', label: 'Text & Markdown', icon: Type,
        items: [
            { id: 'markdown-editor', label: 'Markdown Editor', icon: Type },
            { id: 'markdown-preview', label: 'Markdown Preview', icon: Type },
            { id: 'text-cleaner', label: 'Text Cleaner', icon: Type },
            { id: 'text-analyzer', label: 'Text Analyzer', icon: Type },
            { id: 'word-counter', label: 'Word Counter', icon: Type },
            { id: 'character-counter', label: 'Character Counter', icon: Type },
            { id: 'reading-time', label: 'Reading Time', icon: Type },
            { id: 'remove-duplicate-lines', label: 'Remove Duplicate Lines', icon: Type },
            { id: 'sort-lines', label: 'Sort Lines', icon: Type },
            { id: 'reverse-lines', label: 'Reverse Lines', icon: Type },
            { id: 'remove-empty-lines', label: 'Remove Empty Lines', icon: Type },
            { id: 'extract-urls', label: 'Extract URLs', icon: Type },
            { id: 'extract-emails', label: 'Extract Emails', icon: Type },
            { id: 'extract-hashtags', label: 'Extract Hashtags', icon: Type },
            { id: 'extract-mentions', label: 'Extract Mentions', icon: Type },
            { id: 'case-converter', label: 'Case Converter', icon: Type },
            { id: 'camel-case', label: 'camelCase', icon: Type },
            { id: 'pascal-case', label: 'PascalCase', icon: Type },
            { id: 'snake-case', label: 'snake_case', icon: Type },
            { id: 'kebab-case', label: 'kebab-case', icon: Type },
            { id: 'slug-generator', label: 'Slug Generator', icon: Type },
            { id: 'lorem-ipsum', label: 'Lorem Ipsum', icon: Type },
            { id: 'find-replace', label: 'Find & Replace', icon: Type },
            { id: 'line-numbers', label: 'Line Numbers', icon: Type },
            { id: 'whitespace-visualizer', label: 'Whitespace Visualizer', icon: Type },
            { id: 'markdown-to-html', label: 'Markdown to HTML', icon: Type },
            { id: 'html-to-markdown', label: 'HTML to Markdown', icon: Type },
            { id: 'markdown-toc', label: 'Markdown TOC Generator', icon: Type },
            { id: 'markdown-link-extractor', label: 'Markdown Link Extractor', icon: Type },
            { id: 'markdown-formatter', label: 'Markdown Formatter', icon: Type },
            { id: 'duplicate-word-finder', label: 'Duplicate Word Finder', icon: Type },
            { id: 'repeated-phrase-finder', label: 'Repeated Phrase Finder', icon: Type },
            { id: 'shuffle-lines', label: 'Shuffle Lines', icon: Type },
            { id: 'trim-whitespace', label: 'Trim Whitespace', icon: Type },
            { id: 'remove-extra-spaces', label: 'Remove Extra Spaces', icon: Type },
            { id: 'strip-html-tags', label: 'Strip HTML Tags', icon: Type },
            { id: 'smart-quotes', label: 'Smart Quotes to Straight', icon: Type },
            { id: 'extract-numbers', label: 'Extract Numbers', icon: Type },
            { id: 'extract-phone-numbers', label: 'Extract Phone Numbers', icon: Type },
            { id: 'constant-case', label: 'CONSTANT_CASE', icon: Type },
            { id: 'dot-case', label: 'dot.case', icon: Type },
            { id: 'path-case', label: 'path/case', icon: Type },
            { id: 'lowercase', label: 'lowercase', icon: Type },
            { id: 'uppercase', label: 'UPPERCASE', icon: Type },
            { id: 'title-case', label: 'Title Case', icon: Type },
            { id: 'sentence-case', label: 'Sentence case', icon: Type },
            { id: 'sentence-counter', label: 'Sentence Counter', icon: Type },
            { id: 'paragraph-counter', label: 'Paragraph Counter', icon: Type },
            { id: 'line-counter', label: 'Line Counter', icon: Type },
            { id: 'markdown-diff', label: 'Markdown Diff', icon: Type },
            { id: 'fancy-text-generator', label: 'Fancy Text Generator', icon: Type },
            { id: 'bold-text-generator', label: 'Bold Text Generator', icon: Type },
            { id: 'italic-text-generator', label: 'Italic Text Generator', icon: Type },
            { id: 'cursive-text-generator', label: 'Cursive Text Generator', icon: Type },
            { id: 'strikethrough-text', label: 'Strikethrough Text', icon: Type },
            { id: 'upside-down-text', label: 'Upside Down Text', icon: Type },
            { id: 'small-caps-text', label: 'Small Caps Text', icon: Type },
            { id: 'bubble-text', label: 'Bubble Text', icon: Type },
            { id: 'fancy-to-plain-text', label: 'Fancy Text to Plain Text', icon: Type },
            { id: 'latex-editor', label: 'LaTeX Editor', icon: Type },
            { id: 'dev-text-diff', label: 'Text Diff', icon: Type },
            { id: 'image-to-ascii', label: 'Image to ASCII Art', icon: Type },
            { id: 'pdf-to-text', label: 'PDF to Text', icon: Type },
            { id: 'text-to-pdf', label: 'Text to PDF', icon: Type },
            { id: 'markdown-to-pdf', label: 'Markdown to PDF', icon: Type },
            { id: 'unicode-inspector', label: 'Unicode Character Inspector', icon: Type },
            { id: 'text-redactor', label: 'Text Redactor', icon: Type },
            { id: 'encrypt-text', label: 'Encrypt Text', icon: Type },
            { id: 'decrypt-text', label: 'Decrypt Text', icon: Type },
        ],
    },
    {
        id: 'design-tools', label: 'Design & CSS', icon: Palette,
        items: [
            { id: 'palette-generator', label: 'Palette Generator', icon: Palette },
            { id: 'gradient-generator', label: 'Gradient Generator', icon: Palette },
            { id: 'css-shadow', label: 'Shadow Generator', icon: Palette },
            { id: 'border-radius', label: 'Border Radius', icon: Palette },
            { id: 'contrast-checker', label: 'Contrast Checker', icon: Palette },
            { id: 'type-scale', label: 'Type Scale', icon: Palette },
            { id: 'font-pairing', label: 'Font Pairing', icon: Palette },
            { id: 'font-inspector', label: 'Font Preview', icon: Palette },
            { id: 'svg-tools', label: 'SVG Viewer', icon: Palette },
            { id: 'svg-optimizer', label: 'SVG Optimizer', icon: Palette },
            { id: 'svg-to-png', label: 'SVG to PNG', icon: Palette },
            { id: 'svg-inspector', label: 'SVG Inspector', icon: Palette },
            { id: 'spacing-calculator', label: 'Spacing Calculator', icon: Palette },
            { id: 'text-shadow-generator', label: 'Text Shadow Generator', icon: Palette },
            { id: 'glassmorphism-generator', label: 'Glassmorphism Generator', icon: Palette },
            { id: 'neumorphism-generator', label: 'Neumorphism Generator', icon: Palette },
            { id: 'neo-brutalism-generator', label: 'Neo-Brutalism Generator', icon: Palette },
            { id: 'css-button-generator', label: 'CSS Button Generator', icon: Palette },
            { id: 'css-blob-generator', label: 'CSS Blob Generator', icon: Palette },
            { id: 'css-noise-generator', label: 'CSS Noise Generator', icon: Palette },
            { id: 'clamp-generator', label: 'CSS clamp() Generator', icon: Palette },
            { id: 'responsive-font-calculator', label: 'Responsive Font Calculator', icon: Palette },
            { id: 'color-blindness-simulator', label: 'Color Blindness Simulator', icon: Palette },
            { id: 'background-generator', label: 'Background Generator', icon: Palette },
            { id: 'mesh-gradient-generator', label: 'Mesh Gradient Generator', icon: Palette },
            { id: 'pattern-generator', label: 'Pattern Generator', icon: Palette },
            { id: 'noise-texture-generator', label: 'Noise Texture Generator', icon: Palette },
            { id: 'css-pattern-generator', label: 'CSS Pattern Generator', icon: Palette },
            { id: 'px-to-rem', label: 'px ⇄ rem / em Converter', icon: Palette },
            { id: 'viewport-calculator', label: 'Viewport Unit Calculator', icon: Palette },
            { id: 'grid-calculator', label: '8px Grid Calculator', icon: Palette },
            { id: 'golden-ratio', label: 'Golden Ratio Calculator', icon: Palette },
            { id: 'color-tools', label: 'Color Picker', icon: Palette },
            { id: 'color-extractor', label: 'Color Extractor', icon: Palette },
            { id: 'image-palette', label: 'Palette from Image', icon: Palette },
            { id: 'favicon-generator', label: 'Favicon Generator', icon: Palette },
            { id: 'text-favicon', label: 'Letter / Emoji Favicon', icon: Palette },
            { id: 'sprite-sheet-generator', label: 'Sprite Sheet Generator', icon: Palette },
            { id: 'placeholder-image', label: 'Placeholder Image Generator', icon: Palette },
            { id: 'css-formatter', label: 'CSS Formatter', icon: Palette },
            { id: 'css-playground', label: 'CSS Playground', icon: Palette },
            { id: 'code-to-image', label: 'Code to Image', icon: Palette },
            { id: 'lorem-ipsum', label: 'Lorem Ipsum', icon: Palette },
            { id: 'aspect-ratio', label: 'Aspect Ratio Calculator', icon: Palette },
            { id: 'dpi-calculator', label: 'DPI & Print Size', icon: Palette },
        ],
    },
    {
        id: 'career-tools', label: 'Career', icon: Briefcase,
        items: [
            { id: 'zezha-talent-career', label: 'Zezha Talent — Career', icon: Briefcase },
        ],
    },
    {
        id: 'file-tools', label: 'Files & Archives', icon: Package,
        items: [
            { id: 'batch-images', label: 'Batch Image Processor', icon: Package },
            { id: 'file-inspector', label: 'File Inspector', icon: Package },
            { id: 'zip-tool', label: 'ZIP Extractor', icon: Package },
            { id: 'zip-create', label: 'ZIP Creator', icon: Package },
            { id: 'file-type-detector', label: 'File Type Detector', icon: Package },
            { id: 'file-size-analyzer', label: 'File Size Analyzer', icon: Package },
            { id: 'batch-rename', label: 'Batch Rename', icon: Package },
            { id: 'duplicate-files', label: 'Duplicate File Finder', icon: Package },
            { id: 'file-compare', label: 'File Compare', icon: Package },
            { id: 'folder-inspector', label: 'Folder Overview', icon: Package },
            { id: 'zip-browser', label: 'Archive Browser', icon: Package },
            { id: 'hex-viewer', label: 'Hex Viewer', icon: Package },
            { id: 'contact-sheet', label: 'Contact Sheet', icon: Package },
            { id: 'mime-lookup', label: 'MIME Type Lookup', icon: Package },
            { id: 'file-hash', label: 'File Hash / Checksum', icon: Package },
            { id: 'encrypt-file', label: 'Encrypt File', icon: Package },
            { id: 'decrypt-file', label: 'Decrypt File', icon: Package },
        ],
    },
    {
        id: 'business-tools', label: 'Business Suite', icon: Receipt,
        items: [
            { id: 'invoice-generator', label: 'Invoice Generator', icon: Receipt },
            { id: 'receipt-generator', label: 'Receipt Generator', icon: Receipt },
            { id: 'quote-generator', label: 'Quote / Estimate Generator', icon: Receipt },
            { id: 'bill-generator', label: 'Simple Bill Generator', icon: Receipt },
            { id: 'expense-report', label: 'Expense Report', icon: Receipt },
            { id: 'packing-slip', label: 'Packing Slip', icon: Receipt },
            { id: 'profit-margin', label: 'Profit Margin Calculator', icon: Receipt },
            { id: 'markup-calculator', label: 'Markup Calculator', icon: Receipt },
            { id: 'revenue-calculator', label: 'Revenue Calculator', icon: Receipt },
            { id: 'commission-calculator', label: 'Commission Calculator', icon: Receipt },
            { id: 'salary-calculator', label: 'Hourly ↔ Annual Salary', icon: Receipt },
            { id: 'roas-calculator', label: 'ROAS Calculator', icon: Receipt },
            { id: 'conversion-rate', label: 'Conversion Rate Calculator', icon: Receipt },
            { id: 'ctr-calculator', label: 'CTR Calculator', icon: Receipt },
            { id: 'cpm-calculator', label: 'CPM Calculator', icon: Receipt },
            { id: 'cpc-calculator', label: 'CPC Calculator', icon: Receipt },
            { id: 'invoice-hours', label: 'Timesheet to Invoice', icon: Receipt },
            { id: 'purchase-order', label: 'Purchase Order Generator', icon: Receipt },
            { id: 'proforma-invoice', label: 'Proforma Invoice', icon: Receipt },
            { id: 'credit-note', label: 'Credit Note', icon: Receipt },
            { id: 'freelance-rate-calculator', label: 'Freelance Rate Calculator', icon: Receipt },
            { id: 'break-even-calculator', label: 'Break-even Calculator', icon: Receipt },
            { id: 'roi-calculator', label: 'ROI Calculator', icon: Receipt },
            { id: 'signature-extractor', label: 'Signature Extractor', icon: Receipt },
            { id: 'utm-builder', label: 'UTM Link Builder', icon: Receipt },
            { id: 'simple-interest', label: 'Simple Interest', icon: Receipt },
            { id: 'vat-calculator', label: 'VAT / GST / Sales Tax', icon: Receipt },
            { id: 'mortgage-calculator', label: 'Mortgage Calculator', icon: Receipt },
            { id: 'qr-generator', label: 'QR Code Generator', icon: Receipt },
            { id: 'vcard-qr', label: 'Contact QR Code (vCard)', icon: Receipt },
            { id: 'barcode-generator', label: 'Barcode Generator', icon: Receipt },
            { id: 'amount-in-words', label: 'Amount in Words (Cheque Writer)', icon: Receipt },
        ],
    },
    {
        id: 'social-tools', label: 'Social Media', icon: Globe,
        items: [
            { id: 'social-image-maker', label: 'Social Image Maker', icon: Globe },
            { id: 'social-image-resizer', label: 'Social Image Resizer', icon: Globe },
            { id: 'instagram-post-image', label: 'Instagram Post (1080×1080)', icon: Globe },
            { id: 'instagram-story-image', label: 'Instagram Story (1080×1920)', icon: Globe },
            { id: 'x-post-image', label: 'X / Twitter Post Image (1600×900)', icon: Globe },
            { id: 'x-header-image', label: 'X / Twitter Header (1500×500)', icon: Globe },
            { id: 'linkedin-post-image', label: 'LinkedIn Post (1200×627)', icon: Globe },
            { id: 'linkedin-banner-image', label: 'LinkedIn Banner (1584×396)', icon: Globe },
            { id: 'youtube-thumbnail-image', label: 'YouTube Thumbnail (1280×720)', icon: Globe },
            { id: 'youtube-banner-image', label: 'YouTube Banner (2560×1440)', icon: Globe },
            { id: 'og-image-maker', label: 'Open Graph Image (1200×630)', icon: Globe },
            { id: 'profile-picture-maker', label: 'Profile Picture Maker', icon: Globe },
            { id: 'social-character-counter', label: 'Social Character Counter', icon: Globe },
            { id: 'caption-formatter', label: 'Caption Formatter', icon: Globe },
            { id: 'line-break-formatter', label: 'Line Break Formatter', icon: Globe },
            { id: 'hashtag-formatter', label: 'Hashtag Formatter', icon: Globe },
            { id: 'thread-splitter', label: 'Thread Splitter', icon: Globe },
            { id: 'meme-generator', label: 'Meme Generator', icon: Globe },
            { id: 'add-caption', label: 'Add Caption to Image', icon: Globe },
            { id: 'url-cleaner', label: 'URL Cleaner', icon: Globe },
            { id: 'utm-builder', label: 'UTM Link Builder', icon: Globe },
            { id: 'code-to-image', label: 'Code to Image', icon: Globe },
            { id: 'extract-hashtags', label: 'Extract Hashtags', icon: Globe },
            { id: 'extract-mentions', label: 'Extract Mentions', icon: Globe },
            { id: 'fancy-text-generator', label: 'Fancy Text Generator', icon: Globe },
            { id: 'bold-text-generator', label: 'Bold Text Generator', icon: Globe },
            { id: 'italic-text-generator', label: 'Italic Text Generator', icon: Globe },
            { id: 'cursive-text-generator', label: 'Cursive Text Generator', icon: Globe },
            { id: 'strikethrough-text', label: 'Strikethrough Text', icon: Globe },
            { id: 'upside-down-text', label: 'Upside Down Text', icon: Globe },
            { id: 'small-caps-text', label: 'Small Caps Text', icon: Globe },
            { id: 'bubble-text', label: 'Bubble Text', icon: Globe },
            { id: 'qr-generator', label: 'QR Code Generator', icon: Globe },
        ],
    },
    {
        id: 'security-tools', label: 'Security & Privacy', icon: Shield,
        items: [
            { id: 'password-generator', label: 'Password Generator', icon: Shield },
            { id: 'passphrase-generator', label: 'Passphrase Generator', icon: Shield },
            { id: 'random-string', label: 'Random String Generator', icon: Shield },
            { id: 'secret-generator', label: 'Secret Key Generator', icon: Shield },
            { id: 'exif-viewer', label: 'EXIF Viewer', icon: Shield },
            { id: 'exif-remover', label: 'EXIF Remover', icon: Shield },
            { id: 'text-redactor', label: 'Text Redactor', icon: Shield },
            { id: 'jwt-inspect', label: 'Token Inspector', icon: Shield },
            { id: 'random-hex', label: 'Random Hex Generator', icon: Shield },
            { id: 'random-base64', label: 'Random Base64 / Key Generator', icon: Shield },
            { id: 'pin-generator', label: 'PIN Generator', icon: Shield },
            { id: 'file-hash', label: 'File Hash / Checksum', icon: Shield },
            { id: 'encrypt-file', label: 'Encrypt File', icon: Shield },
            { id: 'decrypt-file', label: 'Decrypt File', icon: Shield },
            { id: 'encrypt-text', label: 'Encrypt Text', icon: Shield },
            { id: 'decrypt-text', label: 'Decrypt Text', icon: Shield },
            { id: 'totp-generator', label: '2FA Code Generator (TOTP)', icon: Shield },
            { id: 'key-pair-generator', label: 'Key Pair Generator', icon: Shield },
            { id: 'ssh-key-generator', label: 'SSH Key Generator', icon: Shield },
            { id: 'rsa-key-generator', label: 'RSA Key Generator', icon: Shield },
            { id: 'image-metadata', label: 'Image Metadata', icon: Shield },
            { id: 'remove-metadata', label: 'Remove Metadata', icon: Shield },
            { id: 'image-redact', label: 'Blur & Redact', icon: Shield },
            { id: 'pdf-remove-metadata', label: 'Remove PDF Metadata', icon: Shield },
            { id: 'pdf-redact', label: 'Redact PDF (secure)', icon: Shield },
            { id: 'pdf-unlock', label: 'Unlock PDF', icon: Shield },
            { id: 'pdf-protect', label: 'Protect PDF', icon: Shield },
            { id: 'pdf-change-password', label: 'Change PDF Password', icon: Shield },
            { id: 'pdf-restrict', label: 'Restrict PDF Permissions', icon: Shield },
            { id: 'dev-jwt-decoder', label: 'JWT Decoder', icon: Shield },
            { id: 'dev-base64', label: 'Base64 Encoder', icon: Shield },
            { id: 'dev-hash-generator', label: 'Hash Generator', icon: Shield },
            { id: 'dev-uuid-generator', label: 'UUID Generator', icon: Shield },
            { id: 'url-cleaner', label: 'URL Cleaner', icon: Shield },
            { id: 'jwt-generator', label: 'JWT Generator / Signer', icon: Shield },
            { id: 'file-inspector', label: 'File Inspector', icon: Shield },
        ],
    },
    {
        id: 'invitation-creator', label: 'Invitation Creator', icon: Heart, items: [],
    },
    {
        id: 'event-page-creator', label: 'Event Landing Page', icon: Globe, items: [],
    },
    {
        id: 'logo-creator', label: 'Logo Creator', icon: Palette, items: [],
    },
    {
        id: 'create-invoice', label: 'Create Invoice', icon: Receipt, items: [], externalUrl: 'https://inv-c.netlify.app/',
    },
    {
        id: 'raw-data', label: 'Raw Data', icon: Database,
        items: [
            { id: 'indian-states-cities', label: 'Indian States', icon: Database },
            { id: 'indian-cities', label: 'Indian Cities', icon: Building2 },
            { id: 'indian-colleges', label: 'Indian Colleges', icon: GraduationCap },
            { id: 'indian-pin-codes', label: 'PIN Codes', icon: MapPin },
            { id: 'indian-districts', label: 'Districts', icon: Map },
            { id: 'indian-parliament', label: 'Parliament', icon: Landmark },
            { id: 'indian-holidays', label: 'Holidays', icon: Calendar },
            { id: 'indian-banks', label: 'Banks & IFSC', icon: Building },
            { id: 'gst-state-codes', label: 'GST Codes', icon: Receipt },
            { id: 'india-tax-slabs', label: 'Tax Slabs', icon: Scale },
            { id: 'indian-stock-market', label: 'Stock Market', icon: TrendingUp },
            { id: 'indian-cars', label: 'Indian Cars Prices', icon: Car },
            { id: 'tds-rate-chart', label: 'TDS Rate Chart', icon: Receipt },
            { id: 'professional-tax', label: 'Professional Tax', icon: Landmark },
            { id: 'minimum-wages', label: 'Minimum Wages', icon: Briefcase },
            { id: 'depreciation-rates', label: 'Depreciation Rates', icon: ArrowDownRight },
            { id: 'rbi-rates-history', label: 'RBI Rates History', icon: TrendingUp },
            { id: 'gst-rate-finder', label: 'GST Rate Finder', icon: Receipt },
            { id: 'section-80-deductions', label: 'Section 80 Deductions', icon: BookOpen },
            { id: 'cost-inflation-index', label: 'Cost Inflation Index', icon: TrendingUp },
            { id: 'itr-forms-guide', label: 'ITR Forms Guide', icon: FileText },
            { id: 'compliance-due-dates', label: 'Compliance Calendar', icon: CalendarDays },
            { id: 'interest-penalty-rates', label: 'Interest & Penalties', icon: AlertTriangle },
            { id: 'audit-threshold-limits', label: 'Audit Limits', icon: ClipboardCheck },
            { id: 'epf-interest-rates', label: 'EPF Interest Rates', icon: Landmark },
            { id: 'hr-leave-rules', label: 'Leave Entitlement', icon: CalendarDays },
            { id: 'gratuity-rules', label: 'Gratuity Rules', icon: Award },
            { id: 'bank-fd-rates', label: 'Bank FD Rates', icon: Building },
            { id: 'statutory-due-dates', label: 'Statutory Due Dates', icon: Clock },
        ]
    },
    {
        id: 'get-img-video', label: 'Get Img/Video', icon: Image,
        items: [
            { id: 'image-downloader', label: 'Image Downloader', icon: FileImage },
            { id: 'video-downloader', label: 'Video Downloader', icon: FileDown },
        ]
    },
    {
        id: 'products', label: 'Products', icon: ShoppingCart, items: [],
    },
];

export const MENU_SECTIONS: MenuSection[] = RAW_MENU_SECTIONS.map((section) => ({
    ...section,
    items: section.items.map((item) => ({
        ...item,
        icon: resolveMenuIcon(item.id, item.icon),
    })),
}));

/* ── Per-section icon colors (bg + text) ── */
const SECTION_COLORS: Record<string, { bg: string; text: string }> = {
    'home':                   { bg: 'bg-indigo-50',  text: 'text-indigo-600' },
    'learn-ai':               { bg: 'bg-violet-50',  text: 'text-violet-600' },
    'get-img-video':          { bg: 'bg-pink-50',    text: 'text-pink-600' },
    'products':               { bg: 'bg-emerald-50', text: 'text-emerald-600' },
    'convertors':             { bg: 'bg-blue-50',    text: 'text-blue-600' },
    'business-tax':           { bg: 'bg-amber-50',   text: 'text-amber-600' },
    'loans-emi':              { bg: 'bg-cyan-50',    text: 'text-cyan-600' },
    'investments':            { bg: 'bg-indigo-50',  text: 'text-indigo-600' },
    'utilities':              { bg: 'bg-slate-100',  text: 'text-slate-600' },
    'govt-scheme-finder':     { bg: 'bg-emerald-50', text: 'text-emerald-600' },
    'hr-compliance':          { bg: 'bg-violet-50',  text: 'text-violet-500' },
    'dev-toolkit':            { bg: 'bg-cyan-50',    text: 'text-cyan-600' },
    'invitation-creator':     { bg: 'bg-pink-50',    text: 'text-pink-500' },
    'event-page-creator':     { bg: 'bg-purple-50',  text: 'text-purple-500' },
    'logo-creator':           { bg: 'bg-fuchsia-50', text: 'text-fuchsia-500' },
    'create-invoice':         { bg: 'bg-emerald-50', text: 'text-emerald-600' },
    'life-decision-simulator':{ bg: 'bg-rose-50',    text: 'text-rose-500' },
    'financial-profiler':     { bg: 'bg-teal-50',    text: 'text-teal-500' },
    'compliance-engine':      { bg: 'bg-red-50',     text: 'text-red-500' },
    'biziq':                  { bg: 'bg-green-50',   text: 'text-green-600' },
    'receivables-payables':   { bg: 'bg-sky-50',     text: 'text-sky-500' },
    'sales-revenue':          { bg: 'bg-emerald-50', text: 'text-emerald-500' },
    'seo-analyser':           { bg: 'bg-lime-50',    text: 'text-lime-600' },
    'raw-data':               { bg: 'bg-slate-100',  text: 'text-slate-500' },
    'trading-tools-suite':    { bg: 'bg-violet-50',  text: 'text-violet-600' },
    'ceo-dashboard':          { bg: 'bg-indigo-50',  text: 'text-indigo-600' },
    'image-tools':            { bg: 'bg-sky-50',     text: 'text-sky-600' },
    'media-tools':            { bg: 'bg-rose-50',    text: 'text-rose-600' },
    'data-tools':             { bg: 'bg-emerald-50', text: 'text-emerald-600' },
    'text-tools':             { bg: 'bg-violet-50',  text: 'text-violet-600' },
    'design-tools':           { bg: 'bg-fuchsia-50', text: 'text-fuchsia-600' },
    'file-tools':             { bg: 'bg-amber-50',   text: 'text-amber-600' },
    'business-tools':         { bg: 'bg-teal-50',    text: 'text-teal-600' },
    'career-tools':           { bg: 'bg-violet-50',  text: 'text-violet-600' },
    'social-tools':           { bg: 'bg-blue-50',    text: 'text-blue-600' },
    'security-tools':         { bg: 'bg-indigo-50',  text: 'text-indigo-600' },
};

interface ToolsSidebarProps {
    activeTool: string | null;
    activeSection: string;
    onSelectTool: (tool: string, sectionId?: string) => void;
    onSelectSection: (section: string) => void;
    isSubscribed?: boolean;
    /** Mobile: whether the sidebar panel is visible */
    isOpen: boolean;
    /** Mobile: called when user closes the sidebar */
    onClose: () => void;
    /** Optional: only show sections whose IDs are in this list (domain filtering) */
    domainFilter?: string[];
    /** Optional: open Ctrl+K command palette */
    onOpenCommandPalette?: () => void;
}

const SIDEBAR_DEFAULT_W = 256;
const SIDEBAR_MIN_W = 56;
const SIDEBAR_MAX_W = 400;
const COLLAPSE_THRESHOLD = 120;
const EXPAND_THRESHOLD = 180;

export const ToolsSidebar: React.FC<ToolsSidebarProps> = ({
    activeTool, activeSection, onSelectTool, onSelectSection, isSubscribed, isOpen, onClose, domainFilter, onOpenCommandPalette,
}) => {
    const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
    const [searchQuery, setSearchQuery] = useState('');
    const [searchActiveIdx, setSearchActiveIdx] = useState(0);
    const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT_W);
    const isDragging = useRef(false);
    const startX = useRef(0);
    const startW = useRef(SIDEBAR_DEFAULT_W);

    const { hiddenIds } = useCustomTools();
    const { favouriteIds } = useFavouriteTools();
    const { prefs, updatePref } = useAppPreferences();
    const { canInstall, isOnline, promptInstall } = usePwa();
    const collapsed = prefs.sidebarCollapsed;
    const [recentCount, setRecentCount] = useState<number>(() => getRecentFiles().length + activityTracker.getStats().uniqueToolsUsed);

    useEffect(() => {
        const refreshRecent = () => {
            setRecentCount(getRecentFiles().length + activityTracker.getStats().uniqueToolsUsed);
        };
        window.addEventListener(RECENT_FILES_EVENT, refreshRecent);
        window.addEventListener('riq-activity-changed', refreshRecent);
        window.addEventListener('storage', refreshRecent);
        return () => {
            window.removeEventListener(RECENT_FILES_EVENT, refreshRecent);
            window.removeEventListener('riq-activity-changed', refreshRecent);
            window.removeEventListener('storage', refreshRecent);
        };
    }, []);

    // Resolve favourite tool metadata
    const favouriteTools = useMemo(() => {
        if (favouriteIds.length === 0) return [];
        const allItems = MENU_SECTIONS.flatMap(s =>
            s.items.length > 0
                ? s.items.map(item => ({ ...item, sectionId: s.id }))
                : [{ id: s.id, label: s.label, icon: s.icon, sectionId: s.id }]
        );
        return favouriteIds
            .map(id => allItems.find(item => item.id === id))
            .filter(Boolean) as { id: string; label: string; icon: React.FC<any>; sectionId: string }[];
    }, [favouriteIds]);


    // ── Auto-expand & scroll to the active tool's parent section ──
    useEffect(() => {
        if (!activeTool && !activeSection) return;

        // Prefer the explicitly selected section if it contains activeTool (supports cross-listed tools)
        const matchingActiveSection = activeSection
            ? MENU_SECTIONS.find(s => s.id === activeSection && (s.id === activeTool || s.items.some(i => i.id === activeTool)))
            : undefined;
        const parentSection = matchingActiveSection || MENU_SECTIONS.find(section => {
            if (section.id === activeTool && section.items.length === 0) return true;
            return section.items.some(item => item.id === activeTool);
        });

        if (parentSection) {
            setExpandedSections(prev => {
                if (prev.has(parentSection.id)) return prev;
                return new Set([parentSection.id]);
            });
        } else if (activeSection) {
            const section = MENU_SECTIONS.find(s => s.id === activeSection);
            if (section && section.items.length > 0) {
                setExpandedSections(prev => {
                    if (prev.has(activeSection)) return prev;
                    return new Set([activeSection]);
                });
            }
        }
    }, [activeTool, activeSection]);

    // ── Auto-scroll to the active item after DOM updates ──
    useEffect(() => {
        if (!activeTool && !activeSection) return;
        const timer = setTimeout(() => {
            const activeId = activeTool || activeSection;
            if (!activeId) return;
            const scoped = activeSection
                ? (document.querySelector(`[data-section-id="${activeSection}"] [data-sidebar-id="${activeId}"]`) as HTMLElement | null)
                : null;
            const el = scoped || (document.querySelector(`[data-sidebar-id="${activeId}"]`) as HTMLElement | null);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 80);
        return () => clearTimeout(timer);
    }, [activeTool, activeSection, expandedSections]);

    /* ── Drag to resize ── */
    const onDragStart = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        isDragging.current = true;
        startX.current = e.clientX;
        startW.current = collapsed ? SIDEBAR_MIN_W : sidebarWidth;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
    }, [collapsed, sidebarWidth]);

    useEffect(() => {
        const onMove = (e: MouseEvent) => {
            if (!isDragging.current) return;
            const delta = e.clientX - startX.current;
            const newW = Math.max(SIDEBAR_MIN_W, Math.min(SIDEBAR_MAX_W, startW.current + delta));
            if (newW <= COLLAPSE_THRESHOLD) {
                updatePref('sidebarCollapsed', true);
                setSidebarWidth(SIDEBAR_DEFAULT_W); // Reset width for next expand
            } else {
                if (newW >= EXPAND_THRESHOLD) updatePref('sidebarCollapsed', false);
                setSidebarWidth(newW);
            }
        };
        const onUp = () => {
            if (isDragging.current) {
                isDragging.current = false;
                document.body.style.cursor = '';
                document.body.style.userSelect = '';
            }
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    }, [updatePref]);

    const toggleCollapse = () => updatePref('sidebarCollapsed', !collapsed);

    const filteredSections = useMemo(() => {
        let sections = MENU_SECTIONS;
        // Domain filtering: only show sections belonging to the selected domain
        if (domainFilter && domainFilter.length > 0) {
            sections = sections.filter(s => domainFilter.includes(s.id));
        }
        // Custom tools visibility filtering
        if (hiddenIds.length > 0) {
            sections = sections.map(section => {
                if (hiddenIds.includes(section.id)) return null;
                const filteredItems = section.items.filter(item => !hiddenIds.includes(item.id));
                return { ...section, items: filteredItems };
            }).filter(Boolean) as MenuSection[];
        }
        return sections;
    }, [hiddenIds, domainFilter]);

    const hasSearchQuery = searchQuery.trim().length > 0;
    const { ready: metaReady, getMeta } = useLazyToolMetadata(hasSearchQuery);

    const allItems = useMemo(() => {
        if (!hasSearchQuery) return [];
        const raw: {
            id: string;
            label: string;
            icon: React.FC<{ size?: number; className?: string }>;
            sectionId: string;
            sectionLabel: string;
            externalUrl?: string;
            meta?: ToolMetadata;
        }[] = [];
        for (const section of filteredSections) {
            if (section.id === 'home') continue;
            if (section.items.length > 0) {
                for (const item of section.items) {
                    raw.push({
                        ...item,
                        sectionId: section.id,
                        sectionLabel: section.label,
                        meta: getMeta(item.id),
                    });
                }
            } else {
                raw.push({
                    id: section.id,
                    label: section.label,
                    icon: section.icon,
                    sectionId: section.id,
                    sectionLabel: section.label,
                    externalUrl: section.externalUrl,
                    meta: getMeta(section.id),
                });
            }
        }
        return deduplicateSearchableTools(raw);
    }, [filteredSections, hasSearchQuery, metaReady, getMeta]);

    const searchResults = useMemo(() => {
        return rankToolSearch(allItems, searchQuery, { limit: 60 });
    }, [searchQuery, allItems]);

    useEffect(() => {
        setSearchActiveIdx(0);
    }, [searchQuery]);

    useEffect(() => {
        const activeHit = searchResults[searchActiveIdx] || searchResults[0];
        if (activeHit && !activeHit.externalUrl) {
            prefetchTool(activeHit.id);
        }
    }, [searchResults, searchActiveIdx]);

    const handleSelectSearchResult = useCallback((item: (typeof allItems)[number]) => {
        if (item.externalUrl) {
            window.open(item.externalUrl, '_blank', 'noopener,noreferrer');
            setSearchQuery('');
            onClose();
            return;
        }
        onSelectSection(item.sectionId);
        onSelectTool(item.id, item.sectionId);
        setSearchQuery('');
        onClose();
    }, [onClose, onSelectSection, onSelectTool]);

    const handleSectionClick = (section: MenuSection) => {
        if (section.externalUrl) {
            window.open(section.externalUrl, '_blank', 'noopener,noreferrer');
            onClose();
            return;
        }
        if (collapsed) {
            updatePref('sidebarCollapsed', false);
            setExpandedSections(new Set([section.id]));
            onSelectSection(section.id);
            if (section.items.length === 0) {
                onSelectTool(section.id);
                onClose();
            }
            return;
        }
        if (section.items.length > 0) {
            if (expandedSections.has(section.id)) {
                setExpandedSections(new Set());
            } else {
                setExpandedSections(new Set([section.id]));
            }
            onSelectSection(section.id);
        } else {
            setExpandedSections(new Set());
            onSelectSection(section.id);
            onSelectTool(section.id);
            onClose();
        }
    };

    const handleToolClick = (sectionId: string, toolId: string) => {
        onSelectSection(sectionId);
        onSelectTool(toolId, sectionId);
        onClose();
    };

    const actualWidth = collapsed ? SIDEBAR_MIN_W : sidebarWidth;

    const sidebarContent = (
        <aside className="shrink-0 bg-white border-r border-slate-200/80 overflow-y-auto h-full flex flex-col relative transition-[width] duration-200 ease-in-out shadow-xl md:shadow-none" style={{ width: actualWidth, maxWidth: '85vw' }}>
            {/* Brand Header & Collapse Row */}
            <div className={`flex items-center px-3 pt-3 pb-2.5 border-b border-slate-100 ${collapsed ? 'flex-col gap-2 justify-center px-1.5' : 'justify-between gap-2'}`}>
                <a
                    href="/"
                    onClick={(e) => {
                        e.preventDefault();
                        onSelectSection('home');
                        onClose();
                    }}
                    title="Zezha Tools Home"
                    className={`flex items-center min-w-0 no-underline group ${collapsed ? 'justify-center' : 'gap-2.5'}`}
                >
                    <img
                        src="/zezha-logo-128.png"
                        alt="Zezha Tools Logo"
                        width={28}
                        height={28}
                        decoding="async"
                        onError={(e) => {
                            const img = e.currentTarget;
                            img.onerror = null;
                            img.src = '/icon.svg';
                        }}
                        className="w-7 h-7 rounded-lg object-contain shrink-0 bg-white/95 p-0.5 ring-1 ring-slate-200/80 shadow-2xs group-hover:scale-105 transition-transform"
                    />
                    {!collapsed && (
                        <span className="font-display font-black text-[15px] tracking-tight text-slate-900 truncate leading-none">
                            ZEZHA <span className="text-primary">TOOLS</span>
                        </span>
                    )}
                </a>

                <div className="flex items-center gap-1 shrink-0">
                    {/* Close button — visible only on mobile */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="md:hidden flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
                        aria-label="Close sidebar"
                    >
                        <X size={16} />
                    </button>
                    {/* Collapse / Expand toggle */}
                    <button
                        type="button"
                        onClick={toggleCollapse}
                        className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 hover:bg-slate-200/70 text-slate-600 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
                        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    >
                        {collapsed ? <PanelLeft size={14} /> : <PanelLeftClose size={14} />}
                    </button>
                </div>
            </div>

            {/* Search Header */}
            {!collapsed && (
                <div className="px-2.5 pt-2.5 pb-1.5">
                    <div className="relative flex-1">
                        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search tools..."
                            value={searchQuery}
                            onFocus={() => void ensureToolMetadataLoaded()}
                            onChange={e => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setSearchQuery('');
                                } else if (e.key === 'ArrowDown' && searchResults.length > 0) {
                                    e.preventDefault();
                                    setSearchActiveIdx((i) => Math.min(searchResults.length - 1, i + 1));
                                } else if (e.key === 'ArrowUp' && searchResults.length > 0) {
                                    e.preventDefault();
                                    setSearchActiveIdx((i) => Math.max(0, i - 1));
                                } else if (e.key === 'Enter' && searchResults.length > 0) {
                                    e.preventDefault();
                                    const chosen = searchResults[searchActiveIdx] || searchResults[0];
                                    if (chosen) handleSelectSearchResult(chosen);
                                }
                            }}
                            className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-slate-400"
                        />
                        {searchQuery ? (
                            <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                                <X size={14} />
                            </button>
                        ) : onOpenCommandPalette && (
                            <button
                                type="button"
                                onMouseEnter={prefetchCommandPalette}
                                onFocus={prefetchCommandPalette}
                                onClick={onOpenCommandPalette}
                                title="Quick Jump (Ctrl+K)"
                                className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-500 bg-white border border-slate-200 rounded hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
                            >
                                ⌘K
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Search results */}
            {searchQuery.trim() && !collapsed && (
                <div className="border-b border-slate-100 pb-2 px-1 flex-1 overflow-y-auto">
                    {searchResults.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-4">No tools found for &ldquo;{searchQuery.trim()}&rdquo;</p>
                    ) : (
                        <>
                            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                {searchResults.length} {searchResults.length === 1 ? 'result' : 'results'}
                            </div>
                            {searchResults.map((item, idx) => {
                                const Icon = item.icon;
                                const isActive = activeTool === item.id || activeSection === item.id;
                                const isHighlighted = idx === searchActiveIdx;
                                return (
                                    <button
                                        key={`${item.sectionId}-${item.id}`}
                                        type="button"
                                        onMouseEnter={() => {
                                            setSearchActiveIdx(idx);
                                            if (!item.externalUrl) prefetchTool(item.id);
                                        }}
                                        onClick={() => handleSelectSearchResult(item)}
                                        className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-colors rounded-md text-left cursor-pointer ${
                                            isActive
                                                ? 'bg-primary/10 text-primary font-semibold'
                                                : isHighlighted
                                                ? 'bg-slate-100 text-slate-900'
                                                : 'text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <Icon size={14} className={`shrink-0 ${isActive ? 'text-primary' : (SECTION_COLORS[item.sectionId]?.text || 'text-slate-400')}`} />
                                        <div className="flex flex-col min-w-0 flex-1">
                                            <span className="truncate font-medium flex items-center gap-1.5">
                                                {item.label}
                                                {item.externalUrl && <ExternalLink size={10} className="text-slate-400 shrink-0" />}
                                            </span>
                                            <span className="text-[10px] text-slate-400 truncate leading-tight">
                                                {item.meta?.sectionLabel || item.sectionLabel}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </>
                    )}
                </div>
            )}

            {/* Menu */}
            {!searchQuery.trim() && (
                <nav className="py-1 flex-1">
                    {/* ── Favourites Section ── */}
                    {favouriteTools.length > 0 && !collapsed && (
                        <div className="mb-2 px-1">
                            <div className="flex items-center gap-1.5 px-2.5 py-1.5">
                                <Star size={11} className="fill-amber-400 text-amber-400" />
                                <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Favourites</span>
                            </div>
                            {favouriteTools.map(tool => {
                                const ToolIcon = tool.icon;
                                const isActive = activeTool === tool.id || activeSection === tool.id;
                                return (
                                    <button
                                        key={`fav-${tool.id}`}
                                        onMouseEnter={() => prefetchTool(tool.id)}
                                        onFocus={() => prefetchTool(tool.id)}
                                        onClick={() => { onSelectSection(tool.sectionId); onSelectTool(tool.id); onClose(); }}
                                        className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-all rounded-md mb-0.5 ${
                                            isActive
                                                ? 'bg-amber-50 text-amber-700 font-semibold border-l-2 border-amber-400'
                                                : 'text-slate-600 hover:bg-amber-50/50 border-l-2 border-transparent'
                                        }`}
                                    >
                                        <ToolIcon size={13} className={isActive ? 'text-amber-600' : 'text-slate-400'} />
                                        <span className="truncate">{tool.label}</span>
                                    </button>
                                );
                            })}
                            <div className="border-b border-slate-100 mt-1.5 mb-1 mx-2" />
                        </div>
                    )}
                    {filteredSections.map(section => {
                        const isExpanded = !collapsed && expandedSections.has(section.id);
                        const isActiveSection = activeSection === section.id;
                        const SectionIcon = section.icon;

                        return (
                            <div key={section.id} data-section-id={section.id} className="mb-0.5">
                                {/* ── Main Menu Item ── */}
                                {section.externalUrl ? (
                                    <a
                                        href={section.externalUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={onClose}
                                        data-sidebar-id={section.id}
                                        title={collapsed ? section.label : undefined}
                                        className={`w-full flex items-center ${collapsed ? 'justify-center px-0 py-2' : 'justify-between px-3 py-2.5'} text-[13px] font-bold tracking-tight transition-all duration-150 rounded-r-lg text-slate-800 hover:bg-slate-50 border-l-[4px] border-transparent no-underline group`}
                                    >
                                        <div className={`flex items-center ${collapsed ? '' : 'gap-2.5'}`}>
                                            <div className={`flex items-center justify-center w-7 h-7 rounded-lg ${SECTION_COLORS[section.id]?.bg || 'bg-slate-100'} group-hover:scale-105 transition-transform`}>
                                                <SectionIcon size={15} className={SECTION_COLORS[section.id]?.text || 'text-slate-500'} />
                                            </div>
                                            {!collapsed && (
                                                <div className="flex items-center gap-1.5">
                                                    <span className="whitespace-nowrap">{section.label}</span>
                                                    {section.id === 'learn-ai' && (
                                                        <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase rounded bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-xs">
                                                            AI
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        {!collapsed && (
                                            <ExternalLink
                                                size={13}
                                                className="text-slate-400 group-hover:text-primary transition-colors shrink-0"
                                            />
                                        )}
                                    </a>
                                ) : (
                                    <button
                                        data-sidebar-id={section.id}
                                        onMouseEnter={() => prefetchSection(section.id)}
                                        onClick={() => handleSectionClick(section)}
                                        title={collapsed ? section.label : undefined}
                                        className={`w-full flex items-center ${collapsed ? 'justify-center px-0 py-2' : 'justify-between px-3 py-2.5'} text-[13px] font-bold tracking-tight transition-all duration-150 rounded-r-lg ${isActiveSection
                                            ? 'bg-gradient-to-r from-primary via-primary to-indigo-500 text-white border-l-[4px] border-primary-dark shadow-md shadow-primary/25'
                                            : 'text-slate-800 hover:bg-slate-50 border-l-[4px] border-transparent'
                                            }`}
                                    >
                                        <div className={`flex items-center min-w-0 ${collapsed ? '' : 'gap-2.5'}`}>
                                            <div className={`flex items-center justify-center w-7 h-7 rounded-lg shrink-0 ${isActiveSection ? 'bg-white/20' : (SECTION_COLORS[section.id]?.bg || 'bg-slate-100')
                                                }`}>
                                                <SectionIcon size={15} className={isActiveSection ? 'text-white' : (SECTION_COLORS[section.id]?.text || 'text-slate-500')} />
                                            </div>
                                            {!collapsed && <span className="truncate">{section.label}</span>}
                                        </div>
                                        {!collapsed && section.items.length > 0 && (
                                            <div className="flex items-center gap-1.5 shrink-0 ml-1.5">
                                                <span
                                                    className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full tabular-nums leading-none ${
                                                        isActiveSection
                                                            ? 'bg-white/20 text-white'
                                                            : 'bg-slate-100 text-slate-500'
                                                    }`}
                                                >
                                                    {section.items.length}
                                                </span>
                                                <ChevronDown
                                                    size={14}
                                                    className={`${isActiveSection ? 'text-white/70' : 'text-slate-400'} transition-transform duration-200 ${isExpanded ? 'rotate-0' : '-rotate-90'}`}
                                                />
                                            </div>
                                        )}
                                        {!collapsed && section.externalUrl && (
                                            <ExternalLink
                                                size={13}
                                                className={`${isActiveSection ? 'text-white/80' : 'text-slate-400'} shrink-0`}
                                            />
                                        )}
                                    </button>
                                )}

                                {/* ── Recent History shortcut directly under Home ── */}
                                {section.id === 'home' && (
                                    <button
                                        type="button"
                                        data-sidebar-id="recent"
                                        onMouseEnter={() => prefetchSection('recent')}
                                        onClick={() => {
                                            setExpandedSections(new Set());
                                            onSelectSection('recent');
                                            onClose();
                                        }}
                                        title={collapsed ? 'Recent' : undefined}
                                        className={`mt-0.5 w-full flex items-center ${collapsed ? 'justify-center px-0 py-2' : 'justify-between px-3 py-2.5'} text-[13px] font-bold tracking-tight transition-all duration-150 rounded-r-lg cursor-pointer ${activeSection === 'recent'
                                            ? 'bg-gradient-to-r from-primary via-primary to-indigo-500 text-white border-l-[4px] border-primary-dark shadow-md shadow-primary/25'
                                            : 'text-slate-800 hover:bg-slate-50 border-l-[4px] border-transparent'
                                            }`}
                                    >
                                        <div className={`flex items-center min-w-0 ${collapsed ? '' : 'gap-2.5'}`}>
                                            <div className={`flex items-center justify-center w-7 h-7 rounded-lg shrink-0 ${activeSection === 'recent' ? 'bg-white/20' : 'bg-indigo-50'}`}>
                                                <Clock size={15} className={activeSection === 'recent' ? 'text-white' : 'text-indigo-600'} />
                                            </div>
                                            {!collapsed && <span className="truncate">Recent</span>}
                                        </div>
                                        {!collapsed && recentCount > 0 && (
                                            <span
                                                className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full tabular-nums leading-none ${
                                                    activeSection === 'recent'
                                                        ? 'bg-white/20 text-white'
                                                        : 'bg-slate-100 text-slate-500'
                                                }`}
                                            >
                                                {recentCount}
                                            </span>
                                        )}
                                    </button>
                                )}

                                {/* ── Sub Menu Items ── */}
                                {isExpanded && section.items.length > 0 && (
                                    <div className="relative ml-[22px] border-l-2 border-slate-200/80">
                                        {section.items.map((item, idx) => {
                                            const isActive = (activeTool === item.id && activeSection === section.id) || (activeSection === item.id && section.items.length === 0);
                                            const Icon = item.icon;
                                            const isLast = idx === section.items.length - 1;
                                            return (
                                                <a
                                                    href={`/${section.id}/${item.id}`}
                                                    key={item.id}
                                                    data-sidebar-id={item.id}
                                                    onMouseEnter={() => prefetchTool(item.id)}
                                                    onFocus={() => prefetchTool(item.id)}
                                                    onTouchStart={() => prefetchTool(item.id)}
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        handleToolClick(section.id, item.id);
                                                    }}
                                                    className={`w-full flex items-center gap-2 pl-4 pr-3 py-[7px] text-[12px] text-left transition-all duration-100 relative rounded-r-md no-underline ${isActive
                                                        ? 'text-white font-bold bg-gradient-to-r from-primary/90 to-indigo-500/80 shadow-sm shadow-primary/20'
                                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/80 font-medium'
                                                        } ${isLast ? 'mb-1' : ''}`}
                                                >
                                                    {/* Horizontal connector line */}
                                                    <span className={`absolute left-0 top-1/2 w-3 h-[2px] ${isActive ? 'bg-primary' : 'bg-slate-200/80'}`} />
                                                    <Icon size={13} className={`shrink-0 ${isActive ? 'text-white' : (SECTION_COLORS[section.id]?.text || 'text-slate-400')}`} />
                                                    <span className="truncate flex-1">{item.label}</span>
                                                </a>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>
            )}

            {/* ── Brand Attribution, Portal Links & PWA Footer ── */}
            {!collapsed ? (
                <div className="p-2.5 border-t border-slate-100 bg-slate-50 mt-auto shrink-0 space-y-1.5">
                    {!isOnline && (
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-medium">
                            <WifiOff size={11} className="shrink-0" />
                            <span className="truncate">Offline mode active</span>
                        </div>
                    )}
                    {canInstall && (
                        <button
                            type="button"
                            onClick={() => { void promptInstall(); }}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 transition-all text-[11px] font-semibold"
                        >
                            <span className="flex items-center gap-1.5 truncate">
                                <Download size={12} className="shrink-0" />
                                <span className="truncate">Install Zezha App (PWA)</span>
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-500 shrink-0">Free</span>
                        </button>
                    )}
                    <a
                        href="https://zezha.in"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80 hover:border-primary/40 text-slate-700 hover:text-primary transition-all text-[11px] font-semibold group shadow-2xs"
                    >
                        <span className="flex items-center gap-1.5 truncate">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                            <span className="truncate">by ZEZHA Technology</span>
                        </span>
                        <ExternalLink size={11} className="text-slate-400 group-hover:text-primary shrink-0 ml-1" />
                    </a>
                    <div className="flex items-center justify-between px-1 pt-0.5 text-[11px] font-medium">
                        {(
                            [
                                { id: 'contact', label: 'Contact', href: '/contact' },
                                { id: 'privacy', label: 'Privacy', href: '/privacy' },
                                { id: 'settings', label: 'Settings', href: '/settings' },
                            ] as const
                        ).map((link) => {
                            const isActive =
                                activeSection === link.id ||
                                (link.id === 'settings' && activeTool === 'global-settings');
                            return (
                                <a
                                    key={link.id}
                                    href={link.href}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        onSelectSection(link.id);
                                        onClose();
                                    }}
                                    className={`px-1.5 py-1 rounded-md transition-colors no-underline ${
                                        isActive
                                            ? 'text-primary font-bold underline underline-offset-4 bg-primary/10'
                                            : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
                                    }`}
                                >
                                    {link.label}
                                </a>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="py-2.5 border-t border-slate-100 bg-slate-50 mt-auto shrink-0 flex flex-col items-center gap-1.5">
                    {(
                        [
                            { id: 'contact', label: 'Contact', href: '/contact', icon: Mail },
                            { id: 'privacy', label: 'Privacy Center', href: '/privacy', icon: ShieldCheck },
                            { id: 'settings', label: 'Settings', href: '/settings', icon: SlidersHorizontal },
                        ] as const
                    ).map((link) => {
                        const Icon = link.icon;
                        const isActive =
                            activeSection === link.id ||
                            (link.id === 'settings' && activeTool === 'global-settings');
                        return (
                            <a
                                key={link.id}
                                href={link.href}
                                title={link.label}
                                aria-label={link.label}
                                onClick={(e) => {
                                    e.preventDefault();
                                    onSelectSection(link.id);
                                    onClose();
                                }}
                                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                                    isActive
                                        ? 'bg-primary text-white shadow-xs'
                                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
                                }`}
                            >
                                <Icon size={15} />
                            </a>
                        );
                    })}
                </div>
            )}

            {/* ── Drag resize handle ── */}
            <div
                onMouseDown={onDragStart}
                className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-primary/20 active:bg-primary/30 transition-colors z-10 group"
            >
                <div className="absolute top-1/2 -translate-y-1/2 right-0 w-1 h-8 rounded-full bg-slate-300 group-hover:bg-primary/50 transition-colors" />
            </div>
        </aside>
    );

    return (
        <>
            {/* ── Desktop: always visible ── */}
            <div className="hidden md:flex h-full">
                {sidebarContent}
            </div>

            {/* ── Mobile: slide-in overlay ── */}
            {/* Backdrop */}
            <div
                className={`md:hidden fixed inset-0 z-40 bg-black/30 backdrop-blur-sm transition-opacity duration-200 ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
                onClick={onClose}
            />
            {/* Panel */}
            <div
                className={`md:hidden fixed inset-y-0 left-0 z-50 transition-transform duration-200 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
            >
                {sidebarContent}
            </div>
        </>
    );
};
