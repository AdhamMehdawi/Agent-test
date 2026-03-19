/**
 * End-to-end tests for the UI Generation pipeline
 */

import { generateUI, generateMultiScreen, generateNextScreen, createScreenFromResponse } from '../ui-generator';
import { validateAndRepairHTML, extractHTMLContent, sanitizeForIframe } from '../html-validator';
import { enhancePrompt } from '../prompt-enhancer';
import { getDefaultDesignSystem, designSystemToMarkdown, parseDesignMd, extractTokensFromHTML, designSystemToCSSVariables, designSystemToJSON } from '../design-system';
import { critiqueScreen, startInterview, answerInterviewQuestion, generateFromInterview } from '../design-agent';
import { createPrototype, navigatePrototype, goBack, goForward, createLink, extractNavigationTargets, injectPrototypeScript, DEVICE_FRAMES } from '../prototype-engine';
import { resolveVoiceIntent, parseCompoundCommand } from '../voice-handler';
import { exportScreenAsHTML, exportScreenAsReact, exportDesignTokens, exportProject, exportAsSite } from '../export-pipeline';
import { Screen } from '@/types';

// ---- Module 1: UI Generation Engine ----

describe('UI Generation Engine', () => {
  test('generateUI produces valid HTML from prompt', async () => {
    const result = await generateUI({
      prompt: 'A modern dashboard with analytics charts',
      projectId: 'test-project',
    });

    expect(result.html).toContain('<!DOCTYPE html>');
    expect(result.html).toContain('<html');
    expect(result.html).toContain('</html>');
    expect(result.screenId).toBeTruthy();
    expect(result.title).toBeTruthy();
  });

  test('generateUI with design system context', async () => {
    const ds = getDefaultDesignSystem();
    const result = await generateUI({
      prompt: 'A login page',
      projectId: 'test-project',
      designSystem: ds,
    });

    expect(result.html).toContain('<!DOCTYPE html>');
    expect(result.screenId).toBeTruthy();
  });

  test('generateMultiScreen produces coherent screens', async () => {
    const results = await generateMultiScreen(
      'E-commerce application',
      ['Landing Page', 'Product List', 'Shopping Cart']
    );

    expect(results).toHaveLength(3);
    results.forEach(r => {
      expect(r.html).toContain('<!DOCTYPE html>');
      expect(r.screenId).toBeTruthy();
      expect(r.title).toBeTruthy();
    });
  });

  test('generateNextScreen creates logical continuation', async () => {
    const currentHTML = '<html><body><button data-link="signup">Sign Up</button></body></html>';
    const result = await generateNextScreen(currentHTML, 'Sign Up');

    expect(result.html).toContain('<!DOCTYPE html>');
    expect(result.title).toContain('Sign Up');
  });

  test('createScreenFromResponse creates proper Screen object', () => {
    const response = { html: '<html></html>', screenId: 'test-id', title: 'Test' };
    const screen = createScreenFromResponse(response, 'proj-1', { x: 100, y: 200 });

    expect(screen.id).toBe('test-id');
    expect(screen.projectId).toBe('proj-1');
    expect(screen.canvasX).toBe(100);
    expect(screen.canvasY).toBe(200);
    expect(screen.canvasW).toBe(1280);
    expect(screen.canvasH).toBe(800);
  });
});

// ---- Module 1.1: Prompt Enhancement ----

describe('Prompt Enhancement', () => {
  test('enhances a vague prompt with specificity', async () => {
    const enhanced = await enhancePrompt('a login page');
    expect(enhanced.length).toBeGreaterThan('a login page'.length);
    expect(enhanced.toLowerCase()).toContain('login');
  });

  test('enhances with design system context', async () => {
    const ds = getDefaultDesignSystem();
    const enhanced = await enhancePrompt('a dashboard', ds);
    expect(enhanced).toBeTruthy();
    expect(enhanced.length).toBeGreaterThan(20);
  });
});

// ---- Module 1.3: HTML Validation ----

describe('HTML Validator', () => {
  test('validates and repairs incomplete HTML', () => {
    const input = '<div>Hello World</div>';
    const result = validateAndRepairHTML(input);

    expect(result).toContain('<!DOCTYPE html>');
    expect(result).toContain('<html lang="en"');
    expect(result).toContain('Hello World');
  });

  test('strips markdown code fences', () => {
    const input = '```html\n<html><body>Test</body></html>\n```';
    const result = validateAndRepairHTML(input);

    expect(result).not.toContain('```');
    expect(result).toContain('Test');
  });

  test('adds alt attributes to images', () => {
    const input = '<!DOCTYPE html><html><head></head><body><img src="test.png"></body></html>';
    const result = validateAndRepairHTML(input);

    expect(result).toContain('alt=');
  });

  test('extractHTMLContent finds HTML in mixed content', () => {
    const input = 'Here is the UI:\n<!DOCTYPE html><html><body>Content</body></html>\nDone!';
    const result = extractHTMLContent(input);

    expect(result).toContain('<!DOCTYPE html>');
    expect(result).toContain('Content');
    expect(result).not.toContain('Here is');
  });

  test('sanitizeForIframe removes scripts', () => {
    const input = '<html><body><script>alert("xss")</script><p>Safe</p></body></html>';
    const result = sanitizeForIframe(input);

    expect(result).not.toContain('<script>');
    expect(result).toContain('Safe');
  });
});

// ---- Module 3: Design Agent ----

describe('Design Agent', () => {
  test('critiqueScreen returns structured feedback', async () => {
    const html = '<!DOCTYPE html><html><body><h1>Test Page</h1></body></html>';
    const result = await critiqueScreen(html);

    expect(result.overall).toBeTruthy();
    expect(result.scores).toBeDefined();
    expect(result.scores.visualHierarchy).toBeGreaterThanOrEqual(0);
    expect(result.scores.visualHierarchy).toBeLessThanOrEqual(10);
    expect(Array.isArray(result.issues)).toBe(true);
    expect(Array.isArray(result.suggestions)).toBe(true);
  });

  test('interview flow starts correctly', () => {
    const state = startInterview('test-project');

    expect(state.projectId).toBe('test-project');
    expect(state.questions.length).toBeGreaterThan(0);
    expect(state.currentQuestionIndex).toBe(0);
    expect(state.isComplete).toBe(false);
  });

  test('interview flow progresses through questions', () => {
    let state = startInterview('test-project');
    state = answerInterviewQuestion(state, 'An e-commerce platform');

    expect(state.currentQuestionIndex).toBe(1);
    expect(state.answers['q-0']).toBe('An e-commerce platform');
    expect(state.isComplete).toBe(false);
  });

  test('interview completes after all questions', () => {
    let state = startInterview('test-project');
    const questions = state.questions;

    for (let i = 0; i < questions.length; i++) {
      state = answerInterviewQuestion(state, `Answer ${i}`);
    }

    expect(state.isComplete).toBe(true);
    expect(state.generatedContext).toBeTruthy();
  });

  test('generateFromInterview returns screen names', async () => {
    let state = startInterview('test-project');
    // Answer all questions
    for (let i = 0; i < state.questions.length; i++) {
      state = answerInterviewQuestion(
        state,
        i === 0 ? 'An ecommerce store' : `Answer ${i}`
      );
    }

    const screens = await generateFromInterview(state);
    expect(screens.length).toBeGreaterThan(1);
    expect(screens).toContain('Landing Page');
  });
});

// ---- Module 4: Prototype Engine ----

describe('Prototype Engine', () => {
  const mockScreens: Screen[] = [
    { id: 's1', projectId: 'p1', title: 'Home', html: '<html></html>', canvasX: 0, canvasY: 0, canvasW: 1280, canvasH: 800, prompt: '', createdAt: '' },
    { id: 's2', projectId: 'p1', title: 'About', html: '<html></html>', canvasX: 500, canvasY: 0, canvasW: 1280, canvasH: 800, prompt: '', createdAt: '' },
  ];

  test('createPrototype initializes correctly', () => {
    const state = createPrototype(mockScreens, []);

    expect(state.currentScreenId).toBe('s1');
    expect(state.history).toEqual(['s1']);
    expect(state.historyIndex).toBe(0);
  });

  test('navigatePrototype updates state', () => {
    let state = createPrototype(mockScreens, []);
    state = navigatePrototype(state, 's2');

    expect(state.currentScreenId).toBe('s2');
    expect(state.history).toEqual(['s1', 's2']);
    expect(state.historyIndex).toBe(1);
  });

  test('goBack returns to previous screen', () => {
    let state = createPrototype(mockScreens, []);
    state = navigatePrototype(state, 's2');
    state = goBack(state);

    expect(state.currentScreenId).toBe('s1');
    expect(state.historyIndex).toBe(0);
  });

  test('goForward returns to next screen', () => {
    let state = createPrototype(mockScreens, []);
    state = navigatePrototype(state, 's2');
    state = goBack(state);
    state = goForward(state);

    expect(state.currentScreenId).toBe('s2');
  });

  test('createLink generates proper link', () => {
    const link = createLink('p1', 's1', 's2', '.btn-primary', 'fade');

    expect(link.projectId).toBe('p1');
    expect(link.sourceScreenId).toBe('s1');
    expect(link.targetScreenId).toBe('s2');
    expect(link.triggerSelector).toBe('.btn-primary');
    expect(link.transitionType).toBe('fade');
  });

  test('extractNavigationTargets finds data-link elements', () => {
    const html = '<button data-link="signup">Sign Up</button><a data-link="login">Login</a>';
    const targets = extractNavigationTargets(html);

    expect(targets.length).toBeGreaterThanOrEqual(2);
  });

  test('injectPrototypeScript adds script to HTML', () => {
    const html = '<html><body><p>Test</p></body></html>';
    const result = injectPrototypeScript(html, [], 's1');

    expect(result).toContain('<script>');
    expect(result).toContain('prototype-navigate');
  });

  test('DEVICE_FRAMES has all expected devices', () => {
    expect(DEVICE_FRAMES.desktop).toBeDefined();
    expect(DEVICE_FRAMES['iphone-15']).toBeDefined();
    expect(DEVICE_FRAMES['ipad-air']).toBeDefined();
  });
});

// ---- Module 5: Design System ----

describe('Design System', () => {
  test('getDefaultDesignSystem returns complete system', () => {
    const ds = getDefaultDesignSystem();

    expect(ds.brand.name).toBeTruthy();
    expect(Object.keys(ds.colors).length).toBeGreaterThan(0);
    expect(ds.typography.fontFamily).toBeTruthy();
    expect(ds.spacing.length).toBeGreaterThan(0);
    expect(ds.layout.maxWidth).toBeTruthy();
  });

  test('designSystemToMarkdown creates valid markdown', () => {
    const ds = getDefaultDesignSystem();
    const md = designSystemToMarkdown(ds);

    expect(md).toContain('# DESIGN.md');
    expect(md).toContain('## Colors');
    expect(md).toContain('## Typography');
    expect(md).toContain('## Spacing');
    expect(md).toContain(ds.colors.primary);
  });

  test('parseDesignMd roundtrips with designSystemToMarkdown', () => {
    const original = getDefaultDesignSystem();
    const md = designSystemToMarkdown(original);
    const parsed = parseDesignMd(md);

    expect(parsed.brand.name).toBe(original.brand.name);
    expect(parsed.colors.primary).toBe(original.colors.primary);
  });

  test('extractTokensFromHTML finds colors and fonts', () => {
    const html = `<style>body { font-family: Arial; color: #333; background: #fff; padding: 16px; }</style>`;
    const tokens = extractTokensFromHTML(html);

    const colorTokens = tokens.filter(t => t.category === 'color');
    const fontTokens = tokens.filter(t => t.category === 'typography');
    const spacingTokens = tokens.filter(t => t.category === 'spacing');

    expect(colorTokens.length).toBeGreaterThan(0);
    expect(fontTokens.length).toBeGreaterThan(0);
    expect(spacingTokens.length).toBeGreaterThan(0);
  });

  test('designSystemToCSSVariables creates valid CSS', () => {
    const ds = getDefaultDesignSystem();
    const css = designSystemToCSSVariables(ds);

    expect(css).toContain(':root {');
    expect(css).toContain('--color-primary');
    expect(css).toContain('--font-size-h1');
    expect(css).toContain('}');
  });

  test('designSystemToJSON creates valid JSON', () => {
    const ds = getDefaultDesignSystem();
    const json = designSystemToJSON(ds);
    const parsed = JSON.parse(json);

    expect(parsed.colors).toBeDefined();
    expect(parsed.typography).toBeDefined();
  });
});

// ---- Module 6: Voice Handler ----

describe('Voice Handler', () => {
  test('resolveVoiceIntent classifies generate intent', async () => {
    const result = await resolveVoiceIntent('Create a landing page for my startup');

    expect(result.intent).toBe('generate');
    expect(result.confidence).toBeGreaterThan(0);
  });

  test('resolveVoiceIntent classifies edit intent', async () => {
    const result = await resolveVoiceIntent('Change the background to dark mode');

    expect(result.intent).toBe('edit');
  });

  test('resolveVoiceIntent classifies critique intent', async () => {
    const result = await resolveVoiceIntent('Critique this design');

    expect(result.intent).toBe('critique');
  });

  test('resolveVoiceIntent classifies navigate intent', async () => {
    const result = await resolveVoiceIntent('Go to the dashboard screen');

    expect(result.intent).toBe('navigate');
  });

  test('parseCompoundCommand splits compound requests', () => {
    const commands = parseCompoundCommand('Create a header and make a footer, then add a sidebar');

    expect(commands.length).toBe(3);
    expect(commands[0]).toContain('header');
    expect(commands[1]).toContain('footer');
    expect(commands[2]).toContain('sidebar');
  });

  test('parseCompoundCommand handles single commands', () => {
    const commands = parseCompoundCommand('Create a landing page');

    expect(commands.length).toBe(1);
  });
});

// ---- Module 8: Export Pipeline ----

describe('Export Pipeline', () => {
  const mockScreen: Screen = {
    id: 's1',
    projectId: 'p1',
    title: 'Landing Page',
    html: '<!DOCTYPE html><html><head><style>body { color: red; }</style></head><body><h1 class="title">Hello</h1></body></html>',
    canvasX: 0,
    canvasY: 0,
    canvasW: 1280,
    canvasH: 800,
    prompt: 'A landing page',
    createdAt: '',
  };

  test('exportScreenAsHTML returns correct file', () => {
    const result = exportScreenAsHTML(mockScreen);

    expect(result.filename).toBe('landing-page.html');
    expect(result.content).toContain('<!DOCTYPE html>');
    expect(result.mimeType).toBe('text/html');
  });

  test('exportScreenAsReact converts to JSX component', () => {
    const result = exportScreenAsReact(mockScreen);

    expect(result.filename).toBe('LandingPage.tsx');
    expect(result.content).toContain('export default function LandingPage');
    expect(result.content).toContain('className');
    expect(result.mimeType).toBe('text/typescript');
  });

  test('exportDesignTokens exports JSON format', () => {
    const ds = getDefaultDesignSystem();
    const result = exportDesignTokens(ds, 'json');

    expect(result.filename).toBe('design-tokens.json');
    expect(JSON.parse(result.content)).toBeDefined();
  });

  test('exportDesignTokens exports CSS format', () => {
    const ds = getDefaultDesignSystem();
    const result = exportDesignTokens(ds, 'css');

    expect(result.filename).toBe('design-tokens.css');
    expect(result.content).toContain(':root');
    expect(result.content).toContain('--color-primary');
  });

  test('exportProject generates files for multiple screens', () => {
    const screens = [mockScreen, { ...mockScreen, id: 's2', title: 'About Page' }];
    const ds = getDefaultDesignSystem();
    const results = exportProject(screens, ds, { format: 'html', includeDesignSystem: true });

    expect(results.length).toBeGreaterThanOrEqual(2); // screens + design system
  });

  test('exportAsSite generates deployable structure', () => {
    const screens = [mockScreen, { ...mockScreen, id: 's2', title: 'About' }];
    const routeMap = { s1: '/', s2: '/about' };
    const results = exportAsSite(screens, getDefaultDesignSystem(), routeMap);

    const filenames = results.map(r => r.filename);
    expect(filenames).toContain('package.json');
    expect(filenames).toContain('app/globals.css');
    expect(filenames.some(f => f.includes('page.tsx'))).toBe(true);
  });
});
