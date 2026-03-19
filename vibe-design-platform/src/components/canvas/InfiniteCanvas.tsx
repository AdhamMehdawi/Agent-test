'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import { useProjectStore } from '@/stores/project-store';
import ScreenNode from './ScreenNode';

interface InfiniteCanvasProps {
  onScreenSelect: (id: string) => void;
  onScreenDoubleClick: (id: string) => void;
}

export default function InfiniteCanvas({ onScreenSelect, onScreenDoubleClick }: InfiniteCanvasProps) {
  const screens = useProjectStore(s => Object.values(s.screens));
  const selectedNodeIds = useProjectStore(s => s.selectedNodeIds);
  const setSelectedNodes = useProjectStore(s => s.setSelectedNodes);
  const viewport = useProjectStore(s => s.canvasViewport);
  const updateViewport = useProjectStore(s => s.updateViewport);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [viewStart, setViewStart] = useState({ x: 0, y: 0 });

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      setIsPanning(true);
      setPanStart({ x: e.clientX, y: e.clientY });
      setViewStart({ x: viewport.x, y: viewport.y });
      e.preventDefault();
    } else if (e.button === 0 && e.target === canvasRef.current) {
      setSelectedNodes([]);
    }
  }, [viewport, setSelectedNodes]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - panStart.x;
      const dy = e.clientY - panStart.y;
      updateViewport({
        x: viewStart.x + dx,
        y: viewStart.y + dy,
        zoom: viewport.zoom,
      });
    }
  }, [isPanning, panStart, viewStart, viewport.zoom, updateViewport]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.min(Math.max(viewport.zoom * delta, 0.1), 3);
      updateViewport({ ...viewport, zoom: newZoom });
    } else {
      updateViewport({
        x: viewport.x - e.deltaX,
        y: viewport.y - e.deltaY,
        zoom: viewport.zoom,
      });
    }
  }, [viewport, updateViewport]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          useProjectStore.getState().redo();
        } else {
          useProjectStore.getState().undo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div
      ref={canvasRef}
      className="infinite-canvas"
      style={{
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#f0f4f8',
        backgroundImage: 'radial-gradient(circle, #d0d5dd 1px, transparent 1px)',
        backgroundSize: `${20 * viewport.zoom}px ${20 * viewport.zoom}px`,
        backgroundPosition: `${viewport.x}px ${viewport.y}px`,
        cursor: isPanning ? 'grabbing' : 'default',
        position: 'relative',
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      {/* Transform container */}
      <div
        style={{
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
          transformOrigin: '0 0',
          position: 'absolute',
          top: 0,
          left: 0,
        }}
      >
        {screens.map(screen => (
          <ScreenNode
            key={screen.id}
            screen={screen}
            isSelected={selectedNodeIds.includes(screen.id)}
            onSelect={(id) => {
              setSelectedNodes([id]);
              onScreenSelect(id);
            }}
            onDoubleClick={onScreenDoubleClick}
          />
        ))}

        {/* Empty state */}
        {screens.length === 0 && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
              color: '#94a3b8',
              fontSize: '16px',
              pointerEvents: 'none',
            }}
          >
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>+</div>
            <div>Type a prompt below to generate your first screen</div>
            <div style={{ fontSize: '13px', marginTop: '8px' }}>
              Or use voice, upload an image, or start an interview
            </div>
          </div>
        )}
      </div>

      {/* Zoom indicator */}
      <div
        style={{
          position: 'absolute',
          bottom: 16,
          right: 16,
          background: 'white',
          borderRadius: '8px',
          padding: '4px 12px',
          fontSize: '12px',
          color: '#64748b',
          boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
        }}
      >
        <button
          onClick={() => updateViewport({ ...viewport, zoom: Math.max(viewport.zoom - 0.1, 0.1) })}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: '#64748b' }}
        >
          -
        </button>
        <span>{Math.round(viewport.zoom * 100)}%</span>
        <button
          onClick={() => updateViewport({ ...viewport, zoom: Math.min(viewport.zoom + 0.1, 3) })}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: '#64748b' }}
        >
          +
        </button>
      </div>
    </div>
  );
}
