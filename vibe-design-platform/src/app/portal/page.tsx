'use client';

import { useState, useEffect, useCallback } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  plan: string;
  usage: {
    generationsUsed: number;
    generationsLimit: number;
    screensCreated: number;
    exportsUsed: number;
  };
  projectIds: string[];
  createdAt: string;
  lastLoginAt: string;
}

interface Subscription {
  id: string;
  plan: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  features: {
    maxProjects: number;
    maxScreensPerProject: number;
    maxGenerationsPerMonth: number;
    maxExportsPerMonth: number;
    voiceEnabled: boolean;
    mcpAccess: boolean;
    priorityGeneration: boolean;
    customDesignSystems: boolean;
    teamCollaboration: boolean;
  };
}

type PortalView = 'login' | 'register' | 'dashboard' | 'admin';

export default function PortalPage() {
  const [view, setView] = useState<PortalView>('login');
  const [user, setUser] = useState<User | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [sessionToken, setSessionToken] = useState<string>('');
  const [allUsers, setAllUsers] = useState<User[]>([]);

  // Form state
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<'free' | 'pro' | 'enterprise'>('free');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchSession = useCallback(async (token: string) => {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'session', sessionToken: token }),
    });
    const data = await res.json();
    if (data.user) {
      setUser(data.user);
      setSubscription(data.subscription);
      setView(data.user.role === 'admin' ? 'admin' : 'dashboard');
    }
  }, []);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('vibe-session') : null;
    if (saved) {
      setSessionToken(saved);
      fetchSession(saved);
    }
  }, [fetchSession]);

  const handleLogin = async () => {
    setError('');
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', email }),
    });
    const data = await res.json();
    if (data.error) {
      setError(data.error);
      return;
    }
    setUser(data.user);
    setSessionToken(data.sessionToken);
    localStorage.setItem('vibe-session', data.sessionToken);
    fetchSession(data.sessionToken);
  };

  const handleRegister = async () => {
    setError('');
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'register', email, name, plan: selectedPlan }),
    });
    const data = await res.json();
    if (data.error) {
      setError(data.error);
      return;
    }
    setSuccess('Account created! Please log in.');
    setView('login');
  };

  const handleLogout = async () => {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout', sessionToken }),
    });
    setUser(null);
    setSubscription(null);
    setSessionToken('');
    localStorage.removeItem('vibe-session');
    setView('login');
  };

  const handleUpgrade = async (plan: 'free' | 'pro' | 'enterprise') => {
    if (!user) return;
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'upgrade', userId: user.id, plan }),
    });
    const data = await res.json();
    if (data.subscription) {
      setSubscription(data.subscription);
      setUser({ ...user, plan });
      setSuccess(`Upgraded to ${plan} plan!`);
    }
  };

  const loadAllUsers = async () => {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list-users' }),
    });
    const data = await res.json();
    if (data.users) setAllUsers(data.users);
  };

  // ---- Render Views ----

  if (view === 'login') {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.logo}>V</div>
          <h1 style={styles.title}>Vibe Design Platform</h1>
          <p style={styles.subtitle}>Sign in to your account</p>

          {error && <div style={styles.error}>{error}</div>}
          {success && <div style={styles.success}>{success}</div>}

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            style={styles.input}
            onKeyDown={(e) => { if (e.key === 'Enter') handleLogin(); }}
          />
          <button onClick={handleLogin} style={styles.btnPrimary}>Sign In</button>
          <button onClick={() => { setView('register'); setError(''); setSuccess(''); }} style={styles.btnLink}>
            Create an account
          </button>

          <div style={styles.demoBox}>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: 8 }}>Demo accounts:</p>
            <button onClick={() => { setEmail('admin@vibe.design'); }} style={styles.demoBtn}>Admin</button>
            <button onClick={() => { setEmail('pro@vibe.design'); }} style={styles.demoBtn}>Pro User</button>
            <button onClick={() => { setEmail('free@vibe.design'); }} style={styles.demoBtn}>Free User</button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'register') {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.logo}>V</div>
          <h1 style={styles.title}>Create Account</h1>
          <p style={styles.subtitle}>Start designing with AI</p>

          {error && <div style={styles.error}>{error}</div>}

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            style={styles.input}
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            style={styles.input}
          />

          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: '13px', fontWeight: 500, color: '#374151', marginBottom: 8, display: 'block' }}>
              Select Plan
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['free', 'pro', 'enterprise'] as const).map(plan => (
                <button
                  key={plan}
                  onClick={() => setSelectedPlan(plan)}
                  style={{
                    flex: 1,
                    padding: '10px 8px',
                    borderRadius: '8px',
                    border: selectedPlan === plan ? '2px solid #3B82F6' : '1px solid #e2e8f0',
                    background: selectedPlan === plan ? '#EFF6FF' : 'white',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: selectedPlan === plan ? 600 : 400,
                    color: selectedPlan === plan ? '#1e40af' : '#64748b',
                    textTransform: 'capitalize',
                  }}
                >
                  {plan}
                </button>
              ))}
            </div>
          </div>

          <button onClick={handleRegister} style={styles.btnPrimary}>Create Account</button>
          <button onClick={() => { setView('login'); setError(''); }} style={styles.btnLink}>
            Already have an account? Sign in
          </button>
        </div>
      </div>
    );
  }

  if (view === 'admin' && user?.role === 'admin') {
    return (
      <div style={styles.portalContainer}>
        <div style={styles.portalHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={styles.logoSmall}>V</div>
            <span style={{ fontWeight: 600, fontSize: '15px' }}>Admin Portal</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '13px', color: '#64748b' }}>{user.name}</span>
            <button onClick={() => setView('dashboard')} style={styles.btnSmall}>My Dashboard</button>
            <button onClick={handleLogout} style={{ ...styles.btnSmall, background: '#FEE2E2', color: '#DC2626' }}>Logout</button>
          </div>
        </div>

        <div style={{ padding: 32, maxWidth: 1200, margin: '0 auto' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: 24 }}>User Management</h2>

          <button onClick={loadAllUsers} style={{ ...styles.btnPrimary, width: 'auto', marginBottom: 24 }}>
            Load Users
          </button>

          {allUsers.length > 0 && (
            <div style={{ background: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Email</th>
                    <th style={styles.th}>Role</th>
                    <th style={styles.th}>Plan</th>
                    <th style={styles.th}>Generations</th>
                    <th style={styles.th}>Screens</th>
                    <th style={styles.th}>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {allUsers.map(u => (
                    <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={styles.td}>{u.name}</td>
                      <td style={styles.td}>{u.email}</td>
                      <td style={styles.td}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '10px',
                          fontSize: '11px',
                          fontWeight: 500,
                          background: u.role === 'admin' ? '#DBEAFE' : '#F0FDF4',
                          color: u.role === 'admin' ? '#1e40af' : '#166534',
                        }}>
                          {u.role}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '10px',
                          fontSize: '11px',
                          fontWeight: 500,
                          background: u.plan === 'enterprise' ? '#EDE9FE' : u.plan === 'pro' ? '#FEF3C7' : '#F1F5F9',
                          color: u.plan === 'enterprise' ? '#5B21B6' : u.plan === 'pro' ? '#92400E' : '#64748b',
                        }}>
                          {u.plan}
                        </span>
                      </td>
                      <td style={styles.td}>{u.usage.generationsUsed}/{u.usage.generationsLimit === -1 ? 'unlimited' : u.usage.generationsLimit}</td>
                      <td style={styles.td}>{u.usage.screensCreated}</td>
                      <td style={styles.td}>{new Date(u.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Dashboard view
  return (
    <div style={styles.portalContainer}>
      <div style={styles.portalHeader}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={styles.logoSmall}>V</div>
          <span style={{ fontWeight: 600, fontSize: '15px' }}>Subscriber Portal</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: '13px', color: '#64748b' }}>{user?.name}</span>
          <span style={{
            padding: '2px 10px',
            borderRadius: '10px',
            fontSize: '11px',
            fontWeight: 600,
            background: user?.plan === 'enterprise' ? '#EDE9FE' : user?.plan === 'pro' ? '#FEF3C7' : '#F1F5F9',
            color: user?.plan === 'enterprise' ? '#5B21B6' : user?.plan === 'pro' ? '#92400E' : '#64748b',
            textTransform: 'uppercase',
          }}>
            {user?.plan}
          </span>
          {user?.role === 'admin' && (
            <button onClick={() => { setView('admin'); loadAllUsers(); }} style={styles.btnSmall}>Admin</button>
          )}
          <a href="/" style={styles.btnSmall}>Open Designer</a>
          <button onClick={handleLogout} style={{ ...styles.btnSmall, background: '#FEE2E2', color: '#DC2626' }}>Logout</button>
        </div>
      </div>

      <div style={{ padding: 32, maxWidth: 1200, margin: '0 auto' }}>
        {success && <div style={{ ...styles.success, marginBottom: 16 }}>{success}</div>}

        {/* Usage Stats */}
        <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: 24 }}>Dashboard</h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 32 }}>
          <StatCard
            label="Generations Used"
            value={`${user?.usage.generationsUsed || 0}`}
            max={user?.usage.generationsLimit === -1 ? 'unlimited' : `${user?.usage.generationsLimit || 0}`}
            color="#3B82F6"
          />
          <StatCard
            label="Screens Created"
            value={`${user?.usage.screensCreated || 0}`}
            max={subscription?.features.maxScreensPerProject === -1 ? 'unlimited' : `${(subscription?.features.maxScreensPerProject || 0) * (subscription?.features.maxProjects || 1)}`}
            color="#10B981"
          />
          <StatCard
            label="Exports Used"
            value={`${user?.usage.exportsUsed || 0}`}
            max={subscription?.features.maxExportsPerMonth === -1 ? 'unlimited' : `${subscription?.features.maxExportsPerMonth || 0}`}
            color="#F59E0B"
          />
          <StatCard
            label="Projects"
            value={`${user?.projectIds.length || 0}`}
            max={subscription?.features.maxProjects === -1 ? 'unlimited' : `${subscription?.features.maxProjects || 0}`}
            color="#8B5CF6"
          />
        </div>

        {/* Features */}
        <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: 16 }}>Your Features</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 32 }}>
          <FeatureItem label="Voice Interaction" enabled={subscription?.features.voiceEnabled || false} />
          <FeatureItem label="MCP Server Access" enabled={subscription?.features.mcpAccess || false} />
          <FeatureItem label="Priority Generation" enabled={subscription?.features.priorityGeneration || false} />
          <FeatureItem label="Custom Design Systems" enabled={subscription?.features.customDesignSystems || false} />
          <FeatureItem label="Team Collaboration" enabled={subscription?.features.teamCollaboration || false} />
        </div>

        {/* Subscription */}
        <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: 16 }}>Subscription</h3>
        <div style={{ display: 'flex', gap: 16, marginBottom: 32 }}>
          {(['free', 'pro', 'enterprise'] as const).map(plan => (
            <div key={plan} style={{
              flex: 1,
              padding: '24px',
              borderRadius: '12px',
              border: user?.plan === plan ? '2px solid #3B82F6' : '1px solid #e2e8f0',
              background: user?.plan === plan ? '#EFF6FF' : 'white',
            }}>
              <h4 style={{ fontSize: '18px', fontWeight: 600, textTransform: 'capitalize', marginBottom: 4 }}>{plan}</h4>
              <p style={{ fontSize: '13px', color: '#64748b', marginBottom: 12 }}>
                {plan === 'free' ? '$0/month' : plan === 'pro' ? '$29/month' : '$99/month'}
              </p>
              <ul style={{ fontSize: '12px', color: '#475569', listStyle: 'none', padding: 0, marginBottom: 16 }}>
                <li style={{ marginBottom: 4 }}>
                  {plan === 'free' ? '50' : plan === 'pro' ? '500' : 'Unlimited'} generations/mo
                </li>
                <li style={{ marginBottom: 4 }}>
                  {plan === 'free' ? '3' : plan === 'pro' ? '20' : 'Unlimited'} projects
                </li>
                <li style={{ marginBottom: 4 }}>
                  {plan === 'free' ? 'Basic features' : plan === 'pro' ? 'Voice + MCP + Custom DS' : 'Everything + Team'}
                </li>
              </ul>
              {user?.plan !== plan && (
                <button
                  onClick={() => handleUpgrade(plan)}
                  style={{
                    width: '100%',
                    padding: '8px',
                    background: plan === 'enterprise' ? '#7C3AED' : '#3B82F6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: 500,
                  }}
                >
                  {plan === 'free' ? 'Downgrade' : 'Upgrade'}
                </button>
              )}
              {user?.plan === plan && (
                <div style={{ textAlign: 'center', fontSize: '13px', color: '#3B82F6', fontWeight: 600 }}>
                  Current Plan
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Account Info */}
        <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: 16 }}>Account</h3>
        <div style={{ background: 'white', borderRadius: '12px', border: '1px solid #e2e8f0', padding: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, fontSize: '13px' }}>
            <div><span style={{ color: '#94a3b8' }}>Email:</span> {user?.email}</div>
            <div><span style={{ color: '#94a3b8' }}>Name:</span> {user?.name}</div>
            <div><span style={{ color: '#94a3b8' }}>Member since:</span> {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : ''}</div>
            <div><span style={{ color: '#94a3b8' }}>Last login:</span> {user?.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : ''}</div>
            <div><span style={{ color: '#94a3b8' }}>Subscription status:</span> {subscription?.status}</div>
            <div><span style={{ color: '#94a3b8' }}>Period ends:</span> {subscription?.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString() : ''}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, max, color }: { label: string; value: string; max: string; color: string }) {
  const numValue = parseInt(value) || 0;
  const numMax = max === 'unlimited' ? 100 : parseInt(max) || 100;
  const pct = max === 'unlimited' ? 5 : Math.min((numValue / numMax) * 100, 100);

  return (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      border: '1px solid #e2e8f0',
      padding: '20px',
    }}>
      <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: 8 }}>of {max}</div>
      <div style={{ height: 4, background: '#f1f5f9', borderRadius: 2 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 2, transition: 'width 0.3s' }} />
      </div>
    </div>
  );
}

function FeatureItem({ label, enabled }: { label: string; enabled: boolean }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '10px 14px',
      background: enabled ? '#F0FDF4' : '#F8FAFC',
      borderRadius: '8px',
      border: `1px solid ${enabled ? '#BBF7D0' : '#E2E8F0'}`,
    }}>
      <span style={{ color: enabled ? '#16A34A' : '#CBD5E1', fontSize: '16px' }}>
        {enabled ? 'Y' : 'N'}
      </span>
      <span style={{
        fontSize: '13px',
        color: enabled ? '#166534' : '#94A3B8',
        fontWeight: enabled ? 500 : 400,
      }}>
        {label}
      </span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #f0f4f8, #e2e8f0)',
    padding: 20,
  },
  card: {
    background: 'white',
    borderRadius: '16px',
    padding: '40px',
    maxWidth: 400,
    width: '100%',
    boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
    textAlign: 'center' as const,
  },
  logo: {
    width: 48,
    height: 48,
    background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontSize: '24px',
    fontWeight: 700,
    margin: '0 auto 20px',
  },
  logoSmall: {
    width: 32,
    height: 32,
    background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontSize: '16px',
    fontWeight: 700,
  },
  title: {
    fontSize: '22px',
    fontWeight: 700,
    color: '#1e293b',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: '14px',
    color: '#64748b',
    marginBottom: 24,
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    fontSize: '14px',
    marginBottom: 12,
    outline: 'none',
    boxSizing: 'border-box' as const,
  },
  btnPrimary: {
    width: '100%',
    padding: '10px',
    background: '#3B82F6',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: 500,
    cursor: 'pointer',
    marginBottom: 12,
  },
  btnLink: {
    background: 'none',
    border: 'none',
    color: '#3B82F6',
    cursor: 'pointer',
    fontSize: '13px',
  },
  btnSmall: {
    padding: '4px 12px',
    background: '#F1F5F9',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px',
    color: '#475569',
    textDecoration: 'none',
    display: 'inline-block',
  },
  demoBox: {
    marginTop: 24,
    padding: 12,
    background: '#f8fafc',
    borderRadius: '8px',
  },
  demoBtn: {
    padding: '4px 10px',
    background: 'white',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '11px',
    margin: '0 4px',
    color: '#475569',
  },
  error: {
    padding: '8px 12px',
    background: '#FEF2F2',
    color: '#DC2626',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: 12,
  },
  success: {
    padding: '8px 12px',
    background: '#F0FDF4',
    color: '#16A34A',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: 12,
  },
  portalContainer: {
    minHeight: '100vh',
    background: '#f8fafc',
  },
  portalHeader: {
    background: 'white',
    borderBottom: '1px solid #e2e8f0',
    padding: '12px 24px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'sticky' as const,
    top: 0,
    zIndex: 10,
  },
  th: {
    padding: '10px 16px',
    textAlign: 'left' as const,
    fontSize: '12px',
    fontWeight: 600,
    color: '#64748b',
    borderBottom: '1px solid #e2e8f0',
  },
  td: {
    padding: '10px 16px',
    fontSize: '13px',
    color: '#1e293b',
  },
};
