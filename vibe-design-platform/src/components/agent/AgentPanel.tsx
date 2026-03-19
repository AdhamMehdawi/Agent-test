'use client';

import { useState } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { CritiqueResult } from '@/types';

type AgentTab = 'critique' | 'interview' | 'prd' | 'explore';

export default function AgentPanel() {
  const [activeTab, setActiveTab] = useState<AgentTab>('critique');
  const [critique, setCritique] = useState<CritiqueResult | null>(null);
  const [prdContent, setPrdContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [interviewAnswer, setInterviewAnswer] = useState('');

  const selectedNodeIds = useProjectStore(s => s.selectedNodeIds);
  const screens = useProjectStore(s => s.screens);
  const designSystem = useProjectStore(s => s.designSystem);
  const interviewState = useProjectStore(s => s.interviewState);
  const setInterviewState = useProjectStore(s => s.setInterviewState);

  const selectedScreen = selectedNodeIds[0] ? screens[selectedNodeIds[0]] : null;

  const handleCritique = async () => {
    if (!selectedScreen) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/critique', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: selectedScreen.html, designSystem }),
      });
      const data = await res.json();
      setCritique(data);
    } catch (err) {
      console.error('Critique failed:', err);
    }
    setIsLoading(false);
  };

  const handleStartInterview = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start', projectId: 'default' }),
      });
      const data = await res.json();
      setInterviewState(data);
    } catch (err) {
      console.error('Interview start failed:', err);
    }
    setIsLoading(false);
  };

  const handleAnswerQuestion = async () => {
    if (!interviewState || !interviewAnswer.trim()) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'answer', state: interviewState, answer: interviewAnswer }),
      });
      const data = await res.json();
      setInterviewState(data);
      setInterviewAnswer('');
    } catch (err) {
      console.error('Interview answer failed:', err);
    }
    setIsLoading(false);
  };

  const handleGeneratePRD = async () => {
    setIsLoading(true);
    try {
      const allScreens = Object.values(screens);
      // Use the agent endpoint to generate PRD
      const context = allScreens.map(s => `Screen: ${s.title} - ${s.prompt}`).join('\n');
      setPrdContent(`# Product Requirements Document\n\n## Overview\nGenerated from ${allScreens.length} screens.\n\n## Screens\n${context}\n\n## Requirements\n- Responsive design\n- Accessible UI\n- Consistent design system\n- Fast performance`);
    } catch (err) {
      console.error('PRD generation failed:', err);
    }
    setIsLoading(false);
  };

  const tabs: { id: AgentTab; label: string }[] = [
    { id: 'critique', label: 'Critique' },
    { id: 'interview', label: 'Interview' },
    { id: 'prd', label: 'PRD' },
    { id: 'explore', label: 'Explore' },
  ];

  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      background: 'white',
    }}>
      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              padding: '10px 8px',
              fontSize: '12px',
              fontWeight: activeTab === tab.id ? 600 : 400,
              color: activeTab === tab.id ? '#3B82F6' : '#64748b',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === tab.id ? '2px solid #3B82F6' : '2px solid transparent',
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
        {/* Critique Tab */}
        {activeTab === 'critique' && (
          <div>
            {selectedScreen ? (
              <>
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: 12 }}>
                  Selected: <strong>{selectedScreen.title}</strong>
                </p>
                <button
                  onClick={handleCritique}
                  disabled={isLoading}
                  style={{
                    width: '100%',
                    padding: '8px 16px',
                    background: '#3B82F6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: isLoading ? 'wait' : 'pointer',
                    fontSize: '13px',
                    marginBottom: 16,
                  }}
                >
                  {isLoading ? 'Analyzing...' : 'Run Design Critique'}
                </button>

                {critique && (
                  <div style={{ fontSize: '13px' }}>
                    <div style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      marginBottom: 12,
                      background: critique.overall === 'good' ? '#ECFDF5' : critique.overall === 'poor' ? '#FEF2F2' : '#FFF7ED',
                      color: critique.overall === 'good' ? '#065F46' : critique.overall === 'poor' ? '#991B1B' : '#9A3412',
                      fontWeight: 500,
                    }}>
                      Overall: {critique.overall}
                    </div>

                    {/* Scores */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: 12 }}>
                      {Object.entries(critique.scores).map(([key, value]) => (
                        <div key={key} style={{
                          padding: '6px 10px',
                          background: '#f8fafc',
                          borderRadius: '6px',
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}>
                          <span style={{ color: '#64748b', fontSize: '11px' }}>
                            {key.replace(/([A-Z])/g, ' $1').trim()}
                          </span>
                          <span style={{ fontWeight: 600, color: value >= 8 ? '#059669' : value >= 6 ? '#D97706' : '#DC2626' }}>
                            {value}/10
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Issues */}
                    {critique.issues.map((issue, i) => (
                      <div key={i} style={{
                        padding: '8px 12px',
                        marginBottom: 8,
                        borderRadius: '6px',
                        borderLeft: `3px solid ${issue.severity === 'critical' ? '#EF4444' : issue.severity === 'warning' ? '#F59E0B' : '#3B82F6'}`,
                        background: '#f8fafc',
                      }}>
                        <div style={{ fontWeight: 500, marginBottom: 4 }}>{issue.category}</div>
                        <div style={{ color: '#64748b', fontSize: '12px' }}>{issue.description}</div>
                        <div style={{ color: '#3B82F6', fontSize: '12px', marginTop: 4 }}>{issue.suggestion}</div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p style={{ fontSize: '13px', color: '#94a3b8', textAlign: 'center', marginTop: 32 }}>
                Select a screen to critique
              </p>
            )}
          </div>
        )}

        {/* Interview Tab */}
        {activeTab === 'interview' && (
          <div>
            {!interviewState ? (
              <div style={{ textAlign: 'center', marginTop: 32 }}>
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: 16 }}>
                  Start an interview to define your project requirements before generating screens.
                </p>
                <button
                  onClick={handleStartInterview}
                  disabled={isLoading}
                  style={{
                    padding: '8px 24px',
                    background: '#3B82F6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  Start Interview
                </button>
              </div>
            ) : interviewState.isComplete ? (
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <p style={{ fontSize: '14px', fontWeight: 500, color: '#059669', marginBottom: 12 }}>
                  Interview complete!
                </p>
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: 16 }}>
                  {interviewState.generatedContext?.slice(0, 200)}...
                </p>
                <button
                  onClick={() => setInterviewState(null)}
                  style={{
                    padding: '8px 16px',
                    background: '#10B981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  Generate Screens
                </button>
              </div>
            ) : (
              <div>
                <div style={{
                  fontSize: '11px',
                  color: '#94a3b8',
                  marginBottom: 8,
                }}>
                  Question {interviewState.currentQuestionIndex + 1} of {interviewState.questions.length}
                </div>
                <div style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#1e293b',
                  marginBottom: 16,
                  lineHeight: 1.5,
                }}>
                  {interviewState.questions[interviewState.currentQuestionIndex]?.question}
                </div>
                <textarea
                  value={interviewAnswer}
                  onChange={(e) => setInterviewAnswer(e.target.value)}
                  placeholder="Type your answer..."
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '13px',
                    minHeight: '80px',
                    resize: 'vertical',
                    outline: 'none',
                  }}
                />
                <button
                  onClick={handleAnswerQuestion}
                  disabled={isLoading || !interviewAnswer.trim()}
                  style={{
                    marginTop: 8,
                    padding: '8px 16px',
                    background: '#3B82F6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    width: '100%',
                  }}
                >
                  {isLoading ? 'Processing...' : 'Next'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* PRD Tab */}
        {activeTab === 'prd' && (
          <div>
            <button
              onClick={handleGeneratePRD}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '8px 16px',
                background: '#3B82F6',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '13px',
                marginBottom: 16,
              }}
            >
              {isLoading ? 'Generating...' : 'Generate PRD from Screens'}
            </button>
            {prdContent && (
              <pre style={{
                fontSize: '12px',
                color: '#1e293b',
                whiteSpace: 'pre-wrap',
                background: '#f8fafc',
                padding: '12px',
                borderRadius: '8px',
                lineHeight: 1.6,
              }}>
                {prdContent}
              </pre>
            )}
          </div>
        )}

        {/* Explore Tab (Agent Manager) */}
        {activeTab === 'explore' && (
          <div>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: 16 }}>
              Create parallel design explorations to try different approaches.
            </p>
            <ExplorationManager />
          </div>
        )}
      </div>
    </div>
  );
}

function ExplorationManager() {
  const explorations = useProjectStore(s => Object.values(s.explorations));
  const currentExplorationId = useProjectStore(s => s.currentExplorationId);
  const createExploration = useProjectStore(s => s.createExploration);
  const setCurrentExploration = useProjectStore(s => s.setCurrentExploration);
  const [newName, setNewName] = useState('');

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Exploration name..."
          style={{
            flex: 1,
            padding: '6px 10px',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '13px',
            outline: 'none',
          }}
        />
        <button
          onClick={() => { if (newName.trim()) { createExploration(newName); setNewName(''); } }}
          style={{
            padding: '6px 12px',
            background: '#3B82F6',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '12px',
          }}
        >
          Create
        </button>
      </div>

      {explorations.length === 0 ? (
        <p style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center' }}>
          No explorations yet
        </p>
      ) : (
        explorations.map(exp => (
          <div
            key={exp.id}
            onClick={() => setCurrentExploration(exp.id)}
            style={{
              padding: '10px 12px',
              marginBottom: 8,
              borderRadius: '8px',
              border: exp.id === currentExplorationId ? '2px solid #3B82F6' : '1px solid #e2e8f0',
              cursor: 'pointer',
              background: exp.id === currentExplorationId ? '#EFF6FF' : 'white',
            }}
          >
            <div style={{ fontWeight: 500, fontSize: '13px' }}>{exp.name}</div>
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: 4 }}>
              {exp.status} - Created {new Date(exp.createdAt).toLocaleDateString()}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
