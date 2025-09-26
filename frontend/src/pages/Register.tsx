import type { FormEvent } from 'react';
import { useState } from 'react';
import { api } from '../lib/api';
import { setTokens } from '../lib/auth';
import { useNavigate } from 'react-router-dom';

export default function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/register', { username, email, password });
      if (res.data?.access) setTokens({ access: res.data.access, refresh: res.data.refresh });
      navigate('/');
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-4">
      <div>
        <label className="block text-sm font-medium">Username</label>
        <input className="mt-1 w-full rounded border px-3 py-2" value={username} onChange={(e) => setUsername(e.target.value)} />
      </div>
      <div>
        <label className="block text-sm font-medium">Email</label>
        <input type="email" className="mt-1 w-full rounded border px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="block text-sm font-medium">Password</label>
        <input type="password" className="mt-1 w-full rounded border px-3 py-2" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error && <div className="text-sm text-red-600">{error}</div>}
      <button disabled={loading} className="w-full rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60">{loading ? 'Signing up...' : 'Sign up'}</button>
    </form>
  );
}


