'use client';

import { Screen } from '@/types';
import { sanitizeForIframe } from '@/lib/html-validator';
import { useProjectStore } from '@/stores/project-store';

interface ScreenNodeProps {
  screen: Screen;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onDoubleClick: (id: string) => void;
}

export default function ScreenNode({ screen, isSelected, onSelect, onDoubleClick }: ScreenNodeProps) {
  const removeScreen = useProjectStore(s => s.removeScreen);

  return (
    <div
      className={`screen-node ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
      style={{
        position: 'absolute',
        left: screen.canvasX,
        top: screen.canvasY,
        width: screen.canvasW * 0.3,
        height: screen.canvasH * 0.3,
        background: 'white',
        borderRadius: '8px',
        overflow: 'hidden',
        boxShadow: isSelected
          ? '0 0 0 2px #3B82F6, 0 8px 32px rgba(0,0,0,0.12)'
          : '0 2px 12px rgba(0,0,0,0.08)',
        cursor: 'pointer',
        transition: 'box-shadow 0.2s',
      }}
      onClick={() => onSelect(screen.id)}
      onDoubleClick={() => onDoubleClick(screen.id)}
    >
      {/* Screen title bar */}
      <div
        style={{
          background: '#f1f5f9',
          padding: '6px 12px',
          fontSize: '12px',
          fontWeight: 500,
          color: '#475569',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <span>{screen.title}</span>
        <button
          onClick={(e) => { e.stopPropagation(); removeScreen(screen.id); }}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: '#94a3b8',
            fontSize: '14px',
            padding: '0 4px',
          }}
          title="Remove screen"
        >
          x
        </button>
      </div>

      {/* Screen preview (scaled iframe) */}
      <div style={{ transform: 'scale(0.25)', transformOrigin: 'top left', width: '400%', height: '400%' }}>
        <iframe
          srcDoc={sanitizeForIframe(screen.html)}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            pointerEvents: 'none',
          }}
          title={screen.title}
          sandbox="allow-same-origin"
        />
      </div>
    </div>
  );
}
