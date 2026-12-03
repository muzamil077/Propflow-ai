'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Download, FileUp, Upload, X } from 'lucide-react';
import { ErrorNote, Spinner } from '@/components/ui';

interface CsvRow {
  row: number;
  valid: boolean;
  errors: string[];
  data: { title: string; community: string; priceAed: number; purpose: string; type: string };
}

interface Preview {
  rows: CsvRow[];
  summary: { total: number; valid: number; invalid: number };
}

interface CommitResult {
  created: number;
  skipped: number;
  errors: Array<{ row: number; error: string }>;
}

const SAMPLE = `title,description,purpose,type,status,price,bedrooms,bathrooms,sizeSqft,community,address,city,features,images,externalRef
"Marina Gate 2 · 2 bed","Bright two-bedroom home with a marina view and a closed kitchen.",SALE,APARTMENT,AVAILABLE,2450000,2,2,1180,Dubai Marina,"Marina Gate 2, Dubai Marina",Dubai,"Sea view|Balcony|Gym","/images/properties/marina-living.jpg",WEB-1001
"JLT studio · furnished","Furnished studio close to the metro with a balcony.",RENT,STUDIO,AVAILABLE,78000,0,1,420,JLT,"Cluster C, JLT",Dubai,"Furnished|Balcony|Metro","/images/properties/studio-living.jpg",WEB-1002
`;

export function CsvImportDialog({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<CommitResult | null>(null);
  const [busy, setBusy] = useState<'preview' | 'commit' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFile(null);
      setPreview(null);
      setResult(null);
      setError(null);
      setBusy(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  }, [open]);

  if (!open) return null;

  async function upload(mode: 'preview' | 'commit') {
    if (!file) {
      setError('Choose a CSV file first.');
      return;
    }
    setBusy(mode);
    setError(null);
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch(`/api/properties/import/${mode}`, {
        method: 'POST',
        body,
        credentials: 'include',
      });
      const payload = (await response.json()) as unknown;
      if (!response.ok) {
        const message =
          payload && typeof payload === 'object' && 'message' in payload
            ? String((payload as { message: unknown }).message)
            : 'The import failed.';
        throw new Error(message);
      }
      if (mode === 'preview') {
        setPreview(payload as Preview);
      } else {
        const committed = payload as CommitResult;
        setResult(committed);
        setPreview(null);
        onImported(
          `${committed.created} listing${committed.created === 1 ? '' : 's'} imported${
            committed.skipped ? `, ${committed.skipped} skipped as duplicates` : ''
          }.`,
        );
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The import failed.');
    } finally {
      setBusy(null);
    }
  }

  function downloadSample() {
    const blob = new Blob([SAMPLE], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'propflow-sample-listings.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-sm sm:items-center">
      <div className="my-6 w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-white shadow-lift animate-scale-in">
        <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
          <div>
            <h2 className="text-[0.95rem] font-bold text-ink">Import listings from CSV</h2>
            <p className="text-[0.68rem] text-ink-muted">
              Preview first. Nothing is published until you confirm the import.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-cream hover:text-ink"
            aria-label="Close import"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {!result && (
            <>
              <div className="rounded-xl border border-dashed border-line bg-cream/70 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-dark">
                      <FileUp size={18} />
                    </span>
                    <div>
                      <p className="text-[0.78rem] font-semibold text-ink">
                        {file ? file.name : 'Choose a CSV file'}
                      </p>
                      <p className="text-[0.65rem] text-ink-muted">Up to 5 MB · UTF-8</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={downloadSample} className="btn btn-ghost btn-sm">
                      <Download size={13} /> Sample
                    </button>
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="btn btn-secondary btn-sm"
                    >
                      Browse
                    </button>
                  </div>
                </div>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null);
                    setPreview(null);
                    setResult(null);
                    setError(null);
                  }}
                />
              </div>

              <p className="text-[0.65rem] leading-5 text-ink-muted">
                Required columns: title, description, purpose (SALE/RENT), type, price, community.
                Optional: status, bedrooms, bathrooms, sizeSqft, address, city, features (| separated),
                images (| separated), externalRef.
              </p>

              {error && <ErrorNote message={error} />}

              {preview && (
                <div className="overflow-hidden rounded-xl border border-line">
                  <div className="flex items-center justify-between bg-cream/70 px-4 py-3">
                    <p className="text-[0.75rem] font-bold text-ink">
                      {preview.summary.valid} valid · {preview.summary.invalid} with errors
                    </p>
                    <span className="text-[0.65rem] text-ink-muted">
                      {preview.summary.total} rows
                    </span>
                  </div>
                  <div className="max-h-56 overflow-y-auto">
                    <table className="table-pf">
                      <thead>
                        <tr>
                          <th>Row</th>
                          <th>Listing</th>
                          <th>Price</th>
                          <th>Check</th>
                        </tr>
                      </thead>
                      <tbody>
                        {preview.rows.slice(0, 20).map((row) => (
                          <tr key={row.row}>
                            <td className="text-ink-muted">{row.row}</td>
                            <td>
                              <p className="max-w-[220px] truncate text-[0.72rem] font-semibold text-ink">
                                {row.data.title || '—'}
                              </p>
                              <p className="text-[0.62rem] text-ink-muted">
                                {row.data.community || '—'} · {row.data.purpose || '—'}
                              </p>
                            </td>
                            <td className="whitespace-nowrap text-[0.7rem]">
                              {row.data.priceAed ? `AED ${row.data.priceAed.toLocaleString()}` : '—'}
                            </td>
                            <td>
                              {row.valid ? (
                                <span className="badge bg-brand-soft text-brand-dark">
                                  <Check size={10} /> Ready
                                </span>
                              ) : (
                                <span className="text-[0.62rem] text-red-600">
                                  {row.errors.join('; ')}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {result && (
            <div className="rounded-xl border border-brand/25 bg-brand-soft/50 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-ink">
                <Check size={16} className="text-brand-dark" /> Import complete
              </p>
              <p className="mt-1 text-xs leading-5 text-ink-soft">
                {result.created} created, {result.skipped} skipped as duplicates
                {result.errors.length ? `, ${result.errors.length} failed` : ''}.
              </p>
              {result.errors.length > 0 && (
                <ul className="mt-2 space-y-1 text-[0.68rem] text-red-700">
                  {result.errors.slice(0, 5).map((row) => (
                    <li key={row.row}>
                      Row {row.row}: {row.error}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line/70 px-5 py-3.5">
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm">
            {result ? 'Done' : 'Cancel'}
          </button>
          {!result && preview && (
            <button
              type="button"
              onClick={() => void upload('commit')}
              disabled={busy !== null || preview.summary.valid === 0}
              className="btn btn-primary btn-sm"
            >
              {busy === 'commit' ? <Spinner className="text-white" /> : <Upload size={13} />}
              Import {preview.summary.valid} listings
            </button>
          )}
          {!result && !preview && (
            <button
              type="button"
              onClick={() => void upload('preview')}
              disabled={busy !== null || !file}
              className="btn btn-primary btn-sm"
            >
              {busy === 'preview' ? <Spinner className="text-white" /> : <FileUp size={13} />}
              Preview CSV
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
