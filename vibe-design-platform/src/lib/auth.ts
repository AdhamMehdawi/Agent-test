// ============================================================
// Authentication & User Management
// Supports local auth with user/subscriber roles
// ============================================================

import { v4 as uuid } from 'uuid';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'subscriber' | 'viewer';
  plan: 'free' | 'pro' | 'enterprise';
  avatarUrl?: string;
  projectIds: string[];
  usage: {
    generationsUsed: number;
    generationsLimit: number;
    screensCreated: number;
    exportsUsed: number;
  };
  createdAt: string;
  lastLoginAt: string;
}

export interface Subscription {
  id: string;
  userId: string;
  plan: 'free' | 'pro' | 'enterprise';
  status: 'active' | 'cancelled' | 'expired' | 'trial';
  currentPeriodStart: string;
  currentPeriodEnd: string;
  features: SubscriptionFeatures;
}

export interface SubscriptionFeatures {
  maxProjects: number;
  maxScreensPerProject: number;
  maxGenerationsPerMonth: number;
  maxExportsPerMonth: number;
  voiceEnabled: boolean;
  mcpAccess: boolean;
  priorityGeneration: boolean;
  customDesignSystems: boolean;
  teamCollaboration: boolean;
}

const PLAN_FEATURES: Record<string, SubscriptionFeatures> = {
  free: {
    maxProjects: 3,
    maxScreensPerProject: 10,
    maxGenerationsPerMonth: 50,
    maxExportsPerMonth: 10,
    voiceEnabled: false,
    mcpAccess: false,
    priorityGeneration: false,
    customDesignSystems: false,
    teamCollaboration: false,
  },
  pro: {
    maxProjects: 20,
    maxScreensPerProject: 50,
    maxGenerationsPerMonth: 500,
    maxExportsPerMonth: 100,
    voiceEnabled: true,
    mcpAccess: true,
    priorityGeneration: true,
    customDesignSystems: true,
    teamCollaboration: false,
  },
  enterprise: {
    maxProjects: -1, // unlimited
    maxScreensPerProject: -1,
    maxGenerationsPerMonth: -1,
    maxExportsPerMonth: -1,
    voiceEnabled: true,
    mcpAccess: true,
    priorityGeneration: true,
    customDesignSystems: true,
    teamCollaboration: true,
  },
};

// In-memory user store (replace with database in production)
const users = new Map<string, User>();
const sessions = new Map<string, string>(); // sessionToken -> userId
const subscriptions = new Map<string, Subscription>();

export function getPlanFeatures(plan: string): SubscriptionFeatures {
  return PLAN_FEATURES[plan] || PLAN_FEATURES.free;
}

export function registerUser(email: string, name: string, plan: 'free' | 'pro' | 'enterprise' = 'free'): User {
  const existing = Array.from(users.values()).find(u => u.email === email);
  if (existing) throw new Error('User already exists');

  const id = uuid();
  const features = getPlanFeatures(plan);
  const user: User = {
    id,
    email,
    name,
    role: 'subscriber',
    plan,
    projectIds: [],
    usage: {
      generationsUsed: 0,
      generationsLimit: features.maxGenerationsPerMonth,
      screensCreated: 0,
      exportsUsed: 0,
    },
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  };

  users.set(id, user);

  // Create subscription
  const sub: Subscription = {
    id: uuid(),
    userId: id,
    plan,
    status: plan === 'free' ? 'active' : 'trial',
    currentPeriodStart: new Date().toISOString(),
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    features,
  };
  subscriptions.set(sub.id, sub);

  return user;
}

export function loginUser(email: string): { user: User; sessionToken: string } | null {
  const user = Array.from(users.values()).find(u => u.email === email);
  if (!user) return null;

  user.lastLoginAt = new Date().toISOString();
  const sessionToken = uuid();
  sessions.set(sessionToken, user.id);

  return { user, sessionToken };
}

export function getUserFromSession(sessionToken: string): User | null {
  const userId = sessions.get(sessionToken);
  if (!userId) return null;
  return users.get(userId) || null;
}

export function getUser(userId: string): User | null {
  return users.get(userId) || null;
}

export function getAllUsers(): User[] {
  return Array.from(users.values());
}

export function getUserSubscription(userId: string): Subscription | null {
  return Array.from(subscriptions.values()).find(s => s.userId === userId) || null;
}

export function updateSubscription(userId: string, plan: 'free' | 'pro' | 'enterprise'): Subscription | null {
  const sub = Array.from(subscriptions.values()).find(s => s.userId === userId);
  if (!sub) return null;

  sub.plan = plan;
  sub.features = getPlanFeatures(plan);
  sub.status = 'active';

  // Update user too
  const user = users.get(userId);
  if (user) {
    user.plan = plan;
    user.usage.generationsLimit = sub.features.maxGenerationsPerMonth;
  }

  return sub;
}

export function checkUsageLimit(userId: string, action: 'generation' | 'export'): { allowed: boolean; reason?: string } {
  const user = users.get(userId);
  if (!user) return { allowed: false, reason: 'User not found' };

  const sub = Array.from(subscriptions.values()).find(s => s.userId === userId);
  if (!sub) return { allowed: false, reason: 'No subscription' };

  if (sub.status !== 'active' && sub.status !== 'trial') {
    return { allowed: false, reason: 'Subscription is not active' };
  }

  const features = sub.features;

  if (action === 'generation') {
    if (features.maxGenerationsPerMonth !== -1 && user.usage.generationsUsed >= features.maxGenerationsPerMonth) {
      return { allowed: false, reason: `Generation limit reached (${features.maxGenerationsPerMonth}/month)` };
    }
  }

  if (action === 'export') {
    if (features.maxExportsPerMonth !== -1 && user.usage.exportsUsed >= features.maxExportsPerMonth) {
      return { allowed: false, reason: `Export limit reached (${features.maxExportsPerMonth}/month)` };
    }
  }

  return { allowed: true };
}

export function incrementUsage(userId: string, action: 'generation' | 'export' | 'screen'): void {
  const user = users.get(userId);
  if (!user) return;

  if (action === 'generation') user.usage.generationsUsed++;
  if (action === 'export') user.usage.exportsUsed++;
  if (action === 'screen') user.usage.screensCreated++;
}

export function logoutUser(sessionToken: string): void {
  sessions.delete(sessionToken);
}

// Initialize demo users
export function initDemoUsers(): void {
  if (users.size > 0) return;

  registerUser('admin@vibe.design', 'Admin User', 'enterprise');
  const admin = Array.from(users.values()).find(u => u.email === 'admin@vibe.design');
  if (admin) admin.role = 'admin';

  registerUser('pro@vibe.design', 'Pro User', 'pro');
  registerUser('free@vibe.design', 'Free User', 'free');
}
