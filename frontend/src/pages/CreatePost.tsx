import type { FormEvent } from 'react';
import { useState } from 'react';
import { api } from '../lib/api';
import { useNavigate, Link } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft, Trash2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Header from '../components/Header';
import { AutoResizeTextarea } from '@/components/ui/auto-resize-textarea';

interface Output {
  type: string;
  text_body: string;
  model_name: string;
  model_version: string;
  tokens_used: number;
  cost: number;
  latency_ms: number;
  image_file?: File | null;
}

export default function CreatePost() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [outputs, setOutputs] = useState<Output[]>([
    {
      type: 'text',
      text_body: '',
      model_name: '',
      model_version: '',
      tokens_used: 0,
      cost: 0,
      latency_ms: 0,
      image_file: null,
    },
  ]);
  
  const [domainTags, setDomainTags] = useState<string[]>([]);

  const addOutput = () => {
    setOutputs([
      ...outputs,
      {
        type: 'text',
        text_body: '',
        model_name: '',
        model_version: '',
        tokens_used: 0,
        cost: 0,
        latency_ms: 0,
        image_file: null,
      },
    ]);
  };

  const removeOutput = (index: number) => {
    if (outputs.length > 1) {
      setOutputs(outputs.filter((_, i) => i !== index));
    }
  };

  const updateOutput = <K extends keyof Output>(index: number, field: K, value: Output[K]) => {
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
        tags: domainTags, 
      });
      navigate('/');
    } catch (err) {
      const error = err as { response?: { data?: { error?: { message?: string } } } };
      setError(error?.response?.data?.error?.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <Header withUserMenu />

      {/* Main */}
      <main className="flex-grow px-[336px] py-6">
        <div className="space-y-6">
          {/* Back to Forum and Title */}
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="flex items-center gap-2 text-sm font-medium text-neutral-950 hover:opacity-70"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Forum
            </Link>
            <h1 className="text-2xl font-bold text-neutral-950">Create New Post</h1>
          </div>

          <form onSubmit={onSubmit} className="space-y-6">
            {/* Post Information Box */}
            <div className="border border-[rgba(0,0,0,0.1)] rounded-[14px] p-6 bg-white">
              <h3 className="text-base font-normal mb-6 text-neutral-950">Post Information</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-neutral-950">Title</label>
                  <AutoResizeTextarea
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter a descriptive title for your prompt comparison"
                    className="w-full rounded-lg bg-[#f3f3f5] border-0 px-3 py-2 text-sm placeholder:text-[#717182] focus:outline-none focus:ring-1 focus:ring-neutral-950"
                    required
                    rows={1}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-neutral-950">Prompt</label>
                  <AutoResizeTextarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="w-full rounded-lg bg-[#f3f3f5] border-0 px-3 py-2 text-sm placeholder:text-[#717182] focus:outline-none focus:ring-1 focus:ring-neutral-950"
                    placeholder="Enter the prompt you used to generate the outputs..."
                    required
                    rows={3}
                  />
                </div>
              </div>
            </div>

            {/* Outputs Box */}
            <div className="border border-[rgba(0,0,0,0.1)] rounded-[14px] p-6 bg-white">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-base font-normal text-neutral-950">Outputs</h3>
                <Button
                  type="button"
                  onClick={addOutput}
                  className="flex items-center gap-2 bg-white hover:bg-gray-50 text-neutral-950 h-9 border border-[rgba(0,0,0,0.1)] rounded-lg"
                >
                  <Plus className="w-4 h-4" /> Add Output
                </Button>
              </div>

              <div className="space-y-6">
                {outputs.map((output, index) => (
                  <div
                    key={index}
                    className="p-4 border border-[rgba(0,0,0,0.1)] rounded-[10px] bg-white space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-base font-medium text-neutral-950">Output {index + 1}</h4>
                      {outputs.length > 1 && (
                        <Button
                          type="button"
                          onClick={() => removeOutput(index)}
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4"> 
                      <div>
                        <label className="block text-sm font-medium mb-2 text-neutral-950">Type</label>
                        <Select
                          value={output.type}
                          onValueChange={(value) => updateOutput(index, 'type', value)}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">Text</SelectItem>
                            <SelectItem value="image">Image</SelectItem>
                            <SelectItem value="link">Link</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-2 text-neutral-950">Model</label>
                        <Select
                          value={output.model_name}
                          onValueChange={(value) => updateOutput(index, 'model_name', value)}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select model" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="gpt-4">GPT-4</SelectItem>
                            <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
                            <SelectItem value="claude-3-opus">Claude 3 Opus</SelectItem>
                            <SelectItem value="claude-3-sonnet">Claude 3 Sonnet</SelectItem>
                            <SelectItem value="gemini-pro">Gemini Pro</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-neutral-950">Content</label>
                      {output.type === 'text' ? (
                        <AutoResizeTextarea
                          value={output.text_body}
                          onChange={(e) => updateOutput(index, 'text_body', e.target.value)}
                          className="w-full rounded-lg bg-[#f3f3f5] border-0 px-3 py-2 text-sm placeholder:text-[#717182] focus:outline-none focus:ring-1 focus:ring-neutral-950"
                          placeholder="Paste the generated output here..."
                          rows={3}
                        />
                      ) : output.type === 'link' ? (
                        <Input
                          value={output.text_body}
                          onChange={(e) => updateOutput(index, 'text_body', e.target.value)}
                          placeholder="Link to shared output (ChatGPT share link, etc.)"
                          className="bg-[#f3f3f5] border-0 h-9 text-sm"
                        />
                      ) : output.type === 'image' ? (
                        <div className="space-y-2">
                          <Input
                            value={output.text_body}
                            onChange={(e) => updateOutput(index, 'text_body', e.target.value)}
                            placeholder="URL to image"
                            className="bg-[#f3f3f5] border-0 h-9 text-sm"
                          />
                          <div className="flex items-center gap-3">
                            <input
                              id={`file-${index}`}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files && e.target.files[0] ? e.target.files[0] : null;
                                const updated = [...outputs];
                                updated[index].image_file = file;
                                setOutputs(updated);
                              }}
                            />
                            <Button
                              type="button"
                              className="bg-white hover:bg-gray-50 text-neutral-950 h-9 border border-[rgba(0,0,0,0.1)] rounded-lg"
                              onClick={() => {
                                const el = document.getElementById(`file-${index}`) as HTMLInputElement | null;
                                el?.click();
                              }}
                            >
                              Upload Image (max 5MB)
                            </Button>
                            {output.image_file ? (
                              <span className="text-sm text-neutral-700 truncate">{output.image_file.name}</span>
                            ) : null}
                          </div>
                        </div>
                      ) : (
                        <Input
                          value={output.text_body}
                          onChange={(e) => updateOutput(index, 'text_body', e.target.value)}
                          placeholder="URL to image"
                          className="bg-[#f3f3f5] border-0 h-9 text-sm"
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-neutral-950">Tokens</label>
                        <Input
                          type="number"
                          min={0}
                          value={output.tokens_used === 0 ? '' : output.tokens_used}
                          onChange={(e) => {
                            const v = Math.max(0, Number(e.target.value));
                            updateOutput(index, 'tokens_used', v);
                          }}
                          placeholder="0"
                          className="bg-[#f3f3f5] border-0 h-9 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-2 text-neutral-950">Cost ($)</label>
                        <Input
                          type="number"
                          step="0.001"
                          min={0}
                          value={output.cost === 0 ? '' : output.cost}
                          onChange={(e) => {
                            const v = Math.max(0, Number(e.target.value));
                            updateOutput(index, 'cost', v);
                          }}
                          placeholder="0.000"
                          className="bg-[#f3f3f5] border-0 h-9 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-2 text-neutral-950">Latency (s)</label>
                        <Input
                          type="number"
                          step="0.1"
                          min={0}
                          value={output.latency_ms === 0 ? '' : output.latency_ms / 1000}
                          onChange={(e) => {
                            const seconds = Math.max(0, Number(e.target.value));
                            updateOutput(index, 'latency_ms', seconds * 1000);
                          }}
                          placeholder="0.0"
                          className="bg-[#f3f3f5] border-0 h-9 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tags Box */}
            <div className="border border-[rgba(0,0,0,0.1)] rounded-[14px] p-6 bg-white">
              <h3 className="text-base font-normal mb-6 text-neutral-950">Tags</h3>

              <div className="space-y-4">
                {/* Removed Model Tags Select */}

                <div>
                  <label className="sr-only">Domain Tags</label> {/* Visually hidden label */}
                  <Select
                    value={domainTags[0] || ''}
                    onValueChange={(value) => setDomainTags([value])}
                  >
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Add tag" /> {/* Changed placeholder */}
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="coding">Coding</SelectItem>
                      <SelectItem value="writing">Writing</SelectItem>
                      <SelectItem value="analysis">Analysis</SelectItem>
                      <SelectItem value="creative">Creative</SelectItem>
                      <SelectItem value="research">Research</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {error && <div className="text-sm text-red-600 text-center">{error}</div>}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-4">
              <Link to="/">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-9 px-4 border border-[rgba(0,0,0,0.1)] rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </Button>
              </Link>
              <Button
                type="submit"
                disabled={loading}
                className="bg-[#030213] hover:bg-[#1a1a2e] text-white h-9 px-6 rounded-lg"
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

