'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, Search, ShieldCheck, UserX, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, timeAgo } from '@/lib/format';
import { Avatar } from '@/components/badges';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage } from '@/components/ui';
import { SectionCard } from '@/components/dashboard/ui';
import type { AdminUser } from '@/lib/types';

const ROLE_FILTERS = ['', 'AGENCY_OWNER', 'MANAGER', 'AGENT', 'PLATFORM_ADMIN'] as const;

const ROLE_STYLES: Record<string, string> = {
  AGENCY_OWNER: 'bg-ink text-white',
  MANAGER: 'bg-brand-soft text-brand-dark',
  AGENT: 'bg-sand text-ink',
  PLATFORM_ADMIN: 'bg-violet-50 text-violet-700',
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (role) params.set('role', role);
      setUsers(await api<AdminUser[]>(`/admin/users${params.size ? `?${params.toString()}` : ''}`));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [search, role]);

  useEffect(() => {
    void load();
  }, [load]);

  const platformAdmins = users.filter((user) => user.isPlatformAdmin).length;
  const inactive = users.filter((user) => !user.isActive).length;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="People"
        title="Users"
        description="Every account on PropFlow AI, their agency memberships and last sign-in. Contact data stays inside each agency workspace."
      />

      {error && <ErrorNote message={error} />}

      <div className="card grid gap-2.5 p-3 md:grid-cols-[1.8fr_1fr]">
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name or email"
            className="input !pl-9"
          />
        </div>
        <select
          value={role}
          onChange={(event) => setRole(event.target.value)}
          className="select"
          aria-label="Filter by role"
        >
          {ROLE_FILTERS.map((key) => (
            <option key={key || 'all'} value={key}>
              {key ? key.toLowerCase().replace('_', ' ') : 'All roles'}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Users shown', value: users.length, Icon: Users },
          { label: 'Platform admins', value: platformAdmins, Icon: ShieldCheck },
          { label: 'Deactivated', value: inactive, Icon: UserX },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-3 p-4">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-sand text-ink">
              <stat.Icon size={16} />
            </span>
            <div>
              <p className="text-lg font-extrabold leading-none text-ink">{stat.value}</p>
              <p className="mt-1 text-[0.62rem] font-semibold uppercase tracking-wide text-ink-muted">
                {stat.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {loading && users.length === 0 ? (
        <SkeletonPage />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users size={20} />}
          title="No users match"
          body="Try a different search or role filter."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-pf">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Memberships</th>
                  <th>Last sign-in</th>
                  <th>Joined</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={user.name} size={30} />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-ink">
                            {user.name}
                            {user.isPlatformAdmin && (
                              <span className="badge bg-violet-50 text-violet-700">admin</span>
                            )}
                          </p>
                          <p className="truncate text-[0.62rem] text-ink-muted">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      {user.memberships.length === 0 ? (
                        <span className="text-[0.66rem] text-ink-muted">No agency</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {user.memberships.map((membership) => (
                            <Link
                              key={membership.id}
                              href={`/admin/agencies/${membership.agency.id}`}
                              className="flex items-center gap-1 rounded-full border border-line bg-white px-2 py-0.5 text-[0.6rem] font-semibold text-ink-soft hover:border-brand/40 hover:text-brand-dark"
                            >
                              <Building2 size={9} /> {membership.agency.name}
                              <span className={`badge ${ROLE_STYLES[membership.role] ?? 'bg-sand text-ink'}`}>
                                {membership.role.toLowerCase().replace('_', ' ')}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-[0.66rem] text-ink-muted">
                      {user.lastLoginAt ? timeAgo(user.lastLoginAt) : 'Never'}
                    </td>
                    <td className="whitespace-nowrap text-[0.66rem] text-ink-muted">
                      {formatDate(user.createdAt)}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          user.isActive ? 'bg-brand-soft text-brand-dark' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {user.isActive ? 'active' : 'disabled'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <SectionCard title="Access model" description="How platform and agency roles differ">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-line/70 bg-white px-3 py-2.5">
            <p className="text-[0.76rem] font-bold text-ink">Platform admin</p>
            <p className="mt-1 text-[0.68rem] leading-5 text-ink-muted">
              Manages agencies, plans, users and support tickets. Cannot open lead records,
              transcripts or contact details.
            </p>
          </div>
          <div className="rounded-xl border border-line/70 bg-white px-3 py-2.5">
            <p className="text-[0.76rem] font-bold text-ink">Agency roles</p>
            <p className="mt-1 text-[0.68rem] leading-5 text-ink-muted">
              Owners and managers run their agency. Agents only see leads assigned to them. All
              records are scoped by agency at the query level.
            </p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
