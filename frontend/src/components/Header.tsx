import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Loader2, LogOut, Search, Settings, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { clearTokens, getDisplayNameOrUsername } from '../lib/auth'
import { useUserProfile } from '../lib/hooks/useUserProfile'
import type { PostListItem } from '../lib/types'

type HeaderProps = {
  sticky?: boolean
  withSearch?: boolean
  withUserMenu?: boolean
  backTo?: string
}

export default function Header({ 
  sticky = false, 
  withSearch = false, 
  withUserMenu = false, 
  backTo,
}: HeaderProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: userProfile } = useUserProfile()
  const [inputValue, setInputValue] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  
  // Only fetch search results when searchQuery is set (after Enter press)
  const shouldSearch = searchQuery.trim().length >= 2
  
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['search', searchQuery],
    queryFn: async (): Promise<PostListItem[]> => {
      if (!shouldSearch) return []
      
      const res = await api.get('/posts/', {
        params: { search: searchQuery.trim() }
      })
      return res.data?.results ?? res.data ?? []
    },
    enabled: shouldSearch,
    staleTime: 30000, // Cache results for 30 seconds
  })

  const handleLogout = async () => {
    try {
      await api.delete('/auth/session', { withCredentials: true })
    } catch {
      // ignore
    } finally {
      clearTokens()
      // Clear all React Query cache to prevent stale user data
      queryClient.clear()
      navigate('/login')
    }
  }

  // Handle Enter key press to trigger search
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue.trim().length >= 2) {
      setSearchQuery(inputValue)
      setIsSearchOpen(true)
    }
  }

  // Close popover when clicking on a result
  const handleResultClick = () => {
    setIsSearchOpen(false)
    setInputValue('')
    setSearchQuery('')
  }

  // Show/hide popover based on search results
  useEffect(() => {
    if (searchQuery.trim().length >= 2 && shouldSearch) {
      setIsSearchOpen(true)
    } else if (searchQuery.trim().length === 0) {
      setIsSearchOpen(false)
    }
  }, [searchQuery, shouldSearch])

  return (
    <header className={(sticky ? 'sticky top-0 z-50 ' : '') + 'bg-white border-b border-border'}>
      <div className="max-w-[1504px] mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-neutral-950">
          PromptArchive
        </Link>

        {/* Search Bar with Popover */}
        {withSearch && (
          <Popover open={isSearchOpen} onOpenChange={setIsSearchOpen}>
            <PopoverTrigger asChild>
              <div className="relative w-[672px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="Search by title, prompt, or author... (Press Enter)"
                  className="w-full bg-input border-0 rounded-lg h-9 pl-10 pr-3 text-sm placeholder:text-muted-foreground"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
              </div>
            </PopoverTrigger>
            <PopoverContent 
              className="w-[672px] p-0 max-h-[400px] overflow-y-auto"
              align="start"
              sideOffset={8}
            >
              {isSearching ? (
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  <span>Searching...</span>
                </div>
              ) : searchResults && searchResults.length > 0 ? (
                <div className="py-2">
                  {searchResults.map((post) => (
                    <Link
                      key={post.id}
                      to={`/posts/${post.id}`}
                      onClick={handleResultClick}
                      className="block px-4 py-3 hover:bg-secondary transition-colors"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="font-medium text-sm text-neutral-950">
                          {post.title}
                        </div>
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {post.prompt_text}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                          <span>By: {post.author?.username}</span>
                          {post.score !== undefined && (
                            <span>• Score: {post.score}</span>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : shouldSearch ? (
                <div className="py-8 text-center text-muted-foreground text-sm">
                  No results found
                </div>
              ) : (
                <div className="py-8 text-center text-muted-foreground text-sm">
                  Press Enter to search (minimum 2 characters)
                </div>
              )}
            </PopoverContent>
          </Popover>
        )}

        {/* Right side */}
        <div className="flex items-center gap-2">
          {backTo && (
            <Button variant="ghost" asChild>
              <Link to={backTo} className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Home</span>
              </Link>
            </Button>
          )}

          {withUserMenu && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-9 px-4 rounded-lg hover:bg-secondary"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                      <span className="text-sm font-medium text-neutral-950">
                        {getDisplayNameOrUsername()?.charAt(0).toUpperCase() || 'U'}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-neutral-950">
                      {getDisplayNameOrUsername() || 'User'}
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
                {userProfile?.is_admin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin" className="flex items-center cursor-pointer">
                      <Settings className="w-4 h-4 mr-2" />
                      <span>Admin Panel</span>
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                  <LogOut className="w-4 h-4 mr-2" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  )
}
