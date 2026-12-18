import { Mic, MicOff, Volume2, Pause, Play, Square } from 'lucide-react';

interface VoiceControlsProps {
  sttSupported: boolean;
  ttsSupported: boolean;
  isListening: boolean;
  interimTranscript: string;
  voiceError: string | null;
  isSpeaking: boolean;
  isPaused: boolean;
  lastAssistantText?: string;
  onStartListening: () => void;
  onStopListening: () => void;
  onSpeakLast: () => void;
  onTogglePause: () => void;
  onStopSpeaking: () => void;
}

export function VoiceControls({
  sttSupported,
  ttsSupported,
  isListening,
  interimTranscript,
  voiceError,
  isSpeaking,
  isPaused,
  lastAssistantText,
  onStartListening,
  onStopListening,
  onSpeakLast,
  onTogglePause,
  onStopSpeaking,
}: VoiceControlsProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={isListening ? onStopListening : onStartListening}
          aria-label={isListening ? 'Stop listening' : 'Start voice input'}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            isListening
              ? 'bg-rose-500 text-white animate-pulse'
              : sttSupported
                ? 'border border-[#8B7CFF]/40 bg-[#8B7CFF]/15 text-[#E8E7FF] hover:bg-[#8B7CFF]/25'
                : 'border border-white/10 bg-white/5 text-[#9399A8]'
          }`}
        >
          {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          <span>{isListening ? 'Listening… Tap to Stop' : 'Speak'}</span>
        </button>

        {ttsSupported && (
          <>
            {!isSpeaking ? (
              <button
                type="button"
                disabled={!lastAssistantText}
                onClick={onSpeakLast}
                aria-label="Read response aloud"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#E8E7FF] transition hover:border-[#48D9D0]/40 hover:text-[#48D9D0] disabled:opacity-40"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Listen</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onTogglePause}
                  aria-label={isPaused ? 'Resume voice playback' : 'Pause voice playback'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#48D9D0]/40 bg-[#48D9D0]/15 px-3 py-1.5 text-xs font-medium text-[#48D9D0]"
                >
                  {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  aria-label="Stop speaking"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-[#E8E7FF] hover:bg-white/10"
                >
                  <Square className="h-3 w-3" />
                  <span>Stop</span>
                </button>
              </>
            )}
          </>
        )}
      </div>

      {isListening && interimTranscript && (
        <p className="rounded-lg border border-[#8B7CFF]/30 bg-[#8B7CFF]/10 px-3 py-1.5 text-xs text-[#E8E7FF]">
          Hearing: &ldquo;{interimTranscript}&rdquo;
        </p>
      )}

      {voiceError && (
        <p role="status" className="text-xs text-amber-300">
          {voiceError}
        </p>
      )}
    </div>
  );
}
