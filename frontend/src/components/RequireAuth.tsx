import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getAccessToken } from '../lib/auth';
import { refreshAccessToken } from '../lib/api';

export default function RequireAuth() {
  const location = useLocation();
  const [status, setStatus] = useState<'checking' | 'ok' | 'needLogin'>('checking');

  useEffect(() => {
    const token = getAccessToken();
    if (token) {
      setStatus('ok');
      return;
    }

    let isMounted = true;
    (async () => {
      try {
        const newAccess = await refreshAccessToken();
        if (!isMounted) return;
        if (newAccess) {
          setStatus('ok');
        } else {
          setStatus('needLogin');
        }
      } catch {
        if (!isMounted) return;
        setStatus('needLogin');
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  if (status === 'checking') {
    return null; // Optionally render a loader
  }

  if (status === 'needLogin') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}