import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Play,
  Sparkles,
  ScanEye,
  MessageSquare,
  Mic,
  BookOpen,
  Layers,
} from 'lucide-react';
import { DEMO_IMAGE_URL, DEMO_SCENE_ANALYSIS } from '../../data/demoScene';

interface LandingPageProps {
  onEnterWorld: () => void;
  onExploreDemo: (initialObjectId?: string) => void;
}

const PREVIEW_HOTSPOTS = DEMO_SCENE_ANALYSIS.objects.slice(0, 5);

const FEATURES = [
  {
    icon: ScanEye,
    title: 'Vision Scene Mapping',
    desc: 'Every meaningful object in your photograph is detected with normalized, responsive coordinates.',
  },
  {
    icon: MessageSquare,
    title: 'Contextual Object Personas',
    desc: 'Click any item to uncover grounded facts, personality, and an ongoing conversation aware of the whole room.',
  },
  {
    icon: Mic,
    title: 'Natural Voice Interaction',
    desc: 'Speak directly to objects and hear them respond with browser-native speech recognition and synthesis.',
  },
  {
    icon: BookOpen,
    title: 'Bring the Scene to Life',
    desc: 'Weave detected objects into funny, mystery, adventure, emotional, or educational stories with clickable links.',
  },
];

const EXAMPLE_DIALOGS = [
  {
    object: 'Espresso Machine',
    prompt: 'What happens if you stop working?',
    reply: 'Then the café might have a very difficult morning—and the chalkboard menu would be promoting loose-leaf tea!',
  },
  {
    object: 'Fiddle-Leaf Fig Tree',
    prompt: 'What do you notice from the middle of the room?',
    reply: 'From up here, I watch guests drift from the espresso bar to the wire lounge chairs while warm pendant light settles over the study corner.',
  },
  {
    object: 'Black Dome Pendant Lamp',
    prompt: 'Why is the inside of your shade warm gold?',
    reply: 'My warm inner finish softens glare and reflects cozy amber light downward so people reading below can stay focused comfortably.',
  },
];

export function LandingPage({ onEnterWorld, onExploreDemo }: LandingPageProps) {
  const [activePreviewId, setActivePreviewId] = useState<string>(PREVIEW_HOTSPOTS[1].id);
  const activePreview =
    PREVIEW_HOTSPOTS.find((o) => o.id === activePreviewId) || PREVIEW_HOTSPOTS[0];

  return (
    <div className="ambient-bg min-h-[calc(100vh-65px)]">
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#8B7CFF]/30 bg-[#8B7CFF]/10 px-3.5 py-1.5 text-xs font-medium text-[#E8E7FF]">
              <Sparkles className="h-3.5 w-3.5 text-[#48D9D0]" />
              <span>Your photographs are no longer static.</span>
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F5F5FA] sm:text-5xl lg:text-6xl">
              What if everything around you could{' '}
              <span className="bg-gradient-to-r from-[#8B7CFF] via-[#E8E7FF] to-[#48D9D0] bg-clip-text text-transparent">
                talk?
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#9399A8] sm:text-lg">
              Upload a photograph. Meet the objects inside it. Discover the stories hidden in your world.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onEnterWorld}
                className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#8B7CFF] to-[#7465F5] px-6 py-3.5 text-sm font-semibold text-[#090B10] shadow-glow transition hover:brightness-110"
              >
                <span>Enter Your World</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => onExploreDemo()}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#111722]/80 px-6 py-3.5 text-sm font-semibold text-[#F5F5FA] transition hover:border-[#48D9D0]/50 hover:bg-[#111722]"
              >
                <Play className="h-4 w-4 text-[#48D9D0]" />
                <span>Explore Demo</span>
              </button>
            </div>

            <p className="mt-5 text-xs text-[#9399A8]">
              No account needed · Offline demo ready · Supports OpenAI, Gemini &amp; Anthropic vision models
            </p>
          </motion.div>

          {/* Interactive Sample Photograph Preview */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="glass-panel relative overflow-hidden rounded-2xl p-2.5 shadow-2xl">
              <div className="relative overflow-hidden rounded-xl">
                <img
                  src={DEMO_IMAGE_URL}
                  alt="Interactive café scene preview with clickable AI object hotspots"
                  className="block w-full object-cover aspect-[1400/960]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B10]/70 via-transparent to-transparent" />

                {PREVIEW_HOTSPOTS.map((obj) => {
                  const isActive = obj.id === activePreview.id;
                  const cx = (obj.position.x + obj.position.width / 2) * 100;
                  const cy = (obj.position.y + obj.position.height / 2) * 100;
                  return (
                    <button
                      key={obj.id}
                      type="button"
                      onClick={() => setActivePreviewId(obj.id)}
                      style={{ left: `${cx}%`, top: `${cy}%` }}
                      aria-label={`Preview ${obj.name}`}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#48D9D0] ${
                        isActive
                          ? 'z-20 border border-[#48D9D0] bg-[#090B10]/90 text-[#48D9D0] shadow-aquaGlow scale-105'
                          : 'z-10 border border-white/25 bg-[#090B10]/65 text-[#F5F5FA] hover:border-[#8B7CFF]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isActive ? 'bg-[#48D9D0] animate-ping' : 'bg-[#8B7CFF]'
                          }`}
                        />
                        {obj.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live preview speech card */}
              <div className="mt-2.5 flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#090B10]/85 p-3.5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#48D9D0]">{activePreview.name}</span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#9399A8]">
                      Sample Preview
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#E8E7FF]">
                    &ldquo;{activePreview.opening_line}&rdquo;
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onExploreDemo(activePreview.id)}
                  className="shrink-0 rounded-lg border border-[#8B7CFF]/40 bg-[#8B7CFF]/15 px-3 py-1.5 text-xs font-medium text-[#E8E7FF] transition hover:bg-[#8B7CFF]/25"
                >
                  Talk in Demo →
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-white/5 bg-[#111722]/35 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#48D9D0]">
              The Photograph Is The Interface
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#F5F5FA]">
              From ordinary snapshot to living world in seconds
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Upload Any Photograph',
                body: 'Drop a photo of a café, desk, street, bedroom, or landscape. JPG, PNG, and WEBP supported.',
              },
              {
                step: '02',
                title: 'AI Maps Every Object',
                body: 'Vision intelligence identifies visible objects, computes normalized coordinates, and crafts grounded personas.',
              },
              {
                step: '03',
                title: 'Click, Talk & Create Stories',
                body: 'Tap any hotspot to converse by text or voice, ask about the whole scene, or weave objects into a story.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="glass-panel rounded-2xl p-6 transition hover:border-[#8B7CFF]/40"
              >
                <span className="font-display text-xs font-bold tracking-widest text-[#8B7CFF]">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#F5F5FA]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#9399A8]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Showcase */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-white/10 bg-[#111722]/70 p-6 transition hover:border-[#48D9D0]/35"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B7CFF]/15 text-[#8B7CFF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-[#F5F5FA]">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#9399A8]">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Example Interactions */}
      <section className="border-t border-white/5 bg-[#111722]/30 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#8B7CFF]">
                <Layers className="h-3.5 w-3.5" />
                <span>Example Interactions</span>
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#F5F5FA]">
                Every object brings its own perspective
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onExploreDemo()}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#48D9D0] hover:underline"
            >
              Try the live interactive demo
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {EXAMPLE_DIALOGS.map((ex) => (
              <div key={ex.object} className="glass-panel rounded-2xl p-5 space-y-3">
                <span className="inline-block rounded-full bg-[#48D9D0]/15 px-2.5 py-0.5 text-xs font-medium text-[#48D9D0]">
                  {ex.object}
                </span>
                <p className="text-sm font-medium text-[#F5F5FA]">You: &ldquo;{ex.prompt}&rdquo;</p>
                <p className="text-sm leading-relaxed text-[#9399A8]">&ldquo;{ex.reply}&rdquo;</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
