import { useState } from 'react';
import { api } from '../lib/api';

export default function AdminPanel() {
  const [postId, setPostId] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function verifyPost() {
    setLoading(true);
    setMessage(null);
    try {
      await api.post(`/moderation/posts/${postId}/verify`);
      setMessage('Verified');
    } catch (e: any) {
      setMessage(e?.response?.data?.error?.message || 'Failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="text-xl font-semibold">Admin</div>
      <div className="flex max-w-sm items-center gap-2">
        <input value={postId} onChange={(e) => setPostId(e.target.value)} placeholder="Post ID" className="flex-1 rounded border px-3 py-2" />
        <button disabled={loading} onClick={verifyPost} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60">Verify</button>
      </div>
      {message && <div className="text-sm text-gray-700">{message}</div>}
    </div>
  );
}








