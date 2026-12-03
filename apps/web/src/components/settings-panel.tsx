'use client';
import { patch } from '@/lib/api';
import { useMutation } from '@tanstack/react-query';
import { Moon, Sun } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSession } from './providers';
import { Button } from './ui/button';
import { Modal } from './ui/dialog';

export function SettingsPanel({ theme, toggleTheme }: { theme: string; toggleTheme: () => void }) {
  const { user, reset, refresh, busy } = useSession();
  const [name, setName] = useState(user?.name || '');
  const [confirm, setConfirm] = useState(false);
  const router = useRouter();
  const mutation = useMutation({
    mutationFn: () => patch('/profile', { name }),
    onSuccess: () => {
      refresh();
      toast.success('Profile saved');
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="settings-grid">
      <section className="panel settings-panel">
        <h2>Profile</h2>
        <p className="muted">Changes apply to this isolated workspace.</p>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <label>
            Display name
            <input
              minLength={2}
              maxLength={60}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Account email
            <input value={user?.email || ''} readOnly />
          </label>
          <label>
            Workspace ID
            <input
              readOnly
              value={user?.workspaceId || ''}
              onClick={(e) => e.currentTarget.select()}
            />
          </label>
          <Button disabled={mutation.isPending} type="submit">
            Save changes
          </Button>
        </form>
        <div className="settings-divider" />
        <h2>Appearance</h2>
        <p className="muted">Your preference stays in this browser.</p>
        <Button variant="outline" onClick={toggleTheme}>
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}Use{' '}
          {theme === 'light' ? 'dark' : 'light'} mode
        </Button>
      </section>
      <div className="stack">
        <section className="panel settings-panel">
          <h2>About this demonstration</h2>
          <p>
            SwiftRoute connects customer requests, driver operations and dispatch in one delivery
            workflow.
          </p>
          <ul>
            <li>MongoDB-backed, isolated visitor data</li>
            <li>Fictional addresses and simulated GPS</li>
            <li>In-app notifications only</li>
            <li>
              Demo proof code: <b>4826</b>
            </li>
            <li>Workspace expires after 24 hours</li>
          </ul>
          <p className="muted">
            Demo password: SwiftDemo!2026. Existing-workspace sign-in requires the workspace ID
            shown in your profile.
          </p>
        </section>
        <section className="panel settings-panel reset-panel">
          <h2>Reset demonstration</h2>
          <p>
            Start fresh with 20 drivers, 100 customers and 240 deliveries. This removes all changes
            in your current workspace and signs out its other sessions.
          </p>
          <Button variant="destructive" onClick={() => setConfirm(true)}>
            Reset demo data
          </Button>
        </section>
      </div>
      <Modal
        open={confirm}
        onOpenChange={setConfirm}
        title="Reset your workspace?"
        description="This permanently removes your current workspace’s delivery changes and starts a fresh isolated demonstration."
      >
        <div className="action-buttons">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            Keep my data
          </Button>
          <Button
            variant="destructive"
            disabled={busy}
            onClick={async () => {
              try {
                await reset();
                setConfirm(false);
                router.push('/');
                toast.success('Fresh workspace ready');
              } catch {
                /* Session actions report errors through toasts. */
              }
            }}
          >
            {busy ? 'Resetting…' : 'Yes, reset demo'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
