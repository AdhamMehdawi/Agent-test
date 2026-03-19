import { NextRequest, NextResponse } from 'next/server';
import { extractTokensFromHTML } from '@/lib/design-system';

export async function POST(request: NextRequest) {
  try {
    const { html } = await request.json();
    if (!html) {
      return NextResponse.json({ error: 'HTML is required' }, { status: 400 });
    }
    const tokens = extractTokensFromHTML(html);
    return NextResponse.json({ tokens });
  } catch (error) {
    console.error('Token extraction error:', error);
    return NextResponse.json({ error: 'Failed to extract tokens' }, { status: 500 });
  }
}
