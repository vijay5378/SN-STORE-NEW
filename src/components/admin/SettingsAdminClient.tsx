'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Download, KeyRound, Plus, Shield } from 'lucide-react';
import { InstagramIcon, WhatsAppIcon } from '@/components/icons/SocialIcons';
import { buildWhatsAppUrl } from '@/lib/social';
import {
  ALL_PERMISSIONS,
  type AdminPermission,
  type AdminRole,
  type AdminUser,
  type StoreSettings,
} from '@/lib/types';

export function SettingsAdminClient({
  initialSettings,
  initialAdmins,
  razorpayConfigured,
  sheetsStatus,
}: {
  initialSettings: StoreSettings;
  initialAdmins: AdminUser[];
  razorpayConfigured: boolean;
  sheetsStatus?: { configured: boolean; sheetUrl: string | null };
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [admins, setAdmins] = useState<AdminUser[]>(initialAdmins);
  const [savingSettings, setSavingSettings] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [settingsError, setSettingsError] = useState('');

  // New admin form
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('catalog_manager');
  const [newPerms, setNewPerms] = useState<AdminPermission[]>([
    'analytics',
    'products',
    'categories',
    'orders',
  ]);
  const [adminError, setAdminError] = useState('');

  async function saveStoreSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSavedNotice('');
    setSettingsError('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      const data = (await res.json()) as { settings?: StoreSettings; error?: string };
      if (!res.ok) {
        setSettingsError(data.error || 'Could not save store settings.');
        return;
      }
      if (data.settings) {
        setSettings(data.settings);
      }
      setSavedNotice('Store settings, social links, and checkout rules saved.');
      router.refresh();
    } catch {
      setSettingsError('Network error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setAdminError('');
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        permissions: newPerms,
      }),
    });
    const data = (await res.json()) as { admin?: AdminUser; error?: string };
    if (!res.ok || !data.admin) {
      setAdminError(data.error || 'Could not create admin user.');
      return;
    }
    setAdmins((prev) => [...prev, data.admin!]);
    setNewName('');
    setNewEmail('');
    setNewPassword('');
  }

  async function toggleAdminStatus(user: AdminUser) {
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: user.id, is_active: !user.is_active }),
    });
    const data = (await res.json()) as { admins?: AdminUser[] };
    if (res.ok && data.admins) {
      setAdmins(data.admins);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-xl max-w-5xl">
      <header className="pb-gutter-md border-b border-outline-variant">
        <h1 className="font-headline text-headline-md text-on-surface">
          Store Settings &amp; Admin Permissions
        </h1>
        <p className="font-body text-body-sm text-on-surface-variant">
          Configure Indian shipping rates, social &amp; WhatsApp links, Google Sheets sync, and
          role-based team access.
        </p>
      </header>

      {/* Store & Payment Settings */}
      <form
        onSubmit={saveStoreSettings}
        className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-sm">Storefront, Shipping &amp; Payment Rules</h2>
          <button
            type="submit"
            disabled={savingSettings}
            className="px-4 py-2 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
          >
            {savingSettings ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

        {settingsError && (
          <p className="p-3 rounded-sm bg-error-container text-error text-body-sm">
            {settingsError}
          </p>
        )}

        {savedNotice && (
          <p className="text-success text-body-sm flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{savedNotice}</span>
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Store Name</span>
            <input
              type="text"
              value={settings.storeName}
              onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Support Email</span>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Free Shipping Threshold (₹)</span>
            <input
              type="number"
              min={0}
              value={settings.freeShippingThreshold}
              onChange={(e) =>
                setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })
              }
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Standard Shipping Fee (₹)</span>
            <input
              type="number"
              min={0}
              value={settings.standardShippingFee}
              onChange={(e) =>
                setSettings({ ...settings, standardShippingFee: Number(e.target.value) })
              }
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Studio Tagline</span>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Studio Address</span>
            <input
              type="text"
              value={settings.studioAddress}
              onChange={(e) => setSettings({ ...settings, studioAddress: e.target.value })}
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>
        </div>

        <div className="p-3 rounded-sm bg-surface-container-low border border-outline-variant text-body-sm text-on-surface-variant">
          <strong className="text-on-surface">Order Payment Mode:</strong> Automated payment
          gateways remain inactive by default. Submitted orders are recorded honestly with{' '}
          <strong className="text-on-surface">Payment Pending (Unpaid)</strong> status.
        </div>

        <div className="p-3 rounded-sm bg-surface-container-low border border-outline-variant text-body-sm">
          <strong>Google Sheets Sync Status:</strong>{' '}
          {sheetsStatus?.configured ? (
            <span className="text-success">
              Connected to Apps Script Web App webhook.
              {sheetsStatus.sheetUrl ? ' Sheet link active.' : ''}
            </span>
          ) : (
            <span className="text-on-surface-variant">
              Local SQLite active. Set <code>APPS_SCRIPT_WEB_APP_URL</code> and{' '}
              <code>APPS_SCRIPT_API_SECRET</code> in <code>.env.local</code> using{' '}
              <code>apps-script/Code.gs</code> to mirror products &amp; orders to Google Sheets.
            </span>
          )}
        </div>

        <div className="p-3 rounded-sm bg-surface-container-low border border-outline-variant text-body-sm">
          <strong>Future Online Payment Architecture:</strong>{' '}
          {razorpayConfigured ? (
            <span className="text-success">Server payment credentials detected.</span>
          ) : (
            <span className="text-on-surface-variant">
              Inactive by default. Payment gateway keys remain unset until online checkout is enabled.
            </span>
          )}
        </div>
      </form>

      {/* Social Media & Contact Settings */}
      <form
        onSubmit={saveStoreSettings}
        className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-sm flex items-center gap-2">
              <InstagramIcon className="w-5 h-5 text-primary" />
              <WhatsAppIcon className="w-5 h-5 text-[#25D366]" />
              <span>Social Media &amp; Contact Settings</span>
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              Changes reflect immediately across the header, footer, homepage gallery, product pages,
              contact page, floating WhatsApp widget, and order support buttons.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingSettings}
            className="px-4 py-2 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
          >
            {savingSettings ? 'Saving...' : 'Save Social & Contact Settings'}
          </button>
        </div>

        {settingsError && (
          <p className="p-3 rounded-sm bg-error-container text-error text-body-sm">
            {settingsError}
          </p>
        )}

        {savedNotice && (
          <p className="text-success text-body-sm flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{savedNotice}</span>
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Instagram Username</span>
            <input
              type="text"
              value={settings.instagramUsername}
              onChange={(e) => setSettings({ ...settings, instagramUsername: e.target.value })}
              placeholder="@sn_store59"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Instagram Profile URL</span>
            <input
              type="text"
              inputMode="url"
              value={settings.instagramUrl}
              onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
              placeholder="https://www.instagram.com/sn_store59/"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
          </label>

          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="font-label text-label-md">WhatsApp Number (India +91)</span>
            <input
              type="tel"
              value={settings.whatsappNumber}
              onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
              placeholder="8882753576"
              className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
            />
            <span className="font-body text-body-sm text-on-surface-variant">
              Computed link preview:{' '}
              <code className="text-primary">{buildWhatsAppUrl(settings.whatsappNumber)}</code>
            </span>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">WhatsApp Welcome Message</span>
            <textarea
              rows={3}
              maxLength={500}
              value={settings.whatsappWelcomeMessage}
              onChange={(e) =>
                setSettings({ ...settings, whatsappWelcomeMessage: e.target.value })
              }
              className="rounded-sm border border-outline-variant bg-surface p-3 text-body-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md">Customer Support Message</span>
            <textarea
              rows={3}
              maxLength={500}
              value={settings.whatsappSupportMessage}
              onChange={(e) =>
                setSettings({ ...settings, whatsappSupportMessage: e.target.value })
              }
              className="rounded-sm border border-outline-variant bg-surface p-3 text-body-sm"
            />
          </label>
        </div>
      </form>

      {/* Admin Staff & Role Permissions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <form
          onSubmit={handleCreateAdmin}
          className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-headline-sm flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            <span>Add Admin Member</span>
          </h2>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Full Name"
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
          />
          <input
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="staff@snstore.in"
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Password (min 8 chars)"
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as AdminRole)}
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
          >
            <option value="catalog_manager">Catalog Manager</option>
            <option value="order_manager">Order Fulfillment Manager</option>
            <option value="support_agent">Support Agent</option>
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin (Full Access)</option>
          </select>

          <div className="flex flex-col gap-1.5">
            <p className="font-label text-label-sm uppercase text-on-surface-variant">
              Module Permissions
            </p>
            <div className="grid grid-cols-1 gap-1">
              {ALL_PERMISSIONS.map((perm) => (
                <label key={perm.key} className="inline-flex items-center gap-2 text-body-sm">
                  <input
                    type="checkbox"
                    checked={newRole === 'super_admin' || newPerms.includes(perm.key)}
                    disabled={newRole === 'super_admin'}
                    onChange={(e) => {
                      if (e.target.checked) setNewPerms((p) => [...p, perm.key]);
                      else setNewPerms((p) => p.filter((x) => x !== perm.key));
                    }}
                    className="rounded-sm text-primary"
                  />
                  <span>{perm.label}</span>
                </label>
              ))}
            </div>
          </div>

          {adminError && <p className="text-body-sm text-error">{adminError}</p>}

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
          >
            <Plus className="w-4 h-4" />
            <span>Create Admin User</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
          <div className="p-gutter-md border-b border-outline-variant">
            <h2 className="font-title text-title-md">Authorized Studio Admins</h2>
          </div>
          <div className="divide-y divide-outline-variant">
            {admins.map((u) => (
              <div key={u.id} className="p-gutter-md flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-body-sm">{u.name}</p>
                  <p className="text-body-sm text-on-surface-variant">
                    {u.email} · <span className="capitalize">{u.role.replace('_', ' ')}</span>
                  </p>
                  <p className="font-label text-label-sm text-primary mt-1">
                    {u.role === 'super_admin'
                      ? 'All permissions'
                      : `${u.permissions.length} modules enabled`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={u.role === 'super_admin'}
                  onClick={() => toggleAdminStatus(u)}
                  className={`px-3 py-1 rounded-full font-label text-label-sm ${
                    u.is_active
                      ? 'bg-success-container text-success'
                      : 'bg-error-container text-error'
                  } disabled:opacity-60`}
                >
                  {u.is_active ? 'Active' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Password Rotation & Database Backup */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setPwErr('');
            setPwMsg('');
            setSavingPw(true);
            try {
              const res = await fetch('/api/admin/auth/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ currentPassword: curPw, newPassword: newPw }),
              });
              const data = (await res.json()) as { error?: string; message?: string };
              if (!res.ok) {
                setPwErr(data.error || 'Could not update password.');
              } else {
                setPwMsg(data.message || 'Password updated.');
                setCurPw('');
                setNewPw('');
              }
            } catch {
              setPwErr('Unable to update password right now.');
            } finally {
              setSavingPw(false);
            }
          }}
          className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-headline-sm flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-primary" />
            <span>Change Your Admin Password</span>
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Requires 8+ chars with uppercase, lowercase, number &amp; special character. Updating invalidates all other active sessions.
          </p>
          <input
            type="password"
            required
            value={curPw}
            onChange={(e) => setCurPw(e.target.value)}
            placeholder="Current Password"
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="New Strong Password"
            className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-sm"
          />
          {pwErr && <p className="text-body-sm text-error">{pwErr}</p>}
          {pwMsg && <p className="text-body-sm text-success">{pwMsg}</p>}
          <button
            type="submit"
            disabled={savingPw}
            className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
          >
            <span>{savingPw ? 'Updating...' : 'Update Password'}</span>
          </button>
        </form>

        <div className="lg:col-span-6 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm flex items-center gap-2">
            <Download className="w-4 h-4 text-primary" />
            <span>Database Backup &amp; Audit Export</span>
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Download an online SQLite snapshot of products, customers, orders, and audit logs (Super Admin only). Store backups in encrypted offline storage.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="/api/admin/backup"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary font-label text-label-md"
            >
              <Download className="w-4 h-4" />
              <span>Download Database Snapshot (.db)</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
