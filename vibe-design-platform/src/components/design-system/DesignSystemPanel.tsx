'use client';

import { useState } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { getDefaultDesignSystem, designSystemToMarkdown, parseDesignMd } from '@/lib/design-system';
import { DesignSystem } from '@/types';

export default function DesignSystemPanel() {
  const designSystem = useProjectStore(s => s.designSystem);
  const setDesignSystem = useProjectStore(s => s.setDesignSystem);
  const [editMode, setEditMode] = useState(false);
  const [mdContent, setMdContent] = useState('');

  const handleLoadDefault = () => {
    const ds = getDefaultDesignSystem();
    setDesignSystem(ds);
  };

  const handleEditAsMarkdown = () => {
    if (designSystem) {
      setMdContent(designSystemToMarkdown(designSystem));
      setEditMode(true);
    }
  };

  const handleSaveMarkdown = () => {
    const parsed = parseDesignMd(mdContent);
    setDesignSystem(parsed);
    setEditMode(false);
  };

  const handleColorChange = (key: string, value: string) => {
    if (!designSystem) return;
    const updated: DesignSystem = {
      ...designSystem,
      colors: { ...designSystem.colors, [key]: value },
    };
    setDesignSystem(updated);
  };

  if (editMode) {
    return (
      <div style={{ padding: 16, height: '100%', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: '13px', fontWeight: 600 }}>Edit DESIGN.md</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={() => setEditMode(false)}
              style={{ padding: '4px 10px', background: '#f1f5f9', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}
            >
              Cancel
            </button>
            <button
              onClick={handleSaveMarkdown}
              style={{ padding: '4px 10px', background: '#3B82F6', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}
            >
              Save
            </button>
          </div>
        </div>
        <textarea
          value={mdContent}
          onChange={(e) => setMdContent(e.target.value)}
          style={{
            flex: 1,
            padding: '8px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            fontSize: '12px',
            fontFamily: 'monospace',
            resize: 'none',
            outline: 'none',
          }}
        />
      </div>
    );
  }

  return (
    <div style={{ padding: 16, overflow: 'auto', height: '100%' }}>
      {!designSystem ? (
        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <p style={{ fontSize: '13px', color: '#64748b', marginBottom: 16 }}>
            No design system loaded. Load defaults or create one from an existing page.
          </p>
          <button
            onClick={handleLoadDefault}
            style={{
              padding: '8px 20px',
              background: '#3B82F6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            Load Default Design System
          </button>
        </div>
      ) : (
        <div>
          {/* Brand */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>
                {designSystem.brand.name}
              </h3>
              <button
                onClick={handleEditAsMarkdown}
                style={{ fontSize: '11px', color: '#3B82F6', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Edit as Markdown
              </button>
            </div>
            <div style={{ fontSize: '12px', color: '#64748b' }}>
              Voice: {designSystem.brand.voice.join(', ')}
            </div>
          </div>

          {/* Colors */}
          <div style={{ marginBottom: 20 }}>
            <h4 style={{ fontSize: '12px', fontWeight: 600, color: '#1e293b', marginBottom: 8 }}>
              Colors
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {Object.entries(designSystem.colors).map(([name, value]) => (
                <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="color"
                    value={value}
                    onChange={(e) => handleColorChange(name, e.target.value)}
                    style={{ width: 24, height: 24, border: 'none', cursor: 'pointer', borderRadius: 4 }}
                  />
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 500, color: '#475569' }}>{name}</div>
                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>{value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Typography */}
          <div style={{ marginBottom: 20 }}>
            <h4 style={{ fontSize: '12px', fontWeight: 600, color: '#1e293b', marginBottom: 8 }}>
              Typography
            </h4>
            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: 4 }}>
              {designSystem.typography.fontFamily}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {Object.entries(designSystem.typography.scale).map(([name, size]) => (
                <span key={name} style={{
                  padding: '2px 8px',
                  background: '#f1f5f9',
                  borderRadius: '4px',
                  fontSize: '11px',
                  color: '#475569',
                }}>
                  {name}: {size}
                </span>
              ))}
            </div>
          </div>

          {/* Spacing */}
          <div style={{ marginBottom: 20 }}>
            <h4 style={{ fontSize: '12px', fontWeight: 600, color: '#1e293b', marginBottom: 8 }}>
              Spacing Scale
            </h4>
            <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end' }}>
              {designSystem.spacing.map((sp, i) => (
                <div key={i} style={{ textAlign: 'center' }}>
                  <div style={{
                    width: parseInt(sp) || 8,
                    height: parseInt(sp) || 8,
                    background: '#3B82F6',
                    borderRadius: 2,
                    marginBottom: 4,
                    minWidth: 4,
                    minHeight: 4,
                  }} />
                  <span style={{ fontSize: '9px', color: '#94a3b8' }}>{sp}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Export buttons */}
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={() => {
                const md = designSystemToMarkdown(designSystem);
                downloadFile('DESIGN.md', md, 'text/markdown');
              }}
              style={{
                flex: 1,
                padding: '6px',
                fontSize: '11px',
                background: '#f1f5f9',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                cursor: 'pointer',
                color: '#475569',
              }}
            >
              Export .md
            </button>
            <button
              onClick={() => {
                downloadFile('design-tokens.json', JSON.stringify(designSystem, null, 2), 'application/json');
              }}
              style={{
                flex: 1,
                padding: '6px',
                fontSize: '11px',
                background: '#f1f5f9',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                cursor: 'pointer',
                color: '#475569',
              }}
            >
              Export JSON
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
