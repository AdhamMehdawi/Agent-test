import { NextRequest, NextResponse } from 'next/server';
import { critiqueScreen } from '@/lib/design-agent';

export async function POST(request: NextRequest) {
  try {
    const { html, designSystem } = await request.json();
    if (!html) {
      return NextResponse.json({ error: 'HTML is required' }, { status: 400 });
    }
    const critique = await critiqueScreen(html, designSystem);
    return NextResponse.json(critique);
  } catch (error) {
    console.error('Critique error:', error);
    return NextResponse.json({ error: 'Failed to critique' }, { status: 500 });
  }
}
