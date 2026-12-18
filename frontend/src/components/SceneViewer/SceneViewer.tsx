import { useState } from 'react';
import {
  Eye,
  EyeOff,
  MessageSquare,
  BookOpen,
  RotateCcw,
  Upload,
  Sparkles,
  Info,
} from 'lucide-react';
import { BackendHealth, DetectedObject, ExplorerPanel, SceneAnalysis } from '../../types/scene';
import { ObjectHotspot } from '../ObjectHotspot/ObjectHotspot';

interface SceneViewerProps {
  imageUrl: string;
  analysis: SceneAnalysis;
  health: BackendHealth;
  selectedObjectId: string | null;
  activePanel: ExplorerPanel;
  onSelectObject: (obj: DetectedObject) => void;
  onOpenSceneChat: () => void;
  onOpenStory: () => void;
  onRetryAnalysis: () => void;
  onAnalyzeDemoLive: () => void;
  onResetWorkspace: () => void;
}

export function SceneViewer({
  imageUrl,
  analysis,
  health,
  selectedObjectId,
  activePanel,
  onSelectObject,
  onOpenSceneChat,
  onOpenStory,
  onRetryAnalysis,
  onAnalyzeDemoLive,
  onResetWorkspace,
}: SceneViewerProps) {
  const [showHotspots, setShowHotspots] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4">
      {/* Top workspace toolbar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {analysis.mode === 'demo' ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-200">
              <Info className="h-3.5 w-3.5" />
              Demo Mode · Pre-generated Examples
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#48D9D0]/35 bg-[#48D9D0]/15 px-3 py-1 text-xs font-medium text-[#48D9D0]">
              <Sparkles className="h-3.5 w-3.5" />
              Live AI · {analysis.provider || 'vision'} ({analysis.model || 'active'})
            </span>
          )}

          <span className="text-xs text-[#9399A8]">
            {analysis.objects.length} interactive objects detected
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#E8E7FF] transition hover:bg-white/10"
          >
            {showHotspots ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showHotspots ? 'Hide Hotspots' : 'Show Hotspots'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSceneChat}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activePanel === 'scene-chat'
                ? 'bg-[#8B7CFF] text-[#090B10]'
                : 'border border-white/10 bg-white/5 text-[#E8E7FF] hover:border-[#8B7CFF]/50'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Talk to Scene</span>
          </button>

          <button
            type="button"
            onClick={onOpenStory}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activePanel === 'story'
                ? 'bg-[#48D9D0] text-[#090B10]'
                : 'border border-[#48D9D0]/30 bg-[#48D9D0]/10 text-[#48D9D0] hover:bg-[#48D9D0]/20'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Bring the Scene to Life</span>
          </button>

          {analysis.mode === 'demo' && health.ai_configured && (
            <button
              type="button"
              onClick={onAnalyzeDemoLive}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#8B7CFF]/40 bg-[#8B7CFF]/15 px-3 py-1.5 text-xs font-medium text-[#E8E7FF] transition hover:bg-[#8B7CFF]/25"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#48D9D0]" />
              <span>Analyze Sample Live</span>
            </button>
          )}

          {analysis.mode === 'live' && (
            <button
              type="button"
              onClick={onRetryAnalysis}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#9399A8] transition hover:text-[#F5F5FA]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          )}

          <button
            type="button"
            onClick={onResetWorkspace}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#9399A8] transition hover:text-[#F5F5FA]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>New Photo</span>
          </button>
        </div>
      </div>

      {/* Main Living Photograph Canvas */}
      <div className="glass-panel relative flex items-center justify-center overflow-hidden rounded-2xl p-3 sm:p-4">
        <div
          className="relative inline-block max-w-full overflow-hidden rounded-xl shadow-2xl"
          style={{
            aspectRatio: `${analysis.image_width} / ${analysis.image_height}`,
          }}
        >
          <img
            src={imageUrl}
            alt={analysis.scene_description}
            className="block h-full w-full select-none object-contain"
            draggable={false}
          />

          {showHotspots &&
            analysis.objects.map((obj, idx) => (
              <ObjectHotspot
                key={obj.id}
                object={obj}
                index={idx}
                isSelected={obj.id === selectedObjectId}
                isHovered={obj.id === hoveredId}
                onSelect={onSelectObject}
                onHoverChange={setHoveredId}
              />
            ))}
        </div>
      </div>

      {/* Scene summary + clickable object chips */}
      <div className="glass-panel rounded-2xl p-4">
        <p className="text-sm leading-relaxed text-[#E8E7FF]">{analysis.scene_description}</p>
        {analysis.atmosphere && (
          <p className="mt-1 text-xs text-[#9399A8]">Atmosphere: {analysis.atmosphere}</p>
        )}

        <div className="mt-3.5 flex flex-wrap gap-2" aria-label="Detected objects">
          {analysis.objects.map((obj) => {
            const active = obj.id === selectedObjectId;
            return (
              <button
                key={obj.id}
                type="button"
                onClick={() => onSelectObject(obj)}
                onMouseEnter={() => setHoveredId(obj.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-[#48D9D0] text-[#090B10] shadow-aquaGlow'
                    : 'border border-white/10 bg-[#090B10]/70 text-[#E8E7FF] hover:border-[#8B7CFF]/60 hover:bg-[#8B7CFF]/15'
                }`}
              >
                {obj.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
