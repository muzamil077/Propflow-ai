'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  History,
  Mail,
  MailCheck,
  MailX,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime, timeAgo } from '@/lib/format';
import { Avatar } from '@/components/badges';
import { ErrorNote, PageHeader, SkeletonPage, Spinner } from '@/components/ui';
import { useSession } from '@/components/dashboard/session';
import { SectionCard, Tabs } from '@/components/dashboard/ui';
import type { AgencyProfile, AuditRecord, EmailRecord } from '@/lib/types';

type TabKey = 'profile' | 'guardrails' | 'emails' | 'audit' | 'account';

interface ProfileForm {
  name: string;
  description: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  city: string;
  areasServed: string;
  brandColor: string;
  logoUrl: string;
}

interface SettingsForm {
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  viewingDurationMinutes: number;
  bufferMinutes: number;
  maxFollowUps: number;
  followUpDays: string;
  autoAssign: boolean;
  hotLeadThreshold: number;
  consentText: string;
}

const ACTIONS: Record<string, string> = {
  'lead.status_changed': 'Lead status changed',
  'lead.assigned': 'Lead assigned',
  'lead.taken_over': 'AI conversation taken over',
  'lead.released': 'Conversation released to AI',
  'lead.opted_out': 'Lead opted out',
  'lead.note_added': 'Lead note added',
  'viewing.booked': 'Viewing booked',
  'viewing.status_changed': 'Viewing updated',
  'viewing.cancelled': 'Viewing cancelled',
  'viewing.rescheduled': 'Viewing rescheduled',
  'property.created': 'Property created',
  'property.updated': 'Property updated',
  'property.status_changed': 'Property status changed',
  'agency.profile_updated': 'Agency profile updated',
  'agency.settings_updated': 'Guardrails updated',
  'team.member_added': 'Team member added',
  'team.member_updated': 'Team member updated',
  'team.invited': 'Team invitation sent',
  'knowledge.document_approved': 'Knowledge approved',
  'follow_up.started': 'Follow-up started',
  'follow_up.stopped': 'Follow-up stopped',
};

export default function SettingsPage() {
  const { user, agency } = useSession();
  const [tab, setTab] = useState<TabKey>('profile');
  const [profile, setProfile] = useState<AgencyProfile | null>(null);
  const [profileForm, setProfileForm] = useState<ProfileForm | null>(null);
  const [settingsForm, setSettingsForm] = useState<SettingsForm | null>(null);
  const [emails, setEmails] = useState<EmailRecord[]>([]);
  const [emailFilter, setEmailFilter] = useState('');
  const [audit, setAudit] = useState<AuditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openEmail, setOpenEmail] = useState<EmailRecord | null>(null);
  const [openAudit, setOpenAudit] = useState<string | null>(null);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);

  const canManage = user.role === 'AGENCY_OWNER' || user.role === 'MANAGER';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api<AgencyProfile>('/agencies/me');
      setProfile(data);
      setProfileForm({
        name: data.name,
        description: data.description ?? '',
        phone: data.phone ?? '',
        email: data.email ?? '',
        website: data.website ?? '',
        address: data.address ?? '',
        city: data.city,
        areasServed: (data.areasServed ?? []).join(', '),
        brandColor: data.brandColor,
        logoUrl: data.logoUrl ?? '',
      });
      setSettingsForm({
        quietHoursEnabled: data.settings?.quietHoursEnabled ?? true,
        quietHoursStart: data.settings?.quietHoursStart ?? '21:00',
        quietHoursEnd: data.settings?.quietHoursEnd ?? '08:00',
        viewingDurationMinutes: data.settings?.viewingDurationMinutes ?? 45,
        bufferMinutes: data.settings?.bufferMinutes ?? 15,
        maxFollowUps: data.settings?.maxFollowUps ?? 4,
        followUpDays: (data.settings?.followUpDays ?? [1, 3, 7, 14]).join(', '),
        autoAssign: data.settings?.autoAssign ?? true,
        hotLeadThreshold: data.settings?.hotLeadThreshold ?? 70,
        consentText: data.settings?.consentText ?? '',
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadEmails = useCallback(async () => {
    if (!canManage) return;
    try {
      const query = emailFilter ? `?status=${emailFilter}` : '';
      setEmails(await api<EmailRecord[]>(`/agencies/me/emails${query}`));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the email log.');
    }
  }, [canManage, emailFilter]);

  const loadAudit = useCallback(async () => {
    if (!canManage) return;
    try {
      setAudit(await api<AuditRecord[]>('/agencies/me/audit'));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the audit trail.');
    }
  }, [canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (tab === 'emails') void loadEmails();
    if (tab === 'audit') void loadAudit();
  }, [tab, loadEmails, loadAudit]);

  async function saveProfile() {
    if (!profileForm) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await api('/agencies/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: profileForm.name.trim(),
          description: profileForm.description.trim() || undefined,
          phone: profileForm.phone.trim() || undefined,
          email: profileForm.email.trim() || undefined,
          website: profileForm.website.trim() || undefined,
          address: profileForm.address.trim() || undefined,
          city: profileForm.city.trim() || undefined,
          areasServed: profileForm.areasServed
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
          brandColor: profileForm.brandColor,
          logoUrl: profileForm.logoUrl.trim() || undefined,
        }),
      });
      setNotice('Agency profile saved and published to your microsite.');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The profile could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function saveSettings() {
    if (!settingsForm) return;
    const days = settingsForm.followUpDays
      .split(',')
      .map((item) => Number(item.trim()))
      .filter((value) => Number.isInteger(value) && value > 0 && value <= 60);
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await api('/agencies/me/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          quietHoursEnabled: settingsForm.quietHoursEnabled,
          quietHoursStart: settingsForm.quietHoursStart,
          quietHoursEnd: settingsForm.quietHoursEnd,
          viewingDurationMinutes: Number(settingsForm.viewingDurationMinutes),
          bufferMinutes: Number(settingsForm.bufferMinutes),
          maxFollowUps: Number(settingsForm.maxFollowUps),
          followUpDays: days,
          autoAssign: settingsForm.autoAssign,
          hotLeadThreshold: Number(settingsForm.hotLeadThreshold),
          consentText: settingsForm.consentText.trim() || undefined,
        }),
      });
      setNotice('Guardrails updated. New conversations and bookings use these rules immediately.');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The settings could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function savePassword() {
    setPasswordError(null);
    setPasswordNotice(null);

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await api('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordNotice('Password updated. Use the new password next time you sign in.');
    } catch (caught) {
      setPasswordError(
        caught instanceof Error ? caught.message : 'The password could not be updated.',
      );
    } finally {
      setPasswordSaving(false);
    }
  }

  const emailStats = useMemo(
    () => ({
      sent: emails.filter((email) => email.status === 'SENT').length,
      failed: emails.filter((email) => email.status === 'FAILED').length,
    }),
    [emails],
  );

  if (loading && !profileForm) return <SkeletonPage />;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Agency"
        title="Settings"
        description="Your public brand, the guardrails the AI must follow, and every message and change we recorded."
      />

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-brand/25 bg-brand-soft/60 px-4 py-2.5 text-[0.75rem] text-ink">
          <Check size={14} className="text-brand-dark" /> {notice}
        </div>
      )}
      {error && <ErrorNote message={error} />}

      <Tabs
        tabs={[
          { key: 'profile', label: 'Agency profile' },
          ...(canManage ? [{ key: 'guardrails', label: 'Guardrails' }] : []),
          ...(canManage ? [{ key: 'emails', label: 'Email log' }] : []),
          ...(canManage ? [{ key: 'audit', label: 'Audit trail' }] : []),
          { key: 'account', label: 'My account' },
        ]}
        active={tab}
        onChange={(key) => setTab(key as TabKey)}
      />

      {tab === 'profile' && profileForm && (
        <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <SectionCard title="Public profile" description="Shown on your microsite and listings">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveProfile();
              }}
              className="space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="agency-name">
                    Agency name
                  </label>
                  <input
                    id="agency-name"
                    value={profileForm.name}
                    disabled={!canManage}
                    onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="agency-city">
                    City
                  </label>
                  <input
                    id="agency-city"
                    value={profileForm.city}
                    disabled={!canManage}
                    onChange={(event) => setProfileForm({ ...profileForm, city: event.target.value })}
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="agency-description">
                  Description
                </label>
                <textarea
                  id="agency-description"
                  rows={3}
                  value={profileForm.description}
                  disabled={!canManage}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, description: event.target.value })
                  }
                  className="textarea"
                  placeholder="What makes your agency different"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="agency-phone">
                    Phone
                  </label>
                  <input
                    id="agency-phone"
                    value={profileForm.phone}
                    disabled={!canManage}
                    onChange={(event) => setProfileForm({ ...profileForm, phone: event.target.value })}
                    className="input"
                    placeholder="+971 4 000 0000"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="agency-email">
                    Email
                  </label>
                  <input
                    id="agency-email"
                    type="email"
                    value={profileForm.email}
                    disabled={!canManage}
                    onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })}
                    className="input"
                    placeholder="hello@youragency.ae"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="agency-website">
                    Website
                  </label>
                  <input
                    id="agency-website"
                    value={profileForm.website}
                    disabled={!canManage}
                    onChange={(event) =>
                      setProfileForm({ ...profileForm, website: event.target.value })
                    }
                    className="input"
                    placeholder="https://youragency.ae"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="agency-address">
                    Address
                  </label>
                  <input
                    id="agency-address"
                    value={profileForm.address}
                    disabled={!canManage}
                    onChange={(event) =>
                      setProfileForm({ ...profileForm, address: event.target.value })
                    }
                    className="input"
                    placeholder="Office 1204, Marina Plaza"
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="agency-areas">
                  Areas served (comma separated)
                </label>
                <input
                  id="agency-areas"
                  value={profileForm.areasServed}
                  disabled={!canManage}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, areasServed: event.target.value })
                  }
                  className="input"
                  placeholder="Dubai Marina, JLT, Bluewaters"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="agency-color">
                    Brand colour
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="agency-color"
                      type="color"
                      value={profileForm.brandColor}
                      disabled={!canManage}
                      onChange={(event) =>
                        setProfileForm({ ...profileForm, brandColor: event.target.value })
                      }
                      className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-white p-1"
                    />
                    <input
                      value={profileForm.brandColor}
                      disabled={!canManage}
                      onChange={(event) =>
                        setProfileForm({ ...profileForm, brandColor: event.target.value })
                      }
                      className="input font-mono text-[0.74rem]"
                      pattern="^#[0-9a-fA-F]{6}$"
                    />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="agency-logo">
                    Logo URL
                  </label>
                  <input
                    id="agency-logo"
                    value={profileForm.logoUrl}
                    disabled={!canManage}
                    onChange={(event) => setProfileForm({ ...profileForm, logoUrl: event.target.value })}
                    className="input"
                    placeholder="/brand/logo.svg"
                  />
                </div>
              </div>

              {canManage && (
                <div className="flex justify-end border-t border-line/70 pt-3">
                  <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
                    {saving ? <Spinner className="text-white" /> : <Save size={13} />}
                    {saving ? 'Saving…' : 'Save profile'}
                  </button>
                </div>
              )}
            </form>
          </SectionCard>

          <div className="space-y-4">
            <SectionCard title="Microsite preview" description="How leads see your brand">
              <div className="rounded-xl border border-line bg-cream/60 p-4">
                <div className="flex items-center gap-2.5">
                  {profileForm.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profileForm.logoUrl}
                      alt={profileForm.name}
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                  ) : (
                    <span
                      className="grid h-10 w-10 place-items-center rounded-lg text-[0.8rem] font-extrabold text-white"
                      style={{ backgroundColor: profileForm.brandColor }}
                    >
                      {profileForm.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-[0.86rem] font-bold text-ink">{profileForm.name}</p>
                    <p className="text-[0.62rem] text-ink-muted">
                      {profileForm.city} · {profileForm.areasServed || 'Areas not set'}
                    </p>
                  </div>
                </div>
                <p className="mt-3 line-clamp-3 text-[0.7rem] leading-5 text-ink-muted">
                  {profileForm.description || 'Add a description to introduce your agency.'}
                </p>
                <div
                  className="mt-3 rounded-lg px-3 py-2 text-center text-[0.7rem] font-bold text-white"
                  style={{ backgroundColor: profileForm.brandColor }}
                >
                  Ask the AI assistant
                </div>
              </div>
              <a
                href={`/agencies/${profile?.slug ?? agency?.slug ?? ''}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm mt-3 w-full"
              >
                <Building2 size={13} /> Open public microsite
              </a>
            </SectionCard>

            <SectionCard title="Account status" description="Plan and verification">
              <dl className="space-y-2 text-[0.72rem]">
                {[
                  { label: 'Status', value: profile?.status ?? '—' },
                  { label: 'Plan', value: profile?.plan ?? '—' },
                  { label: 'Timezone', value: profile?.timezone ?? '—' },
                  {
                    label: 'Properties',
                    value: String(profile?._count?.properties ?? 0),
                  },
                  { label: 'Leads', value: String(profile?._count?.leads ?? 0) },
                  { label: 'Team', value: String(profile?._count?.members ?? 0) },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <dt className="text-ink-muted">{row.label}</dt>
                    <dd className="font-semibold capitalize text-ink">
                      {row.value.toLowerCase()}
                    </dd>
                  </div>
                ))}
              </dl>
            </SectionCard>
          </div>
        </div>
      )}

      {tab === 'guardrails' && settingsForm && (
        <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            <SectionCard title="Quiet hours" description="No marketing email is sent outside this window">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-cream px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={settingsForm.quietHoursEnabled}
                  onChange={(event) =>
                    setSettingsForm({ ...settingsForm, quietHoursEnabled: event.target.checked })
                  }
                  className="h-3.5 w-3.5 accent-[#0E9F6E]"
                />
                <span className="text-[0.74rem] font-semibold text-ink">
                  Enforce quiet hours in {profile?.timezone ?? 'Asia/Dubai'}
                </span>
              </label>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="quiet-start">
                    Quiet from
                  </label>
                  <input
                    id="quiet-start"
                    type="time"
                    value={settingsForm.quietHoursStart}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, quietHoursStart: event.target.value })
                    }
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="quiet-end">
                    Quiet until
                  </label>
                  <input
                    id="quiet-end"
                    type="time"
                    value={settingsForm.quietHoursEnd}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, quietHoursEnd: event.target.value })
                    }
                    className="input"
                  />
                </div>
              </div>
              <p className="mt-2 text-[0.64rem] leading-5 text-ink-muted">
                Emails due inside this window are pushed to the next allowed time. The AI never
                messages leads overnight.
              </p>
            </SectionCard>

            <SectionCard title="Viewings" description="Calendar rules applied by the AI and agents">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="viewing-duration">
                    Viewing duration (minutes)
                  </label>
                  <input
                    id="viewing-duration"
                    type="number"
                    min={15}
                    max={240}
                    value={settingsForm.viewingDurationMinutes}
                    onChange={(event) =>
                      setSettingsForm({
                        ...settingsForm,
                        viewingDurationMinutes: Number(event.target.value),
                      })
                    }
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="buffer-minutes">
                    Buffer between viewings (minutes)
                  </label>
                  <input
                    id="buffer-minutes"
                    type="number"
                    min={0}
                    max={120}
                    value={settingsForm.bufferMinutes}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, bufferMinutes: Number(event.target.value) })
                    }
                    className="input"
                  />
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Follow-ups" description="Sequence length and timing">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="max-followups">
                    Maximum emails per lead
                  </label>
                  <input
                    id="max-followups"
                    type="number"
                    min={0}
                    max={12}
                    value={settingsForm.maxFollowUps}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, maxFollowUps: Number(event.target.value) })
                    }
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="followup-days">
                    Send on days
                  </label>
                  <input
                    id="followup-days"
                    value={settingsForm.followUpDays}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, followUpDays: event.target.value })
                    }
                    className="input"
                    placeholder="1, 3, 7, 14"
                  />
                </div>
              </div>
              <p className="mt-2 text-[0.64rem] leading-5 text-ink-muted">
                Day numbers from enrolment. Templates are edited under Follow-ups → Templates.
              </p>
            </SectionCard>

            <SectionCard title="Lead handling" description="Scoring and assignment">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="hot-threshold">
                    Hot lead score threshold
                  </label>
                  <input
                    id="hot-threshold"
                    type="number"
                    min={0}
                    max={100}
                    value={settingsForm.hotLeadThreshold}
                    onChange={(event) =>
                      setSettingsForm({
                        ...settingsForm,
                        hotLeadThreshold: Number(event.target.value),
                      })
                    }
                    className="input"
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-xl bg-cream px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={settingsForm.autoAssign}
                    onChange={(event) =>
                      setSettingsForm({ ...settingsForm, autoAssign: event.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-[#0E9F6E]"
                  />
                  <span className="text-[0.72rem] font-semibold text-ink">Auto-assign new leads</span>
                </label>
              </div>
              <div className="mt-3">
                <label className="label" htmlFor="consent-text">
                  Consent text shown to leads
                </label>
                <textarea
                  id="consent-text"
                  rows={3}
                  value={settingsForm.consentText}
                  onChange={(event) =>
                    setSettingsForm({ ...settingsForm, consentText: event.target.value })
                  }
                  className="textarea"
                  placeholder="I agree to receive property updates by email from this agency. I can unsubscribe at any time."
                />
              </div>
              <div className="mt-3 flex justify-end border-t border-line/70 pt-3">
                <button
                  type="button"
                  onClick={() => void saveSettings()}
                  disabled={saving}
                  className="btn btn-primary btn-sm"
                >
                  {saving ? <Spinner className="text-white" /> : <Save size={13} />}
                  {saving ? 'Saving…' : 'Save guardrails'}
                </button>
              </div>
            </SectionCard>
          </div>

          <div className="space-y-4">
            <SectionCard title="Hard limits" description="These can never be overridden by the AI">
              <div className="space-y-3">
                {[
                  'Never quote a price that is not stored on a listing.',
                  'Never confirm availability, a deal or a discount.',
                  'Never negotiate or agree commercial terms.',
                  'Never message a lead who opted out.',
                  'Never send marketing email inside quiet hours.',
                  'Never share another agency’s data.',
                ].map((rule) => (
                  <div key={rule} className="flex items-start gap-2">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark">
                      <ShieldCheck size={10} />
                    </span>
                    <p className="text-[0.7rem] leading-5 text-ink-soft">{rule}</p>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Current enforcement" description="Live values">
              <dl className="space-y-2 text-[0.7rem]">
                {[
                  { label: 'Quiet hours', value: settingsForm.quietHoursEnabled ? `${settingsForm.quietHoursStart}–${settingsForm.quietHoursEnd}` : 'Off' },
                  { label: 'Viewing length', value: `${settingsForm.viewingDurationMinutes} min` },
                  { label: 'Buffer', value: `${settingsForm.bufferMinutes} min` },
                  { label: 'Hot threshold', value: `${settingsForm.hotLeadThreshold}/100` },
                  { label: 'Auto-assign', value: settingsForm.autoAssign ? 'On' : 'Off' },
                  { label: 'Max emails', value: String(settingsForm.maxFollowUps) },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <dt className="text-ink-muted">{row.label}</dt>
                    <dd className="font-semibold text-ink">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </SectionCard>
          </div>
        </div>
      )}

      {tab === 'emails' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="badge bg-brand-soft text-brand-dark">
                <MailCheck size={10} /> {emailStats.sent} sent
              </span>
              {emailStats.failed > 0 && (
                <span className="badge bg-red-50 text-red-700">
                  <MailX size={10} /> {emailStats.failed} failed
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {['', 'SENT', 'FAILED'].map((status) => (
                <button
                  key={status || 'all'}
                  type="button"
                  onClick={() => setEmailFilter(status)}
                  className={`rounded-full px-3 py-1 text-[0.68rem] font-semibold ${
                    emailFilter === status
                      ? 'bg-ink text-white'
                      : 'bg-white text-ink-muted ring-1 ring-line'
                  }`}
                >
                  {status ? status.toLowerCase() : 'all'}
                </button>
              ))}
              <button
                type="button"
                onClick={() => void loadEmails()}
                className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink-muted hover:text-ink"
                aria-label="Refresh email log"
              >
                <RefreshCw size={12} />
              </button>
            </div>
          </div>

          <div className="card overflow-hidden">
            {emails.length === 0 ? (
              <p className="px-4 py-10 text-center text-[0.74rem] text-ink-muted">
                No emails recorded yet. Viewing confirmations, reminders and follow-ups appear here.
              </p>
            ) : (
              <div className="divide-y divide-line/70">
                {emails.map((email) => (
                  <button
                    key={email.id}
                    type="button"
                    onClick={() => setOpenEmail(email)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-cream/60"
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                        email.status === 'SENT'
                          ? 'bg-brand-soft text-brand-dark'
                          : 'bg-red-50 text-red-600'
                      }`}
                    >
                      <Mail size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.76rem] font-semibold text-ink">{email.subject}</p>
                      <p className="truncate text-[0.64rem] text-ink-muted">
                        To {email.toEmail}
                        {email.lead ? ` · ${email.lead.firstName} ${email.lead.lastName ?? ''}` : ''}
                        {` · ${email.provider}`}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span
                        className={`badge ${
                          email.status === 'SENT'
                            ? 'bg-brand-soft text-brand-dark'
                            : email.status === 'FAILED'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-sand text-ink-muted'
                        }`}
                      >
                        {email.status.toLowerCase()}
                      </span>
                      <p className="mt-1 text-[0.6rem] text-ink-muted">{timeAgo(email.createdAt)}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[0.7rem] text-ink-muted">
              Last {audit.length} recorded actions, newest first. Every change is scoped to this
              agency.
            </p>
            <button
              type="button"
              onClick={() => void loadAudit()}
              className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink-muted hover:text-ink"
              aria-label="Refresh audit trail"
            >
              <RefreshCw size={12} />
            </button>
          </div>

          <div className="card overflow-hidden">
            {audit.length === 0 ? (
              <p className="px-4 py-10 text-center text-[0.74rem] text-ink-muted">
                No audit records yet.
              </p>
            ) : (
              <div className="divide-y divide-line/70">
                {audit.map((record) => (
                  <div key={record.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAudit(openAudit === record.id ? null : record.id)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-cream/60"
                    >
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sand text-ink-muted">
                        <History size={12} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[0.74rem] font-semibold text-ink">
                          {ACTIONS[record.action] ?? record.action}
                        </p>
                        <p className="text-[0.62rem] text-ink-muted">
                          {record.actor?.name ?? 'System'} · {record.entity}
                          {record.entityId ? ` · ${record.entityId.slice(0, 10)}` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[0.6rem] text-ink-muted">
                          {formatDateTime(record.createdAt)}
                        </span>
                        {openAudit === record.id ? (
                          <ChevronDown size={13} className="text-ink-muted" />
                        ) : (
                          <ChevronRight size={13} className="text-ink-muted" />
                        )}
                      </div>
                    </button>
                    {openAudit === record.id && (
                      <div className="bg-cream/40 px-4 py-3">
                        {record.before || record.after ? (
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div>
                              <p className="text-[0.56rem] font-bold uppercase tracking-wide text-ink-muted">
                                Before
                              </p>
                              <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-white px-2 py-1.5 text-[0.6rem] leading-4 text-ink-soft">
                                {record.before ? JSON.stringify(record.before, null, 2) : '—'}
                              </pre>
                            </div>
                            <div>
                              <p className="text-[0.56rem] font-bold uppercase tracking-wide text-ink-muted">
                                After
                              </p>
                              <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-white px-2 py-1.5 text-[0.6rem] leading-4 text-ink-soft">
                                {record.after ? JSON.stringify(record.after, null, 2) : '—'}
                              </pre>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[0.64rem] text-ink-muted">
                            No before/after payload recorded for this action.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'account' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <SectionCard title="Your account" description="Session details">
            <div className="flex items-center gap-3">
              <Avatar name={user.name} size={44} />
              <div>
                <p className="text-[0.9rem] font-bold text-ink">{user.name}</p>
                <p className="text-[0.7rem] text-ink-muted">{user.email}</p>
                <span className="badge mt-1 bg-cream text-ink-muted">
                  {user.role.toLowerCase().replace('_', ' ')}
                </span>
              </div>
            </div>
            <dl className="mt-4 space-y-2 border-t border-line/70 pt-3 text-[0.72rem]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Agency</dt>
                <dd className="font-semibold text-ink">{agency?.name ?? 'Platform'}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Agency status</dt>
                <dd className="font-semibold capitalize text-ink">{agency?.status.toLowerCase() ?? '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Your user ID</dt>
                <dd className="font-mono text-[0.62rem] text-ink-muted">{user.id}</dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard title="Password" description="Change your sign-in password">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void savePassword();
              }}
              className="space-y-2.5"
            >
              <div>
                <label className="label" htmlFor="current-password">
                  Current password
                </label>
                <input
                  id="current-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="input"
                  value={passwordForm.currentPassword}
                  onChange={(event) =>
                    setPasswordForm((value) => ({
                      ...value,
                      currentPassword: event.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <label className="label" htmlFor="new-password">
                  New password
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="input"
                  value={passwordForm.newPassword}
                  onChange={(event) =>
                    setPasswordForm((value) => ({ ...value, newPassword: event.target.value }))
                  }
                />
              </div>
              <div>
                <label className="label" htmlFor="confirm-password">
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="input"
                  value={passwordForm.confirmPassword}
                  onChange={(event) =>
                    setPasswordForm((value) => ({
                      ...value,
                      confirmPassword: event.target.value,
                    }))
                  }
                />
              </div>

              {passwordError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.72rem] text-red-700">
                  {passwordError}
                </p>
              )}
              {passwordNotice && (
                <p className="rounded-lg border border-brand/25 bg-brand-soft/60 px-3 py-2 text-[0.72rem] text-ink">
                  {passwordNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={passwordSaving}
                className="btn btn-brand w-full !py-2 text-[0.75rem]"
              >
                {passwordSaving ? <Spinner className="text-white" /> : null}
                {passwordSaving ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </SectionCard>

          <SectionCard title="Team access" description="Roles and permissions">
            <div className="space-y-2.5 text-[0.72rem] leading-5 text-ink-soft">
              <p>
                Owners and managers can invite agents and managers from the Team page.
                Invitations are single-use and expire after seven days.
              </p>
              <div className="rounded-xl border border-line/70 bg-white px-3 py-2.5">
                <p className="font-semibold text-ink">Owners and managers</p>
                <p className="text-[0.66rem] text-ink-muted">
                  Full pipeline, team, settings, billing and reporting access.
                </p>
              </div>
              <div className="rounded-xl border border-line/70 bg-white px-3 py-2.5">
                <p className="font-semibold text-ink">Agents</p>
                <p className="text-[0.66rem] text-ink-muted">
                  Their own leads, conversations, viewings and availability.
                </p>
              </div>
              <div className="rounded-xl border border-line/70 bg-white px-3 py-2.5">
                <p className="font-semibold text-ink">Platform admin</p>
                <p className="text-[0.66rem] text-ink-muted">
                  Agency approvals, platform settings and audit activity.
                </p>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Data & privacy" description="How PropFlow handles lead data">
            <div className="space-y-2.5">
              {[
                'Every lead, conversation and viewing is scoped to one agency.',
                'Opt-out is recorded with timestamp and source and blocks all marketing.',
                'Audit records capture who changed what, with before/after values.',
                'Email delivery is mocked unless RESEND_API_KEY is set.',
              ].map((item) => (
                <div key={item} className="flex items-start gap-2">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark">
                    <ShieldCheck size={10} />
                  </span>
                  <p className="text-[0.7rem] leading-5 text-ink-soft">{item}</p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {openEmail && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-sm sm:items-center">
          <div className="my-6 w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-white shadow-lift animate-scale-in">
            <div className="flex items-start justify-between gap-3 border-b border-line/70 px-5 py-4">
              <div className="min-w-0">
                <h2 className="text-[0.92rem] font-bold text-ink">{openEmail.subject}</h2>
                <p className="text-[0.66rem] text-ink-muted">
                  To {openEmail.toEmail} · {formatDateTime(openEmail.createdAt)} · {openEmail.provider}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenEmail(null)}
                className="btn btn-ghost btn-sm shrink-0"
              >
                Close
              </button>
            </div>
            <pre className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap px-5 py-4 text-[0.72rem] leading-6 text-ink-soft">
              {openEmail.error
                ? `Delivery failed: ${openEmail.error}`
                : openEmail.body ?? 'No body recorded for this email.'}
            </pre>
            <div className="flex items-center justify-between border-t border-line/70 px-5 py-3">
              <span
                className={`badge ${
                  openEmail.status === 'SENT' ? 'bg-brand-soft text-brand-dark' : 'bg-red-50 text-red-700'
                }`}
              >
                {openEmail.status.toLowerCase()}
              </span>
              <button type="button" onClick={() => setOpenEmail(null)} className="btn btn-secondary btn-sm">
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
