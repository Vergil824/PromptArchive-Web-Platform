import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useNavigate, useParams } from 'react-router-dom';

export default function EditPost() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!id) return;
      try {
        const res = await api.get(`/posts/${id}`);
        setTitle(res.data?.title || '');
        setPrompt(res.data?.prompt_text || '');
      } catch (e) {
        setError('Failed to load post');
      }
    })();
  }, [id]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.patch(`/posts/${id}`, { title, prompt_text: prompt });
      navigate(`/posts/${id}`);
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Failed to update post');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-4">
      <div>
        <label className="block text-sm font-medium">Title</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded border px-3 py-2" required />
      </div>
      <div>
        <label className="block text-sm font-medium">Prompt</label>
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} className="mt-1 w-full rounded border px-3 py-2" rows={6} required />
      </div>
      {error && <div className="text-sm text-red-600">{error}</div>}
      <button disabled={loading} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60">{loading ? 'Saving...' : 'Save'}</button>
    </form>
  );
}


