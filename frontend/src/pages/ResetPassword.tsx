import type { FormEvent } from 'react';
import { useState } from 'react';
import { api } from '../lib/api';

export default function ResetPassword() {
  const [stage, setStage] = useState<'request' | 'confirm'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onRequest(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      await api.post('/auth/password-reset/request', { email });
      setMessage('Email sent. Please check your inbox.');
      setStage('confirm');
    } catch (e: any) {
      setMessage(e?.response?.data?.error?.message || 'Failed to send email');
    } finally {
      setLoading(false);
    }
  }

  async function onConfirm(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      await api.post('/auth/password-reset/confirm', { token, new_password: password });
      setMessage('Password updated. You can login now.');
    } catch (e: any) {
      setMessage(e?.response?.data?.error?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm space-y-4">
      {stage === 'request' ? (
        <form onSubmit={onRequest} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Email</label>
            <input type="email" className="mt-1 w-full rounded border px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button disabled={loading} className="w-full rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60">{loading ? 'Sending...' : 'Send reset email'}</button>
        </form>
      ) : (
        <form onSubmit={onConfirm} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Token</label>
            <input className="mt-1 w-full rounded border px-3 py-2" value={token} onChange={(e) => setToken(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium">New Password</label>
            <input type="password" className="mt-1 w-full rounded border px-3 py-2" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button disabled={loading} className="w-full rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60">{loading ? 'Resetting...' : 'Reset password'}</button>
        </form>
      )}
      {message && <div className="text-sm text-gray-700">{message}</div>}
    </div>
  );
}


