import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getUsername, clearTokens } from '../lib/auth';
import { Button } from '@/components/ui/button';
import { User, LogOut } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function PostView() {
  const { id } = useParams();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['posts', id],
    queryFn: async () => {
      const res = await api.get(`/posts/${id}/`);
      return res.data;
    },
    enabled: !!id,
  });
  console.log("Fetched post data:", data);
  const handleLogout = () => {
    clearTokens();
    window.location.href = '/login';
  };

  if (isLoading) return <div>Loading...</div>;
  if (isError || !data) return <div>Failed to load post.</div>;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-[1504px] mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold text-neutral-950">
            PromptArchive
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 px-4 rounded-lg hover:bg-secondary">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                    <span className="text-sm font-medium text-neutral-950">
                      {getUsername()?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-neutral-950">
                    {getUsername() || 'User'}
                  </span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem asChild>
                <Link to="/profile" className="flex items-center cursor-pointer">
                  <User className="w-4 h-4 mr-2" />
                  <span>Profile</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                <LogOut className="w-4 h-4 mr-2" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-3xl space-y-8">
          <h1 className="text-3xl font-bold text-neutral-950">{data.title}</h1>
          <p className="mt-2 text-gray-700 whitespace-pre-wrap">{data.prompt_text}</p>

          {/* Outputs */}
          <div className="border rounded-2xl shadow-sm p-6 bg-white">
            <h2 className="text-xl font-semibold mb-4">Outputs</h2>
            <div className="space-y-6">
              {data.contents.map((output: any, index: number) => (
                <div key={index} className="p-4 border rounded-xl bg-gray-50 space-y-2">
                  <h3 className="text-sm font-semibold text-gray-700">Output {index + 1}</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs font-medium">Type</p>
                      <p className="text-sm">{output.type}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium">Model Name</p>
                      <p className="text-sm">{output.model_name}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium">Model Version</p>
                      <p className="text-sm">{output.model_version}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium">Tokens Used</p>
                      <p className="text-sm">{output.tokens_used}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium">Cost ($)</p>
                      <p className="text-sm">{output.cost}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium">Latency (ms)</p>
                      <p className="text-sm">{output.latency_ms}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs font-medium">Text Body</p>
                      <p className="text-sm whitespace-pre-wrap">{output.text_body}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center mt-6">
            <Link to="/" className="text-blue-600 hover:underline">
              ← Back to all posts
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}





// import { useParams } from 'react-router-dom';
// import { useQuery } from '@tanstack/react-query';
// import { api } from '../lib/api';

// export default function PostView() {
//   const { id } = useParams();
//   const { data, isLoading, isError } = useQuery({
//     queryKey: ['posts', id],
//     queryFn: async () => {
//       const res = await api.get(`/posts/${id}/`);
//       return res.data;
//     },
//     enabled: !!id,
//   });

//   if (isLoading) return <div>Loading...</div>;
//   if (isError) return <div>Failed to load post.</div>;

//   return (
//     <div>
//       <h1 className="text-2xl font-semibold">{data?.title}</h1>
//       <p className="mt-2 text-gray-700 whitespace-pre-wrap">{data?.prompt_text}</p>
//     </div>
//   );
// }
