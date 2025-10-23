import { useQuery } from '@tanstack/react-query';
import { api } from '../api';

export interface UserProfile {
  username: string;
  display_name?: string;
  is_admin: boolean;
  emails: Array<{
    email: string;
    is_verified: boolean;
  }>;
  date_joined: string;
}

export function useUserProfile() {
  return useQuery<UserProfile>({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const res = await api.get('/user/profile');
      return res.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
  });
}
