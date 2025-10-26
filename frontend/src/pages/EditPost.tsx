import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useNavigate, useParams, Link } from 'react-router-dom';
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
import type { PostDetail, PostContent } from '../lib/types';

interface EditableOutput {
  id?: number;
  type: 'text' | 'image';
  text_body?: string;
  model_name: string;
  tokens_used: number;
  cost: number;
  latency_ms: number;
  share_link?: string;
  image_file?: File | null;
  image_url?: string;
  previewUrl?: string;
  keepOriginal?: boolean;
}

export default function EditPost() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingPost, setLoadingPost] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [outputs, setOutputs] = useState<EditableOutput[]>([]);
  const [domainTags, setDomainTags] = useState<string[]>([]);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [outputsType, setOutputsType] = useState<'text' | 'image'>('text');
  const [aiModels, setAiModels] = useState<ComboboxOption[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  // Snapshot of initial data to compute minimal diffs on submit
  const [initialTitle, setInitialTitle] = useState<string>('');
  const [initialPrompt, setInitialPrompt] = useState<string>('');
  const [initialTags, setInitialTags] = useState<string[]>([]);
  const [initialOutputs, setInitialOutputs] = useState<EditableOutput[]>([]);

  useEffect(() => {
    (async () => {
      if (!id) return;
      setLoadingPost(true);
      try {
        const res = await api.get<PostDetail>(`/post/${id}/`);
        const post = res.data;

        if (!post.can_edit) {
          setError('You do not have permission to edit this post.');
          setTimeout(() => navigate(`/posts/${id}`), 1500);
          return;
        }

        setTitle(post.title || '');
        setPrompt(post.prompt_text || '');
        setDomainTags(post.tags || []);

        const editableOutputs: EditableOutput[] = post.contents.map((c: PostContent) => ({
          id: c.id,
          type: c.type,
          text_body: c.text_body || '',
          model_name: c.model_name,
          tokens_used: c.tokens_used,
          cost: c.cost,
          latency_ms: c.latency_ms,
          share_link: c.share_link || '',
          image_url: c.image_url || '',
          image_file: null,
          keepOriginal: true,
        }));
        setOutputs(editableOutputs);
        // Snapshot initial values for minimal-diff submission
        setInitialTitle(post.title || '');
        setInitialPrompt(post.prompt_text || '');
        setInitialTags(post.tags || []);
        setInitialOutputs(editableOutputs);
        if (editableOutputs.length > 0) setOutputsType(editableOutputs[0].type);
      } catch {
        setError('Failed to load post');
      } finally {
        setLoadingPost(false);
      }
    })();
  }, [id, navigate]);

  useEffect(() => {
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

    (async () => {
      setModelsLoading(true);
      try {
        const res = await api.get('/ai-models/');
        const items = (Array.isArray(res.data) ? res.data : []) as Array<{ name?: string }>;
        const models: ComboboxOption[] = items
          .filter((m) => m.name)
          .map((m) => ({ value: m.name!, label: m.name! }));
        setAiModels(models);
      } catch {
        setAiModels([]);
      } finally {
        setModelsLoading(false);
      }
    })();
  }, []);

  // Cleanup preview URLs only on unmount
  useEffect(() => {
    return () => {
      outputs.forEach(o => {
        if (o.previewUrl && !o.keepOriginal) URL.revokeObjectURL(o.previewUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        keepOriginal: false,
      },
    ]);
  };

  const removeOutput = (index: number) => {
    if (outputs.length > 1) {
      const o = outputs[index];
      if (o.previewUrl && !o.keepOriginal) URL.revokeObjectURL(o.previewUrl);
      setOutputs(outputs.filter((_, i) => i !== index));
    }
  };

  const updateOutput = <K extends keyof EditableOutput>(index: number, field: K, value: EditableOutput[K]) => {
    const updated = [...outputs];
    // Create new object instead of modifying the original object to avoid affecting initialOutputs
    updated[index] = { ...updated[index], [field]: value };
    setOutputs(updated);
  };

  const handleImageChange = (index: number, file: File | null) => {
    const updated = [...outputs];
    if (updated[index].previewUrl && !updated[index].keepOriginal) URL.revokeObjectURL(updated[index].previewUrl!);
    // Create new object instead of modifying the original object to avoid affecting initialOutputs
    if (file) {
      updated[index] = {
        ...updated[index],
        image_file: file,
        previewUrl: URL.createObjectURL(file),
        keepOriginal: false,
        image_url: '',
      };
    } else {
      updated[index] = {
        ...updated[index],
        image_file: null,
      };
    }
    setOutputs(updated);
  };

  const applyOutputsType = (newType: 'text' | 'image') => {
    setOutputsType(newType);
    setOutputs(prev => prev.map(o => ({
      ...o,
      type: newType,
      text_body: newType === 'text' ? (o.text_body || '') : '',
      image_file: newType === 'image' ? (o.image_file ?? null) : null,
      image_url: newType === 'image' ? (o.image_url || '') : '',
    })));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      for (const [idx, o] of outputs.entries()) {
        if (o.type === 'image') {
          const hasFile = !!o.image_file;
          const hasUrl = !!o.image_url;
          const keepOriginal = !!o.keepOriginal;
          if (!hasFile && !hasUrl && !keepOriginal) {
            setError(`Output ${idx + 1}: Please provide an image file or URL.`);
            setLoading(false);
            return;
          }
          if (hasFile && hasUrl) {
            setError(`Output ${idx + 1}: Provide either a file or URL, not both.`);
            setLoading(false);
            return;
          }
        }
      }

      // Detect changes
      const titleChanged = title.trim() !== initialTitle.trim();
      const promptChanged = prompt.trim() !== initialPrompt.trim();
      const tagsChanged = JSON.stringify([...domainTags].sort()) !== JSON.stringify([...initialTags].sort());

      // contents changes: new/removed/any field change/or has new file
      const initialById = new Map<number, EditableOutput>(initialOutputs.filter(o => o.id != null).map(o => [o.id as number, o]));
      const currentIds = new Set<number>(outputs.filter(o => o.id != null).map(o => o.id as number));
      const initialIds = new Set<number>(initialOutputs.filter(o => o.id != null).map(o => o.id as number));
      const addedIds: number[] = outputs.filter(o => o.id == null).map((_, idx) => -1 * (idx + 1)); // marker
      const removed = [...initialIds].some(id => !currentIds.has(id));
      const mutated = outputs.some(o => {
        if (o.id == null) return true; // added
        const init = initialById.get(o.id);
        if (!init) return true;
        return (
          init.type !== o.type ||
          (init.text_body || '') !== (o.text_body || '') ||
          init.model_name !== o.model_name ||
          init.tokens_used !== o.tokens_used ||
          init.cost !== o.cost ||
          init.latency_ms !== o.latency_ms ||
          (init.share_link || '') !== (o.share_link || '') ||
          (init.image_url || '') !== (o.image_url || '') ||
          (!!o.image_file) // new file selected
        );
      });
      const contentsChanged = removed || mutated || addedIds.length > 0;

      const hasNewFiles = outputs.some(o => o.image_file && !o.keepOriginal);
      if (contentsChanged && hasNewFiles) {
        const formData = new FormData();
        formData.append('title', title);
        formData.append('prompt_text', prompt);

        const contentsForApi = outputs.map(o => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { image_file, previewUrl, keepOriginal, share_link, image_url, text_body, ...rest } = o;
          return {
            ...rest,
            ...(share_link ? { share_link } : {}),
            ...(image_url ? { image_url } : {}),
            ...(text_body ? { text_body } : {}),
          };
        });
        formData.append('contents', JSON.stringify(contentsForApi));
        if (tagsChanged) { // Only append tags if they have actually changed
          formData.append('tags', JSON.stringify(domainTags));
        }
        outputs.forEach((o, idx) => {
          if (o.image_file && !o.keepOriginal) formData.append(`image_${idx}`, o.image_file);
        });
        await api.patch(`/post/${id}/`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else if (contentsChanged && !hasNewFiles) {
        const payload: any = {
          contents: outputs.map(o => {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { image_file, previewUrl, keepOriginal, share_link, image_url, text_body, ...rest } = o;
            return {
              ...rest,
              ...(share_link ? { share_link } : {}),
              ...(image_url ? { image_url } : {}),
              ...(text_body ? { text_body } : {}),
            };
          })
        };
        if (titleChanged) payload.title = title;
        if (promptChanged) payload.prompt_text = prompt;
        if (tagsChanged) payload.tags = domainTags;
        await api.patch(`/post/${id}/`, payload);
      } else {
        // Only top-level changes, skip contents entirely
        const payload: any = {};
        if (titleChanged) payload.title = title;
        if (promptChanged) payload.prompt_text = prompt;
        if (tagsChanged) payload.tags = domainTags;
        // If nothing changed, short-circuit
        if (Object.keys(payload).length === 0) {
          navigate(`/posts/${id}`);
          return;
        }
        await api.patch(`/post/${id}/`, payload);
      }

      navigate(`/posts/${id}`);
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.response?.data?.error?.message || 'Failed to update post';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  if (loadingPost) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header withUserMenu />
        <main className="flex-grow px-[336px] py-6">
          <div className="text-center py-12">Loading post...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header withUserMenu />
      <main className="flex-grow px-[336px] py-6">
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <Link to={`/posts/${id}`} className="flex items-center gap-2 text-sm font-medium text-neutral-950 hover:opacity-70">
              <ArrowLeft className="w-4 h-4" />
              Back to Post
            </Link>
            <h1 className="text-2xl font-bold text-neutral-950">Edit Post</h1>
          </div>

          <form onSubmit={onSubmit} className="space-y-6">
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

            <div className="border border-[rgba(0,0,0,0.1)] rounded-[14px] p-6 bg-white">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-base font-normal text-neutral-950">Outputs</h3>
                <Button type="button" onClick={addOutput} className="flex items-center gap-2 bg-white hover:bg-gray-50 text-neutral-950 h-9 border border-[rgba(0,0,0,0.1)] rounded-lg">
                  <Plus className="w-4 h-4" /> Add Output
                </Button>
              </div>

              <div className="space-y-6">
                {outputs.map((o, index) => (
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
                          value={o.model_name}
                          onValueChange={(value: string) => updateOutput(index, 'model_name', value)}
                          placeholder={modelsLoading ? "Loading models..." : "Select or search model..."}
                          disabled={modelsLoading}
                        />
                      </div>

                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-neutral-950">Content</label>
                      {o.type === 'text' ? (
                        <AutoResizeTextarea
                          value={o.text_body}
                          onChange={(e) => updateOutput(index, 'text_body', e.target.value)}
                          className="w-full rounded-lg bg-[#f3f3f5] border-0 px-3 py-2 text-sm placeholder:text-[#717182] focus:outline-none focus:ring-1 focus:ring-neutral-950"
                          placeholder="Paste the generated output here..."
                          rows={3}
                        />
                      ) : (
                        <div className="space-y-2">
                          <Input
                            value={o.image_url || ''}
                            onChange={(e) => {
                              // Update multiple fields at once to avoid state update conflicts
                              const updated = [...outputs];
                              updated[index] = {
                                ...updated[index],
                                image_url: e.target.value,
                                keepOriginal: false,
                              };
                              setOutputs(updated);
                            }}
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
                                const file = e.target.files?.[0] || null;
                                if (file) {
                                  const MAX = 5 * 1024 * 1024;
                                  if (file.size > MAX) {
                                    setError('Image size exceeds 5MB limit. Please choose a smaller image.');
                                    e.target.value = '';
                                    return;
                                  }
                                }
                                setError(null);
                                handleImageChange(index, file);
                              }}
                            />
                            <Button
                              type="button"
                              className="w-full bg-white hover:bg-gray-50 text-neutral-950 h-9 border border-[rgba(0,0,0,0.1)] rounded-lg flex items-center justify-center gap-2"
                              onClick={() => {
                                const input = document.getElementById(`file-${index}`) as HTMLInputElement;
                                input?.click();
                              }}
                            >
                              <Upload className="w-4 h-4" />
                              Upload Image (max 5MB)
                            </Button>
                            {o.image_file && (
                              <span className="text-xs text-neutral-700 mt-1 block truncate">{o.image_file.name}</span>
                            )}
                          </div>
                          {(o.previewUrl || o.image_url) && (
                            <div className="flex justify-center mt-4">
                              <img 
                                src={o.previewUrl || o.image_url} 
                                alt="Preview" 
                                className="max-h-32 rounded border border-[rgba(0,0,0,0.1)] object-contain"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2 text-neutral-950">Link (Optional)</label>
                      <Input value={o.share_link || ''} onChange={(e) => updateOutput(index, 'share_link', e.target.value)} placeholder="Link to shared output (ChatGPT share link, etc.)" className="bg-[#f3f3f5] border-0 h-9 text-sm" />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-neutral-950">Tokens</label>
                        <Input
                          type="number"
                          min={0}
                          value={o.tokens_used === 0 ? '' : o.tokens_used}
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
                          value={o.cost === 0 ? '' : o.cost}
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
                          value={o.latency_ms === 0 ? '' : o.latency_ms / 1000}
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
              <Link to={`/posts/${id}`}>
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
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

