// ============================================================
// Module 8: Export & Developer Handoff
// HTML, React, CSS Variables, JSON Tokens export
// ============================================================

import { Screen, DesignSystem, ExportOptions } from '@/types';
import { designSystemToCSSVariables, designSystemToJSON, designSystemToMarkdown } from './design-system';

export interface ExportResult {
  filename: string;
  content: string;
  mimeType: string;
}

export function exportScreenAsHTML(screen: Screen): ExportResult {
  return {
    filename: `${slugify(screen.title)}.html`,
    content: screen.html,
    mimeType: 'text/html',
  };
}

export function exportScreenAsReact(screen: Screen): ExportResult {
  const componentName = pascalCase(screen.title);
  const jsx = htmlToJSX(screen.html);

  const component = `import React from 'react';

export default function ${componentName}() {
  return (
    <>
${indent(jsx, 6)}
    </>
  );
}
`;

  return {
    filename: `${componentName}.tsx`,
    content: component,
    mimeType: 'text/typescript',
  };
}

export function exportDesignTokens(designSystem: DesignSystem, format: 'json' | 'css' | 'markdown'): ExportResult {
  switch (format) {
    case 'json':
      return {
        filename: 'design-tokens.json',
        content: designSystemToJSON(designSystem),
        mimeType: 'application/json',
      };
    case 'css':
      return {
        filename: 'design-tokens.css',
        content: designSystemToCSSVariables(designSystem),
        mimeType: 'text/css',
      };
    case 'markdown':
      return {
        filename: 'DESIGN.md',
        content: designSystemToMarkdown(designSystem),
        mimeType: 'text/markdown',
      };
  }
}

export function exportProject(
  screens: Screen[],
  designSystem: DesignSystem | null,
  options: ExportOptions
): ExportResult[] {
  const results: ExportResult[] = [];
  const targetScreens = options.screens
    ? screens.filter(s => options.screens!.includes(s.id))
    : screens;

  switch (options.format) {
    case 'html':
      targetScreens.forEach(s => results.push(exportScreenAsHTML(s)));
      break;
    case 'react':
      targetScreens.forEach(s => results.push(exportScreenAsReact(s)));
      break;
    case 'json-tokens':
      if (designSystem) results.push(exportDesignTokens(designSystem, 'json'));
      break;
    case 'css-variables':
      if (designSystem) results.push(exportDesignTokens(designSystem, 'css'));
      break;
    case 'zip':
      // For zip, include everything
      targetScreens.forEach(s => results.push(exportScreenAsHTML(s)));
      targetScreens.forEach(s => results.push(exportScreenAsReact(s)));
      if (designSystem) {
        results.push(exportDesignTokens(designSystem, 'json'));
        results.push(exportDesignTokens(designSystem, 'css'));
        results.push(exportDesignTokens(designSystem, 'markdown'));
      }
      break;
  }

  if (options.includeDesignSystem && designSystem && options.format !== 'zip') {
    results.push(exportDesignTokens(designSystem, 'markdown'));
  }

  return results;
}

// Generate a deployable site structure
export function exportAsSite(
  screens: Screen[],
  designSystem: DesignSystem | null,
  routeMap: Record<string, string> // screenId -> route path
): ExportResult[] {
  const results: ExportResult[] = [];

  // Package.json
  results.push({
    filename: 'package.json',
    content: JSON.stringify({
      name: 'exported-site',
      version: '1.0.0',
      scripts: {
        dev: 'next dev',
        build: 'next build',
        start: 'next start',
      },
      dependencies: {
        next: '^15.0.0',
        react: '^19.0.0',
        'react-dom': '^19.0.0',
      },
    }, null, 2),
    mimeType: 'application/json',
  });

  // Layout with design system CSS
  const globalCSS = designSystem ? designSystemToCSSVariables(designSystem) : ':root {}';
  results.push({
    filename: 'app/globals.css',
    content: globalCSS + '\n\n* { margin: 0; padding: 0; box-sizing: border-box; }',
    mimeType: 'text/css',
  });

  // Page files
  screens.forEach(screen => {
    const route = routeMap[screen.id] || `/${slugify(screen.title)}`;
    const componentName = pascalCase(screen.title);
    const jsx = htmlToJSX(screen.html);

    results.push({
      filename: `app${route === '/' ? '' : route}/page.tsx`,
      content: `export default function ${componentName}Page() {\n  return (\n    <>\n${indent(jsx, 6)}\n    </>\n  );\n}\n`,
      mimeType: 'text/typescript',
    });
  });

  return results;
}

// ---- Helpers ----

function htmlToJSX(html: string): string {
  // Extract body content
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  let content = bodyMatch ? bodyMatch[1] : html;

  // Extract styles
  const styleMatch = html.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
  const styles = styleMatch ? styleMatch[1] : '';

  // Convert HTML attributes to JSX
  content = content
    .replace(/\bclass=/g, 'className=')
    .replace(/\bfor=/g, 'htmlFor=')
    .replace(/\btabindex=/g, 'tabIndex=')
    .replace(/\bautocomplete=/g, 'autoComplete=')
    .replace(/\bautofocus/g, 'autoFocus')
    .replace(/\bcellpadding=/g, 'cellPadding=')
    .replace(/\bcellspacing=/g, 'cellSpacing=')
    .replace(/\bcolspan=/g, 'colSpan=')
    .replace(/\browspan=/g, 'rowSpan=')
    .replace(/<!--[\s\S]*?-->/g, '{/* $& */}');

  // Convert inline styles to objects
  content = content.replace(/style="([^"]+)"/g, (_, styleStr) => {
    const obj = styleStr.split(';').filter(Boolean).map((s: string) => {
      const [prop, val] = s.split(':').map((p: string) => p.trim());
      const camelProp = prop.replace(/-([a-z])/g, (_: string, c: string) => c.toUpperCase());
      return `${camelProp}: '${val}'`;
    }).join(', ');
    return `style={{${obj}}}`;
  });

  if (styles) {
    content = `<style dangerouslySetInnerHTML={{__html: \`${styles}\`}} />\n${content}`;
  }

  return content.trim();
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function pascalCase(text: string): string {
  return text
    .split(/[^a-zA-Z0-9]+/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}

function indent(text: string, spaces: number): string {
  const pad = ' '.repeat(spaces);
  return text.split('\n').map(line => pad + line).join('\n');
}
