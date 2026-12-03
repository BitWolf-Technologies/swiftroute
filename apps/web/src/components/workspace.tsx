'use client';
import { api } from '@/lib/api';
import { statusLabel, type Role } from '@swiftroute/contracts';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Headphones,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Moon,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  Truck,
  Users,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DeliveryDetail } from './delivery-detail';
import { DeliveryForm } from './delivery-form';
import { useSession } from './providers';
import { Button } from './ui/button';
import { Modal } from './ui/dialog';

import { downloadReport } from '@/lib/report';
import { Audit } from './audit';
import { DeliveryList } from './delivery-list';
import { Directory } from './directory';
import { Notifications } from './notifications';
import { Overview } from './overview';
import { Reports } from './reports';
import { RoleHome } from './role-home';
import { SettingsPanel } from './settings-panel';
import { Brand, Empty } from './shared';
import { Tracking } from './tracking';
import { Welcome } from './welcome';
const nav = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/deliveries', label: 'Deliveries', icon: Package },
  { path: '/tracking', label: 'Live tracking', icon: Map },
  { path: '/drivers', label: 'Drivers', icon: Truck },
  { path: '/customers', label: 'Customers', icon: Users },
  { path: '/reports', label: 'Reports & analytics', icon: Activity },
  { path: '/audit', label: 'Audit history', icon: ClipboardList },
];
const titles: Record<string, [string, string]> = {
  '/': ['Operations overview', 'A clear view of every delivery, from pickup to doorstep.'],
  '/deliveries': [
    'Delivery management',
    'Every package. Every milestone. One place to manage it all.',
  ],
  '/tracking': ['Live tracking', 'Follow your fleet across fictional Westhaven.'],
  '/drivers': ['Your driver network', 'The people keeping your city moving.'],
  '/customers': ['Customer directory', 'The businesses and people you deliver for.'],
  '/reports': ['Reports & analytics', 'Turn delivery activity into a better operation.'],
  '/audit': ['Audit history', 'A traceable record of the decisions behind every delivery.'],
  '/customer': ['Your deliveries', 'Something to send? We’ll take it from here.'],
  '/driver': ['Driver workspace', 'Your next delivery starts here.'],
  '/notifications': ['Notification centre', 'Stay up to date with your delivery activity.'],
  '/settings': ['Workspace settings', 'Make this workspace your own.'],
};
export function Workspace() {
  const { user, loading, connected, switchRole, logout, busy } = useSession();
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [theme, setTheme] = useState('light');
  const [globalSearch, setGlobalSearch] = useState('');
  const [help, setHelp] = useState(false);
  const q = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => api('/notifications'),
    enabled: !!user,
    refetchInterval: 30000,
  });
  useEffect(() => {
    const saved = localStorage.getItem('swiftroute-theme') || 'light';
    setTheme(saved);
    document.documentElement.dataset.theme = saved;
  }, []);
  useEffect(() => {
    setMenu(false);
    setDetail(null);
  }, [path, user?.id]);
  useEffect(() => {
    if (!user) return;
    const adminOnly = nav.some((n) => n.path === path);
    if (user.role !== 'admin' && adminOnly && path !== '/tracking') router.replace(`/${user.role}`);
    if (user.role === 'admin' && ['/customer', '/driver'].includes(path)) router.replace('/');
    if (user.role === 'customer' && path === '/driver') router.replace('/customer');
    if (user.role === 'driver' && path === '/customer') router.replace('/driver');
  }, [user, path, router]);
  if (loading)
    return (
      <div className="initial-loading">
        <Brand />
        <div className="spinner" />
        <p>Connecting your workspace</p>
      </div>
    );
  if (!user) return <Welcome />;
  const changeRole = async (role: Role) => {
    setDetail(null);
    await switchRole(role);
    router.push(role === 'admin' ? '/' : `/${role}`);
  };
  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('swiftroute-theme', next);
    document.documentElement.dataset.theme = next;
  };
  const title = titles[path] || [
    'Page not found',
    'Return to your workspace using the navigation.',
  ];
  const navigation =
    user.role === 'admin'
      ? nav
      : [
          {
            path: `/${user.role}`,
            label: user.role === 'customer' ? 'My deliveries' : 'My assignments',
            icon: Package,
          },
          { path: '/tracking', label: 'Delivery tracking', icon: Map },
        ];
  const onCreate = async () => {
    if (user.role !== 'customer') {
      await changeRole('customer');
    }
    setCreateOpen(true);
  };
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? 'open' : ''}`}>
        <Link href="/" aria-label="SwiftRoute home">
          <Brand />
        </Link>
        <div className="workspace-select">
          <span className="workspace-logo">W</span>
          <div>
            <b>Westhaven Logistics</b>
            <span>Demo workspace</span>
          </div>
          <ChevronDown size={14} />
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav>
          {navigation.map((n) => (
            <Link
              key={n.path}
              href={n.path}
              className={`nav-link ${path === n.path ? 'active' : ''}`}
            >
              <n.icon size={18} />
              <span>{n.label}</span>
              {n.path === '/tracking' && <span className="nav-live" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-tip">
            <span>
              <Zap size={16} /> Explore the full journey
            </span>
            <p>
              One delivery. Three perspectives.
              <br />
              Switch roles to try every step.
            </p>
            <button onClick={() => setHelp(true)}>
              View demo walkthrough <ArrowRight size={13} />
            </button>
          </div>
          <Link href="/settings" className={`nav-link ${path === '/settings' ? 'active' : ''}`}>
            <Settings size={18} />
            Settings
          </Link>
          <button className="nav-link" onClick={() => setHelp(true)}>
            <Headphones size={18} />
            Help & walkthrough
            <ArrowUpRight size={14} />
          </button>
          <div className="sidebar-user">
            <span className="avatar">
              {user.name
                .split(' ')
                .map((v) => v[0])
                .join('')
                .slice(0, 2)}
            </span>
            <div>
              <b>{user.name}</b>
              <span>{statusLabel(user.role)} account</span>
            </div>
            <button title="Sign out" aria-label="Sign out" onClick={() => void logout()}>
              <LogOut size={17} />
            </button>
          </div>
          <div className="bitwolf">
            Demo Project — Developed by <b>BIT-WOLF</b>
          </div>
        </div>
      </aside>
      {menu && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="main-wrap">
        <header className="topbar">
          <button
            className="mobile-menu"
            aria-label="Open navigation"
            onClick={() => setMenu(true)}
          >
            <Menu size={21} />
          </button>
          <div className="breadcrumb">
            Workspace <ChevronRight size={13} />
            <b>{title[0]}</b>
          </div>
          <div className="header-right">
            <span className={`connection-pill ${connected ? '' : 'disconnected'}`}>
              <i />
              {connected ? 'System connected' : 'Reconnecting…'}
            </span>
            <span className="header-divider" />
            <button className="icon-button" aria-label="Toggle color theme" onClick={toggleTheme}>
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <Link
              className="icon-button notification-button"
              href="/notifications"
              aria-label={`Notifications, ${q.data?.unread || 0} unread`}
            >
              <Bell size={19} />
              {q.data?.unread > 0 && <i />}
            </Link>
            <span className="avatar small">{user.name.slice(0, 1)}</span>
          </div>
        </header>
        <div className="demo-toolbar">
          <div>
            <span className="demo-chip">LIVE DEMO</span>
            <span>Experience SwiftRoute as</span>
            <select
              aria-label="Switch demo role"
              value={user.role}
              disabled={busy}
              onChange={(e) => void changeRole(e.target.value as Role)}
            >
              <option value="admin">Administrator</option>
              <option value="customer">Customer</option>
              <option value="driver">Driver</option>
            </select>
          </div>
          <span>
            <ShieldCheck size={13} /> Your data is isolated · GPS & notifications simulated
          </span>
        </div>
        <main className="main-content">
          <div className="page-heading">
            <div>
              <div className="page-eyebrow">
                {user.role === 'admin'
                  ? 'YOUR DELIVERY COMMAND CENTRE'
                  : user.role === 'driver'
                    ? 'ON THE ROAD'
                    : 'THE LAST MILE, MADE SIMPLE'}
              </div>
              <h1>{title[0]}</h1>
              <p>{title[1]}</p>
            </div>
            <div className="heading-actions">
              {user.role === 'admin' && (
                <Button variant="outline" onClick={() => void downloadReport()}>
                  <ArrowDownToLine size={15} />
                  Export report
                </Button>
              )}
              {user.role !== 'driver' && (
                <Button onClick={() => void onCreate()}>
                  <Plus size={17} />
                  New delivery
                </Button>
              )}
            </div>
          </div>
          {path === '/' && user.role === 'admin' ? (
            <Overview onSelect={setDetail} />
          ) : path === '/deliveries' && user.role === 'admin' ? (
            <DeliveryList onSelect={setDetail} search={globalSearch} onSearch={setGlobalSearch} />
          ) : path === '/tracking' ? (
            <Tracking onSelect={setDetail} />
          ) : path === '/drivers' && user.role === 'admin' ? (
            <Directory type="drivers" />
          ) : path === '/customers' && user.role === 'admin' ? (
            <Directory type="customers" />
          ) : path === '/reports' && user.role === 'admin' ? (
            <Reports />
          ) : path === '/audit' && user.role === 'admin' ? (
            <Audit />
          ) : path === '/customer' && user.role === 'customer' ? (
            <RoleHome kind="customer" onSelect={setDetail} onCreate={() => setCreateOpen(true)} />
          ) : path === '/driver' && user.role === 'driver' ? (
            <RoleHome kind="driver" onSelect={setDetail} />
          ) : path === '/notifications' ? (
            <Notifications />
          ) : path === '/settings' ? (
            <SettingsPanel theme={theme} toggleTheme={toggleTheme} />
          ) : (
            <Empty title="Opening your workspace" body="Choose a page from the navigation." />
          )}
          <footer className="main-footer">
            <span>SwiftRoute · Thoughtfully delivered.</span>
            <span>
              <i className="live-dot" /> Fictional Westhaven, UTC{' '}
              <span className="footer-date">
                ·{' '}
                {new Date().toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </span>
          </footer>
        </main>
      </div>
      <Modal
        open={!!detail}
        onOpenChange={(v) => {
          if (!v) setDetail(null);
        }}
        title="Delivery details"
        description="Live delivery details, actions and complete status history."
        wide
      >
        {detail && <DeliveryDetail id={detail} />}
      </Modal>
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create a delivery"
        description="Send a fictional package across Westhaven."
        wide
      >
        <DeliveryForm
          onCreated={(id) => {
            setCreateOpen(false);
            setDetail(id);
          }}
        />
      </Modal>
      <Modal
        open={help}
        onOpenChange={setHelp}
        title="One delivery. The whole journey."
        description="Your workspace is private to this browser session. All addresses, GPS and notifications are fictional."
      >
        <ol className="walkthrough">
          <li>
            <b>Customer → New delivery</b>
            <p>Use the sample addresses and confirm your request.</p>
          </li>
          <li>
            <b>Administrator → Deliveries</b>
            <p>Open the new request and assign an available driver.</p>
          </li>
          <li>
            <b>Continue as assigned driver</b>
            <p>Use the shortcut inside delivery details to act as the correct driver.</p>
          </li>
          <li>
            <b>Accept → Pickup → Start delivery</b>
            <p>
              Start simulated tracking and watch the map move. Switch to Customer to see the same
              update.
            </p>
          </li>
          <li>
            <b>Complete with demo proof</b>
            <p>
              Enter a fictional recipient and code <strong>4826</strong>. Return to Overview to see
              statistics update.
            </p>
          </li>
        </ol>
        <div className="info-strip">
          Notifications remain in-app. No real messages, GPS access or payments.
        </div>
      </Modal>
    </div>
  );
}
