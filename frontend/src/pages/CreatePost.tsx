import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useNavigate, Link } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, ArrowLeft, Trash2, Upload, X } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Combobox, type ComboboxOption } from '@/components/ui/combobox';
import Header from '../components/Header';
import { AutoResizeTextarea } from '@/components/ui/auto-resize-textarea';

interface Output {
  type: 'text' | 'image'; // Specify union types
  text_body?: string; // Optional for image type
  model_name: string;
  tokens_used: number;
  cost: number;
  latency_ms: number;
  share_link?: string; // Corresponds to model's share_link
  // For frontend use only, not sent directly as JSON
  image_file?: File | null; 
  image_url?: string;
  previewUrl?: string; // For image preview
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
      tokens_used: 0,
      cost: 0,
      latency_ms: 0,
      share_link: '',
      image_file: null,
      image_url: '',
    },
  ]);
  
  const [domainTags, setDomainTags] = useState<string[]>([]);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [outputsType, setOutputsType] = useState<'text' | 'image'>('text');
  const [aiModels, setAiModels] = useState<ComboboxOption[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);

  const addOutput = () => {
    setOutputs([
      ...outputs,
      {
        type: outputsType,
        text_body: '',
        model_name: '',
        tokens_used: 0,
        cost: 0,
        latency_ms: 0,
        share_link: '',
        image_file: null,
        image_url: '',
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

  // Enforce all outputs share the same type
  const applyOutputsType = (newType: 'text' | 'image') => {
    setOutputsType(newType);
    setOutputs((prev) =>
      prev.map((o) => ({
        ...o,
        type: newType,
        text_body: newType === 'text' ? (o.text_body || '') : '',
        image_file: newType === 'image' ? (o.image_file ?? null) : null,
      }))
    );
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Frontend validation: ensure all required fields are filled
      for (const [index, output] of outputs.entries()) {
        // Validate model_name is not empty
        if (!output.model_name || output.model_name.trim() === '') {
          setError(`Output ${index + 1}: Please select or enter a model name.`);
          setLoading(false);
          return;
        }

        // Validate text outputs have text_body
        if (output.type === 'text' && (!output.text_body || output.text_body.trim() === '')) {
          setError(`Output ${index + 1}: Please enter the output text.`);
          setLoading(false);
          return;
        }
      }

      // Frontend validation: ensure image_url and image_file are mutually exclusive for image outputs
      for (const [index, output] of outputs.entries()) {
        if (output.type === 'image') {
          const hasFile = !!output.image_file;
          const hasUrl = !!output.image_url;
          
          if (hasFile && hasUrl) {
            setError(`Output ${index + 1}: Please provide either an image file or an image URL, but not both.`);
            setLoading(false);
            return; // Stop submission
          }
          if (!hasFile && !hasUrl) {
            setError(`Output ${index + 1}: Please provide either an image file or an image URL.`);
            setLoading(false);
            return; // Stop submission
          }
        }
      }

      // Check if any output has an image file
      const hasImageFiles = outputs.some(output => output.image_file);
      
      if (hasImageFiles) {
        // Use FormData for multipart/form-data upload
        const formData = new FormData();
        
        // Add basic fields
        formData.append('title', title);
        formData.append('prompt_text', prompt);
        
        // Prepare contents without file objects and frontend-only fields
        const contentsForApi = outputs.map((output) => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { image_file, share_link, image_url, text_body, ...rest } = output;
          return {
            ...rest,
            // Map link to share_link if provided
            ...(share_link ? { share_link: share_link } : {}),
            ...(image_url ? { image_url: image_url } : {}),
            ...(text_body ? { text_body: text_body } : {}), // Include text_body only if present
          };
        });
        
        // Add contents as JSON string
        formData.append('contents', JSON.stringify(contentsForApi));
        
        // Add tags as JSON string only if there are tags
        // Backend treats empty tags as optional
        if (domainTags && domainTags.length > 0) {
          formData.append('tags', JSON.stringify(domainTags));
        }
        
        // Add image files with index-based naming: image_0, image_1, etc.
        outputs.forEach((output, index) => {
          if (output.image_file) {
            formData.append(`image_${index}`, output.image_file);
          }
        });
        
        // Send FormData
        await api.post('/post/', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      } else {
        // No files, use regular JSON request
        const payload: {
          title: string;
          prompt_text: string;
          contents: Array<Omit<Output, 'image_file' | 'share_link' | 'image_url' | 'text_body'> & { share_link?: string; image_url?: string; text_body?: string }>;
          tags?: string[];
        } = {
          title,
          prompt_text: prompt,
          contents: outputs.map((output) => {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { image_file, share_link, image_url, text_body, ...rest } = output;
            return {
              ...rest,
              // Map link to share_link if provided
              ...(share_link ? { share_link: share_link } : {}),
              ...(image_url ? { image_url: image_url } : {}),
              ...(text_body ? { text_body: text_body } : {}), // Include text_body only if present
            };
          }),
        };
        
        // Only include tags if there are any
        if (domainTags && domainTags.length > 0) {
          payload.tags = domainTags;
        }
        
        await api.post('/post/', payload);
      }
      
      navigate('/');
    } catch (err) {
      console.error('Post creation error:', err);
      const error = err as { 
        response?: { 
          data?: { 
            error?: string | { message?: string };
            [key: string]: unknown;
          } 
        } 
      };
      
      // Extract error message from various possible response formats
      let errorMessage = 'Failed to create post';
      if (error?.response?.data) {
        const data = error.response.data;
        if (typeof data.error === 'string') {
          errorMessage = data.error;
        } else if (typeof data.error === 'object' && data.error?.message) {
          errorMessage = data.error.message;
        } else if (typeof data === 'string') {
          errorMessage = data;
        } else {
          // Try to extract first error message from validation errors
          const firstError = Object.values(data).find(v => typeof v === 'string' || Array.isArray(v));
          if (Array.isArray(firstError)) {
            errorMessage = firstError[0];
          } else if (typeof firstError === 'string') {
            errorMessage = firstError;
          }
        }
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  // Fetch tags and AI models
  useEffect(() => {
    // Fetch tags
    (async () => {
      try {
        const res = await api.get('/tags/');
        const items = (Array.isArray(res.data) ? res.data : []) as Array<{ name?: string }>;
        const names: string[] = items.map((t) => t.name || '').filter((s): s is string => !!s);
        setAllTags(names);
      } catch {
        // silently ignore
      }
    })();

    // Fetch AI models
    (async () => {
      setModelsLoading(true);
      try {
        const res = await api.get('/ai-models/');
        const items = (Array.isArray(res.data) ? res.data : []) as Array<{ name?: string }>;
        const models: ComboboxOption[] = items
          .filter((m) => m.name)
          .map((m) => ({
            value: m.name!,
            label: m.name!,
          }));
        setAiModels(models);
      } catch (err) {
        console.error('Failed to fetch AI models:', err);
        // Fallback to empty list, user can still type model name
        setAiModels([]);
      } finally {
        setModelsLoading(false);
      }
    })();
  }, []);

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
                          value={outputsType}
                          onValueChange={(value) => applyOutputsType(value as 'text' | 'image')}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">Text</SelectItem>
                            <SelectItem value="image">Image</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-2 text-neutral-950">Model</label>
                        <Combobox
                          options={aiModels}
                          value={output.model_name}
                          onValueChange={(value: string) => updateOutput(index, 'model_name', value)}
                          placeholder={modelsLoading ? "Loading models..." : "Select or search model..."}
                          disabled={modelsLoading}
                        />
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
                      ) : output.type === 'image' ? (
                        <div className="space-y-2">
                          <Input
                            value={output.image_url}
                            onChange={(e) => updateOutput(index, 'image_url', e.target.value)}
                            placeholder="Image URL"
                            className="bg-[#f3f3f5] border-0 h-9 text-sm"
                          />
                          <div className="relative h-5 flex items-center justify-center">
                            <p className="text-sm text-[#717182]">or</p>
                          </div>
                          <div className="relative">
                            <input
                              id={`file-${index}`}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files && e.target.files[0] ? e.target.files[0] : null;
                                if (file) {
                                  const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
                                  if (file.size > MAX_IMAGE_SIZE) {
                                    setError(`Image size exceeds 5MB limit. Please choose a smaller image.`);
                                    e.target.value = ''; 
                                    return;
                                  }
                                  // Create preview URL for the selected file
                                  const previewUrl = URL.createObjectURL(file);
                                  const updated = [...outputs];
                                  updated[index].image_file = file;
                                  updated[index].previewUrl = previewUrl;
                                  updated[index].image_url = '';
                                  setOutputs(updated);
                                } else {
                                  const updated = [...outputs];
                                  updated[index].image_file = null;
                                  updated[index].previewUrl = undefined;
                                  setOutputs(updated);
                                }
                                setError(null);
                              }}
                            />
                            <Button
                              type="button"
                              className="w-full bg-white hover:bg-gray-50 text-neutral-950 h-9 border border-[rgba(0,0,0,0.1)] rounded-lg flex items-center justify-center gap-2"
                              onClick={() => {
                                const el = document.getElementById(`file-${index}`) as HTMLInputElement | null;
                                el?.click();
                              }}
                            >
                              <Upload className="w-4 h-4" />
                              Upload Image (max 5MB)
                            </Button>
                            {output.image_file && (
                              <span className="text-xs text-neutral-700 mt-1 block truncate">{output.image_file.name}</span>
                            )}
                          </div>
                          {(output.previewUrl || output.image_url) && (
                            <div className="flex justify-center mt-4">
                              <img 
                                src={output.previewUrl || output.image_url} 
                                alt="Preview" 
                                className="max-h-32 rounded border border-[rgba(0,0,0,0.1)] object-contain"
                              />
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>

                    {/* Link field - optional for all types */}
                    <div>
                      <label className="block text-sm font-medium mb-2 text-neutral-950">Link (Optional)</label>
                      <Input
                        value={output.share_link || ''}
                        onChange={(e) => updateOutput(index, 'share_link', e.target.value)}
                        placeholder="Link to shared output (ChatGPT share link, etc.)"
                        className="bg-[#f3f3f5] border-0 h-9 text-sm"
                      />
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
              <h3 className="text-base font-normal mb-6 text-neutral-950">Tags (Optional)</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-neutral-950">Domain Tags</label>
                  <Select
                    value=""
                    onValueChange={(value) => {
                      if (value && !domainTags.includes(value)) {
                        setDomainTags([...domainTags, value]);
                      }
                    }}
                  >
                    <SelectTrigger className="h-9 placeholder:text-[#717182]">
                      <SelectValue placeholder="Add domain tag" />
                    </SelectTrigger>
                    <SelectContent>
                      {allTags.map((tag) => (
                        <SelectItem 
                          key={tag} 
                          value={tag}
                          disabled={domainTags.includes(tag)}
                        >
                          {tag}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  {/* Selected Tags as Badges */}
                  {domainTags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {domainTags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="bg-secondary text-neutral-950 border-0 text-sm font-medium rounded-full px-3 py-1 flex items-center gap-1.5"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => setDomainTags(domainTags.filter((t) => t !== tag))}
                            className="ml-1 hover:bg-neutral-950/10 rounded-full p-0.25 "
                          >
                            <X className="w-3 h-3 cursor-pointer" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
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

