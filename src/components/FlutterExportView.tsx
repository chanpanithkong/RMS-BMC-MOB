import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FolderOpen,
  RotateCcw,
} from 'lucide-react';
import {
  downloadFlutterProjectZip,
  generateFlutterProjectFiles,
} from '../data/flutterProjectGenerator';
import { DEFAULT_RMS_API_CONFIG } from '../data/restaurantData';
import { RmsApiConfig } from '../types/pos';

interface FlutterExportViewProps {
  apiConfig: RmsApiConfig;
  onChangeApiConfig: (next: RmsApiConfig) => void;
}

export function FlutterExportView({
  apiConfig,
  onChangeApiConfig,
}: FlutterExportViewProps) {
  const files = useMemo(
    () => generateFlutterProjectFiles(apiConfig),
    [apiConfig],
  );
  const [selectedPath, setSelectedPath] = useState<string>('lib/main.dart');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const selectedFile =
    files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopiedPath(selectedFile.path);
      setTimeout(() => setCopiedPath(null), 2000);
    } catch {
      setCopiedPath(null);
    }
  };

  const handleDownloadZip = async () => {
    setIsDownloading(true);
    try {
      await downloadFlutterProjectZip(apiConfig);
    } finally {
      setIsDownloading(false);
    }
  };

  const updateField = <K extends keyof RmsApiConfig>(
    key: K,
    value: RmsApiConfig[K],
  ) => {
    onChangeApiConfig({ ...apiConfig, [key]: value });
  };

  return (
    <main className="max-w-[1600px] mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Flutter Waiter Tablet Codebase for RMS-BMC
          </h1>
          <p className="text-sm text-zinc-600 mt-1.5 leading-relaxed">
            Configure your local RMS-BMC Next.js API endpoints below. Every
            Dart source file updates immediately and exports as a ready-to-run
            Flutter tablet project archive to place beside{' '}
            <span className="font-mono text-xs text-zinc-800">
              C:\Users\James\Documents\next\RMS-BMC
            </span>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={isDownloading}
          className="min-h-[48px] px-5 py-2.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 disabled:bg-zinc-400 active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>
            {isDownloading
              ? 'Packaging ZIP...'
              : 'Download Flutter Project (.zip)'}
          </span>
        </button>
      </div>

      <section
        aria-label="RMS-BMC API endpoint configuration"
        className="bg-white border border-zinc-200 rounded-xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-zinc-950">
              RMS-BMC Backend Connector Settings
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Values below are compiled directly into{' '}
              <span className="font-mono">lib/config/api_config.dart</span> and{' '}
              <span className="font-mono">lib/services/rms_api_service.dart</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeApiConfig(DEFAULT_RMS_API_CONFIG)}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-zinc-600">
              RMS-BMC LAN API Base URL
            </span>
            <input
              type="text"
              value={apiConfig.baseUrl}
              onChange={(e) => updateField('baseUrl', e.target.value)}
              className="mt-1.5 w-full min-h-[42px] px-3 py-2 text-xs font-mono border border-zinc-300 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-zinc-600">
              Waiter PIN Login Route
            </span>
            <input
              type="text"
              value={apiConfig.pinLoginEndpoint}
              onChange={(e) => updateField('pinLoginEndpoint', e.target.value)}
              className="mt-1.5 w-full min-h-[42px] px-3 py-2 text-xs font-mono border border-zinc-300 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-zinc-600">
              Tables Route (GET)
            </span>
            <input
              type="text"
              value={apiConfig.tablesEndpoint}
              onChange={(e) => updateField('tablesEndpoint', e.target.value)}
              className="mt-1.5 w-full min-h-[42px] px-3 py-2 text-xs font-mono border border-zinc-300 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-zinc-600">
              Menu Catalog Route (GET)
            </span>
            <input
              type="text"
              value={apiConfig.menuEndpoint}
              onChange={(e) => updateField('menuEndpoint', e.target.value)}
              className="mt-1.5 w-full min-h-[42px] px-3 py-2 text-xs font-mono border border-zinc-300 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-zinc-600">
              Orders Route (GET / POST)
            </span>
            <input
              type="text"
              value={apiConfig.ordersEndpoint}
              onChange={(e) => updateField('ordersEndpoint', e.target.value)}
              className="mt-1.5 w-full min-h-[42px] px-3 py-2 text-xs font-mono border border-zinc-300 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-zinc-600">
              Ticket Status Route (PATCH)
            </span>
            <input
              type="text"
              value={apiConfig.ticketStatusEndpoint}
              onChange={(e) =>
                updateField('ticketStatusEndpoint', e.target.value)
              }
              className="mt-1.5 w-full min-h-[42px] px-3 py-2 text-xs font-mono border border-zinc-300 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-zinc-600">
              Tax % / Service %
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                max={30}
                step={0.5}
                value={apiConfig.taxRatePercent}
                onChange={(e) =>
                  updateField('taxRatePercent', Number(e.target.value) || 0)
                }
                aria-label="Tax percentage"
                className="w-full min-h-[42px] px-3 py-2 text-xs font-mono tabular-nums border border-zinc-300 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
              <input
                type="number"
                min={0}
                max={30}
                step={0.5}
                value={apiConfig.serviceChargePercent}
                onChange={(e) =>
                  updateField(
                    'serviceChargePercent',
                    Number(e.target.value) || 0,
                  )
                }
                aria-label="Service charge percentage"
                className="w-full min-h-[42px] px-3 py-2 text-xs font-mono tabular-nums border border-zinc-300 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-zinc-600">
              Flutter Package Name & Sync (sec)
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              <input
                type="text"
                value={apiConfig.appName}
                onChange={(e) => updateField('appName', e.target.value)}
                aria-label="Flutter package name"
                className="col-span-2 min-h-[42px] px-3 py-2 text-xs font-mono border border-zinc-300 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
              <input
                type="number"
                min={3}
                max={60}
                value={apiConfig.pollIntervalSeconds}
                onChange={(e) =>
                  updateField(
                    'pollIntervalSeconds',
                    Math.max(3, Number(e.target.value) || 8),
                  )
                }
                aria-label="Poll interval seconds"
                className="min-h-[42px] px-2.5 py-2 text-xs font-mono tabular-nums border border-zinc-300 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
            </div>
          </label>
        </div>
      </section>

      <section
        aria-label="Generated Flutter source files"
        className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-zinc-200 rounded-xl overflow-hidden"
      >
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-zinc-200 bg-[#FAFAF8]">
          <div className="px-4 py-3.5 border-b border-zinc-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-700">
              <FolderOpen className="w-4 h-4 text-zinc-500" />
              <span className="font-mono">{apiConfig.appName || 'rms_bmc_waiter'}/</span>
            </div>
            <span className="font-mono text-xs text-zinc-500 tabular-nums">
              {files.length} files
            </span>
          </div>

          <div className="divide-y divide-zinc-200/70 max-h-[580px] overflow-y-auto">
            {files.map((file) => {
              const active = file.path === selectedFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    active
                      ? 'bg-emerald-900 text-white'
                      : 'hover:bg-zinc-100 text-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FileCode2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-emerald-200' : 'text-zinc-400'
                      }`}
                    />
                    <span className="font-mono text-xs font-medium truncate">
                      {file.path}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] mt-1 pl-5.5 truncate ${
                      active ? 'text-emerald-100' : 'text-zinc-500'
                    }`}
                  >
                    {file.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
          <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between gap-4 bg-white">
            <div className="min-w-0">
              <p className="font-mono text-sm font-semibold text-zinc-950 truncate">
                {selectedFile.path}
              </p>
              <p className="text-xs text-zinc-500 truncate">
                {selectedFile.summary}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyFile}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedPath === selectedFile.path ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy File</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-5 overflow-auto max-h-[580px] bg-[#141517] text-zinc-100 font-mono text-xs leading-relaxed">
            <code>{selectedFile.content}</code>
          </pre>
        </div>
      </section>
    </main>
  );
}
