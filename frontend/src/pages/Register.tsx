import type { FormEvent } from 'react';
import { useState } from 'react';
import { api } from '../lib/api'; // API client for interacting with the backend
import { setTokens } from '../lib/auth'; // Auth utility functions for storing JWT tokens
import { useNavigate } from 'react-router-dom'; // React Router's navigation hook
import { Button } from '@/components/ui/button'; // shadcn/ui Button component
import { Input } from '@/components/ui/input';   // shadcn/ui Input component
import { Label } from '@/components/ui/label';   // shadcn/ui Label component
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'; // shadcn/ui Card components
import { AxiosError } from 'axios'; // Axios error type for error handling
import { Loader2 } from 'lucide-react'; // Lucide React icon for loading animation

export default function Register() {
  // State management
  const [username, setUsername] = useState(''); // State for username input
  const [email, setEmail] = useState('');       // State for email input
  const [password, setPassword] = useState(''); // State for password input
  const [loading, setLoading] = useState(false); // Loading state, controls button disable and loading animation
  const [error, setError] = useState<string | null>(null); // Error message to display to the user
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signup'); // Current active tab (Sign In or Sign Up)
  const navigate = useNavigate(); // Hook for programmatic navigation

  // Form submission handler
  async function onSubmit(e: FormEvent) {
    e.preventDefault(); // Prevents the default form submission behavior (page reload)
    setLoading(true);   // Set loading to true, disable button, show loading indicator
    setError(null);     // Clear any previous error messages

    try {
      // Send POST request to the backend registration API
      const res = await api.post('/profile/create', { username, password, email });
      // If registration is successful, store JWT tokens and username if available
      if (res.data?.access) setTokens({ access: res.data.access, refresh: res.data.refresh, username: res.data?.username });
      navigate('/'); // Navigate to the home page
    } catch (err: unknown) {
      // Error handling
      if (err instanceof AxiosError) {
        // If it's an Axios error, try to get the error message from the backend response
        setError(err.response?.data?.error?.message || 'Registration failed');
      } else {
        // Handle other unexpected errors
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false); // Always set loading to false after the request completes (success or failure)
    }
  }

  return (
    // Main container for the entire page, centers content horizontally and vertically
    <div className="bg-white flex items-center justify-center min-h-screen px-4">
      {/* Max width container for the centered content */}
      <div className="w-full max-w-[448px]">
        {/* Header section: Application title and description */}
        <div className="flex flex-col gap-2 mb-8">
          <h1 className="text-[30px] font-bold text-center text-neutral-950 leading-9 tracking-tight">
            PromptArchive
          </h1>
          <p className="text-base text-center text-muted-foreground">
            Community LLM prompt comparison forum
          </p>
        </div>

        {/* Tab Switcher component */}
        <div className="bg-secondary rounded-[14px] h-9 p-[3px] mb-2 animate-in fade-in duration-300 relative">
          <div className="grid grid-cols-2 h-full gap-0 relative">
            {/* Sliding background indicator: changes position based on activeTab state */}
            <div
              className={`absolute top-0 bottom-0 w-1/2 bg-white rounded-[14px] shadow-sm transition-transform duration-300 ease-out ${
                activeTab === 'signin' ? 'translate-x-0' : 'translate-x-full'
              }`}
            />
            
            {/* Sign In button: navigates to the login page on click */}
            <button
              onClick={() => {
                setActiveTab('signin'); // Set active tab to Sign In
                navigate('/login'); // Navigate to the login page
              }}
              className={`relative z-10 rounded-[14px] text-sm font-medium transition-all duration-200 ease-in-out ${
                activeTab === 'signin'
                  ? 'text-neutral-950'
                  : 'text-neutral-950 hover:text-neutral-700'
              }`}
            >
              Sign In
            </button>
            {/* Sign Up button */}
            <button
              onClick={() => {
                setActiveTab('signup'); // Set active tab to Sign Up
              }}
              className={`relative z-10 rounded-[14px] text-sm font-medium transition-all duration-200 ease-in-out ${
                activeTab === 'signup'
                  ? 'text-neutral-950'
                  : 'text-neutral-950 hover:text-neutral-700'
              }`}
            >
              Sign Up
            </button>
          </div>
        </div>

        {/* Main Card area, containing the registration form */}
        <Card className="bg-white border border-border rounded-[14px] shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Card Header: Title and description */}
          <CardHeader className="px-6 pt-6 pb-0">
            <CardTitle className="text-base font-medium text-neutral-950">
              Create Account
            </CardTitle>
            <CardDescription className="text-base text-muted-foreground mt-1">
              Join the community to share and compare LLM prompts
            </CardDescription>
          </CardHeader>
          {/* Card Content: Registration form */}
          <CardContent className="px-6 pb-6 pt-4">
            <form onSubmit={onSubmit} className="space-y-4">
              {/* Username input field */}
              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm font-medium text-neutral-950">
                  Username
                </Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="Choose a username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-input border-0 h-9 rounded-lg px-3 text-sm placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
                  required
                />
              </div>

              {/* Email input field */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-neutral-950">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-input border-0 h-9 rounded-lg px-3 text-sm placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
                  required
                />
              </div>

              {/* Password input field */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-neutral-950">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-input border-0 h-9 rounded-lg px-3 text-sm placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
                  required
                />
              </div>

              {/* Error message display */}
              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}

              {/* Submit button */}
              <Button
                type="submit"
                disabled={loading} // Disable button based on loading state
                className="w-full bg-[#030213] hover:bg-[#1a1a2e] text-white h-9 rounded-lg text-sm font-medium hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? ( // Display loading animation or button text based on loading state
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> {/* Loading spinner icon */}
                    Creating account...
                  </span>
                ) : (
                  'Create Account'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
