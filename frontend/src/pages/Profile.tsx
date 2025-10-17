import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, User, Mail, BadgeCheck } from 'lucide-react';

export default function Profile() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const res = await api.get('/user/profile');
      return res.data;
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
      <header className="border-b border-border">
        <div className="max-w-[1504px] mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold text-neutral-950">
            PromptArchive
          </Link>
          <Button variant="ghost" asChild>
            <Link to="/" className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
          </Button>
        </div>
      </header>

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
                  <h2 className="text-xl font-semibold text-neutral-950">
                    {data?.display_name || data?.username || 'User'}
                  </h2>
                  <p className="text-sm text-muted-foreground">Member</p>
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
                      {data?.emails?.[0]?.is_verified && (
                        <span className="ml-2 text-xs text-green-600">(Verified)</span>
                      )}
                    </div>
                  </div>
                </div>

                {data?.display_name && (
                  <div className="flex items-start gap-3">
                    <BadgeCheck className="w-5 h-5 text-muted-foreground mt-0.5" />
                    <div>
                      <div className="text-sm font-medium text-neutral-950">Display Name</div>
                      <div className="text-sm text-muted-foreground">{data.display_name}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}








