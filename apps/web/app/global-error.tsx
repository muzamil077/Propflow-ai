'use client';

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error instanceof Error && 'digest' in error
      ? String((error as Error & { digest?: string }).digest ?? '')
      : '';

  return (
    <html lang="en" dir="ltr">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#fbfaf7',
          color: '#0b1b26',
          fontFamily: 'Inter, Segoe UI, Arial, sans-serif',
          padding: '24px',
        }}
      >
        <main style={{ maxWidth: '420px', textAlign: 'center' }}>
          <p style={{ fontSize: '18px', fontWeight: 700 }}>PropFlow could not start this page</p>
          <p style={{ marginTop: '8px', fontSize: '14px', lineHeight: 1.6, color: '#5a6b76' }}>
            An unexpected error interrupted the app shell. Please try loading it again.
          </p>
          {digest && (
            <p style={{ marginTop: '8px', fontSize: '12px', color: '#5a6b76' }}>
              Reference: {digest}
            </p>
          )}
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: '18px',
              border: 0,
              borderRadius: '999px',
              padding: '10px 20px',
              background: '#0e9f6e',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
