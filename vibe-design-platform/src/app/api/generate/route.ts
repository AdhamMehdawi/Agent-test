// ============================================================
// API Route: POST /api/generate
// Generate UI from text prompt
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { generateUI, generateMultiScreen, generateNextScreen } from '@/lib/ui-generator';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, projectId, designSystem, mode, screenNames, currentScreenHTML, clickedElement } = body;

    if (!prompt && mode !== 'next-screen') {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    // Multi-screen generation
    if (mode === 'multi' && screenNames?.length) {
      const results = await generateMultiScreen(prompt, screenNames, designSystem);
      return NextResponse.json({ screens: results });
    }

    // Auto-generate next screen
    if (mode === 'next-screen' && currentScreenHTML && clickedElement) {
      const result = await generateNextScreen(currentScreenHTML, clickedElement, designSystem);
      return NextResponse.json(result);
    }

    // Single screen generation
    const result = await generateUI({
      prompt,
      projectId: projectId || 'default',
      designSystem,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate UI' },
      { status: 500 }
    );
  }
}
