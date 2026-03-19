'use client';

import { useState } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { exportProject, exportAsSite, ExportResult } from '@/lib/export-pipeline';

export default function ExportPanel() {
  const screens = useProjectStore(s => Object.values(s.screens));
  const designSystem = useProjectStore(s => s.designSystem);
  const [format, setFormat] = useState<'html' | 'react' | 'json-tokens' | 'css-variables' | 'site'>('html');
  const [exportResults, setExportResults] = useState<ExportResult[]>([]);

  const handleExport = () => {
    if (screens.length === 0) return;

    let results: ExportResult[];

    if (format === 'site') {
      const routeMap: Record<string, string> = {};
      screens.forEach((s, i) => {
        routeMap[s.id] = i === 0 ? '/' : `/${s.title.toLowerCase().replace(/\s+/g, '-')}`;
      });
      results = exportAsSite(screens, designSystem, routeMap);
    } else {
      results = exportProject(screens, designSystem, {
        format: format as 'html' | 'react' | 'json-tokens' | 'css-variables',
        includeDesignSystem: true,
      });
    }

    setExportResults(results);
  };

  const handleDownload = (result: ExportResult) => {
    const blob = new Blob([result.content], { type: result.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAll = () => {
    exportResults.forEach(r => handleDownload(r));
  };

  const formats = [
    { value: 'html', label: 'HTML/CSS', desc: 'Static HTML files' },
    { value: 'react', label: 'React', desc: 'TSX components' },
    { value: 'json-tokens', label: 'JSON Tokens', desc: 'Design tokens' },
    { value: 'css-variables', label: 'CSS Vars', desc: 'CSS custom props' },
    { value: 'site', label: 'Full Site', desc: 'Next.js project' },
  ];

  return (
    <div style={{ padding: 16, overflow: 'auto', height: '100%' }}>
      <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: 16 }}>Export</h3>

      {screens.length === 0 ? (
        <p style={{ fontSize: '13px', color: '#94a3b8', textAlign: 'center', marginTop: 32 }}>
          Generate some screens first to export
        </p>
      ) : (
        <>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: 12 }}>
            {screens.length} screen(s) available
          </div>

          {/* Format selector */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
            {formats.map(f => (
              <button
                key={f.value}
                onClick={() => setFormat(f.value as typeof format)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: format === f.value ? '2px solid #3B82F6' : '1px solid #e2e8f0',
                  background: format === f.value ? '#EFF6FF' : 'white',
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: '13px', fontWeight: 500, color: '#1e293b' }}>{f.label}</span>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>{f.desc}</span>
              </button>
            ))}
          </div>

          <button
            onClick={handleExport}
            style={{
              width: '100%',
              padding: '10px',
              background: '#3B82F6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 500,
              marginBottom: 16,
            }}
          >
            Export as {formats.find(f => f.value === format)?.label}
          </button>

          {/* Results */}
          {exportResults.length > 0 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: '12px', fontWeight: 500 }}>
                  {exportResults.length} file(s) generated
                </span>
                <button
                  onClick={handleDownloadAll}
                  style={{
                    fontSize: '11px',
                    color: '#3B82F6',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Download All
                </button>
              </div>

              {exportResults.map((result, i) => (
                <div
                  key={i}
                  onClick={() => handleDownload(result)}
                  style={{
                    padding: '8px 12px',
                    marginBottom: 6,
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ fontWeight: 500, color: '#1e293b' }}>{result.filename}</span>
                  <span style={{ color: '#94a3b8', fontSize: '10px' }}>
                    {(result.content.length / 1024).toFixed(1)}KB
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
