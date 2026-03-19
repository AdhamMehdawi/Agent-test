'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { Screen, PrototypeLink } from '@/types';
import { injectPrototypeScript, DEVICE_FRAMES, DeviceType } from '@/lib/prototype-engine';

interface PrototypePreviewProps {
  onClose: () => void;
}

export default function PrototypePreview({ onClose }: PrototypePreviewProps) {
  const screens = useProjectStore(s => Object.values(s.screens));
  const links = useProjectStore(s => Object.values(s.links));
  const addScreen = useProjectStore(s => s.addScreen);
  const addLink = useProjectStore(s => s.addLink);

  const [currentScreenId, setCurrentScreenId] = useState(screens[0]?.id || '');
  const [history, setHistory] = useState<string[]>([screens[0]?.id || '']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [device, setDevice] = useState<DeviceType>('desktop');
  const [transition, setTransition] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const currentScreen = screens.find(s => s.id === currentScreenId);
  const deviceFrame = DEVICE_FRAMES[device];

  const navigateTo = useCallback((screenId: string, transitionType?: string) => {
    if (transitionType) {
      setTransition(transitionType);
      setTimeout(() => setTransition(null), 300);
    }
    setCurrentScreenId(screenId);
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(screenId);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const goBack = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setCurrentScreenId(history[newIndex]);
    }
  }, [historyIndex, history]);

  // Listen for prototype navigation messages from iframe
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      const { type, targetScreenId, linkName, elementText, transition: transType } = event.data;

      if (type === 'prototype-navigate-to' && targetScreenId) {
        navigateTo(targetScreenId, transType);
      }

      if (type === 'prototype-navigate' && linkName) {
        // Find screen by link name or title
        const target = screens.find(
          s => s.title.toLowerCase().includes(linkName.toLowerCase())
        );
        if (target) {
          navigateTo(target.id);
        }
      }

      if (type === 'prototype-unmapped-click') {
        // Auto-generate next screen
        try {
          const res = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'next-screen',
              currentScreenHTML: currentScreen?.html,
              clickedElement: elementText,
              prompt: `Next screen after clicking "${elementText}"`,
            }),
          });
          const data = await res.json();
          if (data.html) {
            const newScreen: Screen = {
              id: data.screenId,
              projectId: currentScreen?.projectId || 'default',
              title: data.title || `After: ${elementText}`,
              html: data.html,
              canvasX: (currentScreen?.canvasX || 0) + 500,
              canvasY: currentScreen?.canvasY || 0,
              canvasW: 1280,
              canvasH: 800,
              prompt: `Auto-generated from click on "${elementText}"`,
              createdAt: new Date().toISOString(),
            };
            addScreen(newScreen);

            const link: PrototypeLink = {
              id: `link-${Date.now()}`,
              projectId: currentScreen?.projectId || 'default',
              sourceScreenId: currentScreenId,
              targetScreenId: data.screenId,
              triggerSelector: event.data.elementSelector || '',
              transitionType: 'slide',
            };
            addLink(link);

            navigateTo(data.screenId, 'slide');
          }
        } catch (err) {
          console.error('Failed to auto-generate next screen:', err);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [currentScreenId, currentScreen, screens, navigateTo, addScreen, addLink]);

  if (!currentScreen) return null;

  const injectedHTML = injectPrototypeScript(currentScreen.html, links, currentScreenId);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.85)',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          position: 'absolute',
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(30,41,59,0.95)',
          borderRadius: '12px',
          padding: '8px 16px',
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          backdropFilter: 'blur(8px)',
        }}
      >
        <button
          onClick={goBack}
          disabled={historyIndex <= 0}
          style={{
            background: 'none',
            border: 'none',
            color: historyIndex <= 0 ? '#475569' : 'white',
            cursor: historyIndex <= 0 ? 'default' : 'pointer',
            fontSize: '18px',
            padding: '4px 8px',
          }}
        >
          &lt;
        </button>

        <span style={{ color: '#94a3b8', fontSize: '13px' }}>
          {currentScreen.title}
        </span>

        {/* Device selector */}
        <select
          value={device}
          onChange={(e) => setDevice(e.target.value as DeviceType)}
          style={{
            background: '#1e293b',
            color: 'white',
            border: '1px solid #475569',
            borderRadius: '6px',
            padding: '4px 8px',
            fontSize: '12px',
            cursor: 'pointer',
          }}
        >
          {Object.entries(DEVICE_FRAMES).map(([key, frame]) => (
            <option key={key} value={key}>{frame.name}</option>
          ))}
        </select>

        {/* Screen selector */}
        <select
          value={currentScreenId}
          onChange={(e) => navigateTo(e.target.value)}
          style={{
            background: '#1e293b',
            color: 'white',
            border: '1px solid #475569',
            borderRadius: '6px',
            padding: '4px 8px',
            fontSize: '12px',
            cursor: 'pointer',
          }}
        >
          {screens.map(s => (
            <option key={s.id} value={s.id}>{s.title}</option>
          ))}
        </select>

        <button
          onClick={onClose}
          style={{
            background: '#EF4444',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            padding: '4px 12px',
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          Close
        </button>
      </div>

      {/* Device frame */}
      <div
        style={{
          width: deviceFrame.width * deviceFrame.scale,
          height: deviceFrame.height * deviceFrame.scale,
          background: '#1a1a2e',
          borderRadius: device.includes('iphone') || device.includes('pixel') ? '32px' : '8px',
          padding: device.includes('iphone') || device.includes('pixel') ? '12px' : '4px',
          boxShadow: '0 0 60px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          transition: 'all 0.3s',
        }}
      >
        <iframe
          ref={iframeRef}
          srcDoc={injectedHTML}
          style={{
            width: deviceFrame.width,
            height: deviceFrame.height,
            border: 'none',
            borderRadius: device.includes('iphone') || device.includes('pixel') ? '24px' : '4px',
            transform: `scale(${deviceFrame.scale})`,
            transformOrigin: 'top left',
            transition: transition ? 'transform 0.3s, opacity 0.3s' : 'none',
            opacity: transition ? 0.95 : 1,
          }}
          title="Prototype preview"
          sandbox="allow-scripts allow-same-origin"
        />
      </div>
    </div>
  );
}
