import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function PostView() {
  const { id } = useParams();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['posts', id],
    queryFn: async () => {
      const res = await api.get(`/posts/${id}`);
      return res.data;
    },
    enabled: !!id,
  });

  if (isLoading) return <div>Loading...</div>;
  if (isError) return <div>Failed to load post.</div>;

  return (
    <div>
      <h1 className="text-2xl font-semibold">{data?.title}</h1>
      <p className="mt-2 text-gray-700 whitespace-pre-wrap">{data?.prompt_text}</p>
    </div>
  );
}








