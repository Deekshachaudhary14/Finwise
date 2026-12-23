import type { FormEvent } from 'react'

export type AuthMode = 'login' | 'register' | 'forgot' | 'reset'

type AuthFormProps = {
  mode: AuthMode
  message: string
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onModeChange: (mode: AuthMode) => void
}

/** Login, registration, forgot-password and new-password forms in one card. */
export function AuthForm({ mode, message, onSubmit, onModeChange }: AuthFormProps) {
  return (
    <main className="card rise auth">
      <h1>
        {
          {
            login: 'Welcome back',
            register: 'Create your account',
            forgot: 'Reset password',
            reset: 'New password',
          }[mode]
        }
      </h1>
      <form key={mode} onSubmit={onSubmit} className="stack">
        {mode === 'register' && <input name="name" placeholder="Full name" required />}
        {mode !== 'reset' && <input name="email" type="email" placeholder="Email" required />}
        {mode !== 'forgot' && (
          <input name="password" type="password" placeholder="Password" minLength={8} required />
        )}
        <button>
          {
            {
              login: 'Log in',
              register: 'Create account',
              forgot: 'Send reset link',
              reset: 'Save password',
            }[mode]
          }
        </button>
      </form>
      <p role="status">{message}</p>
      {(['login', 'register', 'forgot'] as const)
        .filter((m) => m !== mode)
        .map((m) => (
          <button key={m} className="link" onClick={() => onModeChange(m)}>
            {{ login: 'Log in', register: 'Create account', forgot: 'Forgot password?' }[m]}
          </button>
        ))}
    </main>
  )
}
