// ============================================================
// Module 1.2: UI Generation Engine
// Core pipeline: prompt → enhance → LLM → validate → render
// ============================================================

import { v4 as uuid } from 'uuid';
import { DesignSystem, GenerationRequest, GenerationResponse, LLMMessage, Screen } from '@/types';
import { callLLM, streamLLM } from './llm';
import { enhancePrompt } from './prompt-enhancer';
import { validateAndRepairHTML } from './html-validator';

const UI_GENERATION_SYSTEM_PROMPT = `You are an expert UI engineer. Generate complete, single-file HTML pages with embedded CSS.

OUTPUT RULES:
1. Output ONLY valid HTML starting with <!DOCTYPE html>
2. Embed ALL styles in a <style> tag (no external stylesheets)
3. Use semantic HTML5 elements (nav, main, section, article, footer)
4. Make it fully responsive with media queries
5. Use a clean, modern design aesthetic
6. Include realistic placeholder content
7. Add hover/focus states for interactive elements
8. Use CSS custom properties for theming
9. Ensure WCAG 2.1 AA compliance (contrast, focus indicators)
10. Add data-link="screenName" attributes to clickable elements that should navigate to other screens

Do NOT include:
- External CDN links or JavaScript frameworks
- Placeholder text like "Lorem ipsum"
- Incomplete or partial HTML
- Markdown formatting or code fences

The output must be a complete, renderable HTML document.`;

const MULTI_SCREEN_SYSTEM_PROMPT = `You are an expert UI engineer generating a specific screen in a multi-screen application flow.

You will receive:
1. The overall app description
2. Which specific screen to generate
3. HTML of previously generated screens (for visual consistency)
4. Design system tokens to follow

Generate a complete HTML page that is visually consistent with the previous screens.
Use the same color scheme, typography, spacing, and component styles.
Add data-link="screenName" attributes to elements that should navigate to other screens.

Output ONLY the complete HTML document, no explanations.`;

export async function generateUI(request: GenerationRequest): Promise<GenerationResponse> {
  // Stage 1: Enhance prompt
  const enhanced = await enhancePrompt(request.prompt, request.designSystem);

  // Stage 2: Build messages
  const messages: LLMMessage[] = [
    { role: 'system', content: UI_GENERATION_SYSTEM_PROMPT },
  ];

  if (request.designSystem) {
    messages.push({
      role: 'user',
      content: `Design System:\n${designSystemToPrompt(request.designSystem)}`,
    });
    messages.push({
      role: 'assistant',
      content: 'I will follow this design system for all generated UI.',
    });
  }

  if (request.imageBase64) {
    messages.push({
      role: 'user',
      content: `[Image provided as reference]\n\nRecreate the interface shown in the image with clean, semantic HTML/CSS. Enhanced description: ${enhanced}`,
    });
  } else {
    messages.push({ role: 'user', content: enhanced });
  }

  // Stage 3: Generate
  const html = await callLLM(messages);

  // Stage 4: Validate and repair
  const cleaned = validateAndRepairHTML(html);

  const screenId = uuid();
  const title = extractTitleFromHTML(cleaned) || request.prompt.slice(0, 50);

  return { html: cleaned, screenId, title };
}

export async function* generateUIStream(
  request: GenerationRequest,
  onChunk?: (html: string) => void
): AsyncGenerator<string, GenerationResponse> {
  const enhanced = await enhancePrompt(request.prompt, request.designSystem);

  const messages: LLMMessage[] = [
    { role: 'system', content: UI_GENERATION_SYSTEM_PROMPT },
    { role: 'user', content: enhanced },
  ];

  let html = '';
  for await (const chunk of streamLLM(messages)) {
    html += chunk;
    onChunk?.(html);
    yield chunk;
  }

  const cleaned = validateAndRepairHTML(html);
  const screenId = uuid();
  const title = extractTitleFromHTML(cleaned) || request.prompt.slice(0, 50);

  return { html: cleaned, screenId, title };
}

export async function generateMultiScreen(
  appDescription: string,
  screenNames: string[],
  designSystem?: DesignSystem
): Promise<GenerationResponse[]> {
  const results: GenerationResponse[] = [];
  const previousHTML: string[] = [];

  for (const screenName of screenNames) {
    const messages: LLMMessage[] = [
      { role: 'system', content: MULTI_SCREEN_SYSTEM_PROMPT },
    ];

    let context = `App Description: ${appDescription}\n\nGenerate screen: "${screenName}"`;

    if (designSystem) {
      context += `\n\nDesign System:\n${designSystemToPrompt(designSystem)}`;
    }

    if (previousHTML.length > 0) {
      context += `\n\nPrevious screens for visual consistency:\n`;
      previousHTML.forEach((h, i) => {
        // Include a summarized version to save tokens
        const summary = extractStyleSummary(h);
        context += `\nScreen ${i + 1} style summary: ${summary}\n`;
      });
    }

    messages.push({ role: 'user', content: context });

    const html = await callLLM(messages);
    const cleaned = validateAndRepairHTML(html);
    const screenId = uuid();

    results.push({ html: cleaned, screenId, title: screenName });
    previousHTML.push(cleaned);
  }

  return results;
}

export async function generateNextScreen(
  currentScreenHTML: string,
  clickedElement: string,
  designSystem?: DesignSystem
): Promise<GenerationResponse> {
  const messages: LLMMessage[] = [
    {
      role: 'system',
      content: `You are an expert UI engineer. A user clicked an element in a prototype and the next screen doesn't exist yet. Generate the logical next screen that would appear.

Maintain visual consistency with the current screen's design.
Output ONLY complete HTML document.`,
    },
    {
      role: 'user',
      content: `Current screen HTML:\n${currentScreenHTML}\n\nThe user clicked: "${clickedElement}"\n\nGenerate the next logical screen that should appear.${
        designSystem ? `\n\nDesign System:\n${designSystemToPrompt(designSystem)}` : ''
      }`,
    },
  ];

  const html = await callLLM(messages);
  const cleaned = validateAndRepairHTML(html);
  const screenId = uuid();
  const title = `Next: ${clickedElement}`;

  return { html: cleaned, screenId, title };
}

function designSystemToPrompt(ds: DesignSystem): string {
  return `Brand: ${ds.brand.name} (${ds.brand.voice.join(', ')})
Colors: ${Object.entries(ds.colors).map(([k, v]) => `${k}=${v}`).join(', ')}
Typography: ${ds.typography.fontFamily}, scale: ${Object.entries(ds.typography.scale).map(([k, v]) => `${k}=${v}`).join(', ')}
Spacing: ${ds.spacing.join(', ')}
Layout: max-width=${ds.layout.maxWidth}, ${ds.layout.columns} columns, gutter=${ds.layout.gutter}`;
}

function extractTitleFromHTML(html: string): string | null {
  const titleMatch = html.match(/<title>(.*?)<\/title>/i);
  return titleMatch ? titleMatch[1] : null;
}

function extractStyleSummary(html: string): string {
  const colors = new Set<string>();
  const colorRegex = /#[0-9a-fA-F]{3,8}/g;
  let match;
  while ((match = colorRegex.exec(html))) {
    colors.add(match[0]);
  }

  const fontMatch = html.match(/font-family:\s*([^;]+)/);
  const font = fontMatch ? fontMatch[1].trim() : 'unknown';

  return `Colors: ${[...colors].slice(0, 8).join(', ')}. Font: ${font}`;
}

export function createScreenFromResponse(
  response: GenerationResponse,
  projectId: string,
  position: { x: number; y: number }
): Screen {
  return {
    id: response.screenId,
    projectId,
    title: response.title,
    html: response.html,
    canvasX: position.x,
    canvasY: position.y,
    canvasW: 1280,
    canvasH: 800,
    prompt: '',
    createdAt: new Date().toISOString(),
  };
}
