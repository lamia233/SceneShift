import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { X, Send, Loader2, Compass } from 'lucide-react';
import { ChatMessage } from '../../types/scene';
import { useVoice } from '../../hooks/useVoice';
import { VoiceControls } from '../Voice/VoiceControls';

interface SceneChatPanelProps {
  mode: 'live' | 'demo';
  messages: ChatMessage[];
  isSending: boolean;
  onSendMessage: (text: string) => Promise<string | null>;
  onClose: () => void;
}

const SCENE_STARTERS = [
  'Describe this place.',
  'Which objects are important here?',
  'What interesting details might I have missed?',
  'What is happening in this photograph?',
];

export function SceneChatPanel({
  mode,
  messages,
  isSending,
  onSendMessage,
  onClose,
}: SceneChatPanelProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const voice = useVoice(async (spokenText) => {
    const reply = await onSendMessage(spokenText);
    if (reply) voice.speak(reply);
  });

  useEffect(() => {
    scrollRef.current?.scrollTo?.({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, isSending]);

  const submit = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant')?.content;

  return (
    <motion.aside
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      aria-label="Talk to the entire scene"
      className="glass-panel flex h-full max-h-[82vh] flex-col overflow-hidden rounded-2xl shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#48D9D0]" />
            <h2 className="font-display text-lg font-semibold text-[#F5F5FA]">Talk to the Scene</h2>
          </div>
          <p className="mt-0.5 text-xs text-[#9399A8]">
            Ask about the full environment, relationships, and hidden details
            {mode === 'demo' ? ' · Pre-generated Demo' : ''}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            voice.stopSpeaking();
            voice.stopListening();
            onClose();
          }}
          aria-label="Close scene chat"
          className="rounded-lg p-1.5 text-[#9399A8] transition hover:bg-white/10 hover:text-[#F5F5FA]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="space-y-2.5">
            <p className="text-xs text-[#9399A8]">Try asking the entire photograph:</p>
            <div className="flex flex-wrap gap-2">
              {SCENE_STARTERS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submit(prompt)}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left text-xs text-[#E8E7FF] transition hover:border-[#48D9D0]/50 hover:bg-[#48D9D0]/10"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#8B7CFF] text-[#090B10] font-medium'
                  : 'border border-white/10 bg-[#111722] text-[#F5F5FA]'
              }`}
            >
              {msg.content}
            </div>
            {msg.warning && <span className="mt-1 text-[10px] text-amber-300">{msg.warning}</span>}
          </div>
        ))}

        {isSending && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-3 py-2 text-xs text-[#9399A8]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#48D9D0]" />
            <span>Reading the whole scene…</span>
          </div>
        )}
      </div>

      <div className="space-y-2.5 border-t border-white/10 bg-[#090B10]/70 p-3.5">
        <VoiceControls
          sttSupported={voice.sttSupported}
          ttsSupported={voice.ttsSupported}
          isListening={voice.isListening}
          interimTranscript={voice.interimTranscript}
          voiceError={voice.voiceError}
          isSpeaking={voice.isSpeaking}
          isPaused={voice.isPaused}
          lastAssistantText={lastAssistant}
          onStartListening={voice.startListening}
          onStopListening={voice.stopListening}
          onSpeakLast={() => lastAssistant && voice.speak(lastAssistant)}
          onTogglePause={voice.togglePauseSpeech}
          onStopSpeaking={voice.stopSpeaking}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about the scene…"
            className="flex-1 rounded-xl border border-white/15 bg-[#111722] px-3.5 py-2 text-xs text-[#F5F5FA] placeholder-[#9399A8] focus:border-[#48D9D0] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Send scene question"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#48D9D0] text-[#090B10] transition hover:brightness-110 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </motion.aside>
  );
}
