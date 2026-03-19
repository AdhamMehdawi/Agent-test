#!/usr/bin/env node
// ============================================================
// Module 7: MCP Server
// Exposes design platform capabilities to external AI agents
// ============================================================

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const server = new Server(
  {
    name: 'vibe-design-platform',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// In-memory project store for MCP
interface MCPProject {
  id: string;
  title: string;
  screens: Array<{
    id: string;
    title: string;
    html: string;
    prompt: string;
  }>;
  designMd: string;
}

const projects: Map<string, MCPProject> = new Map();
let projectCounter = 0;

// List all available tools
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'create_project',
      description: 'Create a new design project on the platform',
      inputSchema: {
        type: 'object' as const,
        properties: {
          title: { type: 'string', description: 'Project title' },
        },
        required: ['title'],
      },
    },
    {
      name: 'generate_screen',
      description: 'Generate a UI screen from a text prompt within a project',
      inputSchema: {
        type: 'object' as const,
        properties: {
          projectId: { type: 'string', description: 'Project ID' },
          prompt: { type: 'string', description: 'Description of the UI to generate' },
        },
        required: ['projectId', 'prompt'],
      },
    },
    {
      name: 'list_projects',
      description: 'List all design projects',
      inputSchema: {
        type: 'object' as const,
        properties: {},
      },
    },
    {
      name: 'list_screens',
      description: 'List all screens in a project',
      inputSchema: {
        type: 'object' as const,
        properties: {
          projectId: { type: 'string', description: 'Project ID' },
        },
        required: ['projectId'],
      },
    },
    {
      name: 'get_screen_html',
      description: 'Get the HTML/CSS code of a specific screen',
      inputSchema: {
        type: 'object' as const,
        properties: {
          projectId: { type: 'string', description: 'Project ID' },
          screenId: { type: 'string', description: 'Screen ID' },
        },
        required: ['projectId', 'screenId'],
      },
    },
    {
      name: 'edit_screen',
      description: 'Apply edits to an existing screen via text description',
      inputSchema: {
        type: 'object' as const,
        properties: {
          projectId: { type: 'string', description: 'Project ID' },
          screenId: { type: 'string', description: 'Screen ID' },
          instruction: { type: 'string', description: 'Edit instruction' },
        },
        required: ['projectId', 'screenId', 'instruction'],
      },
    },
    {
      name: 'create_variants',
      description: 'Generate N design variants of a screen',
      inputSchema: {
        type: 'object' as const,
        properties: {
          projectId: { type: 'string', description: 'Project ID' },
          prompt: { type: 'string', description: 'Base design prompt' },
          count: { type: 'number', description: 'Number of variants to generate (1-5)' },
        },
        required: ['projectId', 'prompt', 'count'],
      },
    },
    {
      name: 'extract_design_system',
      description: 'Extract design tokens from provided HTML and return as DESIGN.md format',
      inputSchema: {
        type: 'object' as const,
        properties: {
          html: { type: 'string', description: 'HTML to extract design tokens from' },
        },
        required: ['html'],
      },
    },
    {
      name: 'build_site',
      description: 'Map screens to routes and export as a deployable site structure',
      inputSchema: {
        type: 'object' as const,
        properties: {
          projectId: { type: 'string', description: 'Project ID' },
          routeMap: {
            type: 'object',
            description: 'Map of screen IDs to route paths',
            additionalProperties: { type: 'string' },
          },
        },
        required: ['projectId'],
      },
    },
  ],
}));

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case 'create_project': {
      const id = `proj-${++projectCounter}`;
      const project: MCPProject = {
        id,
        title: (args as { title: string }).title,
        screens: [],
        designMd: '',
      };
      projects.set(id, project);
      return {
        content: [{ type: 'text' as const, text: JSON.stringify({ id, title: project.title, message: 'Project created successfully' }) }],
      };
    }

    case 'generate_screen': {
      const { projectId, prompt } = args as { projectId: string; prompt: string };
      const project = projects.get(projectId);
      if (!project) {
        return { content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Project not found' }) }] };
      }

      // Generate mock UI for MCP (in production, call the LLM)
      const screenId = `screen-${Date.now()}`;
      const html = generateMockScreen(prompt);
      project.screens.push({ id: screenId, title: prompt.slice(0, 50), html, prompt });

      return {
        content: [{ type: 'text' as const, text: JSON.stringify({ screenId, title: prompt.slice(0, 50), htmlLength: html.length }) }],
      };
    }

    case 'list_projects': {
      const list = Array.from(projects.values()).map(p => ({
        id: p.id,
        title: p.title,
        screenCount: p.screens.length,
      }));
      return { content: [{ type: 'text' as const, text: JSON.stringify(list) }] };
    }

    case 'list_screens': {
      const { projectId } = args as { projectId: string };
      const project = projects.get(projectId);
      if (!project) {
        return { content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Project not found' }) }] };
      }
      const screenList = project.screens.map(s => ({ id: s.id, title: s.title }));
      return { content: [{ type: 'text' as const, text: JSON.stringify(screenList) }] };
    }

    case 'get_screen_html': {
      const { projectId, screenId } = args as { projectId: string; screenId: string };
      const project = projects.get(projectId);
      if (!project) {
        return { content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Project not found' }) }] };
      }
      const screen = project.screens.find(s => s.id === screenId);
      if (!screen) {
        return { content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Screen not found' }) }] };
      }
      return { content: [{ type: 'text' as const, text: screen.html }] };
    }

    case 'edit_screen': {
      const { projectId, screenId, instruction } = args as { projectId: string; screenId: string; instruction: string };
      const project = projects.get(projectId);
      if (!project) {
        return { content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Project not found' }) }] };
      }
      const screen = project.screens.find(s => s.id === screenId);
      if (!screen) {
        return { content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Screen not found' }) }] };
      }
      // In production, send to LLM for editing
      screen.html = screen.html.replace('</body>', `<!-- Edited: ${instruction} -->\n</body>`);
      return { content: [{ type: 'text' as const, text: JSON.stringify({ message: 'Screen edited', instruction }) }] };
    }

    case 'create_variants': {
      const { projectId, prompt, count } = args as { projectId: string; prompt: string; count: number };
      const project = projects.get(projectId);
      if (!project) {
        return { content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Project not found' }) }] };
      }
      const variants = [];
      const actualCount = Math.min(Math.max(count, 1), 5);
      for (let i = 0; i < actualCount; i++) {
        const screenId = `screen-${Date.now()}-${i}`;
        const html = generateMockScreen(`${prompt} (variant ${i + 1})`);
        project.screens.push({ id: screenId, title: `${prompt.slice(0, 40)} v${i + 1}`, html, prompt });
        variants.push({ screenId, title: `Variant ${i + 1}` });
      }
      return { content: [{ type: 'text' as const, text: JSON.stringify({ variants }) }] };
    }

    case 'extract_design_system': {
      const { html } = args as { html: string };
      const colors = new Set<string>();
      const colorRegex = /#[0-9a-fA-F]{3,8}/g;
      let match;
      while ((match = colorRegex.exec(html))) {
        colors.add(match[0]);
      }
      const designMd = `# DESIGN.md\n\n## Colors\n${[...colors].map(c => `- \`${c}\``).join('\n')}\n`;
      return { content: [{ type: 'text' as const, text: designMd }] };
    }

    case 'build_site': {
      const { projectId, routeMap } = args as { projectId: string; routeMap?: Record<string, string> };
      const project = projects.get(projectId);
      if (!project) {
        return { content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Project not found' }) }] };
      }
      const routes = project.screens.map((s, i) => ({
        screenId: s.id,
        route: routeMap?.[s.id] || (i === 0 ? '/' : `/${s.title.toLowerCase().replace(/\s+/g, '-')}`),
        title: s.title,
      }));
      return {
        content: [{ type: 'text' as const, text: JSON.stringify({ routes, message: 'Site structure generated', screenCount: routes.length }) }],
      };
    }

    default:
      return { content: [{ type: 'text' as const, text: JSON.stringify({ error: `Unknown tool: ${name}` }) }] };
  }
});

function generateMockScreen(prompt: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${prompt.slice(0, 50)}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', sans-serif; background: #f8fafc; color: #1e293b; }
  .container { max-width: 1200px; margin: 0 auto; padding: 24px; }
  h1 { font-size: 32px; margin-bottom: 16px; }
  p { color: #64748b; line-height: 1.6; }
  .card { background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin-top: 16px; }
</style>
</head>
<body>
<div class="container">
  <h1>${prompt.slice(0, 50)}</h1>
  <p>Generated UI based on: ${prompt}</p>
  <div class="card">
    <h2>Content Area</h2>
    <p>This screen was generated via MCP tool call.</p>
  </div>
</div>
</body>
</html>`;
}

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Vibe Design Platform MCP Server running on stdio');
}

main().catch(console.error);
