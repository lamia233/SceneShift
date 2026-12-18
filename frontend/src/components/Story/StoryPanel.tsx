import { Fragment } from 'react';
import { motion } from 'framer-motion';
import { X, BookOpen, Sparkles, Loader2, Volume2, Pause, Play, Square } from 'lucide-react';
import { DetectedObject, StoryResult, StoryStyle } from '../../types/scene';
import { useVoice } from '../../hooks/useVoice';

interface StoryPanelProps {
  objects: DetectedObject[];
  selectedStyle: StoryStyle;
  story: StoryResult | null;
  isGenerating: boolean;
  onSelectStyle: (style: StoryStyle) => void;
  onGenerate: (style: StoryStyle) => void;
  onSelectObjectById: (objectId: string) => void;
  onClose: () => void;
}

const STORY_STYLES: { id: StoryStyle; label: string }[] = [
  { id: 'funny', label: 'Funny' },
  { id: 'mystery', label: 'Mystery' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'emotional', label: 'Emotional' },
  { id: 'educational', label: 'Educational' },
];

function renderInteractiveStory(
  text: string,
  objects: DetectedObject[],
  onSelectObjectById: (id: string) => void
) {
  const objectMap = new Map(objects.map((o) => [o.id, o]));
  const paragraphs = text.split(/\n\n+/);

  return paragraphs.map((paragraph, pIdx) => {
    const parts: React.ReactNode[] = [];
    const regex = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(paragraph)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          <Fragment key={`t-${pIdx}-${lastIndex}`}>
            {paragraph.slice(lastIndex, match.index)}
          </Fragment>
        );
      }
      const objId = match[1].trim();
      const label = match[2].trim();
      const exists = objectMap.has(objId);

      if (exists) {
        parts.push(
          <button
            key={`o-${pIdx}-${match.index}`}
            type="button"
            onClick={() => onSelectObjectById(objId)}
            className="mx-0.5 inline-flex items-center rounded-md border border-[#48D9D0]/40 bg-[#48D9D0]/15 px-1.5 py-0.5 font-medium text-[#48D9D0] transition hover:bg-[#48D9D0]/30"
          >
            {label}
          </button>
        );
      } else {
        parts.push(<span key={`s-${pIdx}-${match.index}`}>{label}</span>);
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < paragraph.length) {
      parts.push(<Fragment key={`e-${pIdx}`}>{paragraph.slice(lastIndex)}</Fragment>);
    }

    return (
      <motion.p
        key={pIdx}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: pIdx * 0.08 }}
        className="text-sm leading-relaxed text-[#E8E7FF]"
      >
        {parts}
      </motion.p>
    );
  });
}

export function StoryPanel({
  objects,
  selectedStyle,
  story,
  isGenerating,
  onSelectStyle,
  onGenerate,
  onSelectObjectById,
  onClose,
}: StoryPanelProps) {
  const voice = useVoice();

  return (
    <motion.aside
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      aria-label="Bring the Scene to Life storytelling"
      className="glass-panel flex h-full max-h-[82vh] flex-col overflow-hidden rounded-2xl shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#48D9D0]" />
            <h2 className="font-display text-lg font-semibold text-[#F5F5FA]">
              Bring the Scene to Life
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#9399A8]">
            Generate a story featuring your detected objects—click any highlighted object to meet it.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            voice.stopSpeaking();
            onClose();
          }}
          aria-label="Close storytelling panel"
          className="rounded-lg p-1.5 text-[#9399A8] transition hover:bg-white/10 hover:text-[#F5F5FA]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Style selector */}
      <div className="border-b border-white/10 p-4">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#9399A8]">
          Choose Story Genre
        </p>
        <div className="flex flex-wrap gap-1.5">
          {STORY_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                voice.stopSpeaking();
                onSelectStyle(s.id);
                onGenerate(s.id);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                selectedStyle === s.id
                  ? 'bg-[#8B7CFF] text-[#090B10]'
                  : 'border border-white/10 bg-white/5 text-[#E8E7FF] hover:border-[#8B7CFF]/50'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Story body */}
      <div className="flex-1 overflow-y-auto p-4">
        {isGenerating ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#48D9D0]" />
            <p className="mt-3 text-sm font-medium text-[#F5F5FA]">
              Weaving a {selectedStyle} story from your objects…
            </p>
          </div>
        ) : story ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#F5F5FA]">{story.title}</h3>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-[#9399A8]">
                {story.mode === 'demo'
                  ? 'Pre-generated Demo'
                  : story.mode === 'fallback'
                    ? 'Fallback Story'
                    : 'Live AI Story'}
              </span>
            </div>

            {story.warning && (
              <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-2.5 text-xs text-amber-200">
                {story.warning}
              </p>
            )}

            <div className="space-y-3.5">
              {renderInteractiveStory(story.story, objects, (id) => {
                voice.stopSpeaking();
                onSelectObjectById(id);
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Sparkles className="h-7 w-7 text-[#8B7CFF]" />
            <p className="mt-3 text-sm text-[#9399A8]">
              Pick a genre above to weave your photograph&apos;s objects into an interactive story.
            </p>
          </div>
        )}
      </div>

      {/* Audio narration footer */}
      {story && voice.ttsSupported && (
        <div className="flex items-center justify-between border-t border-white/10 bg-[#090B10]/70 px-4 py-3">
          <span className="text-xs text-[#9399A8]">Narrate Story</span>
          <div className="flex items-center gap-2">
            {!voice.isSpeaking ? (
              <button
                type="button"
                onClick={() => voice.speak(`${story.title}. ${story.story}`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#48D9D0]/40 bg-[#48D9D0]/15 px-3 py-1.5 text-xs font-medium text-[#48D9D0]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Read Aloud</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={voice.togglePauseSpeech}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#48D9D0]/40 bg-[#48D9D0]/15 px-3 py-1.5 text-xs font-medium text-[#48D9D0]"
                >
                  {voice.isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  <span>{voice.isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={voice.stopSpeaking}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-[#E8E7FF]"
                >
                  <Square className="h-3 w-3" />
                  <span>Stop</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </motion.aside>
  );
}
