import { NextRequest, NextResponse } from 'next/server';
import { enhancePrompt } from '@/lib/prompt-enhancer';

export async function POST(request: NextRequest) {
  try {
    const { prompt, designSystem } = await request.json();
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }
    const enhanced = await enhancePrompt(prompt, designSystem);
    return NextResponse.json({ enhanced });
  } catch (error) {
    console.error('Enhancement error:', error);
    return NextResponse.json({ error: 'Failed to enhance prompt' }, { status: 500 });
  }
}
