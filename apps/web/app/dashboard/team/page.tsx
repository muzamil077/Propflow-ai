'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Clock3,
  Copy,
  Crown,
  Mail,
  MailPlus,
  ShieldCheck,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, timeAgo } from '@/lib/format';
import { Avatar } from '@/components/badges';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage, Spinner } from '@/components/ui';
import { useSession } from '@/components/dashboard/session';
import { SectionCard, StatCard } from '@/components/dashboard/ui';
import type { Invitation, TeamMember } from '@/lib/types';

const ROLE_OPTIONS = [
  { value: 'AGENT', label: 'Agent', description: 'Own leads, viewings and conversations' },
  { value: 'MANAGER', label: 'Manager', description: 'Full agency pipeline, settings and analytics' },
  { value: 'AGENCY_OWNER', label: 'Owner', description: 'Billing, team roles and all manager powers' },
];

const ROLE_STYLES: Record<string, string> = {
  AGENCY_OWNER: 'bg-ink text-white',
  MANAGER: 'bg-brand-soft text-brand-dark',
  AGENT: 'bg-sand text-ink',
  PLATFORM_ADMIN: 'bg-violet-50 text-violet-700',
};

export default function TeamPage() {
  const { user } = useSession();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState({ email: '', role: 'AGENT', title: '' });
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isOwner = user.role === 'AGENCY_OWNER';
  const canManage = isOwner || user.role === 'MANAGER';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextMembers, nextInvitations] = await Promise.all([
        api<TeamMember[]>('/agencies/me/team'),
        canManage ? api<Invitation[]>('/agencies/me/invitations').catch(() => []) : Promise.resolve([]),
      ]);
      setMembers(nextMembers);
      setInvitations(nextInvitations);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the team.');
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  async function sendInvite() {
    setSending(true);
    setFormError(null);
    try {
      const result = await api<{ invited?: boolean; existingUser?: boolean }>('/agencies/me/team/invite', {
        method: 'POST',
        body: JSON.stringify({
          email: invite.email.trim(),
          role: invite.role,
          title: invite.title.trim() || undefined,
        }),
      });
      setInviteOpen(false);
      setInvite({ email: '', role: 'AGENT', title: '' });
      setNotice(
        result.existingUser
          ? 'Existing user added to your team immediately.'
          : 'Invitation sent. It expires in 7 days.',
      );
      await load();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'The invitation could not be sent.');
    } finally {
      setSending(false);
    }
  }

  async function copyInviteLink(invitation: Invitation) {
    setError(null);
    setNotice(null);
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/invite/${invitation.token}`);
      setCopiedId(invitation.id);
      setNotice(`Invite link for ${invitation.email} copied to the clipboard.`);
      window.setTimeout(() => {
        setCopiedId((current) => (current === invitation.id ? null : current));
      }, 2200);
    } catch {
      setError('Could not copy the link. Open Settings → Email log to find the invite URL.');
    }
  }

  async function updateMember(member: TeamMember, patch: { role?: string; isActive?: boolean }) {
    setError(null);
    setNotice(null);
    try {
      await api(`/agencies/me/team/${member.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setNotice(
        patch.role
          ? `${member.user.name} is now ${patch.role.toLowerCase().replace('_', ' ')}.`
          : patch.isActive === false
            ? `${member.user.name} deactivated. They can no longer sign in to this agency.`
            : `${member.user.name} reactivated.`,
      );
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The member could not be updated.');
    }
  }

  const activeMembers = members.filter((member) => member.isActive && member.user.isActive);
  const totalLeads = members.reduce((total, member) => total + member.activeLeads, 0);
  const totalViewings = members.reduce((total, member) => total + member.upcomingViewings, 0);
  const pendingInvites = invitations.filter((invitation) => invitation.status === 'PENDING');

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="People"
        title="Team"
        description="Everyone who can sign in to this agency, their role and their live workload. Roles are scoped to your agency only."
        action={
          canManage ? (
            <button type="button" onClick={() => setInviteOpen(true)} className="btn btn-primary btn-sm">
              <UserPlus size={14} /> Invite member
            </button>
          ) : undefined
        }
      />

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-brand/25 bg-brand-soft/60 px-4 py-2.5 text-[0.75rem] text-ink">
          <Check size={14} className="text-brand-dark" /> {notice}
        </div>
      )}
      {error && <ErrorNote message={error} />}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Team members" value={members.length} hint={`${activeMembers.length} active`} icon={<Users size={15} />} />
        <StatCard label="Agents" value={members.filter((member) => member.role === 'AGENT').length} icon={<UserCheck size={15} />} tone="brand" />
        <StatCard label="Open leads owned" value={totalLeads} hint="Across active members" icon={<UserCog size={15} />} tone="ink" />
        <StatCard label="Upcoming viewings" value={totalViewings} hint="Next 30 days" icon={<Clock3 size={15} />} tone="amber" />
      </div>

      {loading ? (
        <SkeletonPage />
      ) : members.length === 0 ? (
        <EmptyState
          icon={<Users size={20} />}
          title="No team members yet"
          body="Invite an agent to start assigning leads and viewings."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-pf">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Role</th>
                  <th>Open leads</th>
                  <th>Viewings</th>
                  <th>Last active</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {members.map((member) => {
                  const isSelf = member.user.id === user.id;
                  return (
                    <tr key={member.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar name={member.user.name} src={member.user.avatarUrl} size={34} />
                          <div>
                            <p className="flex items-center gap-1.5 text-[0.8rem] font-semibold text-ink">
                              {member.user.name}
                              {member.role === 'AGENCY_OWNER' && (
                                <Crown size={11} className="text-amber-500" />
                              )}
                              {isSelf && (
                                <span className="text-[0.55rem] font-bold uppercase tracking-wide text-brand-dark">
                                  you
                                </span>
                              )}
                            </p>
                            <p className="text-[0.64rem] text-ink-muted">{member.user.email}</p>
                            {member.title && (
                              <p className="text-[0.6rem] text-ink-muted">{member.title}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        {isOwner && !isSelf ? (
                          <select
                            value={member.role}
                            onChange={(event) =>
                              void updateMember(member, { role: event.target.value })
                            }
                            className="rounded-lg border border-line bg-white px-2 py-1 text-[0.68rem] font-semibold text-ink"
                            aria-label={`Role for ${member.user.name}`}
                          >
                            {ROLE_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className={`badge ${ROLE_STYLES[member.role] ?? 'bg-sand text-ink'}`}>
                            {member.role.toLowerCase().replace('_', ' ')}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="text-[0.78rem] font-bold text-ink">{member.activeLeads}</span>
                      </td>
                      <td>
                        <span className="text-[0.78rem] font-bold text-ink">
                          {member.upcomingViewings}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-[0.66rem] text-ink-muted">
                        {member.user.lastLoginAt ? timeAgo(member.user.lastLoginAt) : 'Never'}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            member.isActive && member.user.isActive
                              ? 'bg-brand-soft text-brand-dark'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {member.isActive && member.user.isActive ? 'active' : 'inactive'}
                        </span>
                      </td>
                      <td>
                        {isOwner && !isSelf && (
                          <button
                            type="button"
                            onClick={() =>
                              void updateMember(member, { isActive: !member.isActive })
                            }
                            className="btn btn-ghost btn-sm"
                          >
                            {member.isActive ? 'Deactivate' : 'Reactivate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <SectionCard
          title="Pending invitations"
          description="Invites that have not been accepted yet"
          action={
            <span className="badge bg-cream text-ink-muted">
              <MailPlus size={10} /> {pendingInvites.length}
            </span>
          }
          bodyClassName="p-0"
        >
          {pendingInvites.length === 0 ? (
            <p className="px-4 py-8 text-center text-[0.72rem] text-ink-muted">
              No pending invitations.
            </p>
          ) : (
            <div className="divide-y divide-line/70">
              {pendingInvites.map((invitation) => (
                <div key={invitation.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-sand text-ink-muted">
                    <Mail size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.76rem] font-semibold text-ink">{invitation.email}</p>
                    <p className="text-[0.62rem] text-ink-muted">
                      {invitation.role.toLowerCase().replace('_', ' ')} · invited{' '}
                      {timeAgo(invitation.createdAt)} · expires {formatDate(invitation.expiresAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyInviteLink(invitation)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-cream hover:text-ink"
                    aria-label={`Copy invite link for ${invitation.email}`}
                    title="Copy invite link"
                  >
                    {copiedId === invitation.id ? (
                      <Check size={13} className="text-brand-dark" />
                    ) : (
                      <Copy size={13} />
                    )}
                  </button>
                  <span className="badge bg-amber-50 text-amber-800">pending</span>
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-line/70 px-4 py-3">
            <p className="text-[0.64rem] leading-5 text-ink-muted">
              Demo tip: invitations are emailed to the mock provider. Use the copy button above to
              open the join link and accept as the new member.
            </p>
          </div>
        </SectionCard>

        <SectionCard title="What each role can do" description="Role-based access control">
          <div className="space-y-3">
            {ROLE_OPTIONS.map((role) => (
              <div key={role.value} className="rounded-xl border border-line/70 bg-white px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span className={`badge ${ROLE_STYLES[role.value] ?? 'bg-sand text-ink'}`}>
                    {role.label.toLowerCase()}
                  </span>
                </div>
                <p className="mt-1.5 text-[0.68rem] leading-5 text-ink-muted">{role.description}</p>
              </div>
            ))}
            <div className="flex items-start gap-2 rounded-xl border border-brand/25 bg-brand-soft/50 px-3 py-2.5">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand-dark" />
              <p className="text-[0.66rem] leading-5 text-ink">
                Agents only see leads assigned to them. Managers and owners see the whole agency.
                Platform admins are separate and can never read another agency&apos;s leads.
              </p>
            </div>
          </div>
        </SectionCard>
      </div>

      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white shadow-lift animate-scale-in">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h2 className="text-[0.95rem] font-bold text-ink">Invite a team member</h2>
                <p className="text-[0.68rem] text-ink-muted">
                  They&apos;ll get an email with a secure join link.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-cream hover:text-ink"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendInvite();
              }}
              className="space-y-3 p-5"
            >
              <div>
                <label className="label" htmlFor="invite-email">
                  Work email *
                </label>
                <input
                  id="invite-email"
                  type="email"
                  required
                  value={invite.email}
                  onChange={(event) => setInvite({ ...invite, email: event.target.value })}
                  className="input"
                  placeholder="agent@youragency.ae"
                />
              </div>
              <div>
                <label className="label" htmlFor="invite-role">
                  Role
                </label>
                <select
                  id="invite-role"
                  value={invite.role}
                  onChange={(event) => setInvite({ ...invite, role: event.target.value })}
                  className="select"
                >
                  {ROLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[0.62rem] text-ink-muted">
                  {ROLE_OPTIONS.find((option) => option.value === invite.role)?.description}
                </p>
              </div>
              <div>
                <label className="label" htmlFor="invite-title">
                  Job title
                </label>
                <input
                  id="invite-title"
                  value={invite.title}
                  onChange={(event) => setInvite({ ...invite, title: event.target.value })}
                  className="input"
                  placeholder="Senior property consultant"
                />
              </div>
              {formError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.74rem] text-red-700">
                  {formError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setInviteOpen(false)} className="btn btn-ghost btn-sm">
                  Cancel
                </button>
                <button type="submit" disabled={sending} className="btn btn-primary btn-sm">
                  {sending ? <Spinner className="text-white" /> : <UserPlus size={13} />}
                  {sending ? 'Sending…' : 'Send invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
