'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Check,
  Eye,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Upload,
  X,
} from 'lucide-react';
import {
  PROPERTY_PURPOSES,
  PROPERTY_STATUSES,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  type PropertyPurpose,
  type PropertyStatus,
  type PropertyType,
} from '@propflow/shared';
import { api } from '@/lib/api';
import { formatAed, formatDate } from '@/lib/format';
import { PropertyStatusBadge } from '@/components/badges';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage, Spinner } from '@/components/ui';
import { useSession } from '@/components/dashboard/session';
import { SectionCard } from '@/components/dashboard/ui';
import { CsvImportDialog } from '@/components/dashboard/csv-import';
import type { Property, PropertyListResponse } from '@/lib/types';

interface FormState {
  title: string;
  description: string;
  purpose: PropertyPurpose;
  type: PropertyType;
  status: PropertyStatus;
  priceAed: string;
  bedrooms: string;
  bathrooms: string;
  sizeSqft: string;
  community: string;
  address: string;
  city: string;
  featured: boolean;
  furnished: boolean;
  isNewProject: boolean;
  developerName: string;
  handoverAt: string;
  features: string;
  images: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  description: '',
  purpose: 'SALE',
  type: 'APARTMENT',
  status: 'AVAILABLE',
  priceAed: '',
  bedrooms: '1',
  bathrooms: '1',
  sizeSqft: '',
  community: '',
  address: '',
  city: 'Dubai',
  featured: false,
  furnished: false,
  isNewProject: false,
  developerName: '',
  handoverAt: '',
  features: '',
  images: '',
};

function toForm(property: Property): FormState {
  return {
    title: property.title,
    description: property.description,
    purpose: property.purpose,
    type: property.type as PropertyType,
    status: property.status as PropertyStatus,
    priceAed: String(Number(property.priceMinor) / 100),
    bedrooms: String(property.bedrooms),
    bathrooms: String(property.bathrooms),
    sizeSqft: String(property.sizeSqft),
    community: property.community,
    address: property.address ?? '',
    city: property.city ?? 'Dubai',
    featured: property.featured,
    furnished: property.furnished ?? false,
    isNewProject: property.isNewProject ?? false,
    developerName: property.developerName ?? '',
    handoverAt: property.handoverAt ? property.handoverAt.slice(0, 10) : '',
    features: property.features.map((feature) => feature.label).join(', '),
    images: property.images.map((image) => image.url).join(', '),
  };
}

function confirmation(property: Property) {
  const value = property.lastConfirmedAt;
  if (!value) {
    return { tone: 'bg-sand text-ink', label: 'Not confirmed', days: null as number | null };
  }
  const days = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000));
  if (days <= 30) return { tone: 'bg-brand-soft text-brand-dark', label: `Confirmed ${days}d ago`, days };
  if (days <= 45) {
    return { tone: 'bg-amber-50 text-amber-700', label: `Confirm now · ${days}d`, days };
  }
  return { tone: 'bg-red-50 text-red-700', label: `Hidden · ${days}d`, days };
}

export default function PropertiesPage() {
  const { user } = useSession();
  const [data, setData] = useState<PropertyListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [purpose, setPurpose] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);

  const [editing, setEditing] = useState<Property | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canManage = user.role === 'AGENCY_OWNER' || user.role === 'MANAGER';

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '20' });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (purpose) params.set('purpose', purpose);
      if (type) params.set('type', type);
      setData(await api<PropertyListResponse>(`/properties?${params.toString()}`));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load properties.');
    } finally {
      setLoading(false);
    }
  }, [page, purpose, search, status, type]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(property: Property) {
    setEditing(property);
    setForm(toForm(property));
    setFormError(null);
    setFormOpen(true);
  }

  async function save() {
    setSaving(true);
    setFormError(null);
    try {
      const body = {
        title: form.title.trim(),
        description: form.description.trim(),
        purpose: form.purpose,
        type: form.type,
        status: form.status,
        priceAed: Number(form.priceAed),
        bedrooms: Number(form.bedrooms) || 0,
        bathrooms: Number(form.bathrooms) || 0,
        sizeSqft: Number(form.sizeSqft) || 0,
        community: form.community.trim(),
        address: form.address.trim() || undefined,
        city: form.city.trim() || 'Dubai',
        featured: form.featured,
        furnished: form.furnished,
        isNewProject: form.isNewProject,
        developerName: form.developerName.trim() || undefined,
        handoverAt: form.handoverAt
          ? new Date(`${form.handoverAt}T12:00:00.000Z`).toISOString()
          : undefined,
        features: form.features
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        images: form.images
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      };
      if (editing) {
        await api(`/properties/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
        setNotice('Listing updated.');
      } else {
        await api('/properties', { method: 'POST', body: JSON.stringify(body) });
        setNotice('Listing created and published to the microsite.');
      }
      setFormOpen(false);
      await load();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'The listing could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(property: Property, next: string) {
    if (next === property.status) return;
    setBusyId(property.id);
    setError(null);
    setNotice(null);
    try {
      await api(`/properties/${property.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      setNotice(`${property.title} is now ${next.toLowerCase()}.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The status could not be changed.');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmAvailability(property: Property) {
    setBusyId(property.id);
    setError(null);
    setNotice(null);
    try {
      await api(`/properties/${property.id}/confirm`, { method: 'PATCH' });
      setNotice(`${property.title} is confirmed available. It stays verified for 30 days.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Availability could not be confirmed.');
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFeatured(property: Property) {
    setBusyId(property.id);
    setError(null);
    setNotice(null);
    try {
      await api(`/properties/${property.id}/featured`, {
        method: 'PATCH',
        body: JSON.stringify({ featured: !property.featured }),
      });
      setNotice(
        property.featured
          ? `${property.title} is no longer featured.`
          : `${property.title} is now featured for 30 days.`,
      );
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Featured placement could not be changed.');
    } finally {
      setBusyId(null);
    }
  }

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const hasFilters = Boolean(search || status || purpose || type);
  const available = items.filter((property) => property.status === 'AVAILABLE').length;
  const needsConfirmation = items.filter(
    (property) => (confirmation(property).days ?? 0) > 30,
  ).length;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Listing book"
        title="Properties"
        description="The live inventory the AI answers from. Prices and availability here are the only ones the assistant may quote."
        action={
          canManage ? (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setCsvOpen(true)} className="btn btn-ghost btn-sm">
                <Upload size={14} /> Import CSV
              </button>
              <button type="button" onClick={openCreate} className="btn btn-primary btn-sm">
                <Plus size={14} /> Add property
              </button>
            </div>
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
        {[
          { label: 'Total listings', value: total, Icon: Building2 },
          { label: 'Available on this page', value: available, Icon: Eye },
          { label: 'Featured', value: items.filter((item) => item.featured).length, Icon: Star },
          { label: 'Need confirmation', value: needsConfirmation, Icon: AlertTriangle },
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

      <div className="card p-3">
        <div className="grid gap-2.5 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search title, community or reference"
              className="input !pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="select"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {PROPERTY_STATUSES.map((key) => (
              <option key={key} value={key}>
                {PROPERTY_STATUS_LABELS[key]}
              </option>
            ))}
          </select>
          <select
            value={purpose}
            onChange={(event) => {
              setPurpose(event.target.value);
              setPage(1);
            }}
            className="select"
            aria-label="Filter by purpose"
          >
            <option value="">Sale or rent</option>
            {PROPERTY_PURPOSES.map((key) => (
              <option key={key} value={key}>
                {key === 'SALE' ? 'For sale' : 'For rent'}
              </option>
            ))}
          </select>
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            className="select"
            aria-label="Filter by type"
          >
            <option value="">Any type</option>
            {PROPERTY_TYPES.map((key) => (
              <option key={key} value={key}>
                {PROPERTY_TYPE_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              setSearch('');
              setStatus('');
              setPurpose('');
              setType('');
              setPage(1);
            }}
            className="mt-2 flex items-center gap-1 text-[0.68rem] font-semibold text-brand-dark hover:underline"
          >
            <SlidersHorizontal size={11} /> Clear filters
          </button>
        )}
      </div>

      {loading && !data ? (
        <SkeletonPage />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Building2 size={20} />}
          title={hasFilters ? 'No listings match those filters' : 'No listings yet'}
          body={
            hasFilters
              ? 'Try a broader search or clear the filters.'
              : 'Add your first property so the AI has something to answer from.'
          }
          action={
            canManage && !hasFilters ? (
              <button type="button" onClick={openCreate} className="btn btn-primary btn-sm">
                <Plus size={14} /> Add property
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className={`card overflow-hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="overflow-x-auto">
            <table className="table-pf">
              <thead>
                <tr>
                  <th>Listing</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Availability</th>
                  <th>Interest</th>
                  <th>Listed</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((property) => (
                  <tr key={property.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        {property.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={property.images[0].url}
                            alt={property.title}
                            className="h-11 w-14 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <span className="grid h-11 w-14 shrink-0 place-items-center rounded-lg bg-sand text-ink-muted">
                            <Building2 size={16} />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 truncate text-[0.8rem] font-semibold text-ink">
                            {property.title}
                            {property.featured && <Star size={11} className="shrink-0 text-amber-500" />}
                          </p>
                          <p className="text-[0.64rem] text-ink-muted">
                            {property.reference} · {property.community} ·{' '}
                            {property.bedrooms === 0 ? 'Studio' : `${property.bedrooms} bed`} ·{' '}
                            {property.bathrooms} bath
                          </p>
                          <p className="text-[0.62rem] text-ink-muted">
                            {PROPERTY_TYPE_LABELS[property.type as PropertyType] ?? property.type} ·{' '}
                            {new Intl.NumberFormat('en-AE').format(property.sizeSqft)} sq ft ·{' '}
                            {property.purpose === 'RENT' ? 'For rent' : 'For sale'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <p className="text-[0.78rem] font-bold text-ink">
                        {formatAed(property.priceMinor, true)}
                      </p>
                      <p className="text-[0.6rem] text-ink-muted">
                        {property.purpose === 'RENT' ? 'per year' : 'asking'}
                      </p>
                    </td>
                    <td>
                      {canManage ? (
                        <select
                          value={property.status}
                          onChange={(event) => void changeStatus(property, event.target.value)}
                          disabled={busyId === property.id}
                          className="rounded-lg border border-line bg-white px-2 py-1 text-[0.68rem] font-semibold text-ink"
                          aria-label={`Status for ${property.title}`}
                        >
                          {PROPERTY_STATUSES.map((key) => (
                            <option key={key} value={key}>
                              {PROPERTY_STATUS_LABELS[key]}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <PropertyStatusBadge status={property.status} />
                      )}
                    </td>
                    <td>
                      <span className={`badge whitespace-nowrap ${confirmation(property).tone}`}>
                        <BadgeCheck size={10} /> {confirmation(property).label}
                      </span>
                      {property.featuredUntil && (
                        <p className="mt-1 text-[0.58rem] text-ink-muted">
                          Featured until {formatDate(property.featuredUntil)}
                        </p>
                      )}
                    </td>
                    <td>
                      <div className="flex gap-3 text-[0.68rem] text-ink-muted">
                        <span>
                          <strong className="text-ink">{property._count?.primaryLeads ?? 0}</strong> leads
                        </span>
                        <span>
                          <strong className="text-ink">{property._count?.viewings ?? 0}</strong> viewings
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap text-[0.68rem] text-ink-muted">
                      {formatDate(property.listedAt ?? property.createdAt)}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        {(property.status === 'AVAILABLE' || property.status === 'RESERVED') && (
                          <button
                            type="button"
                            onClick={() => void confirmAvailability(property)}
                            disabled={busyId === property.id}
                            className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink-muted transition-colors hover:border-brand/40 hover:text-brand-dark"
                            aria-label={`Confirm ${property.title} is still available`}
                            title="Confirm still available"
                          >
                            {busyId === property.id ? <Spinner /> : <BadgeCheck size={13} />}
                          </button>
                        )}
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => void toggleFeatured(property)}
                            disabled={busyId === property.id}
                            className={`grid h-7 w-7 place-items-center rounded-full border transition-colors ${
                              property.featured
                                ? 'border-amber-200 bg-amber-50 text-amber-600'
                                : 'border-line text-ink-muted hover:border-brand/40 hover:text-brand-dark'
                            }`}
                            aria-label={
                              property.featured ? 'Remove featured placement' : 'Feature this listing'
                            }
                            title={property.featured ? 'Remove featured placement' : 'Feature for 30 days'}
                          >
                            <Star size={13} className={property.featured ? 'fill-amber-500' : ''} />
                          </button>
                        )}
                        {property.agency?.slug || user.agencyId ? (
                          <Link
                            href={`/properties/${property.id}`}
                            target="_blank"
                            className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink-muted transition-colors hover:border-brand/40 hover:text-brand-dark"
                            aria-label="View public listing"
                          >
                            <ArrowUpRight size={13} />
                          </Link>
                        ) : null}
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => openEdit(property)}
                            className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink-muted transition-colors hover:border-brand/40 hover:text-brand-dark"
                            aria-label={`Edit ${property.title}`}
                          >
                            <Pencil size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-line/70 px-4 py-3">
            <p className="text-[0.68rem] text-ink-muted">
              Showing {(data!.page - 1) * data!.pageSize + 1}–
              {Math.min(data!.page * data!.pageSize, data!.total)} of {data!.total}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1 || loading}
                className="btn btn-secondary btn-sm !px-2.5"
                aria-label="Previous page"
              >
                <ArrowLeft size={14} />
              </button>
              <span className="text-[0.68rem] font-semibold text-ink">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={page >= totalPages || loading}
                className="btn btn-secondary btn-sm !px-2.5"
                aria-label="Next page"
              >
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-sm sm:items-center">
          <div className="my-6 w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-white shadow-lift animate-scale-in">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h2 className="text-[0.95rem] font-bold text-ink">
                  {editing ? 'Edit listing' : 'Add a property'}
                </h2>
                <p className="text-[0.68rem] text-ink-muted">
                  This goes straight into the AI&apos;s live listing book.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-cream hover:text-ink"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void save();
              }}
              className="max-h-[calc(100vh-12rem)] space-y-3 overflow-y-auto p-5"
            >
              <div>
                <label className="label" htmlFor="title">
                  Title *
                </label>
                <input
                  id="title"
                  required
                  minLength={4}
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  className="input"
                  placeholder="Marina Gate 2 · 2 bed with sea view"
                />
              </div>
              <div>
                <label className="label" htmlFor="description">
                  Description *
                </label>
                <textarea
                  id="description"
                  required
                  minLength={10}
                  rows={3}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  className="textarea"
                  placeholder="Describe the home, view, building amenities and handover…"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label" htmlFor="purpose">
                    Purpose
                  </label>
                  <select
                    id="purpose"
                    value={form.purpose}
                    onChange={(event) =>
                      setForm({ ...form, purpose: event.target.value as PropertyPurpose })
                    }
                    className="select"
                  >
                    {PROPERTY_PURPOSES.map((key) => (
                      <option key={key} value={key}>
                        {key === 'SALE' ? 'For sale' : 'For rent'}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="type">
                    Type
                  </label>
                  <select
                    id="type"
                    value={form.type}
                    onChange={(event) =>
                      setForm({ ...form, type: event.target.value as PropertyType })
                    }
                    className="select"
                  >
                    {PROPERTY_TYPES.map((key) => (
                      <option key={key} value={key}>
                        {PROPERTY_TYPE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="status">
                    Status
                  </label>
                  <select
                    id="status"
                    value={form.status}
                    onChange={(event) =>
                      setForm({ ...form, status: event.target.value as PropertyStatus })
                    }
                    className="select"
                  >
                    {PROPERTY_STATUSES.map((key) => (
                      <option key={key} value={key}>
                        {PROPERTY_STATUS_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="priceAed">
                    Price (AED) *
                  </label>
                  <input
                    id="priceAed"
                    required
                    type="number"
                    min={1}
                    step={1000}
                    value={form.priceAed}
                    onChange={(event) => setForm({ ...form, priceAed: event.target.value })}
                    className="input"
                    placeholder="2400000"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="community">
                    Community *
                  </label>
                  <input
                    id="community"
                    required
                    value={form.community}
                    onChange={(event) => setForm({ ...form, community: event.target.value })}
                    className="input"
                    placeholder="Dubai Marina"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="label" htmlFor="bedrooms">
                    Bedrooms
                  </label>
                  <input
                    id="bedrooms"
                    type="number"
                    min={0}
                    value={form.bedrooms}
                    onChange={(event) => setForm({ ...form, bedrooms: event.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="bathrooms">
                    Bathrooms
                  </label>
                  <input
                    id="bathrooms"
                    type="number"
                    min={0}
                    value={form.bathrooms}
                    onChange={(event) => setForm({ ...form, bathrooms: event.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="sizeSqft">
                    Size (sq ft)
                  </label>
                  <input
                    id="sizeSqft"
                    type="number"
                    min={0}
                    value={form.sizeSqft}
                    onChange={(event) => setForm({ ...form, sizeSqft: event.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="city">
                    City
                  </label>
                  <input
                    id="city"
                    value={form.city}
                    onChange={(event) => setForm({ ...form, city: event.target.value })}
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="address">
                  Address
                </label>
                <input
                  id="address"
                  value={form.address}
                  onChange={(event) => setForm({ ...form, address: event.target.value })}
                  className="input"
                  placeholder="Marina Gate 2, Dubai Marina"
                />
              </div>

              <div>
                <label className="label" htmlFor="features">
                  Features (comma separated)
                </label>
                <input
                  id="features"
                  value={form.features}
                  onChange={(event) => setForm({ ...form, features: event.target.value })}
                  className="input"
                  placeholder="Sea view, Private pool, Gym, Covered parking"
                />
              </div>

              <div>
                <label className="label" htmlFor="images">
                  Image URLs (comma separated)
                </label>
                <input
                  id="images"
                  value={form.images}
                  onChange={(event) => setForm({ ...form, images: event.target.value })}
                  className="input"
                  placeholder="/images/properties/marina-living.jpg, /images/properties/palm-villa.jpg"
                />
                <p className="mt-1 text-[0.62rem] text-ink-muted">
                  Leave blank to use the default placeholder. The first image is the cover.
                </p>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-cream px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(event) => setForm({ ...form, featured: event.target.checked })}
                    className="h-3.5 w-3.5 accent-[#0E9F6E]"
                  />
                  <span className="text-[0.7rem] text-ink-soft">
                    Featured placement · 30 days
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-cream px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={form.furnished}
                    onChange={(event) => setForm({ ...form, furnished: event.target.checked })}
                    className="h-3.5 w-3.5 accent-[#0E9F6E]"
                  />
                  <span className="text-[0.7rem] text-ink-soft">Furnished</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-cream px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={form.isNewProject}
                    onChange={(event) => setForm({ ...form, isNewProject: event.target.checked })}
                    className="h-3.5 w-3.5 accent-[#0E9F6E]"
                  />
                  <span className="text-[0.7rem] text-ink-soft">Off-plan / new project</span>
                </label>
              </div>

              {form.isNewProject && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="developerName">
                      Developer
                    </label>
                    <input
                      id="developerName"
                      value={form.developerName}
                      onChange={(event) => setForm({ ...form, developerName: event.target.value })}
                      className="input"
                      placeholder="Emaar"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="handoverAt">
                      Expected handover
                    </label>
                    <input
                      id="handoverAt"
                      type="date"
                      value={form.handoverAt}
                      onChange={(event) => setForm({ ...form, handoverAt: event.target.value })}
                      className="input"
                    />
                  </div>
                </div>
              )}

              {formError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.74rem] text-red-700">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-line/70 pt-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="btn btn-ghost btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
                  {saving ? <Spinner className="text-white" /> : null}
                  {saving ? 'Saving…' : editing ? 'Save changes' : 'Create listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <CsvImportDialog
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        onImported={(message) => {
          setNotice(message);
          void load();
        }}
      />

      <SectionCard
        title="Why this matters"
        description="The assistant is grounded in this table"
        bodyClassName="p-4 sm:p-5"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              title: 'No invented prices',
              body: 'Every price the AI quotes comes from priceMinor on a listing in this table.',
            },
            {
              title: 'Availability is real',
              body: 'Only AVAILABLE and RESERVED homes appear on the public microsite.',
            },
            {
              title: 'Status changes are audited',
              body: 'Each transition writes a status history entry and an audit record.',
            },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-2.5">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark">
                <Check size={11} />
              </span>
              <div>
                <p className="text-[0.78rem] font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 text-[0.7rem] leading-5 text-ink-muted">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
