import { NextRequest, NextResponse } from 'next/server';
import {
  registerUser,
  loginUser,
  getUserFromSession,
  logoutUser,
  getUserSubscription,
  updateSubscription,
  getAllUsers,
  checkUsageLimit,
  initDemoUsers,
} from '@/lib/auth';

// Initialize demo users on first load
initDemoUsers();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'register': {
        const { email, name, plan } = body;
        if (!email || !name) {
          return NextResponse.json({ error: 'Email and name required' }, { status: 400 });
        }
        try {
          const user = registerUser(email, name, plan || 'free');
          return NextResponse.json({ user });
        } catch (e) {
          return NextResponse.json({ error: (e as Error).message }, { status: 400 });
        }
      }

      case 'login': {
        const { email } = body;
        if (!email) {
          return NextResponse.json({ error: 'Email required' }, { status: 400 });
        }
        const result = loginUser(email);
        if (!result) {
          return NextResponse.json({ error: 'User not found' }, { status: 401 });
        }
        return NextResponse.json(result);
      }

      case 'session': {
        const { sessionToken } = body;
        if (!sessionToken) {
          return NextResponse.json({ error: 'Session token required' }, { status: 400 });
        }
        const user = getUserFromSession(sessionToken);
        if (!user) {
          return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
        }
        const subscription = getUserSubscription(user.id);
        return NextResponse.json({ user, subscription });
      }

      case 'logout': {
        const { sessionToken } = body;
        if (sessionToken) logoutUser(sessionToken);
        return NextResponse.json({ success: true });
      }

      case 'upgrade': {
        const { userId, plan } = body;
        if (!userId || !plan) {
          return NextResponse.json({ error: 'userId and plan required' }, { status: 400 });
        }
        const sub = updateSubscription(userId, plan);
        if (!sub) {
          return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }
        return NextResponse.json({ subscription: sub });
      }

      case 'check-limit': {
        const { userId, limitAction } = body;
        const result = checkUsageLimit(userId, limitAction);
        return NextResponse.json(result);
      }

      case 'list-users': {
        const users = getAllUsers();
        return NextResponse.json({ users });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Auth error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
