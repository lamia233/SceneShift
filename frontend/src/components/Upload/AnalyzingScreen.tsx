import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export type AnalysisStage = 'uploading' | 'analyzing' | 'retrying' | 'hydrating';

interface AnalyzingScreenProps {
  imageUrl: string;
  stage: AnalysisStage;
}

const STAGE_COPY: Record<AnalysisStage, { label: string; sub: string; step: number }> = {
  uploading: {
    label: 'Looking closer at your world...',
    sub: 'Validating photograph dimensions and preparing vision input',
    step: 1,
  },
  analyzing: {
    label: 'Discovering the objects around you...',
    sub: 'Identifying visible objects, coordinates, facts, and personalities',
    step: 2,
  },
  retrying: {
    label: 'AI service is busy. Retrying...',
    sub: 'The AI provider is experiencing high demand. Automatically retrying with backoff...',
    step: 2,
  },
  hydrating: {
    label: 'Bringing your world to life...',
    sub: 'Aligning interactive hotspots onto your photograph',
    step: 3,
  },
};

export function AnalyzingScreen({ imageUrl, stage }: AnalyzingScreenProps) {
  const info = STAGE_COPY[stage];

  return (
    <div className="ambient-bg flex min-h-[calc(100vh-65px)] items-center justify-center px-4 py-12">
      <div className="glass-panel w-full max-w-2xl overflow-hidden rounded-2xl p-6 text-center shadow-2xl">
        <div className="relative mx-auto overflow-hidden rounded-xl border border-white/10 bg-[#090B10]">
          <img
            src={imageUrl}
            alt="Photograph being analyzed"
            className="mx-auto max-h-[360px] w-full object-contain opacity-65"
          />

          {/* Subtle animated scanner beam */}
          <motion.div
            initial={{ top: '0%' }}
            animate={{ top: ['0%', '96%', '0%'] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#48D9D0] to-transparent shadow-aquaGlow"
          />
        </div>

        <div className="mt-6 flex flex-col items-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8B7CFF]/35 bg-[#8B7CFF]/15 px-3.5 py-1 text-xs font-medium text-[#E8E7FF]">
            <Sparkles className="h-3.5 w-3.5 animate-spin text-[#48D9D0]" />
            <span>Step {info.step} of 3</span>
          </div>

          <motion.h2
            key={info.label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 font-display text-2xl font-semibold text-[#F5F5FA]"
          >
            {info.label}
          </motion.h2>
          <p className="mt-1.5 text-sm text-[#9399A8]">{info.sub}</p>

          <div className="mt-6 flex w-full max-w-md items-center gap-2">
            {[1, 2, 3].map((step) => (
              <div
                key={step}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  step <= info.step
                    ? 'bg-gradient-to-r from-[#8B7CFF] to-[#48D9D0]'
                    : 'bg-white/10'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
