import { NextRequest, NextResponse } from 'next/server';
import { exportProject, exportAsSite } from '@/lib/export-pipeline';

export async function POST(request: NextRequest) {
  try {
    const { screens, designSystem, options, routeMap } = await request.json();

    if (!screens || !Array.isArray(screens)) {
      return NextResponse.json({ error: 'Screens array is required' }, { status: 400 });
    }

    if (routeMap) {
      const results = exportAsSite(screens, designSystem, routeMap);
      return NextResponse.json({ files: results });
    }

    const results = exportProject(screens, designSystem, options || { format: 'html' });
    return NextResponse.json({ files: results });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Failed to export' }, { status: 500 });
  }
}
