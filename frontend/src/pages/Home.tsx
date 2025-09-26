import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import PostCard from '../components/PostCard';
import type { PostListItem } from '../lib/types';

export default function Home() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['posts', 'list'],
    queryFn: async (): Promise<PostListItem[]> => {
      const res = await api.get('/posts');
      return res.data?.results ?? res.data ?? [];
    },
  });

  if (isLoading) return <div>Loading...</div>;
  if (isError) return <div>Failed to load posts.</div>;

  return (
    <div className="space-y-3">
      {data && data.length > 0 ? (
        data.map((p) => <PostCard key={p.id} post={p} />)
      ) : (
        <div className="text-gray-500">No posts yet.</div>
      )}
    </div>
  );
}


