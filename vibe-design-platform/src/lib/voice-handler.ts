// ============================================================
// Module 6: Voice Interaction Layer
// Speech-to-intent, concurrent commands, canvas-aware context
// ============================================================

import { VoiceCommand, LLMMessage, Screen } from '@/types';
import { callLLM } from './llm';

const INTENT_SYSTEM_PROMPT = `You are a voice command interpreter for a UI design platform. Analyze the spoken text and determine the user's intent.

Return a JSON object with:
{
  "intent": "generate" | "edit" | "critique" | "navigate" | "prototype" | "unknown",
  "confidence": 0.0 to 1.0,
  "parameters": {
    "prompt": "the design request if intent is generate/edit",
    "screenName": "target screen name if navigate",
    "action": "specific action if prototype (play/stop/link)"
  }
}

Intent definitions:
- generate: User wants to create a new screen or UI
- edit: User wants to modify an existing screen
- critique: User wants feedback on a design
- navigate: User wants to move to a different screen
- prototype: User wants to interact with the prototype
- unknown: Cannot determine intent

Output ONLY valid JSON.`;

export async function resolveVoiceIntent(
  transcript: string,
  canvasContext?: { selectedScreens: Screen[]; viewportCenter: string }
): Promise<VoiceCommand> {
  const messages: LLMMessage[] = [
    { role: 'system', content: INTENT_SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Voice command: "${transcript}"${
        canvasContext
          ? `\n\nCanvas context: ${canvasContext.selectedScreens.length} screen(s) selected. Viewport: ${canvasContext.viewportCenter}`
          : ''
      }`,
    },
  ];

  try {
    const result = await callLLM(messages);
    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return { transcript, ...JSON.parse(cleaned) };
  } catch {
    return classifyIntentLocally(transcript);
  }
}

// Fast local intent classification (no LLM needed)
function classifyIntentLocally(transcript: string): VoiceCommand {
  const lower = transcript.toLowerCase();

  if (/^(create|make|build|generate|design|show me)\b/.test(lower)) {
    return {
      transcript,
      intent: 'generate',
      confidence: 0.8,
      parameters: { prompt: transcript },
    };
  }

  if (/^(change|update|modify|edit|fix|adjust|move|resize)\b/.test(lower)) {
    return {
      transcript,
      intent: 'edit',
      confidence: 0.8,
      parameters: { prompt: transcript },
    };
  }

  if (/^(critique|review|evaluate|check|analyze|how does)\b/.test(lower)) {
    return {
      transcript,
      intent: 'critique',
      confidence: 0.8,
      parameters: {},
    };
  }

  if (/^(go to|navigate|show|open|switch to)\b/.test(lower)) {
    const screenName = lower.replace(/^(go to|navigate to|show|open|switch to)\s+/, '');
    return {
      transcript,
      intent: 'navigate',
      confidence: 0.7,
      parameters: { screenName },
    };
  }

  if (/^(play|preview|prototype|stop|link)\b/.test(lower)) {
    return {
      transcript,
      intent: 'prototype',
      confidence: 0.8,
      parameters: { action: lower.split(' ')[0] },
    };
  }

  return {
    transcript,
    intent: 'generate',
    confidence: 0.5,
    parameters: { prompt: transcript },
  };
}

// Parse compound commands into individual ones
export function parseCompoundCommand(transcript: string): string[] {
  // Split on common conjunctions
  const parts = transcript.split(/(?:\s+and\s+|\s*,\s*(?:and\s+)?|\s+then\s+|\s+also\s+)/i);
  return parts.map(p => p.trim()).filter(p => p.length > 0);
}

// Browser-based speech recognition wrapper
export function createSpeechRecognition(): {
  start: () => void;
  stop: () => void;
  onResult: (callback: (transcript: string, isFinal: boolean) => void) => void;
  onError: (callback: (error: string) => void) => void;
  isSupported: boolean;
} {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const SpeechRecognition = typeof window !== 'undefined'
    ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    : null;

  if (!SpeechRecognition) {
    return {
      start: () => {},
      stop: () => {},
      onResult: () => {},
      onError: () => {},
      isSupported: false,
    };
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  let resultCallback: ((transcript: string, isFinal: boolean) => void) | null = null;
  let errorCallback: ((error: string) => void) | null = null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recognition.onresult = (event: any) => {
    const last = event.results[event.results.length - 1];
    const transcript = last[0].transcript;
    resultCallback?.(transcript, last.isFinal);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  recognition.onerror = (event: any) => {
    errorCallback?.(event.error);
  };

  return {
    start: () => recognition.start(),
    stop: () => recognition.stop(),
    onResult: (cb) => { resultCallback = cb; },
    onError: (cb) => { errorCallback = cb; },
    isSupported: true,
  };
}
