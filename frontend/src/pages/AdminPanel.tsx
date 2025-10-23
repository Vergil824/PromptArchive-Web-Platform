import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CalendarDays, Mail, Shield, Trash2, Users, UserX } from 'lucide-react';
import { useState } from 'react';
import Header from '../components/Header';
import { api } from '../lib/api';

interface AdminUser {
  id: number;
  username: string;
  display_name?: string;
  is_admin: boolean;
  emails: Array<{
    email: string;
    is_verified: boolean;
  }>;
  date_joined: string;
}

interface AdminUsersResponse {
  users: AdminUser[];
  count: number;
}

export default function AdminPanel() {
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error } = useQuery<AdminUsersResponse>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const res = await api.get('/admin/users/');
      return res.data;
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      const res = await api.delete(`/admin/users/${userId}/delete/`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setUserToDelete(null);
    },
  });

  const handleDeleteUser = (user: AdminUser) => {
    setUserToDelete(user);
  };

  const confirmDeleteUser = () => {
    if (userToDelete) {
      deleteUserMutation.mutate(userToDelete.id);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Header backTo="/" />
        <main className="max-w-[1200px] mx-auto px-6 py-12">
          <div className="flex items-center justify-center">
            <div className="text-muted-foreground">Loading users...</div>
          </div>
        </main>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-white">
        <Header backTo="/" />
        <main className="max-w-[1200px] mx-auto px-6 py-12">
          <div className="flex items-center justify-center">
            <div className="text-destructive">
              {(error as any)?.response?.status === 403 
                ? "You don't have permission to access the admin panel" 
                : "Failed to load users"}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Header backTo="/" />

      <main className="max-w-[1200px] mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-neutral-950 flex items-center gap-3">
            <Users className="w-8 h-8" />
            Admin Panel
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage users and their accounts. Total users: {data?.count || 0}
          </p>
        </div>

        <Card className="bg-white border border-border rounded-[14px] shadow-sm">
          <CardHeader className="px-6 pt-6 pb-4">
            <CardTitle className="text-xl font-bold text-neutral-950">
              All Users
            </CardTitle>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <div className="space-y-4">
              {data?.users && data.users.length > 0 ? (
                data.users.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-secondary/50 transition-colors"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                        <span className="text-lg font-medium text-neutral-950">
                          {user.username.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-neutral-950">{user.username}</h3>
                          {user.is_admin && (
                            <Badge variant="secondary" className="text-xs">
                              <Shield className="w-3 h-3 mr-1" />
                              Admin
                            </Badge>
                          )}
                        </div>
                        {user.display_name && (
                          <p className="text-sm text-muted-foreground">
                            Display: {user.display_name}
                          </p>
                        )}
                        <div className="flex items-center gap-4 mt-1">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Mail className="w-3 h-3" />
                            {user.emails[0]?.email || 'No email'}
                            {user.emails[0]?.is_verified && (
                              <span className="text-green-600">✓</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <CalendarDays className="w-3 h-3" />
                            {new Date(user.date_joined).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteUser(user)}
                      disabled={deleteUserMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete User
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <UserX className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  No users found
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/50" onClick={() => setUserToDelete(null)} />
          <div className="relative bg-white border border-border rounded-[14px] shadow-lg w-[560px] max-w-[90%] p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-neutral-950">Delete User Account</h2>
            </div>
            
            <p className="text-sm text-muted-foreground mb-4">
              Are you absolutely sure you want to delete <strong>{userToDelete.username}</strong>? 
              This action cannot be undone and will permanently remove:
            </p>
            
            <ul className="space-y-2 list-disc pl-5 text-sm text-neutral-700 mb-6">
              <li>The user account and all profile information</li>
              <li>All posts created by this user</li>
              <li>All comments made by this user</li>
              <li>All votes/likes given by this user</li>
              <li>All email addresses associated with this account</li>
            </ul>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-red-800 font-medium">
                This will permanently remove all traces of this user from the system.
              </p>
            </div>
            
            <div className="flex justify-end gap-3">
              <Button 
                variant="outline" 
                onClick={() => setUserToDelete(null)}
                disabled={deleteUserMutation.isPending}
              >
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={confirmDeleteUser}
                disabled={deleteUserMutation.isPending}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {deleteUserMutation.isPending ? 'Deleting...' : 'Yes, Delete User'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}








