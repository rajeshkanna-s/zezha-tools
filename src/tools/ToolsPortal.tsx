import React, { useState, useRef, useEffect, Suspense } from 'react';
import { Menu, ArrowLeft, Receipt, ExternalLink, Brain, Search, Star, ChevronRight } from 'lucide-react';
import { ToolsLayout } from './ToolsLayout';
import { ToolsSidebar, MENU_SECTIONS } from './ToolsSidebar';
import { useCustomTools } from '@/hooks/useCustomTools';
import { useFavouriteTools } from '@/hooks/useFavouriteTools';
import { useAppPreferences } from '@/hooks/useAppPreferences';
import { activityTracker } from '@/services/ActivityTracker';
import { onToolHandoffRequest } from '@/utils/toolHandoff';
import { EXTRA_TOOL_COMPONENTS } from './extraToolRegistry';
import { useLazyToolMetadata } from '@/services/lazyToolMetadata';
import {
  lazyWithPrefetch,
  registerToolPrefetch,
  registerSectionPrefetch,
  registerCommandPalettePrefetch,
  prefetchCommandPalette,
  type PrefetchableComponent,
} from '@/utils/lazyPrefetch';

const ToolsHome = lazyWithPrefetch(() => import('./ToolsHome').then(m => ({ default: m.ToolsHome })));
if (typeof window !== 'undefined' && (window.location.pathname === '/' || window.location.pathname === '/home')) {
  ToolsHome.prefetch?.();
}
const LazySectionView = lazyWithPrefetch(() => import('./LazySectionView').then(m => ({ default: m.LazySectionView })));
const CommandPalette = lazyWithPrefetch(() => import('./CommandPalette').then(m => ({ default: m.CommandPalette })));
const ToolSeoGuide = lazyWithPrefetch(() => import('@/components/ToolSeoGuide').then(m => ({ default: m.ToolSeoGuide })));

const TOP_SEO_GUIDE_IDS = new Set([
  'edit-pdf', 'compress-pdf', 'merge-pdf', 'split-pdf', 'pdf-to-image',
  'image-to-pdf', 'word-to-pdf', 'remove-background', 'compress-image',
  'photo-editor', 'image-crop', 'audio-trimmer', 'video-trim', 'video-to-gif',
  'emi-calculator', 'loan-calculator', 'sip-calculator', 'fd-calculator', 'pf-calculator',
  'gst-vat-calculator', 'income-tax-estimator', 'tds-calculator',
  'bmi-calculator', 'age-calculator', 'qr-generator', 'password-generator',
]);

const LifeDecisionSimulatorPage = lazyWithPrefetch(() => import('./life-decision/LifeDecisionSimulatorPage').then(m => ({ default: m.LifeDecisionSimulatorPage })));

const StartupNameCheckerPage = lazyWithPrefetch(() => import('./startup-name-checker/StartupNameCheckerPage').then(m => ({ default: m.StartupNameCheckerPage })));
const GiftBudgetPlannerPage = lazyWithPrefetch(() => import('./gift-budget-planner/GiftBudgetPlannerPage').then(m => ({ default: m.GiftBudgetPlannerPage })));
const RentVsBuyCalculatorPage = lazyWithPrefetch(() => import('./rent-vs-buy-calculator/RentVsBuyCalculatorPage').then(m => ({ default: m.RentVsBuyCalculatorPage })));
const MarriageBudgetPlannerPage = lazyWithPrefetch(() => import('./marriage-budget-planner/MarriageBudgetPlannerPage').then(m => ({ default: m.MarriageBudgetPlannerPage })));
const UnitConverterPage = lazyWithPrefetch(() => import('./unit-converter/UnitConverterPage').then(m => ({ default: m.UnitConverterPage })));
const LogoCreatorPage = lazyWithPrefetch(() => import('./logo/LogoCreator').then(m => ({ default: m.LogoCreator })));
const EventPageCreatorPage = lazyWithPrefetch(() => import('./eventpage/EventPageCreator').then(m => ({ default: m.EventPageCreator })));
const InvitationCreatorPage = lazyWithPrefetch(() => import('./invitation/InvitationCreator').then(m => ({ default: m.InvitationCreator })));

const SubscriptionOptimizerPage = lazyWithPrefetch(() => import('./subscription-optimizer/SubscriptionOptimizerPage').then(m => ({ default: m.SubscriptionOptimizerPage })));
const DecisionMatrixPage = lazyWithPrefetch(() => import('./decision-matrix/DecisionMatrixPage').then(m => ({ default: m.DecisionMatrixPage })));
const TimeBoxerPage = lazyWithPrefetch(() => import('./time-boxer/TimeBoxerPage').then(m => ({ default: m.TimeBoxerPage })));
const FireCalculatorPage = lazyWithPrefetch(() => import('./fire-calculator/FireCalculatorPage').then(m => ({ default: m.FireCalculatorPage })));
const FitnessPlannerPage = lazyWithPrefetch(() => import('./fitness-planner/FitnessPlannerPage').then(m => ({ default: m.FitnessPlannerPage })));
const BodyFatCalculatorPage = lazyWithPrefetch(() => import('./body-fat-calculator/BodyFatCalculatorPage').then(m => ({ default: m.BodyFatCalculatorPage })));

const ImageSearchDownloader = lazyWithPrefetch(() => import('../APIs/getImages'));
const VideoSearchDownloader = lazyWithPrefetch(() => import('../APIs/getVideo'));

// Govt Scheme Finder & Products (Lazy Loaded — avoids bundling 600KB+ scheme DBs into initial load)
const GovtSchemeFinder = lazyWithPrefetch(() => import('./govt-schemes/GovtSchemeFinder').then(m => ({ default: m.GovtSchemeFinder })));
const ProductsPage = lazyWithPrefetch(() => import('./ProductsPage').then(m => ({ default: m.ProductsPage })));

// Convertors (Lazy Loaded)
const ImageToPdf = lazyWithPrefetch(() => import('./ImageToPdf').then(m => ({ default: m.ImageToPdf })));
const CompressPdf = lazyWithPrefetch(() => import('./CompressPdf').then(m => ({ default: m.CompressPdf })));
const CompressImage = lazyWithPrefetch(() => import('./CompressImage').then(m => ({ default: m.CompressImage })));
const MergePdf = lazyWithPrefetch(() => import('./MergePdf').then(m => ({ default: m.MergePdf })));
const PdfToImage = lazyWithPrefetch(() => import('./PdfToImage').then(m => ({ default: m.PdfToImage })));
const WordToPdf = lazyWithPrefetch(() => import('./WordToPdf').then(m => ({ default: m.WordToPdf })));
const ImageToText = lazyWithPrefetch(() => import('./ImageToText').then(m => ({ default: m.ImageToText })));
const SplitPdf = lazyWithPrefetch(() => import('./SplitPdf').then(m => ({ default: m.SplitPdf })));
const OrganizePdf = lazyWithPrefetch(() => import('./OrganizePdf').then(m => ({ default: m.OrganizePdf })));
const HtmlToPdf = lazyWithPrefetch(() => import('./HtmlToPdf').then(m => ({ default: m.HtmlToPdf })));
const CropPdf = lazyWithPrefetch(() => import('./CropPdf').then(m => ({ default: m.CropPdf })));
const DeletePdfPages = lazyWithPrefetch(() => import('./DeletePdfPages').then(m => ({ default: m.DeletePdfPages })));
const EditPdf = lazyWithPrefetch(() => import('./EditPdf').then(m => ({ default: m.EditPdf })));

// Calculators (Lazy Loaded — keeps 1.5MB vendor-charts & calculator chunks out of initial load)
const CurrencyCalculator = lazyWithPrefetch(() => import('./calculators/CurrencyCalculator').then(m => ({ default: m.CurrencyCalculator })));
const EmiCalculator = lazyWithPrefetch(() => import('./calculators/EmiCalculator').then(m => ({ default: m.EmiCalculator })));
const DobCalculator = lazyWithPrefetch(() => import('./calculators/DobCalculator').then(m => ({ default: m.DobCalculator })));
const FdCalculator = lazyWithPrefetch(() => import('./calculators/FdCalculator').then(m => ({ default: m.FdCalculator })));
const FindDayCalculator = lazyWithPrefetch(() => import('./calculators/FindDayCalculator').then(m => ({ default: m.FindDayCalculator })));
const LoanCalculator = lazyWithPrefetch(() => import('./calculators/LoanCalculator').then(m => ({ default: m.LoanCalculator })));
const LoanCompareCalculator = lazyWithPrefetch(() => import('./calculators/LoanCompareCalculator').then(m => ({ default: m.LoanCompareCalculator })));
const PercentageCalculator = lazyWithPrefetch(() => import('./calculators/PercentageCalculator').then(m => ({ default: m.PercentageCalculator })));
const OldRegimeTaxCalculator = lazyWithPrefetch(() => import('./calculators/OldRegimeTaxCalculator').then(m => ({ default: m.OldRegimeTaxCalculator })));
const NewRegimeTaxCalculator = lazyWithPrefetch(() => import('./calculators/NewRegimeTaxCalculator').then(m => ({ default: m.NewRegimeTaxCalculator })));
const TaxCompareCalculator = lazyWithPrefetch(() => import('./calculators/TaxCompareCalculator').then(m => ({ default: m.TaxCompareCalculator })));
const RdCalculator = lazyWithPrefetch(() => import('./calculators/RdCalculator').then(m => ({ default: m.RdCalculator })));
const SipCalculator = lazyWithPrefetch(() => import('./calculators/SipCalculator').then(m => ({ default: m.SipCalculator })));
const PfCalculator = lazyWithPrefetch(() => import('./calculators/PfCalculator').then(m => ({ default: m.PfCalculator })));
const PreciousMetalsCalculator = lazyWithPrefetch(() => import('./calculators/PreciousMetalsCalculator').then(m => ({ default: m.PreciousMetalsCalculator })));
const TdsCalculator = lazyWithPrefetch(() => import('./calculators/TdsCalculator').then(m => ({ default: m.TdsCalculator })));
const ValueOfPercentageCalculator = lazyWithPrefetch(() => import('./calculators/ValueOfPercentageCalculator').then(m => ({ default: m.ValueOfPercentageCalculator })));
const ProfitLossCalculator = lazyWithPrefetch(() => import('./calculators/ProfitLossCalculator').then(m => ({ default: m.ProfitLossCalculator })));
const RoiCalculator = lazyWithPrefetch(() => import('./calculators/RoiCalculator').then(m => ({ default: m.RoiCalculator })));
const BreakEvenCalculator = lazyWithPrefetch(() => import('./calculators/BreakEvenCalculator').then(m => ({ default: m.BreakEvenCalculator })));
const BusinessValuationCalculator = lazyWithPrefetch(() => import('./calculators/BusinessValuationCalculator').then(m => ({ default: m.BusinessValuationCalculator })));
const IncomeTaxEstimator = lazyWithPrefetch(() => import('./calculators/IncomeTaxEstimator').then(m => ({ default: m.IncomeTaxEstimator })));
const GstVatCalculator = lazyWithPrefetch(() => import('./calculators/GstVatCalculator').then(m => ({ default: m.GstVatCalculator })));
const DtiCalculator = lazyWithPrefetch(() => import('./calculators/DtiCalculator').then(m => ({ default: m.DtiCalculator })));
const LtvCalculator = lazyWithPrefetch(() => import('./calculators/LtvCalculator').then(m => ({ default: m.LtvCalculator })));
const StandardCalculator = lazyWithPrefetch(() => import('./calculators/StandardCalculator').then(m => ({ default: m.StandardCalculator })));

// Global Settings, Profile & Static Portal Pages (Lazy Loaded)
const GlobalSettings = lazyWithPrefetch(() => import('./settings/GlobalSettings').then(m => ({ default: m.GlobalSettings })));
const ContactPage = lazyWithPrefetch(() => import('./pages/ContactPage').then(m => ({ default: m.ContactPage })));
const PrivacyCenterPage = lazyWithPrefetch(() => import('./pages/PrivacyCenterPage').then(m => ({ default: m.PrivacyCenterPage })));
const CareerPage = lazyWithPrefetch(() => import('./pages/CareerPage').then(m => ({ default: m.CareerPage })));
const RecentHistoryPage = lazyWithPrefetch(() => import('./pages/RecentHistoryPage').then(m => ({ default: m.RecentHistoryPage })));
import { recordRecentFile } from '@/services/recentFilesStore';
import { isChunkLoadError, recoverFromStaleChunk } from '@/utils/chunkRecovery';

// Developer Toolkit (Lazy Loaded)
const JsonFormatter = lazyWithPrefetch(() => import('./dev-toolkit/JsonFormatter').then(m => ({ default: m.JsonFormatter })));
const JsonMinifier = lazyWithPrefetch(() => import('./dev-toolkit/JsonMinifier').then(m => ({ default: m.JsonMinifier })));
const JsonValidator = lazyWithPrefetch(() => import('./dev-toolkit/JsonValidator').then(m => ({ default: m.JsonValidator })));
const JsonComparator = lazyWithPrefetch(() => import('./dev-toolkit/JsonComparator').then(m => ({ default: m.JsonComparator })));
const JsonToCsv = lazyWithPrefetch(() => import('./dev-toolkit/JsonToCsv').then(m => ({ default: m.JsonToCsv })));
const JsonToXml = lazyWithPrefetch(() => import('./dev-toolkit/JsonToXml').then(m => ({ default: m.JsonToXml })));
const JsonPathFinder = lazyWithPrefetch(() => import('./dev-toolkit/JsonPathFinder').then(m => ({ default: m.JsonPathFinder })));
const JsonFlattener = lazyWithPrefetch(() => import('./dev-toolkit/JsonFlattener').then(m => ({ default: m.JsonFlattener })));
const TextDiffChecker = lazyWithPrefetch(() => import('./dev-toolkit/TextDiffChecker').then(m => ({ default: m.TextDiffChecker })));
const CodeDiffChecker = lazyWithPrefetch(() => import('./dev-toolkit/CodeDiffChecker').then(m => ({ default: m.CodeDiffChecker })));
const FileContentComparator = lazyWithPrefetch(() => import('./dev-toolkit/FileContentComparator').then(m => ({ default: m.FileContentComparator })));
const DuplicateLineFinder = lazyWithPrefetch(() => import('./dev-toolkit/DuplicateLineFinder').then(m => ({ default: m.DuplicateLineFinder })));
const WordFrequencyCounter = lazyWithPrefetch(() => import('./dev-toolkit/WordFrequencyCounter').then(m => ({ default: m.WordFrequencyCounter })));
const Base64Tool = lazyWithPrefetch(() => import('./dev-toolkit/Base64Tool').then(m => ({ default: m.Base64Tool })));
const JwtDecoder = lazyWithPrefetch(() => import('./dev-toolkit/JwtDecoder').then(m => ({ default: m.JwtDecoder })));
const UrlEncoderDecoder = lazyWithPrefetch(() => import('./dev-toolkit/UrlEncoderDecoder').then(m => ({ default: m.UrlEncoderDecoder })));
const ImageToBase64Tool = lazyWithPrefetch(() => import('./dev-toolkit/ImageToBase64Tool').then(m => ({ default: m.ImageToBase64Tool })));
const SqlFormatter = lazyWithPrefetch(() => import('./dev-toolkit/SqlFormatter').then(m => ({ default: m.SqlFormatter })));
const CsvToJson = lazyWithPrefetch(() => import('./dev-toolkit/CsvToJson').then(m => ({ default: m.CsvToJson })));
const StringCaseConverter = lazyWithPrefetch(() => import('./dev-toolkit/StringCaseConverter').then(m => ({ default: m.StringCaseConverter })));
const UnixTimestampConverter = lazyWithPrefetch(() => import('./dev-toolkit/UnixTimestampConverter').then(m => ({ default: m.UnixTimestampConverter })));
const HashGenerator = lazyWithPrefetch(() => import('./dev-toolkit/HashGenerator').then(m => ({ default: m.HashGenerator })));
const PasswordStrengthChecker = lazyWithPrefetch(() => import('./dev-toolkit/PasswordStrengthChecker').then(m => ({ default: m.PasswordStrengthChecker })));
const UuidGenerator = lazyWithPrefetch(() => import('./dev-toolkit/UuidGenerator').then(m => ({ default: m.UuidGenerator })));
const RandomTokenGenerator = lazyWithPrefetch(() => import('./dev-toolkit/RandomTokenGenerator').then(m => ({ default: m.RandomTokenGenerator })));
const SslCertChecker = lazyWithPrefetch(() => import('./dev-toolkit/SslCertChecker').then(m => ({ default: m.SslCertChecker })));
const ColorConverter = lazyWithPrefetch(() => import('./dev-toolkit/ColorConverter').then(m => ({ default: m.ColorConverter })));
const RegexTester = lazyWithPrefetch(() => import('./dev-toolkit/RegexTester').then(m => ({ default: m.RegexTester })));
const CronExpressionBuilder = lazyWithPrefetch(() => import('./dev-toolkit/CronExpressionBuilder').then(m => ({ default: m.CronExpressionBuilder })));
const CodeSyntaxChecker = lazyWithPrefetch(() => import('./dev-toolkit/CodeSyntaxChecker').then(m => ({ default: m.CodeSyntaxChecker })));

// Raw Data (Lazy Loaded)
const RawDataDashboard = lazyWithPrefetch(() => import('./raw-data/RawDataDashboard').then(m => ({ default: m.RawDataDashboard })));
const RawDataIndianStates = lazyWithPrefetch(() => import('./raw-data/RawDataIndianStates').then(m => ({ default: m.RawDataIndianStates })));
const RawDataIndianCities = lazyWithPrefetch(() => import('./raw-data/RawDataIndianCities').then(m => ({ default: m.RawDataIndianCities })));
const RawDataIndianColleges = lazyWithPrefetch(() => import('./raw-data/RawDataIndianColleges').then(m => ({ default: m.RawDataIndianColleges })));
const RawDataPinCodes = lazyWithPrefetch(() => import('./raw-data/RawDataPinCodes').then(m => ({ default: m.RawDataPinCodes })));
const RawDataDistricts = lazyWithPrefetch(() => import('./raw-data/RawDataDistricts').then(m => ({ default: m.RawDataDistricts })));
const RawDataParliament = lazyWithPrefetch(() => import('./raw-data/RawDataParliament').then(m => ({ default: m.RawDataParliament })));
const RawDataHolidays = lazyWithPrefetch(() => import('./raw-data/RawDataHolidays').then(m => ({ default: m.RawDataHolidays })));
const RawDataBanks = lazyWithPrefetch(() => import('./raw-data/RawDataBanks').then(m => ({ default: m.RawDataBanks })));
const RawDataGSTCodes = lazyWithPrefetch(() => import('./raw-data/RawDataGSTCodes').then(m => ({ default: m.RawDataGSTCodes })));
const RawDataTaxSlabs = lazyWithPrefetch(() => import('./raw-data/RawDataTaxSlabs').then(m => ({ default: m.RawDataTaxSlabs })));
const RawDataStockMarket = lazyWithPrefetch(() => import('./raw-data/RawDataStockMarket').then(m => ({ default: m.RawDataStockMarket })));
const RawDataIndianCars = lazyWithPrefetch(() => import('./raw-data/RawDataIndianCars').then(m => ({ default: m.RawDataIndianCars })));
const RawDataTdsRates = lazyWithPrefetch(() => import('./raw-data/RawDataTdsRates').then(m => ({ default: m.RawDataTdsRates })));
const RawDataProfTax = lazyWithPrefetch(() => import('./raw-data/RawDataProfTax').then(m => ({ default: m.RawDataProfTax })));
const RawDataMinWages = lazyWithPrefetch(() => import('./raw-data/RawDataMinWages').then(m => ({ default: m.RawDataMinWages })));
const RawDataDepreciation = lazyWithPrefetch(() => import('./raw-data/RawDataDepreciation').then(m => ({ default: m.RawDataDepreciation })));
const RawDataRbiRates = lazyWithPrefetch(() => import('./raw-data/RawDataRbiRates').then(m => ({ default: m.RawDataRbiRates })));
const RawDataGstRates = lazyWithPrefetch(() => import('./raw-data/RawDataGstRates').then(m => ({ default: m.RawDataGstRates })));
const RawDataSection80 = lazyWithPrefetch(() => import('./raw-data/RawDataSection80').then(m => ({ default: m.RawDataSection80 })));
const RawDataCii = lazyWithPrefetch(() => import('./raw-data/RawDataCii').then(m => ({ default: m.RawDataCii })));
const RawDataItrForms = lazyWithPrefetch(() => import('./raw-data/RawDataItrForms').then(m => ({ default: m.RawDataItrForms })));
const RawDataComplianceDates = lazyWithPrefetch(() => import('./raw-data/RawDataComplianceDates').then(m => ({ default: m.RawDataComplianceDates })));
const RawDataInterestPenalty = lazyWithPrefetch(() => import('./raw-data/RawDataInterestPenalty').then(m => ({ default: m.RawDataInterestPenalty })));
const RawDataAuditLimits = lazyWithPrefetch(() => import('./raw-data/RawDataAuditLimits').then(m => ({ default: m.RawDataAuditLimits })));
const RawDataEpfRates = lazyWithPrefetch(() => import('./raw-data/RawDataEpfRates').then(m => ({ default: m.RawDataEpfRates })));
const RawDataLeaveRules = lazyWithPrefetch(() => import('./raw-data/RawDataLeaveRules').then(m => ({ default: m.RawDataLeaveRules })));
const RawDataGratuityRules = lazyWithPrefetch(() => import('./raw-data/RawDataGratuityRules').then(m => ({ default: m.RawDataGratuityRules })));
const RawDataBankFdRates = lazyWithPrefetch(() => import('./raw-data/RawDataBankFdRates').then(m => ({ default: m.RawDataBankFdRates })));
const RawDataStatutoryDueDates = lazyWithPrefetch(() => import('./raw-data/RawDataStatutoryDueDates').then(m => ({ default: m.RawDataStatutoryDueDates })));

interface ToolsPortalProps {
  onHome?: () => void;
  onInvoice?: () => void;
  onBankStatement?: () => void;
  onPayInPayOut?: () => void;
  onSubscribe?: () => void;
  onInvitation?: () => void;
  onEventPage?: () => void;
  onLogoCreator?: () => void;
  onAtsAnalyser?: () => void;
  onEbookCreator?: () => void;
  /** From global search: tool to auto-select when portal mounts/updates */
  pendingToolSelect?: { toolId: string; sectionId: string } | null;
  /** Callback to clear pending tool after it has been consumed */
  onPendingToolConsumed?: () => void;
  /** Default domain to auto-select on mount (from Default Start Page setting) */
  defaultDomain?: string | null;
  /** Callback to clear default domain after it has been consumed */
  onDefaultDomainConsumed?: () => void;
}

export const TOOL_COMPONENTS: Record<string, React.ComponentType<any>> = {
  // Extended client-side suite (505+ tools across all categories; overridden below if ID matches existing core tool)
  ...EXTRA_TOOL_COMPONENTS,
  // Get Img/Video
  'image-downloader': ImageSearchDownloader,
  'video-downloader': VideoSearchDownloader,
  // Convertors
  'image-to-pdf': ImageToPdf,
  'compress-pdf': CompressPdf,
  'compress-image': CompressImage,
  'merge-pdf': MergePdf,
  'pdf-to-image': PdfToImage,
  'word-to-pdf': WordToPdf,
  'image-to-text': ImageToText,
  'split-pdf': SplitPdf,
  'organize-pdf': OrganizePdf,
  'html-to-pdf': HtmlToPdf,
  'crop-pdf': CropPdf,
  'delete-pdf-pages': DeletePdfPages,
  'edit-pdf': EditPdf,
  // Business & Tax
  'profit-loss-calculator': ProfitLossCalculator,
  'roi-calculator': RoiCalculator,
  'break-even-calculator': BreakEvenCalculator,
  'income-tax-estimator': IncomeTaxEstimator,
  'old-regime-tax': OldRegimeTaxCalculator,
  'new-regime-tax': NewRegimeTaxCalculator,
  'tax-compare': TaxCompareCalculator,
  'gst-vat-calculator': GstVatCalculator,
  'tds-calculator': TdsCalculator,
  'business-valuation': BusinessValuationCalculator,
  // Loans & EMI
  'loan-calculator': LoanCalculator,
  'emi-calculator': EmiCalculator,
  'loan-compare': LoanCompareCalculator,
  'dti-calculator': DtiCalculator,
  'ltv-calculator': LtvCalculator,
  'standard-calculator': StandardCalculator,
  // Investments
  'pf-calculator': PfCalculator,
  'fd-calculator': FdCalculator,
  'rd-calculator': RdCalculator,
  'sip-calculator': SipCalculator,
  'precious-metals-calculator': PreciousMetalsCalculator,
  // Utilities
  'currency-calculator': CurrencyCalculator,
  'percentage-calculator': PercentageCalculator,
  'value-of-percentage': ValueOfPercentageCalculator,
  'dob-calculator': DobCalculator,
  'find-day-calculator': FindDayCalculator,
  'global-settings': GlobalSettings,
  'subscription-optimizer': SubscriptionOptimizerPage,
  'decision-matrix': DecisionMatrixPage,
  'time-boxer': TimeBoxerPage,
  'fire-calculator': FireCalculatorPage,
  'fitness-nutrition-planner': FitnessPlannerPage,
  'body-fat-calculator': BodyFatCalculatorPage,
  'startup-name-checker': StartupNameCheckerPage,
  'festival-gift-planner': GiftBudgetPlannerPage,
  'rent-vs-buy-calculator': RentVsBuyCalculatorPage,
  'marriage-budget-planner': MarriageBudgetPlannerPage,
  'unit-converter': UnitConverterPage,
  'products': ProductsPage,
  'govt-scheme-finder': GovtSchemeFinder,
  'invitation-creator': InvitationCreatorPage,
  'event-page-creator': EventPageCreatorPage,
  'logo-creator': LogoCreatorPage,
  'life-decision-simulator': LifeDecisionSimulatorPage,
  // Convertors & PDF Aliases
  'image-compress': CompressImage,
  'images-to-pdf': ImageToPdf,
  'pdf-to-images': PdfToImage,
  'pdf-editor': EditPdf,
  'pdf-delete-pages': DeletePdfPages,
  'pdf-organizer': OrganizePdf,
  // Developer Toolkit
  'diff-checker': CodeDiffChecker,
  'text-diff': TextDiffChecker,
  'base64': Base64Tool,
  'url-encoder': UrlEncoderDecoder,
  'timestamp-converter': UnixTimestampConverter,
  'cron-helper': CronExpressionBuilder,
  'json-path': JsonPathFinder,
  'json-flatten': JsonFlattener,
  'dev-json-formatter': JsonFormatter,
  'dev-json-minifier': JsonMinifier,
  'dev-json-validator': JsonValidator,
  'dev-json-comparator': JsonComparator,
  'dev-json-to-csv': JsonToCsv,
  'dev-json-to-xml': JsonToXml,
  'dev-json-path': JsonPathFinder,
  'dev-json-flattener': JsonFlattener,
  'dev-text-diff': TextDiffChecker,
  'dev-code-diff': CodeDiffChecker,
  'dev-file-compare': FileContentComparator,
  'dev-duplicate-finder': DuplicateLineFinder,
  'dev-word-frequency': WordFrequencyCounter,
  'dev-base64': Base64Tool,
  'dev-jwt-decoder': JwtDecoder,
  'dev-url-encoder': UrlEncoderDecoder,
  'dev-image-base64': ImageToBase64Tool,
  'dev-sql-formatter': SqlFormatter,
  'dev-csv-to-json': CsvToJson,
  'dev-string-case': StringCaseConverter,
  'dev-unix-timestamp': UnixTimestampConverter,
  'dev-hash-generator': HashGenerator,
  'dev-password-checker': PasswordStrengthChecker,
  'dev-uuid-generator': UuidGenerator,
  'dev-token-generator': RandomTokenGenerator,
  'dev-ssl-checker': SslCertChecker,
  'dev-color-converter': ColorConverter,
  'dev-regex-tester': RegexTester,
  'dev-cron-builder': CronExpressionBuilder,
  'dev-code-checker': CodeSyntaxChecker,
  // Raw Data
  'indian-states-cities': RawDataIndianStates,
  'indian-cities': RawDataIndianCities,
  'indian-colleges': RawDataIndianColleges,
  'indian-pin-codes': RawDataPinCodes,
  'indian-districts': RawDataDistricts,
  'indian-parliament': RawDataParliament,
  'indian-holidays': RawDataHolidays,
  'indian-banks': RawDataBanks,
  'gst-state-codes': RawDataGSTCodes,
  'india-tax-slabs': RawDataTaxSlabs,
  'indian-stock-market': RawDataStockMarket,
  'indian-cars': RawDataIndianCars,
  'tds-rate-chart': RawDataTdsRates,
  'professional-tax': RawDataProfTax,
  'minimum-wages': RawDataMinWages,
  'depreciation-rates': RawDataDepreciation,
  'rbi-rates-history': RawDataRbiRates,
  'gst-rate-finder': RawDataGstRates,
  'section-80-deductions': RawDataSection80,
  'cost-inflation-index': RawDataCii,
  'itr-forms-guide': RawDataItrForms,
  'compliance-due-dates': RawDataComplianceDates,
  'interest-penalty-rates': RawDataInterestPenalty,
  'audit-threshold-limits': RawDataAuditLimits,
  'epf-interest-rates': RawDataEpfRates,
  'hr-leave-rules': RawDataLeaveRules,
  'gratuity-rules': RawDataGratuityRules,
  'bank-fd-rates': RawDataBankFdRates,
  'statutory-due-dates': RawDataStatutoryDueDates,
};

// Register chunk prefetchers for instant 0ms hover/search navigation across all 628 tools & sections
Object.entries(TOOL_COMPONENTS).forEach(([id, comp]) => {
  registerToolPrefetch(id, (comp as PrefetchableComponent).prefetch);
});
if (CommandPalette.prefetch) registerCommandPalettePrefetch(CommandPalette.prefetch);
registerSectionPrefetch('home', ToolsHome.prefetch);
registerSectionPrefetch('recent', RecentHistoryPage.prefetch);
registerSectionPrefetch('contact', ContactPage.prefetch);
registerSectionPrefetch('privacy', PrivacyCenterPage.prefetch);
registerSectionPrefetch('settings', GlobalSettings.prefetch);
registerSectionPrefetch('career-tools', CareerPage.prefetch);
registerToolPrefetch('zezha-talent-career', CareerPage.prefetch);
registerSectionPrefetch('raw-data', RawDataDashboard.prefetch);
registerSectionPrefetch('products', ProductsPage.prefetch);
registerSectionPrefetch('govt-scheme-finder', GovtSchemeFinder.prefetch);
registerSectionPrefetch('invitation-creator', InvitationCreatorPage.prefetch);
registerSectionPrefetch('event-page-creator', EventPageCreatorPage.prefetch);
registerSectionPrefetch('logo-creator', LogoCreatorPage.prefetch);
registerSectionPrefetch('life-decision-simulator', LifeDecisionSimulatorPage.prefetch);
[
  'convertors', 'business-tax', 'loans-emi', 'investments', 'utilities', 'dev-toolkit',
  'image-tools', 'media-tools', 'data-tools', 'text-tools', 'design-tools', 'file-tools',
  'business-tools', 'social-tools', 'security-tools', 'get-img-video',
].forEach((sec) => registerSectionPrefetch(sec, LazySectionView.prefetch));

// Error Boundary to catch runtime crashes in tool components (with auto-recovery on stale chunk mismatch)
class ToolErrorBoundary extends React.Component<{ children: React.ReactNode; targetPath?: string }, { error: Error | null }> {
  constructor(props: { children: React.ReactNode; targetPath?: string }) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) {
    if (isChunkLoadError(error)) {
      void recoverFromStaleChunk(this.props.targetPath);
    }
  }
  render() {
    if (this.state.error) {
      const chunkErr = isChunkLoadError(this.state.error);
      return (
        <div style={{ padding: 32, textAlign: 'center' }}>
          <h3 style={{ color: '#dc2626', fontWeight: 700, fontSize: 16, marginBottom: 8 }}>
            {chunkErr ? 'App updated — refreshing tool' : 'Tool failed to load'}
          </h3>
          <pre style={{ background: '#fef2f2', color: '#991b1b', padding: 12, borderRadius: 8, fontSize: 12, textAlign: 'left', overflow: 'auto', maxHeight: 200 }}>
            {this.state.error.message}{'\n'}{this.state.error.stack}
          </pre>
          <button
            onClick={() => {
              if (chunkErr) {
                void recoverFromStaleChunk(this.props.targetPath).then((reloaded) => {
                  if (!reloaded) window.location.reload();
                });
              } else {
                this.setState({ error: null });
              }
            }}
            style={{ marginTop: 12, padding: '6px 16px', background: '#6366f1', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
          >
            {chunkErr ? 'Reload Page' : 'Retry'}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Build a lookup: toolId → { sectionId, sectionLabel }
const TOOL_TO_SECTION: Record<string, { sectionId: string; sectionLabel: string }> = {};
MENU_SECTIONS.forEach(section => {
  section.items.forEach(item => {
    TOOL_TO_SECTION[item.id] = { sectionId: section.id, sectionLabel: section.label };
  });
});

// Helper to parse route from current window.location (pathname + fallback search params)
function parseCurrentRoute(): { sectionId: string; toolId: string | null } {
  const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '');
  const segments = pathname ? pathname.split('/') : [];

  const standaloneSections = ['home', 'recent', 'learn-ai', 'govt-scheme-finder', 'invitation-creator', 'event-page-creator', 'logo-creator', 'create-invoice', 'products', 'life-decision-simulator', 'contact', 'privacy', 'settings'];

  // 1. Two segments: e.g. /investments/precious-metals-calculator or /tools/precious-metals-calculator
  if (segments.length >= 2) {
    const [first, second] = segments;
    if (first === 'tools') {
      const toolId = second;
      const sectionInfo = TOOL_TO_SECTION[toolId];
      return { sectionId: sectionInfo?.sectionId || 'home', toolId };
    }
    return { sectionId: first, toolId: second };
  }

  // 2. Single segment: e.g. /precious-metals-calculator or /investments or /govt-scheme-finder
  if (segments.length === 1) {
    const slug = segments[0];

    // If slug matches a known tool in TOOL_TO_SECTION
    if (TOOL_TO_SECTION[slug]) {
      return { sectionId: TOOL_TO_SECTION[slug].sectionId, toolId: slug };
    }

    // If slug matches a known section in MENU_SECTIONS
    const matchingSection = MENU_SECTIONS.find(s => s.id === slug);
    if (matchingSection) {
      return { sectionId: slug, toolId: null };
    }

    if (standaloneSections.includes(slug)) {
      return { sectionId: slug, toolId: null };
    }

    if (TOOL_COMPONENTS[slug]) {
      const sectionInfo = (TOOL_TO_SECTION as Record<string, { sectionId: string; sectionLabel: string }>)[slug];
      return { sectionId: sectionInfo?.sectionId || 'utilities', toolId: slug };
    }
  }

  // 3. Fallback to query params if someone navigated with old ?tool=...&section=...
  const params = new URLSearchParams(window.location.search);
  const qTool = params.get('tool');
  const qSection = params.get('section');
  if (qTool) {
    const sectionInfo = TOOL_TO_SECTION[qTool];
    return { sectionId: sectionInfo?.sectionId || qSection || 'home', toolId: qTool };
  }
  if (qSection && qSection !== 'home') {
    return { sectionId: qSection, toolId: null };
  }

  return { sectionId: 'home', toolId: null };
}

// Compute the clean target URL pathname
function getTargetUrl(sectionId: string, toolId: string | null): string {
  const standaloneSections = ['home', 'recent', 'learn-ai', 'govt-scheme-finder', 'invitation-creator', 'event-page-creator', 'logo-creator', 'create-invoice', 'products', 'life-decision-simulator', 'contact', 'privacy', 'settings'];
  if (toolId) {
    if (standaloneSections.includes(toolId)) {
      return `/${toolId}`;
    }
    const sec = (sectionId && sectionId !== 'home' ? sectionId : null) || TOOL_TO_SECTION[toolId]?.sectionId || 'tools';
    return `/${sec}/${toolId}`;
  }
  if (sectionId && sectionId !== 'home') {
    return `/${sectionId}`;
  }
  return '/';
}

export const ToolsPortal: React.FC<ToolsPortalProps> = ({ onHome, onInvoice, onBankStatement, onPayInPayOut, onSubscribe, onInvitation, onEventPage, onLogoCreator, onAtsAnalyser, onEbookCreator, pendingToolSelect, onPendingToolConsumed, defaultDomain: defaultDomainProp, onDefaultDomainConsumed }) => {
  const initialRoute = parseCurrentRoute();
  const [activeTool, setActiveTool] = useState<string | null>(initialRoute.toolId);
  const [activeSection, setActiveSection] = useState<string>(initialRoute.sectionId);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdEverOpened, setCmdEverOpened] = useState(false);
  const { ready: metaReady, getMeta } = useLazyToolMetadata();
  const { hiddenIds } = useCustomTools();
  const { isFavourite, toggleFavourite } = useFavouriteTools();
  useAppPreferences();
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' ? window.innerWidth < 768 : false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ── Sync active state with browser clean URL ──
  useEffect(() => {
    const targetUrl = getTargetUrl(activeSection, activeTool);
    if (window.location.pathname !== targetUrl || window.location.search) {
      window.history.pushState({ sectionId: activeSection, toolId: activeTool }, '', targetUrl);
    }
  }, [activeTool, activeSection]);

  // ── Support browser Back/Forward navigation ──
  useEffect(() => {
    const handlePopState = () => {
      const route = parseCurrentRoute();
      setActiveTool(route.toolId);
      setActiveSection(route.sectionId);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (cmdOpen && !cmdEverOpened) setCmdEverOpened(true);
  }, [cmdOpen, cmdEverOpened]);

  // ── Dynamic SEO Title, Meta Description, Keywords, Canonical & Schema.org JSON-LD ──
  useEffect(() => {
    const targetUrl = getTargetUrl(activeSection, activeTool);
    const activeToolMeta = activeTool ? getMeta(activeTool) : undefined;
    const canonicalPath = activeToolMeta?.url || targetUrl;
    const fullCanonicalUrl = `https://zezhatools.com${canonicalPath === '/' ? '' : canonicalPath}`;

    const setMetaTag = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    if (activeTool) {
      const toolMeta = getMeta(activeTool);
      const fallbackLabel = MENU_SECTIONS.flatMap(s => s.items).find(i => i.id === activeTool)?.label || activeTool;
      const title = toolMeta ? `${toolMeta.title} — Zezha Tools` : `${fallbackLabel} — Zezha Tools`;
      document.title = title;

      const desc = toolMeta
        ? toolMeta.description
        : `Use the free online ${activeTool} on Zezha Tools. 100% browser-based, secure, and client-side processing with zero server uploads.`;
      setMetaTag('name', 'description', desc);

      const keywords = toolMeta
        ? toolMeta.keywords.join(', ')
        : `${activeTool}, free online calculator, web tools, zezha tools`;
      setMetaTag('name', 'keywords', keywords);

      // Open Graph Tags
      setMetaTag('property', 'og:title', title);
      setMetaTag('property', 'og:description', desc);
      setMetaTag('property', 'og:url', fullCanonicalUrl);
      setMetaTag('property', 'og:type', 'website');
      setMetaTag('property', 'og:site_name', 'Zezha Tools');
      setMetaTag('property', 'og:image', 'https://my--files.s3.us-east-1.amazonaws.com/Logo/ZEZHA-only-LOGO-PNG.png');

      // Twitter Cards
      setMetaTag('name', 'twitter:card', 'summary_large_image');
      setMetaTag('name', 'twitter:title', title);
      setMetaTag('name', 'twitter:description', desc);
      setMetaTag('name', 'twitter:image', 'https://my--files.s3.us-east-1.amazonaws.com/Logo/ZEZHA-only-LOGO-PNG.png');

      // Schema.org WebApplication JSON-LD
      let scriptTag = document.getElementById('tool-structured-data') as HTMLScriptElement | null;
      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.id = 'tool-structured-data';
        scriptTag.type = 'application/ld+json';
        document.head.appendChild(scriptTag);
      }
      const schemaData = {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        "name": toolMeta?.shortTitle || toolMeta?.title || activeTool,
        "alternateName": toolMeta?.title,
        "url": fullCanonicalUrl,
        "description": desc,
        "applicationCategory": toolMeta?.category || "UtilityApplication",
        "operatingSystem": "All",
        "browserRequirements": "Requires JavaScript. Requires HTML5.",
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "INR"
        },
        "provider": {
          "@type": "Organization",
          "@id": "https://zezha.in/#organization",
          "name": "ZEZHA Technology Private Limited",
          "alternateName": ["ZEZHA", "ZEZHA Tools"],
          "url": "https://zezha.in",
          "logo": "https://my--files.s3.us-east-1.amazonaws.com/Logo/ZEZHA-only-LOGO-PNG.png",
          "sameAs": [
            "https://zezhatools.com",
            "https://zezha.in",
            "https://zezhatalent.in",
            "https://www.linkedin.com/company/zezha-technology",
            "https://www.instagram.com/zezhatools",
            "https://twitter.com/zezha_tech",
            "https://github.com/zezha"
          ]
        },
        "publisher": {
          "@type": "Organization",
          "name": "ZEZHA Technology Private Limited",
          "url": "https://zezha.in"
        },
        "keywords": keywords,
        "featureList": toolMeta?.features || []
      };
      scriptTag.textContent = JSON.stringify(schemaData);

    } else if (activeSection && activeSection !== 'home') {
      const staticPageMeta: Record<string, { title: string; desc: string; keywords: string }> = {
        contact: {
          title: 'Contact RajeshKanna S & ZEZHA Technology — Zezha Tools',
          desc: 'Get in touch with RajeshKanna S and ZEZHA Technology for bug reports, tool requests, engineering collaboration, or Zezha Tools feedback.',
          keywords: 'rajeshkanna s, zezha technology, contact zezha tools, portfolio, github, linkedin',
        },
        recent: {
          title: 'Recent Activity & Local File History — Zezha Tools',
          desc: 'Access recently used tools and recent file history stored strictly in localStorage and IndexedDB inside your browser.',
          keywords: 'recent files, local history, indexeddb, zezha tools history, client-side tools',
        },
        privacy: {
          title: 'Privacy Center — Zezha Tools',
          desc: 'How Zezha Tools processes files locally inside your browser with WebAssembly, Canvas, Web Workers, IndexedDB, and zero server uploads.',
          keywords: 'zezha tools privacy, client-side processing, local browser storage, indexeddb, zero upload',
        },
        settings: {
          title: 'Settings — Zezha Tools',
          desc: 'Customize Light/Dark/System theme, recent files, IndexedDB copies, sidebar layout, locale formats, backups, and tool availability in Zezha Tools.',
          keywords: 'zezha tools settings, dark mode, recent files, indexeddb storage, backup',
        },
        'career-tools': {
          title: 'Career & Talent Tools — Zezha Tools',
          desc: 'Explore developer career opportunities on Zezha Talent and build clean technical CVs or signatures directly inside your browser.',
          keywords: 'zezha talent, tech careers, latex cv builder, developer resume tools, zezha tools',
        },
      };
      const sectionMeta = MENU_SECTIONS.find(s => s.id === activeSection);
      const customMeta = staticPageMeta[activeSection];
      const title = customMeta?.title || (sectionMeta ? `${sectionMeta.label} Tools & Calculators — Zezha Tools` : `${activeSection} — Zezha Tools`);
      document.title = title;

      const desc = customMeta?.desc || `Explore free online ${sectionMeta?.label || activeSection} utilities, calculators, and tools on Zezha Tools. 100% private, browser-based tools with zero data uploaded.`;
      setMetaTag('name', 'description', desc);

      const keywords = customMeta?.keywords || `${sectionMeta?.label || activeSection}, online calculators, web utilities, free tools, zezha tools`;
      setMetaTag('name', 'keywords', keywords);

      setMetaTag('property', 'og:title', title);
      setMetaTag('property', 'og:description', desc);
      setMetaTag('property', 'og:url', fullCanonicalUrl);
      setMetaTag('property', 'og:type', 'website');
      setMetaTag('property', 'og:site_name', 'Zezha Tools');
      setMetaTag('property', 'og:image', 'https://my--files.s3.us-east-1.amazonaws.com/Logo/ZEZHA-only-LOGO-PNG.png');

      setMetaTag('name', 'twitter:title', title);
      setMetaTag('name', 'twitter:description', desc);
      setMetaTag('name', 'twitter:image', 'https://my--files.s3.us-east-1.amazonaws.com/Logo/ZEZHA-only-LOGO-PNG.png');

      // Cleanup tool-specific schema on category page
      const scriptTag = document.getElementById('tool-structured-data');
      if (scriptTag) scriptTag.remove();

    } else {
      document.title = "Zezha Tools — Free Web Utilities, Calculators & PDF Tools";
      const desc = "620+ free browser-based web utilities, image & PDF tools, LaTeX editor, audio/video studios, gold & silver rates (IBJA), loan EMI calculators, GST estimators, and developer tools. 100% private and client-side.";
      setMetaTag('name', 'description', desc);
      setMetaTag('name', 'keywords', "gold rate today, emi calculator, gst calculator, image to pdf, pdf compressor, merge pdf, latex editor, income tax calculator, unit converter, age calculator, developer tools, json formatter, jwt decoder, zezha tools");

      setMetaTag('property', 'og:title', "Zezha Tools — Free Web Utilities, Calculators & PDF Tools");
      setMetaTag('property', 'og:description', desc);
      setMetaTag('property', 'og:url', fullCanonicalUrl);
      setMetaTag('property', 'og:image', 'https://my--files.s3.us-east-1.amazonaws.com/Logo/ZEZHA-only-LOGO-PNG.png');
      setMetaTag('name', 'twitter:title', "Zezha Tools — Free Web Utilities, Calculators & PDF Tools");
      setMetaTag('name', 'twitter:description', desc);
      setMetaTag('name', 'twitter:image', 'https://my--files.s3.us-east-1.amazonaws.com/Logo/ZEZHA-only-LOGO-PNG.png');

      const scriptTag = document.getElementById('tool-structured-data');
      if (scriptTag) scriptTag.remove();
    }

    // Canonical link update
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', fullCanonicalUrl);
  }, [activeTool, activeSection, metaReady, getMeta]);

  // Scroll content area to top when switching tools or sections
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [activeTool, activeSection]);

  // Globally capture any files opened/dropped across any tool into local Recent Files history
  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;

    const recordFilesList = (files: FileList | null | undefined) => {
      if (!files || files.length === 0) return;
      if (activeSection === 'settings' || activeTool === 'global-settings') return;
      const resolvedId = activeTool || (activeSection !== 'home' ? activeSection : undefined);
      const resolvedLabel = resolvedId
        ? (MENU_SECTIONS.flatMap((s) => s.items).find((i) => i.id === resolvedId)?.label ||
           MENU_SECTIONS.find((s) => s.id === resolvedId)?.label ||
           resolvedId)
        : undefined;
      Array.from(files)
        .slice(0, 3)
        .forEach((f) => {
          void recordRecentFile(f, {
            toolId: resolvedId,
            toolLabel: resolvedLabel,
            sectionId: activeSection !== 'home' ? activeSection : undefined,
          });
        });
    };

    const onFileChange = (e: Event) => {
      const target = e.target;
      if (target instanceof HTMLInputElement && target.type === 'file') {
        recordFilesList(target.files);
      }
    };

    const onFileDrop = (e: DragEvent) => {
      recordFilesList(e.dataTransfer?.files);
    };

    container.addEventListener('change', onFileChange, true);
    container.addEventListener('drop', onFileDrop, true);
    return () => {
      container.removeEventListener('change', onFileChange, true);
      container.removeEventListener('drop', onFileDrop, true);
    };
  }, [activeTool, activeSection]);

  // ── Auto-select tool from global search ──
  useEffect(() => {
    if (pendingToolSelect) {
      setActiveSection(pendingToolSelect.sectionId);
      setActiveTool(pendingToolSelect.toolId);
      onPendingToolConsumed?.();
    }
  }, [pendingToolSelect, onPendingToolConsumed]);

  const handleSelectTool = (toolId: string, preferredSectionId?: string) => {
    const standaloneSections = ['home', 'recent', 'products', 'govt-scheme-finder', 'invitation-creator', 'event-page-creator', 'logo-creator', 'create-invoice', 'contact', 'privacy', 'settings'];
    if (standaloneSections.includes(toolId)) {
      handleSelectSection(toolId);
      return;
    }

    const sectionInfo = TOOL_TO_SECTION[toolId];
    const resolvedSectionId = preferredSectionId || sectionInfo?.sectionId;
    if (resolvedSectionId) {
      setActiveSection(resolvedSectionId);
    }
    setActiveTool(toolId);

    const toolMeta = MENU_SECTIONS.flatMap(s => s.items).find(i => i.id === toolId);
    activityTracker.trackUsage(toolId, toolMeta?.label || toolId, resolvedSectionId, sectionInfo?.sectionLabel);
  };

  // ── Listen for in-memory "Continue to..." studio handoffs ──
  const selectToolRef = React.useRef(handleSelectTool);
  selectToolRef.current = handleSelectTool;
  useEffect(() => {
    return onToolHandoffRequest((toolId) => {
      selectToolRef.current(toolId);
    });
  }, []);

  const handleSelectSection = (sectionId: string) => {
    setActiveSection(sectionId);
    setActiveTool(null);
  };

  const renderContent = () => {
    if (activeTool === 'global-settings') {
      return (
        <ToolErrorBoundary targetPath="/settings">
          <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Settings...</div>}>
            <GlobalSettings onNavigateSection={handleSelectSection} />
          </Suspense>
        </ToolErrorBoundary>
      );
    }
    if (activeTool === 'zezha-talent-career' || activeSection === 'career-tools') {
      return (
        <ToolErrorBoundary targetPath="/career-tools">
          <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Career...</div>}>
            <CareerPage onNavigateSection={handleSelectSection} onSelectTool={handleSelectTool} />
          </Suspense>
        </ToolErrorBoundary>
      );
    }

    if (activeTool && TOOL_COMPONENTS[activeTool]) {
      const ToolComponent = TOOL_COMPONENTS[activeTool] as any;
      const toolInfo = TOOL_TO_SECTION[activeTool];
      const activeMetaItem = MENU_SECTIONS.flatMap(s => s.items).find(i => i.id === activeTool);
      const pinned = isFavourite(activeTool);
      return (
        <div key={activeTool} className="flex flex-col h-full">
          {/* Compact Tool Breadcrumb + 1-Click Pin Bar (Desktop) */}
          <div className="hidden md:flex items-center justify-between gap-2 px-4 py-1.5 bg-white/90 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-slate-800 text-xs shrink-0">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 min-w-0">
              <button
                type="button"
                onClick={() => handleSelectSection('home')}
                className="hover:text-primary font-semibold cursor-pointer"
              >
                Home
              </button>
              {toolInfo && (
                <>
                  <ChevronRight size={12} className="text-slate-300 shrink-0" />
                  <button
                    type="button"
                    onClick={() => handleSelectSection(toolInfo.sectionId)}
                    className="hover:text-primary font-semibold truncate cursor-pointer"
                  >
                    {toolInfo.sectionLabel}
                  </button>
                </>
              )}
              <ChevronRight size={12} className="text-slate-300 shrink-0" />
              <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                {activeMetaItem?.label || activeTool}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => toggleFavourite(activeTool)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                  pinned
                    ? 'border-amber-300 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-300 hover:text-amber-600'
                }`}
                title={pinned ? 'Unpin from Home Favorites' : 'Pin to Home Favorites'}
              >
                <Star size={12} className={pinned ? 'fill-amber-400 text-amber-500' : ''} />
                <span>{pinned ? 'Pinned' : 'Pin Tool'}</span>
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ToolErrorBoundary targetPath={getTargetUrl(activeSection, activeTool)}>
              <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading...</div>}>
                <ToolComponent />
              </Suspense>
            </ToolErrorBoundary>
            {TOP_SEO_GUIDE_IDS.has(activeTool) && (
              <Suspense fallback={null}>
                <ToolSeoGuide toolId={activeTool} onSelectTool={handleSelectTool} />
              </Suspense>
            )}
          </div>
        </div>
      );
    }

    switch (activeSection) {
      case 'home':
        return (
          <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading...</div>}>
            <ToolsHome onSelectTool={handleSelectTool} onSelectSection={handleSelectSection} />
          </Suspense>
        );
      case 'convertors':
      case 'business-tax':
      case 'loans-emi':
      case 'investments':
      case 'utilities':
      case 'dev-toolkit':
      case 'image-tools':
      case 'media-tools':
      case 'data-tools':
      case 'text-tools':
      case 'design-tools':
      case 'file-tools':
      case 'business-tools':
      case 'social-tools':
      case 'security-tools':
      case 'get-img-video':
        return (
          <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Category...</div>}>
            <LazySectionView sectionId={activeSection} onSelectTool={handleSelectTool} />
          </Suspense>
        );
      case 'raw-data':
        return <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Raw Data...</div>}><RawDataDashboard onSelectTool={handleSelectTool} /></Suspense>;
      case 'products':
        return (
          <ToolErrorBoundary targetPath="/products">
            <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Products...</div>}>
              <ProductsPage />
            </Suspense>
          </ToolErrorBoundary>
        );
      case 'govt-scheme-finder':
        return (
          <ToolErrorBoundary targetPath="/govt-scheme-finder">
            <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Govt Scheme Finder...</div>}>
              <GovtSchemeFinder />
            </Suspense>
          </ToolErrorBoundary>
        );
      case 'invitation-creator':
        return (
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto">
              <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Invitation Creator...</div>}>
                <InvitationCreatorPage />
              </Suspense>
            </div>
          </div>
        );
      case 'event-page-creator':
        return (
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto">
              <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Event Page Creator...</div>}>
                <EventPageCreatorPage />
              </Suspense>
            </div>
          </div>
        );
      case 'logo-creator':
        return (
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto">
              <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Logo Creator...</div>}>
                <LogoCreatorPage />
              </Suspense>
            </div>
          </div>
        );
      case 'learn-ai':
        return (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-slate-50/50">
            <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mb-4 border border-violet-100">
                <Brain size={32} />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Learn AI — ZEZHA Talent</h2>
              <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                Master modern Artificial Intelligence, Generative AI, and Machine Learning with hands-on learning programs and real-world projects.
              </p>
              <a
                href="https://zezhatalent.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm transition-all shadow-md shadow-violet-600/20 active:scale-95 no-underline"
              >
                <span>Go to Zezha Talent</span>
                <ExternalLink size={16} />
              </a>
            </div>
          </div>
        );
      case 'create-invoice':
        return (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-slate-50/50">
            <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 border border-emerald-100">
                <Receipt size={32} />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Create Invoice</h2>
              <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                Generate professional GST & business invoices, customized receipts, and download instant PDFs with our dedicated invoice generator tool.
              </p>
              <a
                href="https://inv-c.netlify.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-all shadow-md shadow-emerald-600/20 active:scale-95"
              >
                <span>Open Create Invoice</span>
                <ExternalLink size={16} />
              </a>
            </div>
          </div>
        );
      case 'life-decision-simulator':
        return <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Life Decision Simulator...</div>}><LifeDecisionSimulatorPage embedded /></Suspense>;
      case 'startup-name-checker':
        return (<div className="flex flex-col h-full"><div className="flex-1 overflow-y-auto"><Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Startup Name Checker...</div>}><StartupNameCheckerPage /></Suspense></div></div>);
      case 'festival-gift-planner':
        return (<div className="flex flex-col h-full"><div className="flex-1 overflow-y-auto"><Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Gift Budget Planner...</div>}><GiftBudgetPlannerPage /></Suspense></div></div>);
      case 'rent-vs-buy-calculator':
        return (<div className="flex flex-col h-full"><div className="flex-1 overflow-y-auto"><Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Rent vs Buy Calculator...</div>}><RentVsBuyCalculatorPage /></Suspense></div></div>);
      case 'marriage-budget-planner':
        return (<div className="flex flex-col h-full"><div className="flex-1 overflow-y-auto"><Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Marriage Budget Planner...</div>}><MarriageBudgetPlannerPage /></Suspense></div></div>);
      case 'unit-converter':
        return (<div className="flex flex-col h-full"><div className="flex-1 overflow-y-auto"><Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Universal Unit Converter...</div>}><UnitConverterPage onBack={() => handleSelectSection('utilities')} /></Suspense></div></div>);
      case 'recent':
        return (
          <ToolErrorBoundary targetPath="/recent">
            <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Recent Activity...</div>}>
              <RecentHistoryPage onSelectTool={handleSelectTool} onNavigateSection={handleSelectSection} />
            </Suspense>
          </ToolErrorBoundary>
        );
      case 'contact':
        return (
          <ToolErrorBoundary targetPath="/contact">
            <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Contact...</div>}>
              <ContactPage onNavigateSection={handleSelectSection} />
            </Suspense>
          </ToolErrorBoundary>
        );
      case 'privacy':
        return (
          <ToolErrorBoundary targetPath="/privacy">
            <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Privacy Center...</div>}>
              <PrivacyCenterPage onNavigateSection={handleSelectSection} />
            </Suspense>
          </ToolErrorBoundary>
        );
      case 'settings':
        return (
          <ToolErrorBoundary targetPath="/settings">
            <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Settings...</div>}>
              <GlobalSettings onNavigateSection={handleSelectSection} />
            </Suspense>
          </ToolErrorBoundary>
        );
      default:
        return (
          <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading...</div>}>
            <ToolsHome onSelectTool={handleSelectTool} onSelectSection={handleSelectSection} />
          </Suspense>
        );
    }
  };

  return (
    <ToolsLayout onHome={onHome || (() => {})}>
      <div className="flex flex-col h-full">
        {/* Mobile Header Bar */}
        {isMobile && (
          <header className="flex items-center justify-between px-3.5 py-2.5 bg-white/95 backdrop-blur-md border-b border-slate-200 shrink-0 sticky top-0 z-30 mobile-header-shadow">
            <div className="flex items-center gap-2 min-w-0">
              {(activeTool || activeSection !== 'home') && (
                <button
                  onClick={() => {
                    if (activeTool) {
                      setActiveTool(null);
                    } else {
                      setActiveSection('home');
                    }
                  }}
                  className="w-8 h-8 flex items-center justify-center hover:bg-slate-100 rounded-lg text-slate-600 transition-colors shrink-0"
                  aria-label="Go back"
                >
                  <ArrowLeft size={18} />
                </button>
              )}
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  handleSelectSection('home');
                }}
                className="flex items-center gap-2 min-w-0 no-underline"
                title="Zezha Tools Home"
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
                  className="w-7 h-7 rounded-lg object-contain shrink-0 bg-white/95 p-0.5 ring-1 ring-slate-200/80 shadow-2xs"
                />
                {!activeTool && activeSection === 'home' ? (
                  <span className="font-display font-black text-[15px] tracking-tight text-slate-900 truncate leading-none">
                    ZEZHA <span className="text-primary">TOOLS</span>
                  </span>
                ) : (
                  <span className="font-extrabold text-sm text-slate-900 truncate max-w-[185px] sm:max-w-[300px]">
                    {activeTool
                      ? (MENU_SECTIONS.flatMap(s => s.items).find(i => i.id === activeTool)?.label || 'Tool')
                      : activeSection === 'recent'
                      ? 'Recent'
                      : activeSection === 'contact'
                      ? 'Contact'
                      : activeSection === 'privacy'
                      ? 'Privacy Center'
                      : activeSection === 'settings'
                      ? 'Settings'
                      : (MENU_SECTIONS.find(s => s.id === activeSection && s.id !== 'home')?.label || 'ZEZHA TOOLS')}
                  </span>
                )}
              </a>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {activeTool && (
                <button
                  onClick={() => toggleFavourite(activeTool)}
                  className="w-9 h-9 flex items-center justify-center hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
                  aria-label={isFavourite(activeTool) ? 'Unpin tool' : 'Pin tool'}
                  title={isFavourite(activeTool) ? 'Unpin from Favorites' : 'Pin to Favorites'}
                >
                  <Star size={17} className={isFavourite(activeTool) ? 'fill-amber-400 text-amber-500' : ''} />
                </button>
              )}
              <button
                onMouseEnter={prefetchCommandPalette}
                onTouchStart={prefetchCommandPalette}
                onClick={() => setCmdOpen(true)}
                className="w-9 h-9 flex items-center justify-center hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
                aria-label="Search all tools"
              >
                <Search size={18} />
              </button>
              <button
                onClick={() => setSidebarOpen(true)}
                className="w-9 h-9 flex items-center justify-center hover:bg-slate-100 rounded-lg text-slate-600 transition-colors shrink-0"
                aria-label="Open menu"
              >
                <Menu size={20} />
              </button>
            </div>
          </header>
        )}

        <div className="flex flex-1 min-h-0 relative">
          <ToolsSidebar
            activeTool={activeTool}
            activeSection={activeSection}
            onSelectTool={handleSelectTool}
            onSelectSection={handleSelectSection}
            isSubscribed={true}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            onOpenCommandPalette={() => setCmdOpen(true)}
          />
          <div ref={contentRef} className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden tool-container-wrap">
            <div className="tool-workspace-scale">
              {renderContent()}
            </div>
          </div>
        </div>
        {(cmdOpen || cmdEverOpened) && (
          <Suspense fallback={null}>
            <CommandPalette
              isOpen={cmdOpen}
              onClose={() => setCmdOpen(false)}
              onSelect={(sectionId, toolId, externalUrl) => {
                if (externalUrl) {
                  window.open(externalUrl, '_blank', 'noopener,noreferrer');
                  return;
                }
                handleSelectSection(sectionId);
                handleSelectTool(toolId);
              }}
            />
          </Suspense>
        )}
      </div>
    </ToolsLayout>
  );
};
