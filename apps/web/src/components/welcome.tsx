'use client';
import { type Role } from '@swiftroute/contracts';
import { ArrowRight, ArrowUpRight, Bike, CheckCircle2, Package, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CityMap } from './city-map';
import { useSession } from './providers';
import { Button } from './ui/button';
import { Modal } from './ui/dialog';

import { Brand } from './shared';
export function Welcome() {
  const { start, login, busy } = useSession();
  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState('admin@swiftroute.demo');
  const [password, setPassword] = useState('SwiftDemo!2026');
  const [workspaceId, setWorkspaceId] = useState('');
  const router = useRouter();
  const enter = async (role: Role) => {
    await start(role);
    router.push(role === 'admin' ? '/' : `/${role}`);
  };
  return (
    <main className="welcome">
      <div className="welcome-main">
        <Brand />
        <span className="eyebrow">DELIVERY OPERATIONS, CONNECTED.</span>
        <h1>
          A smoother journey.
          <br />
          <span>For every delivery.</span>
        </h1>
        <p>
          From the first request to the final doorstep, bring your customers, drivers and operations
          together.
        </p>
        <div className="welcome-actions">
          <Button disabled={busy} onClick={() => void enter('admin')}>
            {busy ? 'Preparing your workspace…' : 'Try Live Demo'}
            <ArrowRight size={17} />
          </Button>
          <Button variant="outline" onClick={() => setLoginOpen(true)}>
            Sign in
          </Button>
        </div>
        <div className="demo-roles">
          <button disabled={busy} onClick={() => void enter('customer')}>
            <Package size={18} />
            <b>Customer experience</b>
            <ArrowUpRight size={17} />
          </button>
          <button disabled={busy} onClick={() => void enter('driver')}>
            <Bike size={18} />
            <b>Driver experience</b>
            <ArrowUpRight size={17} />
          </button>
        </div>
        <div className="welcome-trust">
          <ShieldCheck size={18} />
          <span>Your own isolated workspace. Fictional data. No registration.</span>
        </div>
        <footer>
          Demo Project — Developed by <b>BIT-WOLF</b>
        </footer>
      </div>
      <div className="welcome-visual">
        <div className="welcome-visual-top">
          <span>
            <i className="live-dot" /> A city in motion
          </span>
          <b>WESTHAVEN / DEMO</b>
        </div>
        <CityMap deliveries={[]} />
        <div className="welcome-delivery">
          <div className="icon-tile green">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <span>EVERY MILE, ACCOUNTED FOR.</span>
            <h2>Good things, delivered.</h2>
            <p>Request. Assign. Track. Deliver.</p>
          </div>
        </div>
        <div className="welcome-bottom">
          <span>01 — 03</span>
          <span>
            Built for the last mile <ArrowRight size={16} />
          </span>
        </div>
      </div>
      <Modal
        open={loginOpen}
        onOpenChange={setLoginOpen}
        title="Welcome back"
        description="Sign in to an existing demo workspace. Start a new demo if you do not have a workspace ID."
      >
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await login({ email, password, workspaceId });
              setLoginOpen(false);
            } catch {
              /* Session actions report errors through toasts. */
            }
          }}
        >
          <label>
            Workspace ID
            <input
              required
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
              placeholder="From workspace settings"
            />
          </label>
          <label>
            Email
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Password
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <Button disabled={busy} type="submit">
            Sign in
          </Button>
        </form>
      </Modal>
    </main>
  );
}
