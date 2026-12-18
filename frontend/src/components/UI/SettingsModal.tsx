import { X, CheckCircle2, AlertTriangle, Shield, RefreshCw, KeyRound } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BackendHealth } from '../../types/scene';

interface SettingsModalProps {
  open: boolean;
  health: BackendHealth;
  onRefreshHealth: () => void;
  onClose: () => void;
}

export function SettingsModal({ open, health, onRefreshHealth, onClose }: SettingsModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Settings and AI Provider Configuration"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="glass-panel relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#F5F5FA]">
                  Settings & AI Configuration
                </h2>
                <p className="mt-1 text-sm text-[#9399A8]">
                  Configure your vision AI provider securely on the backend—keys never enter browser JavaScript.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="rounded-lg p-1.5 text-[#9399A8] transition hover:bg-white/10 hover:text-[#F5F5FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Live status card */}
              <div className="rounded-xl border border-white/10 bg-[#090B10]/70 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {health.ai_configured ? (
                      <CheckCircle2 className="h-5 w-5 text-[#48D9D0]" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-400" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-[#F5F5FA]">
                        {health.ai_configured
                          ? 'Live Vision AI Connected'
                          : health.status === 'ok'
                            ? 'Backend Online — API Key Not Configured'
                            : 'Backend Server Offline (Offline Demo Active)'}
                      </p>
                      <p className="text-xs text-[#9399A8]">
                        Provider: <span className="text-[#E8E7FF]">{health.provider}</span> · Model:{' '}
                        <span className="text-[#E8E7FF]">{health.model}</span> · Max upload:{' '}
                        <span className="text-[#E8E7FF]">{health.max_image_size_mb} MB</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshHealth}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#E8E7FF] transition hover:bg-white/10"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Recheck
                  </button>
                </div>
              </div>

              {/* Setup guide */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-[#E8E7FF]">
                  <KeyRound className="h-4 w-4 text-[#8B7CFF]" />
                  <span>Enable Live Photograph Analysis</span>
                </div>
                <ol className="list-decimal space-y-2 pl-5 text-sm text-[#9399A8]">
                  <li>
                    Copy <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#E8E7FF]">.env.example</code>{' '}
                    to <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#E8E7FF]">.env</code> in the
                    project root (or <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#E8E7FF]">backend/.env</code>).
                    On Vercel, set these in Project Settings → Environment Variables.
                  </li>
                  <li>
                    Set <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#E8E7FF]">AI_PROVIDER</code> to{' '}
                    <code className="text-[#48D9D0]">openai</code>, <code className="text-[#48D9D0]">gemini</code>, or{' '}
                    <code className="text-[#48D9D0]">anthropic</code>, and add your{' '}
                    <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#E8E7FF]">AI_API_KEY</code>.
                  </li>
                  <li>Restart the FastAPI backend server (or redeploy on Vercel) and click Recheck above.</li>
                </ol>

                <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#090B10] p-3.5 text-xs text-[#E8E7FF]">
{`# .env example (Google Gemini)
AI_PROVIDER=gemini
AI_API_KEY=AIza-your-key-here
AI_MODEL=gemini-3.5-flash-lite

# Or OpenAI
# AI_PROVIDER=openai
# AI_API_KEY=sk-your-key-here
# AI_MODEL=gpt-4o-mini`}
                </pre>
              </div>

              {/* Privacy note */}
              <div className="flex items-start gap-3 rounded-xl border border-[#48D9D0]/20 bg-[#48D9D0]/5 p-4">
                <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#48D9D0]" />
                <div className="text-xs leading-relaxed text-[#9399A8]">
                  <p className="font-medium text-[#F5F5FA]">Privacy & Temporary Image Handling</p>
                  <p className="mt-1">
                    Uploaded photographs are never stored permanently or sent to third-party services except the AI
                    provider you configure—and only after you initiate analysis. Demo Mode runs completely locally
                    without sending any data externally.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
