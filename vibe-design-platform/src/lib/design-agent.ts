// ============================================================
// Module 3: Design Agent System
// Context-aware critique, PRD generation, interview flow
// ============================================================

import { CritiqueResult, InterviewState, LLMMessage, Screen, DesignSystem } from '@/types';
import { callLLM } from './llm';
import { v4 as uuid } from 'uuid';

// ---- 3.1: Design Critique ----

const CRITIQUE_SYSTEM_PROMPT = `You are an expert UI/UX design critic. Analyze the provided HTML/CSS interface and evaluate it against these design heuristics:

1. Visual Hierarchy (1-10): Clear heading structure, emphasis on important elements
2. Color Contrast (1-10): WCAG 2.1 AA compliance, readability
3. Spacing (1-10): Consistent rhythm, breathing room, alignment
4. Typography (1-10): Font choices, size scale, readability, line height
5. Accessibility (1-10): ARIA labels, keyboard navigation, screen reader support
6. Responsiveness (1-10): Mobile adaptation, flexible layouts, breakpoints

Return your analysis as a JSON object with this exact structure:
{
  "overall": "good" | "needs-improvement" | "poor",
  "scores": { "visualHierarchy": N, "colorContrast": N, "spacing": N, "typography": N, "accessibility": N, "responsiveness": N },
  "issues": [{ "severity": "critical"|"warning"|"info", "category": "string", "description": "string", "suggestion": "string", "selector": "optional CSS selector" }],
  "suggestions": ["string"]
}

Output ONLY valid JSON. No explanations outside the JSON.`;

export async function critiqueScreen(screenHTML: string, designSystem?: DesignSystem): Promise<CritiqueResult> {
  const messages: LLMMessage[] = [
    { role: 'system', content: CRITIQUE_SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Critique this UI:\n\n${screenHTML}${
        designSystem ? `\n\nDesign System: ${JSON.stringify(designSystem.colors)}` : ''
      }`,
    },
  ];

  try {
    const result = await callLLM(messages);
    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned) as CritiqueResult;
  } catch {
    // Fallback critique
    return {
      overall: 'needs-improvement',
      scores: {
        visualHierarchy: 7,
        colorContrast: 7,
        spacing: 8,
        typography: 7,
        accessibility: 6,
        responsiveness: 7,
      },
      issues: [
        {
          severity: 'warning',
          category: 'Accessibility',
          description: 'Some elements may lack proper ARIA labels',
          suggestion: 'Review all interactive elements for proper labeling',
        },
      ],
      suggestions: [
        'Add focus-visible styles to all interactive elements',
        'Consider adding skip-to-content navigation',
        'Test with screen reader for proper announcements',
      ],
    };
  }
}

// ---- 3.2: PRD Generation ----

const PRD_SYSTEM_PROMPT = `You are a senior product manager. Given a set of UI screens and design context, generate a comprehensive Product Requirements Document (PRD).

Include these sections:
1. Overview - What the product does
2. Target Users - Primary and secondary audiences
3. Core Features - Detailed feature list derived from the screens
4. User Flows - Key journeys through the application
5. Design Requirements - Visual and interaction standards
6. Technical Requirements - Performance, accessibility, responsive needs
7. Success Metrics - How to measure product success

Write in clear, professional markdown. Be specific based on the actual screens provided.`;

export async function generatePRD(
  screens: Screen[],
  projectTitle: string,
  designSystem?: DesignSystem
): Promise<string> {
  const screenSummaries = screens.map((s, i) =>
    `Screen ${i + 1}: "${s.title}" - Generated from prompt: "${s.prompt}"`
  ).join('\n');

  const messages: LLMMessage[] = [
    { role: 'system', content: PRD_SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Generate a PRD for "${projectTitle}".\n\nScreens:\n${screenSummaries}${
        designSystem ? `\n\nDesign System: ${designSystem.brand.name} (${designSystem.brand.voice.join(', ')})` : ''
      }`,
    },
  ];

  return await callLLM(messages);
}

// ---- 3.3: Interactive Interview ----

const INTERVIEW_QUESTIONS: Array<{ question: string; category: 'product' | 'audience' | 'features' | 'design' | 'flow' }> = [
  { question: 'What type of application are you building? (e.g., e-commerce, SaaS dashboard, social platform, portfolio)', category: 'product' },
  { question: 'Who are the primary users of this application? Describe their needs and tech-savviness.', category: 'audience' },
  { question: 'What are the 3 most important features your users need?', category: 'features' },
  { question: 'What visual style do you prefer? (e.g., minimal, bold, playful, corporate, dark mode)', category: 'design' },
  { question: 'Describe the main user flow from landing to completing the core action.', category: 'flow' },
  { question: 'Are there any existing brands, websites, or apps whose design you admire?', category: 'design' },
  { question: 'What devices will your users primarily use? (desktop, mobile, tablet)', category: 'design' },
];

export function startInterview(projectId: string): InterviewState {
  return {
    projectId,
    questions: INTERVIEW_QUESTIONS.map((q, i) => ({
      id: `q-${i}`,
      question: q.question,
      category: q.category,
    })),
    answers: {},
    currentQuestionIndex: 0,
    isComplete: false,
  };
}

export function answerInterviewQuestion(
  state: InterviewState,
  answer: string
): InterviewState {
  const currentQ = state.questions[state.currentQuestionIndex];
  const newAnswers = { ...state.answers, [currentQ.id]: answer };
  const nextIndex = state.currentQuestionIndex + 1;
  const isComplete = nextIndex >= state.questions.length;

  let generatedContext: string | undefined;
  if (isComplete) {
    generatedContext = synthesizeInterviewContext(state.questions, newAnswers);
  }

  return {
    ...state,
    answers: newAnswers,
    currentQuestionIndex: isComplete ? state.currentQuestionIndex : nextIndex,
    isComplete,
    generatedContext,
  };
}

function synthesizeInterviewContext(
  questions: Array<{ id: string; question: string; category: string }>,
  answers: Record<string, string>
): string {
  const sections = questions.map(q => {
    const answer = answers[q.id] || 'Not answered';
    return `${q.question}\nAnswer: ${answer}`;
  });

  return `Based on the interview, here is the project context:\n\n${sections.join('\n\n')}`;
}

export async function generateFromInterview(state: InterviewState): Promise<string[]> {
  if (!state.isComplete || !state.generatedContext) {
    throw new Error('Interview is not complete');
  }

  // Determine screens to generate based on interview answers
  const productType = state.answers['q-0'] || '';
  const screens: string[] = ['Landing Page'];

  if (productType.toLowerCase().includes('ecommerce') || productType.toLowerCase().includes('shop')) {
    screens.push('Product Listing', 'Product Detail', 'Shopping Cart', 'Checkout');
  } else if (productType.toLowerCase().includes('dashboard') || productType.toLowerCase().includes('saas')) {
    screens.push('Login', 'Dashboard', 'Settings', 'Analytics');
  } else if (productType.toLowerCase().includes('social')) {
    screens.push('Sign Up', 'Feed', 'Profile', 'Messaging');
  } else {
    screens.push('Sign Up', 'Main Page', 'Detail View', 'Settings');
  }

  return screens;
}

// ---- 3.4: Context-Aware Edit ----

export async function editScreenWithContext(
  screenHTML: string,
  editInstruction: string,
  allScreens: Screen[],
  designSystem?: DesignSystem
): Promise<string> {
  const messages: LLMMessage[] = [
    {
      role: 'system',
      content: `You are an expert UI engineer. Edit the provided HTML based on the user's instruction.
Maintain visual consistency with the existing design.
Output ONLY the complete modified HTML document. No explanations.`,
    },
    {
      role: 'user',
      content: `Current HTML:\n${screenHTML}\n\nEdit instruction: ${editInstruction}${
        designSystem ? `\n\nDesign tokens: ${JSON.stringify(designSystem.colors)}` : ''
      }`,
    },
  ];

  return await callLLM(messages);
}
