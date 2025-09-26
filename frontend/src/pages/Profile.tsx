import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function Profile() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await api.get('/me');
      return res.data;
    },
  });

  if (isLoading) return <div>Loading...</div>;
  if (isError) return <div>Failed to load profile</div>;

  return (
    <div className="space-y-2">
      <div className="text-xl font-semibold">Profile</div>
      <div className="text-sm text-gray-700">Username: {data?.username}</div>
      <div className="text-sm text-gray-700">Email: {data?.email}</div>
      <div className="text-sm text-gray-700">Display Name: {data?.display_name}</div>
    </div>
  );
}


