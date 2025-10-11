import type { FormEvent } from 'react';
import { useState } from 'react';
import { api } from '../lib/api';
import { useNavigate, Link } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { getUsername, clearTokens } from '../lib/auth';
import { User, LogOut } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function CreatePost() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogout = () => {
    clearTokens();
    navigate('/login');
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post('/posts/', {
        title,
        prompt_text: prompt,
        contents: [
          { type: 'text', text_body: '', model_name: 'unknown', model_version: 'unknown', tokens_used: 0, cost: 0, latency_ms: 0 },
        ],
      });

      navigate('/');
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-[1504px] mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold text-neutral-950">
            PromptArchive
          </Link>

          {/* User Profile Dropdown */}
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

      {/* Main Content - Centered Form */}
      <main className="flex-grow flex items-center justify-center px-6 py-6">
        <div className="max-w-xl w-full">
          <h2 className="text-xl font-normal text-neutral-950 mb-6 text-center">
            Create New Post
          </h2>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter post title"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Prompt</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="mt-1 w-full rounded border border-input px-3 py-2 text-sm placeholder:text-muted-foreground"
                rows={6}
                placeholder="Write your prompt here..."
                required
              />
            </div>

            {error && <div className="text-sm text-destructive text-center">{error}</div>}

            <div className="flex justify-center">
              <Button
                type="submit"
                disabled={loading}
                className="bg-[#030213] hover:bg-[#1a1a2e] text-white h-9 px-6"
              >
                {loading ? 'Creating...' : 'Create Post'}
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}






// import type { FormEvent } from 'react';
// import { useState } from 'react';
// import { api } from '../lib/api';
// import { useNavigate, Link } from 'react-router-dom';
// import { Input } from '@/components/ui/input';
// import { Button } from '@/components/ui/button';
// import { getUsername, clearTokens } from '../lib/auth';
// import { User, LogOut } from 'lucide-react';
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuSeparator,
//   DropdownMenuTrigger,
// } from '@/components/ui/dropdown-menu';

// export default function CreatePost() {
//   const navigate = useNavigate();
//   const [title, setTitle] = useState('');
//   const [prompt, setPrompt] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const handleLogout = () => {
//     clearTokens();
//     navigate('/login');
//   };

//   async function onSubmit(e: FormEvent) {
//     e.preventDefault();
//     setLoading(true);
//     setError(null);
//     try {
//       await api.post('/posts/', {
//         title,
//         prompt_text: prompt,
//         contents: [
//           { type: 'text', text_body: '', model_name: 'unknown', model_version: 'unknown', tokens_used: 0, cost: 0, latency_ms: 0 },
//         ],
//       });

//       navigate('/');
//     } catch (err: any) {
//       setError(err?.response?.data?.error?.message || 'Failed to create post');
//     } finally {
//       setLoading(false);
//     }
//   }

//   return (
//     <div className="min-h-screen bg-white">
//       {/* Header */}
//       <header className="border-b border-border">
//         <div className="max-w-[1504px] mx-auto px-6 py-4 flex items-center justify-between">
//           <Link to="/" className="text-2xl font-bold text-neutral-950">
//             PromptArchive
//           </Link>

//           {/* User Profile Dropdown */}
//           <DropdownMenu>
//             <DropdownMenuTrigger asChild>
//               <Button variant="ghost" className="h-9 px-4 rounded-lg hover:bg-secondary">
//                 <div className="flex items-center gap-3">
//                   <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
//                     <span className="text-sm font-medium text-neutral-950">
//                       {getUsername()?.charAt(0).toUpperCase() || 'U'}
//                     </span>
//                   </div>
//                   <span className="text-sm font-medium text-neutral-950">
//                     {getUsername() || 'User'}
//                   </span>
//                 </div>
//               </Button>
//             </DropdownMenuTrigger>
//             <DropdownMenuContent align="end" className="w-48">
//               <DropdownMenuItem asChild>
//                 <Link to="/profile" className="flex items-center cursor-pointer">
//                   <User className="w-4 h-4 mr-2" />
//                   <span>Profile</span>
//                 </Link>
//               </DropdownMenuItem>
//               <DropdownMenuSeparator />
//               <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
//                 <LogOut className="w-4 h-4 mr-2" />
//                 <span>Logout</span>
//               </DropdownMenuItem>
//             </DropdownMenuContent>
//           </DropdownMenu>
//         </div>
//       </header>

//       {/* Main Content */}
//       <main className="max-w-[1504px] mx-auto px-6 py-6">
//         <h2 className="text-xl font-normal text-neutral-950 mb-6">Create New Post</h2>

//         <form onSubmit={onSubmit} className="space-y-4 max-w-xl">
//           <div>
//             <label className="block text-sm font-medium mb-1">Title</label>
//             <Input
//               value={title}
//               onChange={(e) => setTitle(e.target.value)}
//               placeholder="Enter post title"
//               required
//             />
//           </div>

//           <div>
//             <label className="block text-sm font-medium mb-1">Prompt</label>
//             <textarea
//               value={prompt}
//               onChange={(e) => setPrompt(e.target.value)}
//               className="mt-1 w-full rounded border border-input px-3 py-2 text-sm placeholder:text-muted-foreground"
//               rows={6}
//               placeholder="Write your prompt here..."
//               required
//             />
//           </div>

//           {error && <div className="text-sm text-destructive">{error}</div>}

//           <Button type="submit" disabled={loading} className="bg-[#030213] hover:bg-[#1a1a2e] text-white h-9 px-4">
//             {loading ? 'Creating...' : 'Create Post'}
//           </Button>
//         </form>
//       </main>
//     </div>
//   );
// }




// import type { FormEvent } from 'react';
// import { useState } from 'react';
// import { api } from '../lib/api';
// import { useNavigate } from 'react-router-dom';

// export default function CreatePost() {
//   const navigate = useNavigate();
//   const [title, setTitle] = useState('');
//   const [prompt, setPrompt] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   async function onSubmit(e: FormEvent) {
//     e.preventDefault();
//     setLoading(true);
//     setError(null);
//     try {
//       const res = await api.post('/posts/', {
//         title,
//         prompt_text: prompt,
//         contents: [
//           { type: 'text', text_body: '', model_name: 'unknown', model_version: 'unknown', tokens_used: 0, cost: 0, latency_ms: 0 },
//         ],
//       });

//       // const res = await api.post('/posts/', {
//       //     title,
//       //     body: prompt,  // matches Post model
//       // });

//       // navigate(`/posts/${res.data?.id ?? ''}`);
//       // Instead of navigating to /posts/:id, just go back to home
//       navigate("/");


//     } catch (err: any) {
//       setError(err?.response?.data?.error?.message || 'Failed to create post');
//     } finally {
//       setLoading(false);
//     }
//   }

//   return (
//     <form onSubmit={onSubmit} className="max-w-xl space-y-4">
//       <div>
//         <label className="block text-sm font-medium">Title</label>
//         <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded border px-3 py-2" required />
//       </div>
//       <div>
//         <label className="block text-sm font-medium">Prompt</label>
//         <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} className="mt-1 w-full rounded border px-3 py-2" rows={6} required />
//       </div>
//       {error && <div className="text-sm text-red-600">{error}</div>}
//       <button disabled={loading} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60">{loading ? 'Creating...' : 'Create'}</button>
//     </form>
//   );
// }


