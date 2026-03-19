// ============================================================
// Module 1.1: Prompt Enhancement Layer
// Transforms vague user prompts into detailed UI specifications
// ============================================================

import { DesignSystem, LLMMessage } from '@/types';
import { callLLM } from './llm';

const ENHANCEMENT_SYSTEM_PROMPT = `You are a UI/UX prompt enhancement specialist. Your job is to take vague user descriptions and transform them into detailed, specific UI generation prompts.

Enhancement Rules:
1. Convert vague descriptions into specific component references
   - "a way to sign in" → "a login form with email input, password input, submit button, and social auth options"
   - "show some products" → "a product grid with cards showing image, title, price, rating, and add-to-cart button"
2. Add structural guidance: responsive breakpoints, layout type (Grid/Flexbox), semantic HTML
3. Specify accessibility: ARIA labels, contrast ratios, focus states, keyboard navigation
4. Include realistic placeholder content (names, dates, prices - not "Lorem ipsum")
5. Define interactive states: hover, focus, active, disabled, loading
6. Keep output as a single enhanced prompt paragraph, not code

Output ONLY the enhanced prompt text. Do not include explanations or code.`;

export async function enhancePrompt(
  userPrompt: string,
  designSystem?: DesignSystem | null
): Promise<string> {
  const messages: LLMMessage[] = [
    { role: 'system', content: ENHANCEMENT_SYSTEM_PROMPT },
  ];

  let contextualPrompt = userPrompt;

  if (designSystem) {
    contextualPrompt += `\n\nDesign System Context:
- Colors: ${Object.entries(designSystem.colors).map(([k, v]) => `${k}: ${v}`).join(', ')}
- Font: ${designSystem.typography.fontFamily}
- Spacing scale: ${designSystem.spacing.join(', ')}
- Brand voice: ${designSystem.brand.voice.join(', ')}`;
  }

  messages.push({ role: 'user', content: contextualPrompt });

  try {
    return await callLLM(messages);
  } catch {
    // Fallback: basic enhancement without LLM
    return fallbackEnhancement(userPrompt, designSystem);
  }
}

function fallbackEnhancement(prompt: string, ds?: DesignSystem | null): string {
  const colorPalette = ds
    ? Object.entries(ds.colors).map(([k, v]) => `${k}: ${v}`).join(', ')
    : 'primary: #3B82F6, secondary: #10B981, background: #f8fafc, text: #1e293b';

  const font = ds?.typography.fontFamily || 'Inter, -apple-system, sans-serif';
  const spacing = ds?.spacing.join(', ') || '4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px';

  return `Create a modern, responsive web interface for: ${prompt}

Design Requirements:
- Use a clean, professional design with consistent spacing (8px grid system)
- Color palette: ${colorPalette}
- Typography: ${font} with clear hierarchy (32px headings, 16px body, 14px captions)
- Spacing scale: ${spacing}
- Responsive layout using CSS Grid and Flexbox, mobile-first approach
- Accessible: proper ARIA labels, color contrast >= 4.5:1, keyboard navigable
- Interactive states: hover effects, focus-visible outlines, smooth transitions
- Semantic HTML5 structure (nav, main, section, article, footer)
- Realistic placeholder content (not Lorem ipsum)
- Include appropriate icons using unicode/emoji as placeholders

Output single-file HTML with embedded CSS styles. Use Tailwind-like utility patterns where appropriate.`;
}
