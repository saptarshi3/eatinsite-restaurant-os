import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { logout, useAuth } from '@/api/client';

export function SignOutButton() {
  const mode = useAuth(s => s.mode);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (import.meta.env.DEV && mode === 'demo') return <Link className="btn-outline mt-3 w-full" to="/demo">Switch role</Link>;
  return <div><button className="btn-outline mt-3 w-full" disabled={busy} onClick={async () => {
    setBusy(true);
    setError('');
    try {
      const result = await logout(false);
      if (!result.ok) throw new Error(result.error);
      navigate('/login', { replace: true });
    } catch { setError('Sign out could not be confirmed. Retry when connected.'); }
    finally { setBusy(false); }
  }}>{busy ? 'Signing out…' : 'Sign out'}</button>{error && <p role="alert" className="mt-2 text-sm text-coral-700">{error}</p>}</div>;
}
