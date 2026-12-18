import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Send,
  Sparkles,
  MessageCircle,
  Lightbulb,
  Wrench,
  Loader2,
  MapPin,
} from 'lucide-react';
import { ChatMessage, DetectedObject } from '../../types/scene';
import { useVoice } from '../../hooks/useVoice';
import { VoiceControls } from '../Voice/VoiceControls';

interface ObjectPanelProps {
  object: DetectedObject;
  mode: 'live' | 'demo';
  messages: ChatMessage[];
  isSending: boolean;
  onSendMessage: (text: string, autoSpeak?: boolean) => Promise<string | null>;
  onClose: () => void;
}

export function ObjectPanel({
  object,
  mode,
  messages,
  isSending,
  onSendMessage,
  onClose,
}: ObjectPanelProps) {
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const voice = useVoice(async (spokenText) => {
    const reply = await onSendMessage(spokenText, true);
    if (reply) voice.speak(reply);
  });

  useEffect(() => {
    voice.stopSpeaking();
    voice.stopListening();
    voice.clearVoiceError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [object.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo?.({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, isSending]);

  const submit = async (text: string, speakReply = false) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    setInput('');
    const reply = await onSendMessage(trimmed, speakReply);
    if (speakReply && reply) {
      voice.speak(reply);
    }
  };

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant')?.content || object.opening_line;

  return (
    <motion.aside
      key={object.id}
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      transition={{ duration: 0.25 }}
      aria-label={`Details and conversation for ${object.name}`}
      className="glass-panel flex h-full max-h-[82vh] flex-col overflow-hidden rounded-2xl shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-[#F5F5FA]">{object.name}</h2>
            <span className="rounded-full bg-[#8B7CFF]/20 px-2.5 py-0.5 text-[11px] font-medium capitalize text-[#E8E7FF]">
              {object.category}
            </span>
            {typeof object.confidence === 'number' && (
              <span className="text-[11px] text-[#9399A8]">
                {Math.round(object.confidence * 100)}% match
              </span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-[#9399A8]">
            <MapPin className="h-3 w-3 text-[#48D9D0]" />
            <span>{object.approximate_location}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            voice.stopSpeaking();
            voice.stopListening();
            onClose();
          }}
          aria-label="Close object panel"
          className="rounded-lg p-1.5 text-[#9399A8] transition hover:bg-white/10 hover:text-[#F5F5FA]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Profile + Chat */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Opening quote */}
        <div className="rounded-xl border border-[#48D9D0]/25 bg-gradient-to-br from-[#48D9D0]/10 to-[#8B7CFF]/10 p-3.5">
          <p className="text-sm leading-relaxed text-[#F5F5FA]">&ldquo;{object.opening_line}&rdquo;</p>
          <p className="mt-2 text-[11px] text-[#9399A8]">
            <strong className="text-[#E8E7FF]">Personality:</strong> {object.personality}
          </p>
        </div>

        {/* Action buttons from spec */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              if (voice.sttSupported) {
                voice.startListening();
              } else {
                inputRef.current?.focus();
              }
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#8B7CFF] px-3 py-2 text-xs font-semibold text-[#090B10] transition hover:brightness-110"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Talk to Me</span>
          </button>

          <button
            type="button"
            onClick={() => submit('Tell me something interesting about you.', false)}
            disabled={isSending}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-[#E8E7FF] transition hover:border-[#48D9D0]/50 hover:bg-[#48D9D0]/10 disabled:opacity-50"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[#48D9D0]" />
            <span>Interesting Fact</span>
          </button>

          <button
            type="button"
            onClick={() => submit('Explain how you work.', false)}
            disabled={isSending}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-[#E8E7FF] transition hover:border-[#8B7CFF]/50 hover:bg-[#8B7CFF]/10 disabled:opacity-50"
          >
            <Wrench className="h-3.5 w-3.5 text-[#8B7CFF]" />
            <span>How You Work</span>
          </button>
        </div>

        {/* Description & facts */}
        <div className="space-y-2 rounded-xl border border-white/10 bg-[#090B10]/55 p-3.5 text-xs">
          <p className="leading-relaxed text-[#E8E7FF]">
            {object.detailed_description || object.short_description}
          </p>
          {object.interesting_facts.length > 0 && (
            <ul className="space-y-1 pt-1 text-[#9399A8]">
              {object.interesting_facts.map((fact, idx) => (
                <li key={idx} className="flex gap-2">
                  <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#48D9D0]" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Suggested questions */}
        {object.suggested_questions.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#9399A8]">
              Suggested Questions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {object.suggested_questions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isSending}
                  onClick={() => submit(q, false)}
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-left text-xs text-[#E8E7FF] transition hover:border-[#8B7CFF]/50 hover:bg-[#8B7CFF]/15 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Conversation Thread */}
        {messages.length > 0 && (
          <div className="space-y-2.5 border-t border-white/10 pt-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#9399A8]">
              Conversation {mode === 'demo' ? '(Pre-generated Demo)' : ''}
            </p>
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
                {msg.warning && (
                  <span className="mt-1 text-[10px] text-amber-300">{msg.warning}</span>
                )}
              </div>
            ))}
            {isSending && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111722] px-3 py-2 text-xs text-[#9399A8]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#48D9D0]" />
                <span>{object.name} is thinking…</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer: Voice + Text input */}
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
          onSpeakLast={() => voice.speak(lastAssistant)}
          onTogglePause={voice.togglePauseSpeech}
          onStopSpeaking={voice.stopSpeaking}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(input, false);
          }}
          className="flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask ${object.name} anything…`}
            className="flex-1 rounded-xl border border-white/15 bg-[#111722] px-3.5 py-2 text-xs text-[#F5F5FA] placeholder-[#9399A8] focus:border-[#8B7CFF] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Send message"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#8B7CFF] text-[#090B10] transition hover:brightness-110 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </motion.aside>
  );
}
