'use client';

import { useState, useEffect } from 'react';
import { useProjectStore } from '@/stores/project-store';
import InfiniteCanvas from '@/components/canvas/InfiniteCanvas';
import PromptBar from '@/components/PromptBar';
import ScreenDetailModal from '@/components/ScreenDetailModal';
import PrototypePreview from '@/components/prototype/PrototypePreview';
import AgentPanel from '@/components/agent/AgentPanel';
import DesignSystemPanel from '@/components/design-system/DesignSystemPanel';
import ExportPanel from '@/components/export/ExportPanel';
import VoiceControl from '@/components/voice/VoiceControl';

type SidebarTab = 'agent' | 'design' | 'export' | 'voice';

export default function Home() {
  const [selectedScreenId, setSelectedScreenId] = useState<string | null>(null);
  const [showPrototype, setShowPrototype] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('agent');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const createProject = useProjectStore(s => s.createProject);
  const currentProjectId = useProjectStore(s => s.currentProjectId);
  const screens = useProjectStore(s => Object.values(s.screens));
  const isGenerating = useProjectStore(s => s.isGenerating);

  // Create a default project on mount
  useEffect(() => {
    if (!currentProjectId) {
      createProject('My Design Project');
    }
  }, [currentProjectId, createProject]);

  const sidebarTabs: { id: SidebarTab; label: string; icon: string }[] = [
    { id: 'agent', label: 'Agent', icon: 'A' },
    { id: 'design', label: 'Design', icon: 'D' },
    { id: 'export', label: 'Export', icon: 'E' },
    { id: 'voice', label: 'Voice', icon: 'V' },
  ];

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Top toolbar */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 48,
        background: 'white',
        borderBottom: '1px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        zIndex: 50,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 28,
            height: 28,
            background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '14px',
            fontWeight: 700,
          }}>
            V
          </div>
          <span style={{ fontWeight: 600, fontSize: '15px', color: '#1e293b' }}>
            Vibe Design Platform
          </span>
          {isGenerating && (
            <span style={{
              fontSize: '12px',
              color: '#3B82F6',
              background: '#EFF6FF',
              padding: '2px 10px',
              borderRadius: '10px',
              fontWeight: 500,
            }}>
              Generating...
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>
            {screens.length} screen(s)
          </span>
          <button
            onClick={() => setShowPrototype(true)}
            disabled={screens.length === 0}
            style={{
              padding: '6px 16px',
              background: screens.length > 0 ? '#10B981' : '#e2e8f0',
              color: screens.length > 0 ? 'white' : '#94a3b8',
              border: 'none',
              borderRadius: '8px',
              cursor: screens.length > 0 ? 'pointer' : 'default',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            Preview Prototype
          </button>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              padding: '6px 12px',
              background: '#f1f5f9',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '13px',
              color: '#475569',
            }}
          >
            {sidebarOpen ? 'Hide Panel' : 'Show Panel'}
          </button>
        </div>
      </div>

      {/* Main canvas area */}
      <div style={{
        flex: 1,
        marginTop: 48,
        position: 'relative',
      }}>
        <InfiniteCanvas
          onScreenSelect={(id) => {
            useProjectStore.getState().setSelectedNodes([id]);
          }}
          onScreenDoubleClick={(id) => setSelectedScreenId(id)}
        />
        <PromptBar />
      </div>

      {/* Right sidebar */}
      {sidebarOpen && (
        <div style={{
          width: 320,
          marginTop: 48,
          borderLeft: '1px solid #e2e8f0',
          background: 'white',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}>
          {/* Sidebar tab selector */}
          <div style={{
            display: 'flex',
            borderBottom: '1px solid #e2e8f0',
          }}>
            {sidebarTabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setSidebarTab(tab.id)}
                style={{
                  flex: 1,
                  padding: '10px 4px',
                  fontSize: '11px',
                  fontWeight: sidebarTab === tab.id ? 600 : 400,
                  color: sidebarTab === tab.id ? '#3B82F6' : '#94a3b8',
                  background: 'none',
                  border: 'none',
                  borderBottom: sidebarTab === tab.id ? '2px solid #3B82F6' : '2px solid transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <span style={{
                  width: 24,
                  height: 24,
                  borderRadius: '6px',
                  background: sidebarTab === tab.id ? '#EFF6FF' : '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 600,
                }}>
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sidebar content */}
          <div style={{ flex: 1, overflow: 'auto' }}>
            {sidebarTab === 'agent' && <AgentPanel />}
            {sidebarTab === 'design' && <DesignSystemPanel />}
            {sidebarTab === 'export' && <ExportPanel />}
            {sidebarTab === 'voice' && <VoiceControl />}
          </div>
        </div>
      )}

      {/* Modals */}
      {selectedScreenId && (
        <ScreenDetailModal
          screenId={selectedScreenId}
          onClose={() => setSelectedScreenId(null)}
        />
      )}

      {showPrototype && screens.length > 0 && (
        <PrototypePreview onClose={() => setShowPrototype(false)} />
      )}
    </div>
  );
}
