'use client';

import { useState, useRef, useCallback } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { v4 as uuid } from 'uuid';

export default function PromptBar() {
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<'single' | 'multi'>('single');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isGenerating = useProjectStore(s => s.isGenerating);
  const setIsGenerating = useProjectStore(s => s.setIsGenerating);
  const addScreen = useProjectStore(s => s.addScreen);
  const currentProjectId = useProjectStore(s => s.currentProjectId);
  const designSystem = useProjectStore(s => s.designSystem);
  const screens = useProjectStore(s => Object.values(s.screens));
  const pushHistory = useProjectStore(s => s.pushHistory);

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    pushHistory();

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          projectId: currentProjectId || 'default',
          designSystem,
          mode: mode === 'multi' ? 'multi' : undefined,
          screenNames: mode === 'multi' ? prompt.split(',').map(s => s.trim()) : undefined,
        }),
      });

      const data = await res.json();

      if (mode === 'multi' && data.screens) {
        data.screens.forEach((screen: { html: string; screenId: string; title: string }, i: number) => {
          addScreen({
            id: screen.screenId,
            projectId: currentProjectId || 'default',
            title: screen.title,
            html: screen.html,
            canvasX: (i % 3) * 450,
            canvasY: Math.floor(i / 3) * 350,
            canvasW: 1280,
            canvasH: 800,
            prompt,
            createdAt: new Date().toISOString(),
          });
        });
      } else if (data.html) {
        const xOffset = screens.length * 450;
        addScreen({
          id: data.screenId || uuid(),
          projectId: currentProjectId || 'default',
          title: data.title || prompt.slice(0, 50),
          html: data.html,
          canvasX: xOffset,
          canvasY: 0,
          canvasW: 1280,
          canvasH: 800,
          prompt,
          createdAt: new Date().toISOString(),
        });
      }

      setPrompt('');
      setImagePreview(null);
    } catch (err) {
      console.error('Generation failed:', err);
    } finally {
      setIsGenerating(false);
    }
  }, [prompt, isGenerating, mode, currentProjectId, designSystem, screens.length, setIsGenerating, addScreen, pushHistory]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        width: '100%',
        maxWidth: '720px',
        zIndex: 100,
      }}
    >
      {/* Image preview */}
      {imagePreview && (
        <div style={{
          marginBottom: 8,
          padding: '8px 12px',
          background: 'white',
          borderRadius: '8px',
          boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}>
          <img src={imagePreview} alt="Upload preview" style={{ height: 48, borderRadius: 4 }} />
          <span style={{ fontSize: 13, color: '#64748b' }}>Image attached as reference</span>
          <button
            onClick={() => setImagePreview(null)}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}
          >
            x
          </button>
        </div>
      )}

      {/* Main prompt bar */}
      <div
        style={{
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.05)',
          padding: '8px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Mode toggle */}
          <div style={{ display: 'flex', gap: 2, padding: '2px', background: '#f1f5f9', borderRadius: '8px' }}>
            <button
              onClick={() => setMode('single')}
              style={{
                padding: '4px 10px',
                fontSize: '12px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: mode === 'single' ? 'white' : 'transparent',
                color: mode === 'single' ? '#1e293b' : '#94a3b8',
                fontWeight: mode === 'single' ? 500 : 400,
                boxShadow: mode === 'single' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
              }}
            >
              Single
            </button>
            <button
              onClick={() => setMode('multi')}
              style={{
                padding: '4px 10px',
                fontSize: '12px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                background: mode === 'multi' ? 'white' : 'transparent',
                color: mode === 'multi' ? '#1e293b' : '#94a3b8',
                fontWeight: mode === 'multi' ? 500 : 400,
                boxShadow: mode === 'multi' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
              }}
            >
              Multi-Screen
            </button>
          </div>

          {/* Text input */}
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === 'multi'
                ? 'Enter comma-separated screen names (e.g., Login, Dashboard, Settings)'
                : 'Describe the UI you want to create...'
            }
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: '15px',
              padding: '8px 4px',
              background: 'transparent',
              color: '#1e293b',
            }}
            disabled={isGenerating}
          />

          {/* Image upload */}
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '6px 10px',
              cursor: 'pointer',
              fontSize: '14px',
              color: '#64748b',
            }}
            title="Upload image or sketch"
          >
            IMG
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            style={{ display: 'none' }}
          />

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            style={{
              background: isGenerating ? '#94a3b8' : '#3B82F6',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              padding: '8px 20px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: isGenerating ? 'wait' : 'pointer',
              transition: 'all 0.2s',
              opacity: !prompt.trim() ? 0.5 : 1,
            }}
          >
            {isGenerating ? 'Generating...' : 'Generate'}
          </button>
        </div>
      </div>
    </div>
  );
}
