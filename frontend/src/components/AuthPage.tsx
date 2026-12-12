import { useState } from 'react';
import { LogIn, UserPlus } from 'lucide-react';
import { ApiClientError, authApi, setAuthToken } from '../services/api';
import type { Branch, UserProfile } from '../types';

interface AuthPageProps {
  onAuthenticated: (user: UserProfile) => void;
}

const BRANCHES: Branch[] = ['IT', 'CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AI & DS'];

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [registerNumber, setRegisterNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [branch, setBranch] = useState<Branch>('IT');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleModeSwitch = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanReg = registerNumber.trim().toUpperCase();
    if (!cleanReg) {
      setError('Enter your registration number.');
      return;
    }
    if (!dateOfBirth) {
      setError('Select your date of birth.');
      return;
    }

    if (mode === 'register' && fullName.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response =
        mode === 'login'
          ? await authApi.login({
              registerNumber: cleanReg,
              dateOfBirth,
              branch,
            })
          : await authApi.register({
              fullName: fullName.trim(),
              registerNumber: cleanReg,
              dateOfBirth,
              branch,
              email: email.trim() || undefined,
            });

      setAuthToken(response.data.token);
      onAuthenticated(response.data.user);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to complete authentication. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="neu-surface flex min-h-screen items-center justify-center px-4 py-10 text-slate-800">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="neu-raised mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl p-2.5">
            <img src="/logo.png" alt="GetNote" className="h-full w-full object-contain" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-800">
            GetNote
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            College question papers and subject PDFs
          </p>
        </div>

        <div className="neu-raised rounded-3xl p-6 sm:p-8">
          <div className="neu-inset-sm mb-6 grid grid-cols-2 gap-2 rounded-2xl p-1.5">
            <button
              type="button"
              onClick={() => handleModeSwitch('login')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                mode === 'login' ? 'neu-raised-sm text-purple-700' : 'text-slate-500'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Student Login
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('register')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                mode === 'register' ? 'neu-raised-sm text-purple-700' : 'text-slate-500'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="mb-1.5 block text-xs font-semibold text-slate-500"
                >
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  required
                  className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-regno"
                className="mb-1.5 block text-xs font-semibold text-slate-500"
              >
                Registration Number
              </label>
              <input
                id="auth-regno"
                type="text"
                value={registerNumber}
                onChange={(e) => setRegisterNumber(e.target.value)}
                placeholder="22B81A1201"
                required
                className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 font-mono text-sm text-slate-800 uppercase placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="auth-dob"
                  className="mb-1.5 block text-xs font-semibold text-slate-500"
                >
                  Date of Birth
                </label>
                <input
                  id="auth-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  required
                  className="neu-inset-sm w-full rounded-2xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-branch"
                  className="mb-1.5 block text-xs font-semibold text-slate-500"
                >
                  Branch
                </label>
                <select
                  id="auth-branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value as Branch)}
                  className="neu-inset-sm w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:outline-none"
                >
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-500"
                >
                  Email <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  className="neu-inset-sm w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="neu-btn-primary mt-2 w-full rounded-2xl px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In to GetNote'
                  : 'Create Student Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

