import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { ApiError } from "../../lib/api";
import { useAuth } from "./AuthProvider";

type LocationState = {
  from?: {
    pathname?: string;
  };
};

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isLoading, login, loginPending } = useAuth();
  const [email, setEmail] = useState("manager@ops.local");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState<string | null>(null);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    try {
      await login({ email, password });
      const state = location.state as LocationState | null;
      navigate(state?.from?.pathname ?? "/", { replace: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to sign in");
    }
  }

  return (
    <main className="grid min-h-screen bg-slate-100 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <div className="mb-16 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-lg font-bold text-slate-950">
            Ops
          </div>
          <h1 className="max-w-xl text-5xl font-semibold tracking-tight">
            Keep service operations moving from one protected workspace.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">
            Sign in as an admin, manager, or technician to access the operational
            dashboard and role-aware app shell.
          </p>
        </div>
        <p className="text-sm text-slate-400">
          Demo users: admin@ops.local, manager@ops.local, tech@ops.local
        </p>
      </section>

      <section className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md p-8">
          <div className="mb-8">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
              Operations MVP
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">Welcome back</h2>
            <p className="mt-2 text-sm text-slate-500">
              Use the seeded credentials to enter the protected app shell.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              <span>Email</span>
              <Input
                autoComplete="email"
                disabled={isLoading || loginPending}
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </label>

            <label className="block space-y-2 text-sm font-medium text-slate-700">
              <span>Password</span>
              <Input
                autoComplete="current-password"
                disabled={isLoading || loginPending}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>

            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <Button className="w-full" disabled={isLoading || loginPending} type="submit">
              {loginPending ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </Card>
      </section>
    </main>
  );
}
