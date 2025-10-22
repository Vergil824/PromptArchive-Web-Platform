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
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react'; // Lucide React icon for loading animation

export default function Login() {
  // State management
  const [username, setUsername] = useState(''); // State for username/email input
  const [password, setPassword] = useState(''); // State for password input
  const [loading, setLoading] = useState(false); // Loading state, controls button disable and loading animation
  const [error, setError] = useState<string | null>(null); // Error banner message
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({}); // Field-level errors
  const [showPassword, setShowPassword] = useState(false); // Toggle for show/hide password
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin'); // Current active tab (Sign In or Sign Up)
  const navigate = useNavigate(); // Hook for programmatic navigation

  // Form submission handler
  async function onSubmit(e: FormEvent) {
    e.preventDefault(); // Prevents the default form submission behavior (page reload)
    setLoading(true);   // Set loading to true, disable button, show loading indicator
    setError(null);     // Clear any previous error messages

    try {
      // Send POST request to the backend login API
      const res = await api.post('/auth/session', { username, password });
      // If login is successful, store JWT tokens and username
      setTokens({ access: res.data?.access, username: res.data?.username, display_name: res.data?.display_name });
      navigate('/'); // Navigate to the home page
    } catch (err: unknown) {
      // Error handling
      if (err instanceof AxiosError) {
        // Prefer field-level errors if provided (same pattern as Register.tsx)
        const data = (err.response?.data ?? {}) as { error?: { code?: string; message?: string; fields?: Record<string, string[]> } };
        const fields = data?.error?.fields;
        if (fields && typeof fields === 'object') {
          setFieldErrors(fields);
          const all = Object.values(fields).flat();
          const firstMsg = all.length > 0 ? all[0] : undefined;
          setError(data?.error?.message || firstMsg || 'Login failed');
        } else {
          const code = data?.error?.code as string | undefined;
          const message = data?.error?.message as string | undefined;
          if (code === 'AUTH_ACCOUNT_DISABLED') setError(message || 'Account is disabled');
          else if (code === 'AUTH_ACCOUNT_LOCKED') setError(message || 'Account is locked');
          else if (code === 'RATE_LIMIT_EXCEEDED') setError(message || 'Too many attempts, please try later');
          else if (code === 'AUTH_INVALID_CREDENTIALS') setError(message || 'Invalid username or password');
          else setError(message || 'Login failed');
        }
      } else {
        // Handle other unexpected errors
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false); // Always set loading to false after the request completes (success or failure)
    }
  }

  function FieldErrorList({ messages, id }: { messages?: string[]; id: string }) {
    if (!messages || messages.length === 0) return null;
    return (
      <ul id={id} className="mt-1 space-y-1">
        {messages.map((msg, idx) => (
          <li key={idx} className="text-xs text-destructive">
            {msg}
          </li>
        ))}
      </ul>
    );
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
            
            {/* Sign In button */}
            <button
              onClick={() => {
                setActiveTab('signin'); // Set active tab to Sign In
              }}
              className={`relative z-10 rounded-[14px] text-sm font-medium transition-all duration-200 ease-in-out ${
                activeTab === 'signin'
                  ? 'text-neutral-950'
                  : 'text-neutral-950 hover:text-neutral-700'
              }`}
            >
              Sign In
            </button>
            {/* Sign Up button: navigates to the registration page on click */}
            <button
              onClick={() => {
                setActiveTab('signup'); // Set active tab to Sign Up
                navigate('/register'); // Navigate to the registration page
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

        {/* Main Card area, containing the login form */}
        <Card className="bg-white border border-border rounded-[14px] shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Card Header: Title and description */}
          <CardHeader className="px-6 pt-6 pb-0">
            <CardTitle className="text-base font-medium text-neutral-950">
              Sign In
            </CardTitle>
            <CardDescription className="text-base text-muted-foreground mt-1">
              Enter your credentials to access your account
            </CardDescription>
          </CardHeader>
          {/* Card Content: Login form */}
          <CardContent className="px-6 pb-6 pt-4">
            {/* Global error banner */}
            {error && (
              <div className="mb-3">
                <div className="w-full rounded-lg border border-destructive/20 bg-red-50 text-red-700 text-sm px-3 py-2" role="alert">
                  {error}
                </div>
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4">
              {/* Email input field */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-neutral-950">
                  Username
                </Label>
                <Input
                  id="email"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-input border-0 h-9 rounded-lg px-3 text-sm placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
                  required
                />
                <FieldErrorList id="username-errors" messages={fieldErrors?.username} />
              </div>

              {/* Password input field */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-neutral-950">
                  Password
                </Label>
                <div className="relative flex items-center">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-input border-0 h-9 rounded-lg px-3 pr-10 text-sm placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
                    required
                  />

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-pressed={showPassword}
                    aria-controls="password"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-sm p-0 h-auto"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <FieldErrorList id="password-errors" messages={fieldErrors?.password} />

              {/* Submit button */}
              <div className="flex items-center justify-between">
                <Link
                  to="/reset-password"
                  className="text-sm text-neutral-950 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                disabled={loading} // Disable button based on loading state
                className="w-full bg-[#030213] hover:bg-[#1a1a2e] text-white h-9 rounded-lg text-sm font-medium hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? ( // Display loading animation or button text based on loading state
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> {/* Loading spinner icon */}
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>

          </CardContent>
        </Card>
      </div>
    </div>
  );
}
