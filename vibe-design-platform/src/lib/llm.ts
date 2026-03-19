// ============================================================
// Module 1: LLM Integration Layer
// Supports multiple providers: OpenAI, Anthropic, Google Gemini
// ============================================================

import { LLMMessage } from '@/types';

export type LLMProvider = 'openai' | 'anthropic' | 'gemini' | 'mock';

interface LLMConfig {
  provider: LLMProvider;
  apiKey?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

const DEFAULT_CONFIGS: Record<LLMProvider, Partial<LLMConfig>> = {
  openai: { model: 'gpt-4o' },
  anthropic: { model: 'claude-sonnet-4-20250514' },
  gemini: { model: 'gemini-2.5-pro' },
  mock: { model: 'mock' },
};

function getConfig(): LLMConfig {
  const provider = (process.env.LLM_PROVIDER as LLMProvider) || 'mock';
  return {
    provider,
    apiKey: process.env.LLM_API_KEY || process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY || process.env.GOOGLE_AI_API_KEY,
    model: process.env.LLM_MODEL || DEFAULT_CONFIGS[provider]?.model,
    maxTokens: parseInt(process.env.LLM_MAX_TOKENS || '4096'),
    temperature: parseFloat(process.env.LLM_TEMPERATURE || '0.7'),
  };
}

export async function callLLM(
  messages: LLMMessage[],
  options?: Partial<LLMConfig>
): Promise<string> {
  const config = { ...getConfig(), ...options };

  switch (config.provider) {
    case 'openai':
      return callOpenAI(messages, config);
    case 'anthropic':
      return callAnthropic(messages, config);
    case 'gemini':
      return callGemini(messages, config);
    case 'mock':
    default:
      return callMockLLM(messages);
  }
}

export async function* streamLLM(
  messages: LLMMessage[],
  options?: Partial<LLMConfig>
): AsyncGenerator<string> {
  const config = { ...getConfig(), ...options };

  if (config.provider === 'mock') {
    yield* streamMockLLM(messages);
    return;
  }

  // For real providers, fall back to full response then yield
  const response = await callLLM(messages, options);
  const chunks = response.match(/.{1,100}/g) || [response];
  for (const chunk of chunks) {
    yield chunk;
  }
}

async function callOpenAI(messages: LLMMessage[], config: LLMConfig): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      max_tokens: config.maxTokens,
      temperature: config.temperature,
    }),
  });
  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

async function callAnthropic(messages: LLMMessage[], config: LLMConfig): Promise<string> {
  const systemMsg = messages.find(m => m.role === 'system');
  const nonSystemMsgs = messages.filter(m => m.role !== 'system');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey || '',
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: config.maxTokens,
      system: systemMsg?.content,
      messages: nonSystemMsgs.map(m => ({
        role: m.role,
        content: m.content,
      })),
    }),
  });
  const data = await response.json();
  return data.content?.[0]?.text || '';
}

async function callGemini(messages: LLMMessage[], config: LLMConfig): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent?key=${config.apiKey}`;
  const contents = messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const systemInstruction = messages.find(m => m.role === 'system');
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents,
      systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction.content }] } : undefined,
      generationConfig: {
        maxOutputTokens: config.maxTokens,
        temperature: config.temperature,
      },
    }),
  });
  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

// Mock LLM for development/testing without API keys
async function callMockLLM(messages: LLMMessage[]): Promise<string> {
  const userMsg = messages.filter(m => m.role === 'user').pop()?.content || '';
  const systemMsg = messages.find(m => m.role === 'system')?.content || '';

  // Detect what kind of request this is based on system prompt
  // Voice check must come first because its system prompt contains words like "critique"
  if (systemMsg.includes('voice command interpreter')) {
    return generateMockVoiceIntent(userMsg);
  }
  if (systemMsg.includes('enhance') || systemMsg.includes('Enhancement')) {
    return generateMockEnhancedPrompt(userMsg);
  }
  if (systemMsg.includes('critique') || systemMsg.includes('Critique')) {
    return generateMockCritique();
  }
  if (systemMsg.includes('interview') || systemMsg.includes('Interview')) {
    return generateMockInterviewResponse(userMsg);
  }
  if (systemMsg.includes('PRD') || systemMsg.includes('product requirements')) {
    return generateMockPRD(userMsg);
  }

  // Default: UI generation
  return generateMockUI(userMsg);
}

async function* streamMockLLM(messages: LLMMessage[]): AsyncGenerator<string> {
  const result = await callMockLLM(messages);
  const chunks = result.match(/.{1,200}/g) || [result];
  for (const chunk of chunks) {
    await new Promise(r => setTimeout(r, 50));
    yield chunk;
  }
}

function generateMockEnhancedPrompt(prompt: string): string {
  return `Create a modern, responsive web interface for: ${prompt}

Requirements:
- Use a clean, professional design with consistent spacing (8px grid)
- Include proper visual hierarchy with clear headings and sections
- Use a color palette: primary (#3B82F6), secondary (#10B981), neutral grays
- Typography: Inter font family, sizes from 14px to 32px
- Responsive layout using CSS Flexbox/Grid
- Accessible with proper ARIA labels, contrast ratios >= 4.5:1
- Interactive elements with hover/focus states
- Semantic HTML5 elements (nav, main, section, article)
- Include realistic placeholder content`;
}

function generateMockUI(prompt: string): string {
  const title = extractTitle(prompt);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; background: #f8fafc; color: #1e293b; }
  .header { background: linear-gradient(135deg, #3B82F6, #2563EB); color: white; padding: 16px 24px; display: flex; justify-content: space-between; align-items: center; }
  .header h1 { font-size: 20px; font-weight: 600; }
  .header nav { display: flex; gap: 16px; }
  .header nav a { color: rgba(255,255,255,0.9); text-decoration: none; font-size: 14px; padding: 6px 12px; border-radius: 6px; transition: background 0.2s; }
  .header nav a:hover { background: rgba(255,255,255,0.15); }
  .hero { padding: 64px 24px; text-align: center; background: white; border-bottom: 1px solid #e2e8f0; }
  .hero h2 { font-size: 36px; font-weight: 700; margin-bottom: 16px; color: #0f172a; }
  .hero p { font-size: 18px; color: #64748b; max-width: 600px; margin: 0 auto 32px; line-height: 1.6; }
  .btn-primary { background: #3B82F6; color: white; padding: 12px 32px; border: none; border-radius: 8px; font-size: 16px; font-weight: 500; cursor: pointer; transition: all 0.2s; }
  .btn-primary:hover { background: #2563EB; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(59,130,246,0.4); }
  .btn-secondary { background: white; color: #3B82F6; padding: 12px 32px; border: 2px solid #3B82F6; border-radius: 8px; font-size: 16px; font-weight: 500; cursor: pointer; transition: all 0.2s; margin-left: 12px; }
  .btn-secondary:hover { background: #EFF6FF; }
  .features { padding: 64px 24px; max-width: 1200px; margin: 0 auto; }
  .features h3 { font-size: 24px; font-weight: 600; text-align: center; margin-bottom: 48px; }
  .feature-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px; }
  .feature-card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 32px; transition: all 0.2s; }
  .feature-card:hover { border-color: #3B82F6; box-shadow: 0 4px 16px rgba(0,0,0,0.08); transform: translateY(-2px); }
  .feature-icon { width: 48px; height: 48px; background: #EFF6FF; border-radius: 10px; display: flex; align-items: center; justify-content: center; margin-bottom: 16px; font-size: 24px; }
  .feature-card h4 { font-size: 18px; font-weight: 600; margin-bottom: 8px; }
  .feature-card p { font-size: 14px; color: #64748b; line-height: 1.6; }
  .cta { background: #0f172a; color: white; padding: 64px 24px; text-align: center; }
  .cta h3 { font-size: 28px; margin-bottom: 16px; }
  .cta p { color: #94a3b8; margin-bottom: 32px; font-size: 16px; }
  .footer { padding: 24px; text-align: center; color: #94a3b8; font-size: 13px; border-top: 1px solid #e2e8f0; }
  @media (max-width: 768px) {
    .hero h2 { font-size: 28px; }
    .feature-grid { grid-template-columns: 1fr; }
    .header { flex-direction: column; gap: 12px; }
  }
</style>
</head>
<body>
  <header class="header">
    <h1>${title}</h1>
    <nav>
      <a href="#features">Features</a>
      <a href="#pricing">Pricing</a>
      <a href="#about">About</a>
      <a href="#contact">Contact</a>
    </nav>
  </header>

  <section class="hero">
    <h2>${getHeroHeadline(prompt)}</h2>
    <p>${getHeroDescription(prompt)}</p>
    <button class="btn-primary" data-link="signup">Get Started</button>
    <button class="btn-secondary" data-link="demo">Watch Demo</button>
  </section>

  <section class="features" id="features">
    <h3>Key Features</h3>
    <div class="feature-grid">
      <div class="feature-card">
        <div class="feature-icon">⚡</div>
        <h4>Lightning Fast</h4>
        <p>Built for speed and performance. Experience instant responses and seamless interactions throughout the platform.</p>
      </div>
      <div class="feature-card">
        <div class="feature-icon">🎨</div>
        <h4>Beautiful Design</h4>
        <p>Crafted with attention to detail. Every pixel is purposeful, creating an interface that's both functional and delightful.</p>
      </div>
      <div class="feature-card">
        <div class="feature-icon">🔒</div>
        <h4>Secure & Reliable</h4>
        <p>Enterprise-grade security with 99.9% uptime. Your data is protected with industry-leading encryption standards.</p>
      </div>
    </div>
  </section>

  <section class="cta">
    <h3>Ready to Get Started?</h3>
    <p>Join thousands of users who are already using our platform.</p>
    <button class="btn-primary" data-link="signup">Start Free Trial</button>
  </section>

  <footer class="footer">
    <p>&copy; 2026 ${title}. All rights reserved.</p>
  </footer>
</body>
</html>`;
}

function generateMockCritique(): string {
  return JSON.stringify({
    overall: 'needs-improvement',
    scores: {
      visualHierarchy: 8,
      colorContrast: 7,
      spacing: 9,
      typography: 8,
      accessibility: 6,
      responsiveness: 7,
    },
    issues: [
      {
        severity: 'warning',
        category: 'Accessibility',
        description: 'Some interactive elements lack proper ARIA labels',
        suggestion: 'Add aria-label attributes to icon-only buttons and links',
      },
      {
        severity: 'info',
        category: 'Color Contrast',
        description: 'Secondary text color (#94a3b8) on dark background may have insufficient contrast',
        suggestion: 'Increase lightness to #cbd5e1 for better readability',
      },
      {
        severity: 'warning',
        category: 'Responsiveness',
        description: 'Feature grid may not stack properly on very small screens',
        suggestion: 'Add a min-width: 280px to grid items and test at 320px viewport width',
      },
    ],
    suggestions: [
      'Consider adding a skip-to-content link for keyboard navigation',
      'Add focus-visible styles for all interactive elements',
      'Include loading states for interactive buttons',
    ],
  });
}

function generateMockInterviewResponse(input: string): string {
  if (input.toLowerCase().includes('start') || input.toLowerCase().includes('begin') || !input.trim()) {
    return JSON.stringify({
      question: "What type of application are you building? (e.g., e-commerce, SaaS dashboard, social platform, portfolio, blog)",
      category: 'product',
      followUp: ['Who is the primary audience?', 'What is the core user flow?'],
    });
  }
  return JSON.stringify({
    question: "What are the 3 most important features your users need?",
    category: 'features',
    followUp: ['What should the visual style be?'],
    generatedContext: `Based on your answers, I understand you want to build: ${input}. The platform should focus on usability and clean design.`,
  });
}

function generateMockPRD(context: string): string {
  return `# Product Requirements Document

## Overview
${context || 'A modern web application with intuitive user experience.'}

## Target Users
- Primary: Professionals seeking efficient workflow tools
- Secondary: Teams collaborating on shared projects

## Core Features
1. **User Authentication** - Secure login/signup with social auth
2. **Dashboard** - Overview of key metrics and recent activity
3. **Content Management** - Create, edit, and organize content
4. **Collaboration** - Real-time sharing and commenting
5. **Settings** - User preferences and account management

## Design Requirements
- Clean, modern aesthetic with generous whitespace
- Responsive design (mobile-first)
- Accessible (WCAG 2.1 AA compliance)
- Consistent with established design system

## Technical Requirements
- Fast load times (< 2s initial, < 500ms navigation)
- Offline capability for core features
- Real-time updates for collaborative features

## Success Metrics
- User activation rate > 60%
- Task completion rate > 85%
- User satisfaction score > 4.2/5`;
}

function extractTitle(prompt: string): string {
  const words = prompt.split(' ').slice(0, 4);
  return words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}

function getHeroHeadline(prompt: string): string {
  if (prompt.toLowerCase().includes('dashboard')) return 'Your Command Center';
  if (prompt.toLowerCase().includes('landing')) return 'Transform Your Business';
  if (prompt.toLowerCase().includes('login')) return 'Welcome Back';
  if (prompt.toLowerCase().includes('ecommerce') || prompt.toLowerCase().includes('shop')) return 'Shop the Best Products';
  return 'Build Something Amazing';
}

function getHeroDescription(prompt: string): string {
  if (prompt.toLowerCase().includes('dashboard')) return 'Monitor metrics, manage workflows, and make data-driven decisions all in one place.';
  if (prompt.toLowerCase().includes('landing')) return 'The all-in-one platform that helps you grow faster, work smarter, and achieve more.';
  if (prompt.toLowerCase().includes('login')) return 'Sign in to access your account and continue where you left off.';
  return 'A powerful platform designed to help you achieve your goals with elegance and efficiency.';
}

function generateMockVoiceIntent(userMsg: string): string {
  const lower = userMsg.toLowerCase();
  let intent = 'generate';
  let confidence = 0.8;
  const parameters: Record<string, string> = {};

  if (/critique|review|evaluate|check|analyze/.test(lower)) {
    intent = 'critique';
  } else if (/create|make|build|generate|design|show me/.test(lower)) {
    intent = 'generate';
    parameters.prompt = userMsg;
  } else if (/change|update|modify|edit|fix|adjust/.test(lower)) {
    intent = 'edit';
    parameters.prompt = userMsg;
  } else if (/critique|review|evaluate|check|analyze/.test(lower)) {
    intent = 'critique';
  } else if (/go to|navigate|show|open|switch to/.test(lower)) {
    intent = 'navigate';
    const screenName = lower.replace(/^.*?(go to|navigate to|show|open|switch to)\s+/, '');
    parameters.screenName = screenName;
  } else if (/play|preview|prototype|stop|link/.test(lower)) {
    intent = 'prototype';
    parameters.action = lower.split(' ')[0];
  } else {
    confidence = 0.5;
  }

  return JSON.stringify({ intent, confidence, parameters });
}
