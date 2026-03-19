// ============================================================
// Module 7.2: Vibe Design Platform SDK
// Developer-friendly API for interacting with the platform
// ============================================================

export interface VibeConfig {
  baseUrl: string;
  apiKey?: string;
}

export interface GenerateOptions {
  prompt: string;
  projectId?: string;
  designSystem?: Record<string, unknown>;
  mode?: 'single' | 'multi';
  screenNames?: string[];
}

export interface Screen {
  screenId: string;
  title: string;
  html: string;
}

export interface CritiqueResult {
  overall: string;
  scores: Record<string, number>;
  issues: Array<{ severity: string; category: string; description: string; suggestion: string }>;
  suggestions: string[];
}

export class VibeDesignClient {
  private baseUrl: string;
  private apiKey?: string;

  constructor(config: VibeConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.apiKey = config.apiKey;
  }

  private async request<T>(path: string, body: Record<string, unknown>): Promise<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.apiKey) headers['Authorization'] = `Bearer ${this.apiKey}`;

    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`Vibe API error: ${res.status} ${await res.text()}`);
    }

    return res.json();
  }

  // Generate a UI screen from a text prompt
  async generate(options: GenerateOptions): Promise<Screen> {
    return this.request<Screen>('/api/generate', {
      prompt: options.prompt,
      projectId: options.projectId,
      designSystem: options.designSystem,
      mode: options.mode,
      screenNames: options.screenNames,
    });
  }

  // Generate multiple screens at once
  async generateMulti(prompt: string, screenNames: string[]): Promise<{ screens: Screen[] }> {
    return this.request<{ screens: Screen[] }>('/api/generate', {
      prompt,
      mode: 'multi',
      screenNames,
    });
  }

  // Enhance a prompt with UI/UX specificity
  async enhancePrompt(prompt: string, designSystem?: Record<string, unknown>): Promise<{ enhanced: string }> {
    return this.request<{ enhanced: string }>('/api/enhance-prompt', {
      prompt,
      designSystem,
    });
  }

  // Critique a screen's design quality
  async critique(html: string, designSystem?: Record<string, unknown>): Promise<CritiqueResult> {
    return this.request<CritiqueResult>('/api/critique', { html, designSystem });
  }

  // Extract design tokens from HTML
  async extractTokens(html: string): Promise<{ tokens: Array<{ category: string; name: string; value: string }> }> {
    return this.request('/api/extract-tokens', { html });
  }

  // Start a design interview
  async startInterview(projectId?: string): Promise<Record<string, unknown>> {
    return this.request('/api/interview', { action: 'start', projectId });
  }

  // Process a voice command
  async processVoice(transcript: string): Promise<{ commands: Array<{ intent: string; parameters: Record<string, string> }> }> {
    return this.request('/api/voice', { transcript });
  }

  // Export screens in various formats
  async export(
    screens: Screen[],
    format: 'html' | 'react' | 'json-tokens' | 'css-variables',
    designSystem?: Record<string, unknown>
  ): Promise<{ files: Array<{ filename: string; content: string }> }> {
    return this.request('/api/export', {
      screens,
      designSystem,
      options: { format },
    });
  }
}

// Singleton instance with env config
let defaultClient: VibeDesignClient | null = null;

export function getClient(config?: Partial<VibeConfig>): VibeDesignClient {
  if (!defaultClient || config) {
    defaultClient = new VibeDesignClient({
      baseUrl: config?.baseUrl || process.env.VIBE_DESIGN_URL || 'http://localhost:3000',
      apiKey: config?.apiKey || process.env.VIBE_DESIGN_API_KEY,
    });
  }
  return defaultClient;
}

export default VibeDesignClient;
