import React, { useEffect, useState } from "react";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Login from "../Content/Login";

const TOKEN_KEY = "dashboard_token";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const [token, setToken] = useState<string | null>(
    sessionStorage.getItem(TOKEN_KEY)
  );
  const [checking, setChecking] = useState(!!token);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }
    let active = true;
    setChecking(true);
    setError(null);
    fetch(`${process.env.REACT_APP_API_BASE_URL}/auth/session`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }).then((res) => {
      if (!active) return;
      if (res.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        setToken(null);
      } else if (!res.ok) {
        setError("Could not verify your session.");
      }
    }).catch(() => {
      if (active) setError("Could not verify your session.");
    }).finally(() => {
      if (active) setChecking(false);
    });
    return () => { active = false; };
  }, [token, retry]);

  const handleSuccess = (newToken: string) => {
    sessionStorage.setItem(TOKEN_KEY, newToken);
    setChecking(true);
    setToken(newToken);
  };

  const handleLogout = async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok && response.status !== 401) throw new Error();
      sessionStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setError(null);
    } catch {
      setError("Could not sign out. Please try again.");
    }
  };

  if (checking) return <Typography>Checking session...</Typography>;

  if (error) {
    return <><Typography role="alert">{error}</Typography><Button onClick={() => setRetry(retry + 1)}>Retry</Button>
      <Button onClick={handleLogout}>Sign out</Button></>;
  }

  if (!token) {
    return <Login onSuccess={handleSuccess} />;
  }

  return <><Button onClick={handleLogout}>Sign out</Button>{children}</>;
};

export default ProtectedRoute;
