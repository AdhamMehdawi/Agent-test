// ============================================================
// Module 5: Design System Manager & DESIGN.md
// Extract, parse, and apply design tokens
// ============================================================

import { DesignSystem, DesignToken } from '@/types';

const DEFAULT_DESIGN_SYSTEM: DesignSystem = {
  brand: {
    name: 'My Project',
    voice: ['modern', 'professional', 'friendly'],
  },
  colors: {
    primary: '#3B82F6',
    'primary-dark': '#2563EB',
    secondary: '#10B981',
    accent: '#F59E0B',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    text: '#1E293B',
    'text-secondary': '#64748B',
    border: '#E2E8F0',
    error: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
  },
  typography: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    scale: {
      h1: '36px',
      h2: '30px',
      h3: '24px',
      h4: '20px',
      h5: '16px',
      body: '16px',
      'body-small': '14px',
      caption: '12px',
    },
    weights: {
      light: 300,
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  spacing: ['4px', '8px', '12px', '16px', '24px', '32px', '48px', '64px'],
  components: {
    'button-primary': 'bg-blue-500 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-600 transition',
    'button-secondary': 'bg-white text-blue-500 border-2 border-blue-500 px-6 py-3 rounded-lg font-medium hover:bg-blue-50 transition',
    card: 'bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition',
    input: 'w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent',
  },
  layout: {
    maxWidth: '1280px',
    columns: 12,
    gutter: '24px',
    breakpoints: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
    },
  },
};

export function getDefaultDesignSystem(): DesignSystem {
  return JSON.parse(JSON.stringify(DEFAULT_DESIGN_SYSTEM));
}

export function designSystemToMarkdown(ds: DesignSystem): string {
  let md = `# DESIGN.md\n\n`;

  md += `## Brand\n`;
  md += `- **Name:** ${ds.brand.name}\n`;
  md += `- **Voice:** ${ds.brand.voice.join(', ')}\n\n`;

  md += `## Colors\n`;
  Object.entries(ds.colors).forEach(([name, value]) => {
    md += `- **${name}:** \`${value}\`\n`;
  });
  md += '\n';

  md += `## Typography\n`;
  md += `- **Font Family:** ${ds.typography.fontFamily}\n`;
  md += `- **Scale:**\n`;
  Object.entries(ds.typography.scale).forEach(([name, value]) => {
    md += `  - ${name}: ${value}\n`;
  });
  md += `- **Weights:**\n`;
  Object.entries(ds.typography.weights).forEach(([name, value]) => {
    md += `  - ${name}: ${value}\n`;
  });
  md += '\n';

  md += `## Spacing\n`;
  md += `Scale: ${ds.spacing.join(' | ')}\n\n`;

  md += `## Components\n`;
  Object.entries(ds.components).forEach(([name, classes]) => {
    md += `- **${name}:** \`${classes}\`\n`;
  });
  md += '\n';

  md += `## Layout\n`;
  md += `- **Max Width:** ${ds.layout.maxWidth}\n`;
  md += `- **Columns:** ${ds.layout.columns}\n`;
  md += `- **Gutter:** ${ds.layout.gutter}\n`;
  md += `- **Breakpoints:**\n`;
  Object.entries(ds.layout.breakpoints).forEach(([name, value]) => {
    md += `  - ${name}: ${value}\n`;
  });

  return md;
}

export function parseDesignMd(markdown: string): DesignSystem {
  const ds = getDefaultDesignSystem();

  // Parse brand name
  const nameMatch = markdown.match(/\*\*Name:\*\*\s*(.+)/);
  if (nameMatch) ds.brand.name = nameMatch[1].trim();

  // Parse brand voice
  const voiceMatch = markdown.match(/\*\*Voice:\*\*\s*(.+)/);
  if (voiceMatch) ds.brand.voice = voiceMatch[1].split(',').map(v => v.trim());

  // Parse colors
  const colorRegex = /\*\*(\S+):\*\*\s*`(#[0-9a-fA-F]{3,8})`/g;
  let match;
  while ((match = colorRegex.exec(markdown))) {
    ds.colors[match[1]] = match[2];
  }

  // Parse font family
  const fontMatch = markdown.match(/\*\*Font Family:\*\*\s*(.+)/);
  if (fontMatch) ds.typography.fontFamily = fontMatch[1].trim();

  return ds;
}

export function extractTokensFromHTML(html: string): DesignToken[] {
  const tokens: DesignToken[] = [];
  const colors = new Set<string>();
  const fonts = new Set<string>();
  const spacings = new Set<string>();

  // Extract colors
  const colorRegex = /#[0-9a-fA-F]{3,8}/g;
  let match;
  while ((match = colorRegex.exec(html))) {
    colors.add(match[0]);
  }

  // Extract rgb/rgba colors
  const rgbRegex = /rgba?\([^)]+\)/g;
  while ((match = rgbRegex.exec(html))) {
    colors.add(match[0]);
  }

  // Extract font families
  const fontRegex = /font-family:\s*([^;]+)/g;
  while ((match = fontRegex.exec(html))) {
    fonts.add(match[1].trim());
  }

  // Extract spacing values
  const spacingRegex = /(?:padding|margin|gap):\s*([^;]+)/g;
  while ((match = spacingRegex.exec(html))) {
    spacings.add(match[1].trim());
  }

  let id = 0;
  colors.forEach(color => {
    tokens.push({
      id: `token-color-${id++}`,
      projectId: '',
      category: 'color',
      name: `color-${id}`,
      value: color,
    });
  });

  fonts.forEach(font => {
    tokens.push({
      id: `token-font-${id++}`,
      projectId: '',
      category: 'typography',
      name: `font-${id}`,
      value: font,
    });
  });

  spacings.forEach(spacing => {
    tokens.push({
      id: `token-spacing-${id++}`,
      projectId: '',
      category: 'spacing',
      name: `spacing-${id}`,
      value: spacing,
    });
  });

  return tokens;
}

export function designSystemToCSSVariables(ds: DesignSystem): string {
  let css = ':root {\n';

  Object.entries(ds.colors).forEach(([name, value]) => {
    css += `  --color-${name}: ${value};\n`;
  });

  Object.entries(ds.typography.scale).forEach(([name, value]) => {
    css += `  --font-size-${name}: ${value};\n`;
  });

  ds.spacing.forEach((value, i) => {
    css += `  --spacing-${i + 1}: ${value};\n`;
  });

  css += `  --font-family: ${ds.typography.fontFamily};\n`;
  css += `  --max-width: ${ds.layout.maxWidth};\n`;
  css += `  --grid-columns: ${ds.layout.columns};\n`;
  css += `  --grid-gutter: ${ds.layout.gutter};\n`;

  css += '}\n';
  return css;
}

export function designSystemToJSON(ds: DesignSystem): string {
  return JSON.stringify(ds, null, 2);
}
