import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  UploadCloud,
  Image as ImageIcon,
  AlertCircle,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  Play,
} from 'lucide-react';
import { BackendHealth } from '../../types/scene';
import { validateImageFile } from '../../utils/fileValidation';

interface UploadWorkspaceProps {
  health: BackendHealth;
  initialFile?: File | null;
  initialPreviewUrl?: string | null;
  isAnalyzing?: boolean;
  errorMessage: string | null;
  onClearError: () => void;
  onAnalyze: (file: File, previewUrl: string) => void;
  onExploreDemo: () => void;
  onOpenSettings: () => void;
}

export function UploadWorkspace({
  health,
  initialFile = null,
  initialPreviewUrl = null,
  isAnalyzing = false,
  errorMessage,
  onClearError,
  onAnalyze,
  onExploreDemo,
  onOpenSettings,
}: UploadWorkspaceProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(initialFile);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialPreviewUrl);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    onClearError();
    const check = validateImageFile(file, health.max_image_size_mb || 10);
    if (!check.valid) {
      setLocalError(check.error || 'Invalid file.');
      return;
    }
    setLocalError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(nextUrl);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const activeError = localError || errorMessage;

  return (
    <div className="ambient-bg min-h-[calc(100vh-65px)] py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <h1 className="font-display text-3xl font-bold text-[#F5F5FA] sm:text-4xl">
            Enter Your World
          </h1>
          <p className="mt-2.5 text-sm text-[#9399A8] sm:text-base">
            Upload a photograph of any room, café, workspace, street, or landscape to make its objects interactive.
          </p>
        </motion.div>

        {!health.ai_configured && (
          <div className="mt-6 flex flex-col justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 sm:flex-row sm:items-center">
            <div className="text-xs leading-relaxed text-amber-100">
              <strong className="font-semibold">Live AI key not configured yet.</strong> Add{' '}
              <code className="rounded bg-black/30 px-1 py-0.5">AI_API_KEY</code> in{' '}
              <code className="rounded bg-black/30 px-1 py-0.5">.env</code> (project root or{' '}
              <code className="rounded bg-black/30 px-1 py-0.5">backend/.env</code>) or your Vercel
              environment variables to analyze custom photos, or explore the built-in interactive demo right now.
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onOpenSettings}
                className="rounded-lg border border-amber-300/40 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-300/10"
              >
                Setup Guide
              </button>
              <button
                type="button"
                onClick={onExploreDemo}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#48D9D0] px-3 py-1.5 text-xs font-semibold text-[#090B10] hover:brightness-110"
              >
                <Play className="h-3.5 w-3.5" />
                Explore Demo
              </button>
            </div>
          </div>
        )}

        <div className="glass-panel mt-6 rounded-2xl p-6 sm:p-8">
          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(e) => handleFile(e.target.files?.[0])}
            className="hidden"
            aria-label="Upload photograph"
          />

          {!previewUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-16 text-center transition ${
                isDragging
                  ? 'border-[#48D9D0] bg-[#48D9D0]/10'
                  : 'border-white/15 bg-[#090B10]/50 hover:border-[#8B7CFF]/60 hover:bg-[#8B7CFF]/5'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8B7CFF]/15 text-[#8B7CFF]">
                <UploadCloud className="h-7 w-7" />
              </div>
              <p className="mt-4 font-display text-lg font-semibold text-[#F5F5FA]">
                Drag &amp; drop your photograph here
              </p>
              <p className="mt-1 text-sm text-[#9399A8]">
                or click to browse local files · JPG, JPEG, PNG, WEBP up to {health.max_image_size_mb || 10} MB
              </p>
              <span className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-[#E8E7FF]">
                <ImageIcon className="h-4 w-4 text-[#48D9D0]" />
                Browse Local Files
              </span>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#090B10]">
                <img
                  src={previewUrl}
                  alt="Selected photograph preview"
                  className="mx-auto max-h-[460px] w-auto object-contain"
                />
              </div>

              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#F5F5FA]">{selectedFile?.name}</p>
                  <p className="text-xs text-[#9399A8]">
                    {selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB` : ''} · Ready for AI
                    object discovery
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#E8E7FF] transition hover:bg-white/10"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Replace Image
                  </button>
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => {
                      if (!isAnalyzing && selectedFile && previewUrl) {
                        onAnalyze(selectedFile, previewUrl);
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#8B7CFF] to-[#48D9D0] px-5 py-2.5 text-sm font-semibold text-[#090B10] shadow-glow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {errorMessage ? 'Retry Analysis' : 'Analyze Photograph'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeError && (
            <div
              role="alert"
              className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                <div>
                  <p className="font-medium text-rose-100">Could not process photograph</p>
                  <p className="mt-0.5 text-xs text-rose-200/90">{activeError}</p>
                </div>
              </div>
              {selectedFile && previewUrl && (
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => {
                    if (!isAnalyzing) {
                      onAnalyze(selectedFile, previewUrl);
                    }
                  }}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-300/30 bg-rose-500/20 px-3.5 py-2 text-xs font-semibold text-rose-100 transition hover:bg-rose-500/30 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Analysis
                </button>
              )}
            </div>
          )}

          <div className="mt-6 flex items-center gap-2 text-xs text-[#9399A8]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#48D9D0]" />
            <span>
              Live image analysis sends your photograph only to your configured AI provider when you click Analyze.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
