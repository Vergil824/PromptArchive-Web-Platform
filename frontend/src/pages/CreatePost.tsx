import type { FormEvent } from 'react';
import { useState } from 'react';
import { api } from '../lib/api';
import { useNavigate } from 'react-router-dom';

export default function CreatePost() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // const res = await api.post('/posts/', {
      //   title,
      //   prompt_text: prompt,
      //   contents: [
      //     { type: 'text', text_body: '', model_name: 'unknown', model_version: 'unknown', tokens_used: 0, cost: 0, latency_ms: 0 },
      //   ],
      // });
      const res = await api.post('/posts/', {
          title,
          body: prompt,  // matches Post model
      });

      // navigate(`/posts/${res.data?.id ?? ''}`);
      // Instead of navigating to /posts/:id, just go back to home
      navigate("/");


    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Failed to create post');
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
      <button disabled={loading} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60">{loading ? 'Creating...' : 'Create'}</button>
    </form>
  );
}


