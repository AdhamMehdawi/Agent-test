'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { VoiceCommand } from '@/types';

export default function VoiceControl() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [commands, setCommands] = useState<VoiceCommand[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const recognitionRef = useRef<ReturnType<typeof createRecognition> | null>(null);

  const screens = useProjectStore(s => Object.values(s.screens));
  const selectedNodeIds = useProjectStore(s => s.selectedNodeIds);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setIsSupported(!!SR);
    }
  }, []);

  const processVoiceCommand = useCallback(async (text: string) => {
    setIsProcessing(true);
    try {
      const selectedScreens = selectedNodeIds
        .map(id => screens.find(s => s.id === id))
        .filter(Boolean);

      const res = await fetch('/api/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: text,
          canvasContext: {
            selectedScreens,
            viewportCenter: 'center',
          },
        }),
      });

      const data = await res.json();
      if (data.commands) {
        setCommands(prev => [...data.commands, ...prev].slice(0, 10));
      }
    } catch (err) {
      console.error('Voice processing failed:', err);
    }
    setIsProcessing(false);
  }, [selectedNodeIds, screens]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      if (transcript.trim()) {
        processVoiceCommand(transcript);
      }
    } else {
      const rec = createRecognition();
      if (!rec) return;
      recognitionRef.current = rec;

      rec.onResult((text, isFinal) => {
        setTranscript(text);
        if (isFinal) {
          processVoiceCommand(text);
          setTranscript('');
        }
      });

      rec.onError((error) => {
        console.error('Speech recognition error:', error);
        setIsListening(false);
      });

      rec.start();
      setIsListening(true);
      setTranscript('');
    }
  }, [isListening, transcript, processVoiceCommand]);

  if (!isSupported) {
    return (
      <div style={{
        padding: '8px 12px',
        fontSize: '12px',
        color: '#94a3b8',
        textAlign: 'center',
      }}>
        Voice input not supported in this browser
      </div>
    );
  }

  return (
    <div style={{ padding: '8px' }}>
      {/* Voice button */}
      <button
        onClick={toggleListening}
        disabled={isProcessing}
        style={{
          width: '100%',
          padding: '10px 16px',
          background: isListening ? '#EF4444' : '#1e293b',
          color: 'white',
          border: 'none',
          borderRadius: '10px',
          cursor: 'pointer',
          fontSize: '13px',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          transition: 'all 0.2s',
        }}
      >
        <span style={{
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: isListening ? 'white' : '#3B82F6',
          animation: isListening ? 'pulse 1s infinite' : 'none',
        }} />
        {isListening ? 'Stop Listening' : isProcessing ? 'Processing...' : 'Voice Command'}
      </button>

      {/* Live transcript */}
      {transcript && (
        <div style={{
          marginTop: 8,
          padding: '8px 12px',
          background: '#f0f4f8',
          borderRadius: '8px',
          fontSize: '13px',
          color: '#475569',
          fontStyle: 'italic',
        }}>
          {transcript}
        </div>
      )}

      {/* Command history */}
      {commands.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>
            Recent Commands
          </div>
          {commands.slice(0, 5).map((cmd, i) => (
            <div key={i} style={{
              padding: '6px 10px',
              marginBottom: 4,
              borderRadius: '6px',
              background: '#f8fafc',
              fontSize: '12px',
              display: 'flex',
              justifyContent: 'space-between',
            }}>
              <span style={{ color: '#475569' }}>{cmd.transcript.slice(0, 40)}</span>
              <span style={{
                color: '#3B82F6',
                fontWeight: 500,
                fontSize: '11px',
              }}>
                {cmd.intent}
              </span>
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}

function createRecognition() {
  if (typeof window === 'undefined') return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) return null;

  const recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  let resultCb: ((text: string, isFinal: boolean) => void) | null = null;
  let errorCb: ((error: string) => void) | null = null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recognition.onresult = (event: any) => {
    const last = event.results[event.results.length - 1];
    resultCb?.(last[0].transcript, last.isFinal);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recognition.onerror = (event: any) => {
    errorCb?.(event.error);
  };

  return {
    start: () => recognition.start(),
    stop: () => recognition.stop(),
    onResult: (cb: (text: string, isFinal: boolean) => void) => { resultCb = cb; },
    onError: (cb: (error: string) => void) => { errorCb = cb; },
  };
}
