import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Mail, BadgeCheck, Pencil, CalendarDays, Trash2, ShieldX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { clearTokens } from '../lib/auth';
import Header from '../components/Header';
import { setDisplayName as setLocalDisplayName } from '../lib/auth';

export default function Profile() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const res = await api.get('/user/profile');
      return res.data;
    },
  });

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState<string>('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    setDisplayName(data?.display_name ?? '');
  }, [data?.display_name]);

  const updateProfile = useMutation({
    mutationFn: async (payload: { display_name: string }) => {
      const res = await api.patch('/user/profile', payload);
      return res.data as unknown;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      setEditing(false);
      setLocalDisplayName(displayName); // Update local storage
    },
  });

  const deleteAccount = useMutation({
    mutationFn: async () => {
      const res = await api.delete('/user/profile');
      return res.data as unknown;
    },
    onSuccess: () => {
      // Clear all authentication data
      clearTokens();
      // Clear all cached queries to remove user data from memory
      queryClient.clear();
      // Redirect to login page instead of protected home route
      navigate('/login');
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-muted-foreground">Loading profile...</div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-destructive">Failed to load profile</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <Header backTo="/" />

      {/* Main Content */}
      <main className="max-w-[800px] mx-auto px-6 py-12">
        <Card className="bg-white border border-border rounded-[14px] shadow-sm">
          <CardHeader className="px-6 pt-6 pb-4">
            <CardTitle className="text-2xl font-bold text-neutral-950">
              Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <div className="space-y-6">
              {/* Profile Avatar */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center">
                  <span className="text-3xl font-medium text-neutral-950">
                    {data?.username?.charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-semibold text-neutral-950">
                      {data?.display_name || data?.username || 'User'}
                    </h2>
                    <button
                      className="text-muted-foreground hover:text-neutral-950 cursor-pointer"
                      aria-label="Edit display name"
                      onClick={() => setEditing((v) => !v)}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-muted-foreground">{data?.is_admin ? 'Admin' : 'User'}</p>
                </div>
              </div>

              {/* Profile Information */}
              <div className="space-y-4 pt-4 border-t border-border">
                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-muted-foreground mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-neutral-950">Username</div>
                    <div className="text-sm text-muted-foreground">{data?.username}</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-muted-foreground mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-neutral-950">Email</div>
                    <div className="text-sm text-muted-foreground">
                      {data?.emails?.[0]?.email || 'Not provided'}
                      {data?.emails?.[0]?.is_verified ? (
                        <BadgeCheck className="inline ml-2 w-4 h-4 text-green-600" aria-label="Verified" />
                      ) : (
                        <ShieldX className="inline ml-2 w-4 h-4 text-red-600" aria-label="Unverified" />
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <BadgeCheck className="w-5 h-5 text-muted-foreground mt-0.5" />
                  <div className="w-full">
                    <div className="text-sm font-medium text-neutral-950 flex items-center justify-between">
                      <span>Display Name</span>
                    </div>
                    {!editing ? (
                      <div className="text-sm text-muted-foreground">{data?.display_name || 'Not set'}</div>
                    ) : (
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          className="flex-1 border border-border rounded px-2 py-1 text-sm"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Enter display name"
                        />
                        <Button
                          className="bg-black text-white hover:bg-accent hover:text-black cursor-pointer"
                          size="sm"
                          onClick={() => updateProfile.mutate({ display_name: displayName })}
                          disabled={updateProfile.isPending}
                        >
                          Save
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setDisplayName(data?.display_name ?? '');
                            setEditing(false);
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CalendarDays className="w-5 h-5 text-muted-foreground mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-neutral-950">Member Since</div>
                    <div className="text-sm text-muted-foreground">{data?.date_joined ? new Date(data.date_joined).toLocaleString() : 'Unknown'}</div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="bg-white border border-red-600 rounded-[14px] shadow-sm mt-6">
          <CardHeader className="px-6 pt-6 pb-4">
            <CardTitle className="text-xl font-semibold text-red-600 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-600" /> Danger Zone
            </CardTitle>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-neutral-950">Delete Account</div>
                <div className="text-sm text-muted-foreground">Permanently remove your account and all associated data.</div>
              </div>
              <Button
                variant="destructive"
                onClick={() => setShowDeleteModal(true)}
              >
                <Trash2 className="w-4 h-4 mr-2" /> Delete Account
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>

      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/50" onClick={() => setShowDeleteModal(false)} />
          <div className="relative bg-white border border-border rounded-[14px] shadow-lg w-[560px] max-w-[90%] p-6">
            <h2 className="text-2xl font-bold text-neutral-950">Are you absolutely sure?</h2>
            <p className="text-sm text-muted-foreground mt-3">
              This action cannot be undone. This will permanently delete your account and remove all your data from our servers, including:
            </p>
            <ul className="mt-4 space-y-2 list-disc pl-5 text-sm text-neutral-700">
              <li>All posts you've created</li>
              <li>All comments you've made</li>
              <li>Your profile information</li>
            </ul>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowDeleteModal(false)} className="cursor-pointer">Cancel</Button>
              <Button variant="destructive" onClick={() => { setShowDeleteModal(false); deleteAccount.mutate(); }} className="cursor-pointer">Yes, delete my account</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}








