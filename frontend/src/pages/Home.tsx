import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import PostCard from '../components/PostCard';
import type { PostListItem } from '../lib/types';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, ChevronDown, Plus, User, LogOut, ArrowUp } from 'lucide-react';
import { getUsername, clearTokens, getRefreshToken } from '../lib/auth';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useMemo, useState, useEffect } from 'react';

// MOCK DATA
import { mockPosts } from '../lib/mockPost';

export default function Home() {
  const navigate = useNavigate();
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'most_votes' | 'most_downvotes'>('newest');
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [showScrollToTop, setShowScrollToTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 200) { // Show button after scrolling down 200px
        setShowScrollToTop(true);
      } else {
        setShowScrollToTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ['posts', 'list'],
    queryFn: async (): Promise<PostListItem[]> => {
      const res = await api.get('/posts/');
      return res.data?.results ?? res.data ?? [];
    },
  });

  // Handle logout
  const handleLogout = async () => {
    try {
      const refresh = getRefreshToken();
      // Call backend to blacklist tokens (access via Authorization header, refresh in body)
      await api.post('/auth/logout', { refresh });
    } catch (error) {
      // Ignore errors to ensure UX proceeds
      console.error(error);
    } finally {
      clearTokens();
      navigate('/login');
    }
  };

  // Get unique models and domains from posts
  const { models, domains } = useMemo(() => {
    if (!data) return { models: [], domains: [] };
    
    const modelsSet = new Set<string>();
    const domainsSet = new Set<string>();
    
    data.forEach(post => {
      post.models?.forEach(model => modelsSet.add(model));
      post.domains?.forEach(domain => domainsSet.add(domain));
    });
    
    return {
      models: Array.from(modelsSet).sort(),
      domains: Array.from(domainsSet).sort(),
    };
  }, [data]);

  // Filter and sort posts
  const filteredAndSortedPosts = useMemo(() => {
    if (!data) return [];
    
    let filtered = [...data]; // Create a copy of the data
    
    // Filter by model
    if (selectedModel) {
      filtered = filtered.filter(post => 
        post.models?.includes(selectedModel)
      );
    }
    
    // Filter by domain
    if (selectedDomain) {
      filtered = filtered.filter(post => 
        post.domains?.includes(selectedDomain)
      );
    }
    
    // Sort posts
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        case 'oldest':
          return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
        case 'most_votes':
          return (b.score || 0) - (a.score || 0);
        case 'most_downvotes':
          return (a.score || 0) - (b.score || 0);
        default:
          return 0;
      }
    });
    
    return filtered;
  }, [data, sortBy, selectedModel, selectedDomain]);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-border">
        <div className="max-w-[1504px] mx-auto px-6 py-4 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="text-2xl font-bold text-neutral-950">
            PromptArchive
          </Link>

          {/* Search Bar */}
          <div className="relative w-[672px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search prompts, authors, or models..."
              className="w-full bg-input border-0 rounded-lg h-9 pl-10 pr-3 text-sm placeholder:text-muted-foreground"
            />
          </div>

          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-9 px-4 rounded-lg hover:bg-secondary"
              >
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
      <main className="max-w-[1504px] mx-auto px-6 py-6">
        {/* Top Bar with Title and Filters */}
        <div className="flex items-center justify-between mb-6">
          {/* Left: Title and Create Post Button */}
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-normal text-neutral-950">Recent Prompts</h2>
            <Button
              asChild
              className="bg-[#030213] hover:bg-[#1a1a2e] text-white h-9 px-3 rounded-lg"
            >
              <Link to="/create" className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                <span className="text-sm font-medium">Create Post</span>
              </Link>
            </Button>
          </div>

          {/* Right: Filter Buttons */}
          <div className="flex items-center gap-4">
            {/* Sort Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="bg-input border-0 h-9 px-3 rounded-lg hover:bg-secondary text-neutral-950"
                >
                  <span className="text-sm">
                    {sortBy === 'newest' && 'Most Recent'}
                    {sortBy === 'oldest' && 'Oldest'}
                    {sortBy === 'most_votes' && 'Most Votes'}
                    {sortBy === 'most_downvotes' && 'Most Downvotes'}
                  </span>
                  <ChevronDown className="w-4 h-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setSortBy('newest')} className="cursor-pointer">
                  Most Recent
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('oldest')} className="cursor-pointer">
                  Oldest
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('most_votes')} className="cursor-pointer">
                  Most Votes
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('most_downvotes')} className="cursor-pointer">
                  Most Downvotes
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Model Filter Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="bg-input border-0 h-9 px-3 rounded-lg hover:bg-secondary text-neutral-950"
                >
                  <span className="text-sm">
                    {selectedModel || 'All Models'}
                  </span>
                  <ChevronDown className="w-4 h-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-[300px] overflow-y-auto">
                <DropdownMenuItem onClick={() => setSelectedModel(null)} className="cursor-pointer">
                  All Models
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {models.length > 0 ? (
                  models.map(model => (
                    <DropdownMenuItem 
                      key={model} 
                      onClick={() => setSelectedModel(model)}
                      className="cursor-pointer"
                    >
                      {model}
                    </DropdownMenuItem>
                  ))
                ) : (
                  <DropdownMenuItem disabled>
                    No models available
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Domain Filter Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="bg-input border-0 h-9 px-3 rounded-lg hover:bg-secondary text-neutral-950"
                >
                  <span className="text-sm">
                    {selectedDomain || 'All Domains'}
                  </span>
                  <ChevronDown className="w-4 h-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-[300px] overflow-y-auto">
                <DropdownMenuItem onClick={() => setSelectedDomain(null)} className="cursor-pointer">
                  All Domains
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {domains.length > 0 ? (
                  domains.map(domain => (
                    <DropdownMenuItem 
                      key={domain} 
                      onClick={() => setSelectedDomain(domain)}
                      className="cursor-pointer"
                    >
                      {domain}
                    </DropdownMenuItem>
                  ))
                ) : (
                  <DropdownMenuItem disabled>
                    No domains available
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Posts List */}
        <div className="space-y-4">
            {mockPosts.map((postItem) => (
              <PostCard key={postItem.id} post={postItem} />
            ))}
          </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading posts...</div>
        ) : isError ? (
          <div className="text-center py-12 text-destructive">Failed to load posts.</div>
        ) : filteredAndSortedPosts && filteredAndSortedPosts.length > 0 ? (
          <div className="space-y-4">
            {filteredAndSortedPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            {selectedModel || selectedDomain 
              ? 'No posts match your filters.'
              : 'No posts yet.'}
          </div>
        )}
      </main>
      {showScrollToTop && (
        <Button
          variant="default"
          size="icon"
          className="fixed bottom-6 right-6 z-50 rounded-full w-12 h-12 shadow-lg bg-[#030213] hover:bg-[#1a1a2e] text-white"
          onClick={scrollToTop}
          aria-label="Scroll to top"
        >
          <ArrowUp className="w-6 h-6" />
        </Button>
      )}
    </div>
  );
}
