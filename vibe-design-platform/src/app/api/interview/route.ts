import { NextRequest, NextResponse } from 'next/server';
import { startInterview, answerInterviewQuestion, generateFromInterview } from '@/lib/design-agent';

export async function POST(request: NextRequest) {
  try {
    const { action, projectId, state, answer } = await request.json();

    switch (action) {
      case 'start':
        return NextResponse.json(startInterview(projectId || 'default'));

      case 'answer':
        if (!state || !answer) {
          return NextResponse.json({ error: 'State and answer required' }, { status: 400 });
        }
        return NextResponse.json(answerInterviewQuestion(state, answer));

      case 'generate':
        if (!state?.isComplete) {
          return NextResponse.json({ error: 'Interview not complete' }, { status: 400 });
        }
        const screens = await generateFromInterview(state);
        return NextResponse.json({ screens });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Interview error:', error);
    return NextResponse.json({ error: 'Failed to process interview' }, { status: 500 });
  }
}
