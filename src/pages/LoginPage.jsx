import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { motion } from 'motion/react';
import { Button, Container, Input, StatePanel } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CINEMA_EASE, prefersReducedMotion } from '../utils/motion.js';

function resolveSafeRedirect(from) {
  if (typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')) {
    return from;
  }
  return '/';
}

export function LoginPage() {
  const { user, isAuthenticated, login, logout, sessionBlockedNotice, clearSessionNotice } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = resolveSafeRedirect(location.state?.from);
  const reducedMotion = prefersReducedMotion();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    clearSessionNotice?.();

    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Enter your email address.';
    }
    if (!password) {
      nextErrors.password = 'Enter your password.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      if (error?.details?.fields) {
        setFieldErrors(error.details.fields);
      }
      setFormError(error?.message || 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthenticated && user) {
    return (
      <Container className="py-14 sm:py-20">
        <div className="max-w-xl">
          <StatePanel
            variant="empty"
            title={`Signed in as ${user.name}`}
            description={`You are currently authenticated with ${user.email} (${user.role} account).`}
            action={
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/"
                  className="inline-flex min-h-11 items-center bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  Continue to AnimeHub
                </Link>
                <Button variant="secondary" onClick={logout}>
                  Sign out
                </Button>
              </div>
            }
          />
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-12 sm:py-16 lg:py-20">
      <div className="grid gap-10 lg:gap-12 lg:grid-cols-12 lg:items-start">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: CINEMA_EASE }}
          className="space-y-5 lg:col-span-5"
        >
          <p className="font-mono text-xs text-[var(--text-muted)]">Account Access</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Sign in to AnimeHub
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
            Access your saved wishlist, persistent cart, anime reviews, and demonstration order
            history with an HttpOnly session cookie.
          </p>
          <div className="border-t border-[var(--border-hairline)] pt-5 text-xs leading-relaxed text-[var(--text-muted)]">
            Portfolio demonstration platform. Accounts are stored securely in MongoDB with bcrypt
            password hashing; never reuse sensitive personal banking passwords.
          </div>
        </motion.div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: reducedMotion ? 0 : 0.06, ease: CINEMA_EASE }}
          className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-8 lg:col-span-6 lg:col-start-7"
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {formError || sessionBlockedNotice ? (
              <div
                role="alert"
                className="border border-[var(--accent)] bg-[var(--bg-canvas)] px-4 py-3 text-sm leading-relaxed text-[var(--accent)]"
              >
                {formError || sessionBlockedNotice}
              </div>
            ) : null}

            <Input
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              placeholder="name@example.com"
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
                inputClassName="pr-12"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-[30px] inline-flex h-10 w-10 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <Button type="submit" size="lg" disabled={submitting} className="w-full min-h-12">
              {submitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-6 border-t border-[var(--border-hairline)] pt-5 text-sm text-[var(--text-secondary)]">
            New to AnimeHub?{' '}
            <Link
              to="/register"
              state={{ from: redirectTarget }}
              className="font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)]"
            >
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </Container>
  );
}

