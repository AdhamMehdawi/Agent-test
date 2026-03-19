// ============================================================
// Vibe Design Platform - Core Types
// ============================================================

export interface Project {
  id: string;
  userId: string;
  title: string;
  designMd: string;
  createdAt: string;
  updatedAt: string;
}

export interface Screen {
  id: string;
  projectId: string;
  explorationId?: string;
  title: string;
  html: string;
  screenshotUrl?: string;
  canvasX: number;
  canvasY: number;
  canvasW: number;
  canvasH: number;
  prompt: string;
  createdAt: string;
}

export interface Exploration {
  id: string;
  projectId: string;
  name: string;
  status: 'active' | 'archived';
  llmHistory: LLMMessage[];
  createdAt: string;
}

export interface PrototypeLink {
  id: string;
  projectId: string;
  sourceScreenId: string;
  targetScreenId: string;
  triggerSelector: string;
  transitionType: 'slide' | 'fade' | 'none';
}

export interface DesignToken {
  id: string;
  projectId: string;
  category: 'color' | 'typography' | 'spacing' | 'component' | 'layout';
  name: string;
  value: string;
  metadata?: Record<string, unknown>;
}

export interface DesignSystem {
  brand: {
    name: string;
    voice: string[];
  };
  colors: Record<string, string>;
  typography: {
    fontFamily: string;
    scale: Record<string, string>;
    weights: Record<string, number>;
  };
  spacing: string[];
  components: Record<string, string>;
  layout: {
    maxWidth: string;
    columns: number;
    gutter: string;
    breakpoints: Record<string, string>;
  };
}

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GenerationRequest {
  prompt: string;
  projectId: string;
  designSystem?: DesignSystem;
  previousScreens?: string[];
  imageBase64?: string;
}

export interface GenerationResponse {
  html: string;
  screenId: string;
  title: string;
}

export interface CritiqueResult {
  overall: 'good' | 'needs-improvement' | 'poor';
  scores: {
    visualHierarchy: number;
    colorContrast: number;
    spacing: number;
    typography: number;
    accessibility: number;
    responsiveness: number;
  };
  issues: CritiqueIssue[];
  suggestions: string[];
}

export interface CritiqueIssue {
  severity: 'critical' | 'warning' | 'info';
  category: string;
  description: string;
  suggestion: string;
  selector?: string;
}

export interface VoiceCommand {
  transcript: string;
  intent: 'generate' | 'edit' | 'critique' | 'navigate' | 'prototype' | 'unknown';
  confidence: number;
  parameters: Record<string, string>;
}

export interface ExportOptions {
  format: 'html' | 'react' | 'json-tokens' | 'css-variables' | 'zip';
  screens?: string[];
  includeDesignSystem?: boolean;
}

export interface CanvasNode {
  id: string;
  type: 'screen' | 'image' | 'text' | 'code';
  x: number;
  y: number;
  w: number;
  h: number;
  content: string;
  metadata?: Record<string, unknown>;
}

export interface InterviewQuestion {
  id: string;
  question: string;
  category: 'product' | 'audience' | 'features' | 'design' | 'flow';
  followUp?: string[];
}

export interface InterviewState {
  projectId: string;
  questions: InterviewQuestion[];
  answers: Record<string, string>;
  currentQuestionIndex: number;
  isComplete: boolean;
  generatedContext?: string;
}
