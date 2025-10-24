import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { ArrowLeft, LogOut, Search, Settings, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { clearTokens, getDisplayNameOrUsername } from '../lib/auth'
import { useUserProfile } from '../lib/hooks/useUserProfile'

type HeaderProps = {
  sticky?: boolean
  withSearch?: boolean
  withUserMenu?: boolean
  backTo?: string
  searchQuery?: string
  onSearchChange?: (query: string) => void
}

export default function Header({ 
  sticky = false, 
  withSearch = false, 
  withUserMenu = false, 
  backTo,
  searchQuery = '',
  onSearchChange 
}: HeaderProps) {
  const navigate = useNavigate()
  const { data: userProfile } = useUserProfile()

  const handleLogout = async () => {
    try {
      await api.delete('/auth/session', { withCredentials: true })
    } catch {
      // ignore
    } finally {
      clearTokens()
      navigate('/login')
    }
  }

  

  return (
    <header className={(sticky ? 'sticky top-0 z-50 ' : '') + 'bg-white border-b border-border'}>
      <div className="max-w-[1504px] mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-neutral-950">
          PromptArchive
        </Link>

        {/* Search Bar */}
        {withSearch && (
          <div className="relative w-[672px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search prompts, authors, or models..."
              className="w-full bg-input border-0 rounded-lg h-9 pl-10 pr-3 text-sm placeholder:text-muted-foreground"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
            />
          </div>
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
