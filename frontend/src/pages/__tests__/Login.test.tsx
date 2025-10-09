import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

// Mock navigate
vi.mock('react-router-dom', async (orig) => {
  const mod: any = await orig();
  return {
    ...mod,
    useNavigate: () => vi.fn(),
  };
});

// Mock API client
vi.mock('../../lib/api', () => {
  return {
    api: {
      post: vi.fn(),
    },
  };
});

// Spy setTokens
const setTokensSpy = vi.fn();
vi.mock('../../lib/auth', async (orig) => {
  const mod: any = await orig();
  return {
    ...mod,
    setTokens: (...args: any[]) => setTokensSpy(...args),
  };
});

import { api } from '../../lib/api';
import Login from '../Login';
import { AxiosError } from 'axios';

function makeAxiosError(status: number, code: string, message: string) {
  const err = new AxiosError(message, undefined, {}, {}, {
    status,
    statusText: String(status),
    headers: {},
    config: {} as any,
    data: { error: { code, message } },
  } as any);
  return err;
}

describe('Login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders labels and forgot password link', () => {
    render(<Login />);
    expect(screen.getByLabelText(/email or username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByText(/forgot password/i)).toHaveAttribute('href', '/reset-password');
  });

  it('successful login stores tokens and navigates', async () => {
    (api.post as any).mockResolvedValueOnce({ data: { access: 'a', refresh: 'r', username: 'u' } });
    render(<Login />);
    await userEvent.type(screen.getByLabelText(/email or username/i), 'u');
    await userEvent.type(screen.getByLabelText(/password/i), 'p');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(setTokensSpy).toHaveBeenCalled());
  });

  it('maps invalid credentials error', async () => {
    (api.post as any).mockRejectedValueOnce(makeAxiosError(401, 'AUTH_INVALID_CREDENTIALS', 'Invalid username or password.'));
    render(<Login />);
    await userEvent.type(screen.getByLabelText(/email or username/i), 'u');
    await userEvent.type(screen.getByLabelText(/password/i), 'bad');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid username or password/i);
  });

  it('maps disabled account error', async () => {
    (api.post as any).mockRejectedValueOnce(makeAxiosError(403, 'AUTH_ACCOUNT_DISABLED', 'Account is disabled.'));
    render(<Login />);
    await userEvent.type(screen.getByLabelText(/email or username/i), 'u');
    await userEvent.type(screen.getByLabelText(/password/i), 'p');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/account is disabled/i);
  });

  it('maps unverified error', async () => {
    (api.post as any).mockRejectedValueOnce(makeAxiosError(403, 'AUTH_UNVERIFIED', 'Email is not verified.'));
    render(<Login />);
    await userEvent.type(screen.getByLabelText(/email or username/i), 'u@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'p');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/email is not verified/i);
  });

  it('maps throttle error', async () => {
    (api.post as any).mockRejectedValueOnce(makeAxiosError(429, 'RATE_LIMIT_EXCEEDED', 'Too many login attempts. Please try again later.'));
    render(<Login />);
    await userEvent.type(screen.getByLabelText(/email or username/i), 'u');
    await userEvent.type(screen.getByLabelText(/password/i), 'p');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/too many/i);
  });
});


