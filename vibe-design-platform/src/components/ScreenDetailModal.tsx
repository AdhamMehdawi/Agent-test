'use client';

import { useState } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { sanitizeForIframe } from '@/lib/html-validator';

interface ScreenDetailModalProps {
  screenId: string;
  onClose: () => void;
}

export default function ScreenDetailModal({ screenId, onClose }: ScreenDetailModalProps) {
  const screen = useProjectStore(s => s.screens[screenId]);
  const updateScreen = useProjectStore(s => s.updateScreen);
  const designSystem = useProjectStore(s => s.designSystem);
  const [editInstruction, setEditInstruction] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');

  if (!screen) return null;

  const handleEdit = async () => {
    if (!editInstruction.trim()) return;
    setIsEditing(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: editInstruction,
          projectId: screen.projectId,
          designSystem,
        }),
      });
      const data = await res.json();
      if (data.html) {
        updateScreen(screenId, { html: data.html });
        setEditInstruction('');
      }
    } catch (err) {
      console.error('Edit failed:', err);
    }
    setIsEditing(false);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      zIndex: 500,
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 32,
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        width: '100%',
        maxWidth: 1200,
        height: '90vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
      }}>
        {/* Header */}
        <div style={{
          padding: '12px 20px',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h2 style={{ fontSize: '16px', fontWeight: 600 }}>{screen.title}</h2>
            <div style={{ display: 'flex', gap: 2, background: '#f1f5f9', borderRadius: '6px', padding: 2 }}>
              <button
                onClick={() => setViewMode('preview')}
                style={{
                  padding: '4px 12px', fontSize: '12px', borderRadius: '4px', border: 'none', cursor: 'pointer',
                  background: viewMode === 'preview' ? 'white' : 'transparent',
                  color: viewMode === 'preview' ? '#1e293b' : '#94a3b8',
                }}
              >
                Preview
              </button>
              <button
                onClick={() => setViewMode('code')}
                style={{
                  padding: '4px 12px', fontSize: '12px', borderRadius: '4px', border: 'none', cursor: 'pointer',
                  background: viewMode === 'code' ? 'white' : 'transparent',
                  color: viewMode === 'code' ? '#1e293b' : '#94a3b8',
                }}
              >
                Code
              </button>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', color: '#94a3b8', padding: '4px 8px' }}
          >
            x
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto' }}>
          {viewMode === 'preview' ? (
            <iframe
              srcDoc={sanitizeForIframe(screen.html)}
              style={{ width: '100%', height: '100%', border: 'none' }}
              title={screen.title}
              sandbox="allow-same-origin"
            />
          ) : (
            <pre style={{
              padding: 20,
              fontSize: '13px',
              fontFamily: 'monospace',
              color: '#1e293b',
              whiteSpace: 'pre-wrap',
              overflow: 'auto',
              background: '#f8fafc',
              margin: 0,
              height: '100%',
            }}>
              {screen.html}
            </pre>
          )}
        </div>

        {/* Edit bar */}
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          gap: 8,
        }}>
          <input
            value={editInstruction}
            onChange={(e) => setEditInstruction(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleEdit(); }}
            placeholder="Describe edits (e.g., 'Make the header dark mode', 'Add a sidebar')"
            style={{
              flex: 1,
              padding: '8px 14px',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '14px',
              outline: 'none',
            }}
          />
          <button
            onClick={handleEdit}
            disabled={isEditing || !editInstruction.trim()}
            style={{
              padding: '8px 20px',
              background: '#3B82F6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: isEditing ? 'wait' : 'pointer',
              fontSize: '14px',
              fontWeight: 500,
            }}
          >
            {isEditing ? 'Editing...' : 'Apply Edit'}
          </button>
        </div>
      </div>
    </div>
  );
}
