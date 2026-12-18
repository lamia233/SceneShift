import { motion } from 'framer-motion';
import { DetectedObject } from '../../types/scene';

interface ObjectHotspotProps {
  object: DetectedObject;
  isSelected: boolean;
  isHovered: boolean;
  index: number;
  onSelect: (obj: DetectedObject) => void;
  onHoverChange: (id: string | null) => void;
}

export function ObjectHotspot({
  object,
  isSelected,
  isHovered,
  index,
  onSelect,
  onHoverChange,
}: ObjectHotspotProps) {
  const { x, y, width, height } = object.position;
  const highlighted = isSelected || isHovered;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.4) }}
      onClick={() => onSelect(object)}
      onMouseEnter={() => onHoverChange(object.id)}
      onMouseLeave={() => onHoverChange(null)}
      onFocus={() => onHoverChange(object.id)}
      onBlur={() => onHoverChange(null)}
      aria-label={`Inspect ${object.name} (${object.category})`}
      aria-pressed={isSelected}
      data-testid={`hotspot-${object.id}`}
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        width: `${width * 100}%`,
        height: `${height * 100}%`,
      }}
      className={`group absolute rounded-xl transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#48D9D0] ${
        isSelected
          ? 'z-30 border-2 border-[#48D9D0] bg-[#48D9D0]/15 shadow-aquaGlow'
          : highlighted
            ? 'z-20 border-2 border-[#8B7CFF] bg-[#8B7CFF]/15 shadow-glow'
            : 'z-10 border border-white/40 bg-white/[0.04] hover:border-[#8B7CFF]'
      }`}
    >
      {/* Subtle center beacon */}
      <span
        className={`pointer-events-none absolute left-1/2 top-1/2 flex h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-transform ${
          isSelected ? 'scale-110' : 'group-hover:scale-110'
        }`}
      >
        <span
          className={`absolute inline-flex h-full w-full rounded-full opacity-70 animate-ping ${
            isSelected ? 'bg-[#48D9D0]' : 'bg-[#8B7CFF]'
          }`}
        />
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ring-2 ring-[#090B10] ${
            isSelected ? 'bg-[#48D9D0]' : 'bg-[#E8E7FF]'
          }`}
        />
      </span>

      {/* Floating name label on hover / focus / selection */}
      <span
        className={`pointer-events-none absolute left-1/2 -top-2.5 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium shadow-lg backdrop-blur-md transition-all ${
          highlighted
            ? 'opacity-100 translate-y-[-100%] border-[#48D9D0]/60 bg-[#090B10]/90 text-[#F5F5FA]'
            : 'opacity-0 translate-y-[-80%] border-white/15 bg-[#090B10]/80 text-[#E8E7FF] group-hover:opacity-100'
        }`}
      >
        {object.name}
      </span>
    </motion.button>
  );
}
