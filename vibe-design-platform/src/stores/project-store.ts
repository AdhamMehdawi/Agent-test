// ============================================================
// Global State Store (Zustand + Immer)
// Manages projects, screens, explorations, and canvas state
// ============================================================

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { v4 as uuid } from 'uuid';
import {
  Project,
  Screen,
  Exploration,
  PrototypeLink,
  DesignSystem,
  CanvasNode,
  InterviewState,
} from '@/types';

interface HistoryEntry {
  screens: Record<string, Screen>;
  links: Record<string, PrototypeLink>;
}

interface ProjectStore {
  // Projects
  projects: Record<string, Project>;
  currentProjectId: string | null;

  // Screens
  screens: Record<string, Screen>;

  // Explorations
  explorations: Record<string, Exploration>;
  currentExplorationId: string | null;

  // Prototype links
  links: Record<string, PrototypeLink>;

  // Canvas state
  canvasNodes: Record<string, CanvasNode>;
  selectedNodeIds: string[];
  canvasViewport: { x: number; y: number; zoom: number };

  // Design system
  designSystem: DesignSystem | null;

  // UI state
  isGenerating: boolean;
  streamingHTML: string;
  activePrototypeScreenId: string | null;
  interviewState: InterviewState | null;

  // Undo/Redo
  history: HistoryEntry[];
  historyIndex: number;

  // Actions - Projects
  createProject: (title: string) => string;
  setCurrentProject: (id: string) => void;
  updateProjectDesignMd: (id: string, md: string) => void;

  // Actions - Screens
  addScreen: (screen: Screen) => void;
  updateScreen: (id: string, updates: Partial<Screen>) => void;
  removeScreen: (id: string) => void;

  // Actions - Explorations
  createExploration: (name: string) => string;
  setCurrentExploration: (id: string | null) => void;

  // Actions - Links
  addLink: (link: PrototypeLink) => void;
  removeLink: (id: string) => void;

  // Actions - Canvas
  setSelectedNodes: (ids: string[]) => void;
  updateViewport: (viewport: { x: number; y: number; zoom: number }) => void;
  addCanvasNode: (node: CanvasNode) => void;
  updateCanvasNode: (id: string, updates: Partial<CanvasNode>) => void;

  // Actions - Design System
  setDesignSystem: (ds: DesignSystem | null) => void;

  // Actions - UI State
  setIsGenerating: (v: boolean) => void;
  setStreamingHTML: (html: string) => void;
  setActivePrototypeScreen: (id: string | null) => void;
  setInterviewState: (state: InterviewState | null) => void;

  // Actions - History
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;

  // Getters
  getCurrentProject: () => Project | null;
  getProjectScreens: (projectId: string) => Screen[];
  getScreenLinks: (screenId: string) => PrototypeLink[];
}

export const useProjectStore = create<ProjectStore>()(
  immer((set, get) => ({
    projects: {},
    currentProjectId: null,
    screens: {},
    explorations: {},
    currentExplorationId: null,
    links: {},
    canvasNodes: {},
    selectedNodeIds: [],
    canvasViewport: { x: 0, y: 0, zoom: 1 },
    designSystem: null,
    isGenerating: false,
    streamingHTML: '',
    activePrototypeScreenId: null,
    interviewState: null,
    history: [],
    historyIndex: -1,

    createProject: (title) => {
      const id = uuid();
      set((s) => {
        s.projects[id] = {
          id,
          userId: 'local-user',
          title,
          designMd: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        s.currentProjectId = id;
      });
      return id;
    },

    setCurrentProject: (id) => set((s) => { s.currentProjectId = id; }),

    updateProjectDesignMd: (id, md) => set((s) => {
      if (s.projects[id]) {
        s.projects[id].designMd = md;
        s.projects[id].updatedAt = new Date().toISOString();
      }
    }),

    addScreen: (screen) => set((s) => {
      s.screens[screen.id] = screen;
      s.canvasNodes[screen.id] = {
        id: screen.id,
        type: 'screen',
        x: screen.canvasX,
        y: screen.canvasY,
        w: screen.canvasW,
        h: screen.canvasH,
        content: screen.html,
      };
    }),

    updateScreen: (id, updates) => set((s) => {
      if (s.screens[id]) {
        Object.assign(s.screens[id], updates);
        if (updates.html && s.canvasNodes[id]) {
          s.canvasNodes[id].content = updates.html;
        }
      }
    }),

    removeScreen: (id) => set((s) => {
      delete s.screens[id];
      delete s.canvasNodes[id];
      // Remove associated links
      Object.keys(s.links).forEach((linkId) => {
        if (s.links[linkId].sourceScreenId === id || s.links[linkId].targetScreenId === id) {
          delete s.links[linkId];
        }
      });
    }),

    createExploration: (name) => {
      const id = uuid();
      const state = get();
      set((s) => {
        s.explorations[id] = {
          id,
          projectId: state.currentProjectId || '',
          name,
          status: 'active',
          llmHistory: [],
          createdAt: new Date().toISOString(),
        };
        s.currentExplorationId = id;
      });
      return id;
    },

    setCurrentExploration: (id) => set((s) => { s.currentExplorationId = id; }),

    addLink: (link) => set((s) => { s.links[link.id] = link; }),

    removeLink: (id) => set((s) => { delete s.links[id]; }),

    setSelectedNodes: (ids) => set((s) => { s.selectedNodeIds = ids; }),

    updateViewport: (viewport) => set((s) => { s.canvasViewport = viewport; }),

    addCanvasNode: (node) => set((s) => { s.canvasNodes[node.id] = node; }),

    updateCanvasNode: (id, updates) => set((s) => {
      if (s.canvasNodes[id]) {
        Object.assign(s.canvasNodes[id], updates);
      }
    }),

    setDesignSystem: (ds) => set((s) => { s.designSystem = ds; }),

    setIsGenerating: (v) => set((s) => { s.isGenerating = v; }),

    setStreamingHTML: (html) => set((s) => { s.streamingHTML = html; }),

    setActivePrototypeScreen: (id) => set((s) => { s.activePrototypeScreenId = id; }),

    setInterviewState: (state) => set((s) => { s.interviewState = state; }),

    pushHistory: () => set((s) => {
      const entry: HistoryEntry = {
        screens: JSON.parse(JSON.stringify(s.screens)),
        links: JSON.parse(JSON.stringify(s.links)),
      };
      s.history = s.history.slice(0, s.historyIndex + 1);
      s.history.push(entry);
      s.historyIndex = s.history.length - 1;
    }),

    undo: () => set((s) => {
      if (s.historyIndex > 0) {
        s.historyIndex--;
        const entry = s.history[s.historyIndex];
        s.screens = entry.screens;
        s.links = entry.links;
      }
    }),

    redo: () => set((s) => {
      if (s.historyIndex < s.history.length - 1) {
        s.historyIndex++;
        const entry = s.history[s.historyIndex];
        s.screens = entry.screens;
        s.links = entry.links;
      }
    }),

    getCurrentProject: () => {
      const state = get();
      return state.currentProjectId ? state.projects[state.currentProjectId] || null : null;
    },

    getProjectScreens: (projectId) => {
      const state = get();
      return Object.values(state.screens).filter((s) => s.projectId === projectId);
    },

    getScreenLinks: (screenId) => {
      const state = get();
      return Object.values(state.links).filter((l) => l.sourceScreenId === screenId);
    },
  }))
);
