import { NextRequest, NextResponse } from 'next/server';
import { resolveVoiceIntent, parseCompoundCommand } from '@/lib/voice-handler';

export async function POST(request: NextRequest) {
  try {
    const { transcript, canvasContext } = await request.json();

    if (!transcript) {
      return NextResponse.json({ error: 'Transcript is required' }, { status: 400 });
    }

    // Check for compound commands
    const commands = parseCompoundCommand(transcript);

    if (commands.length > 1) {
      // Process compound commands concurrently
      const results = await Promise.all(
        commands.map(cmd => resolveVoiceIntent(cmd, canvasContext))
      );
      return NextResponse.json({ commands: results, isCompound: true });
    }

    const result = await resolveVoiceIntent(transcript, canvasContext);
    return NextResponse.json({ commands: [result], isCompound: false });
  } catch (error) {
    console.error('Voice processing error:', error);
    return NextResponse.json({ error: 'Failed to process voice' }, { status: 500 });
  }
}
