import type { FormEvent } from 'react';
import { useState } from 'react';
import { api } from '../lib/api';
import { useNavigate, Link } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { getUsername, clearTokens } from '../lib/auth';
import { User, LogOut, Plus } from 'lucide-react';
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

  const [outputs, setOutputs] = useState([
    {
      type: 'text',
      text_body: '',
      model_name: 'unknown',
      model_version: 'unknown',
      tokens_used: 0,
      cost: 0,
      latency_ms: 0,
    },
  ]);

  const handleLogout = () => {
    clearTokens();
    navigate('/login');
  };

  const addOutput = () => {
    setOutputs([
      ...outputs,
      {
        type: 'text',
        text_body: '',
        model_name: 'unknown',
        model_version: 'unknown',
        tokens_used: 0,
        cost: 0,
        latency_ms: 0,
      },
    ]);
  };

  const updateOutput = (index: number, field: string, value: any) => {
    const updated = [...outputs];
    updated[index][field] = value;
    setOutputs(updated);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.post('/posts/', {
        title,
        prompt_text: prompt,
        contents: outputs,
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

      {/* Main */}
      <main className="flex-grow flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-3xl space-y-8">
          <h2 className="text-2xl font-semibold text-center text-neutral-950">
            Create New Post
          </h2>

          <form onSubmit={onSubmit} className="space-y-8">
            {/* Post Information Box */}
            <div className="border rounded-2xl shadow-sm p-6 bg-white">
              <h3 className="text-lg font-medium mb-4 text-neutral-900">Post Information</h3>

              <div className="space-y-4">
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
              </div>
            </div>

            {/* Outputs Box */}
            <div className="border rounded-2xl shadow-sm p-6 bg-white">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-neutral-900">Outputs</h3>
                <Button
                  type="button"
                  onClick={addOutput}
                  className="flex items-center gap-2 bg-[#030213] hover:bg-[#1a1a2e] text-white h-8"
                >
                  <Plus className="w-4 h-4" /> Add Output
                </Button>
              </div>

              <div className="space-y-6">
                {outputs.map((output, index) => (
                  <div
                    key={index}
                    className="p-4 border rounded-xl bg-gray-50 space-y-3"
                  >
                    <h4 className="text-sm font-semibold text-gray-700">Output {index + 1}</h4>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs mb-1">Type</label>
                        <Input
                          value={output.type}
                          onChange={(e) => updateOutput(index, 'type', e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-xs mb-1">Model Name</label>
                        <Input
                          value={output.model_name}
                          onChange={(e) => updateOutput(index, 'model_name', e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-xs mb-1">Model Version</label>
                        <Input
                          value={output.model_version}
                          onChange={(e) => updateOutput(index, 'model_version', e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-xs mb-1">Tokens Used</label>
                        <Input
                          type="number"
                          value={output.tokens_used}
                          onChange={(e) => updateOutput(index, 'tokens_used', Number(e.target.value))}
                        />
                      </div>

                      <div>
                        <label className="block text-xs mb-1">Cost ($)</label>
                        <Input
                          type="number"
                          step="0.0001"
                          value={output.cost}
                          onChange={(e) => updateOutput(index, 'cost', Number(e.target.value))}
                        />
                      </div>

                      <div>
                        <label className="block text-xs mb-1">Latency (ms)</label>
                        <Input
                          type="number"
                          value={output.latency_ms}
                          onChange={(e) => updateOutput(index, 'latency_ms', Number(e.target.value))}
                        />
                      </div>

                      <div className="col-span-2">
                        <label className="block text-xs mb-1">Text Body</label>
                        <textarea
                          value={output.text_body}
                          onChange={(e) => updateOutput(index, 'text_body', e.target.value)}
                          className="mt-1 w-full rounded border border-input px-3 py-2 text-sm"
                          rows={3}
                          placeholder="Enter output text here..."
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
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
//     <div className="min-h-screen bg-white flex flex-col">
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

//       {/* Main Content - Centered Form */}
//       <main className="flex-grow flex items-center justify-center px-6 py-6">
//         <div className="max-w-xl w-full">
//           <h2 className="text-xl font-normal text-neutral-950 mb-6 text-center">
//             Create New Post
//           </h2>

//           <form onSubmit={onSubmit} className="space-y-4">
//             <div>
//               <label className="block text-sm font-medium mb-1">Title</label>
//               <Input
//                 value={title}
//                 onChange={(e) => setTitle(e.target.value)}
//                 placeholder="Enter post title"
//                 required
//               />
//             </div>

//             <div>
//               <label className="block text-sm font-medium mb-1">Prompt</label>
//               <textarea
//                 value={prompt}
//                 onChange={(e) => setPrompt(e.target.value)}
//                 className="mt-1 w-full rounded border border-input px-3 py-2 text-sm placeholder:text-muted-foreground"
//                 rows={6}
//                 placeholder="Write your prompt here..."
//                 required
//               />
//             </div>

//             {error && <div className="text-sm text-destructive text-center">{error}</div>}

//             <div className="flex justify-center">
//               <Button
//                 type="submit"
//                 disabled={loading}
//                 className="bg-[#030213] hover:bg-[#1a1a2e] text-white h-9 px-6"
//               >
//                 {loading ? 'Creating...' : 'Create Post'}
//               </Button>
//             </div>
//           </form>
//         </div>
//       </main>
//     </div>
//   );
// }






