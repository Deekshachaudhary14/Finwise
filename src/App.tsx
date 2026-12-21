import { useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import Dashboard from './Dashboard'
import { Home, Features, About } from './Pages'
import { Planner, Invest, Trips } from './Tools'
import More from './More'

type Mode = 'login' | 'register' | 'forgot' | 'reset'
const go = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView(), 100)

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<Mode>('login')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') { setMode('reset'); go('dashboard') }
    })
    return () => { data.subscription.unsubscribe() }
  }, [])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const redirect = location.origin
    const { error } =
      mode === 'login' ? await supabase.auth.signInWithPassword({ email: f.email, password: f.password })
      : mode === 'register' ? await supabase.auth.signUp({ email: f.email, password: f.password, options: { data: { full_name: f.name }, emailRedirectTo: redirect } })
      : mode === 'forgot' ? await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: redirect })
      : await supabase.auth.updateUser({ password: f.password })
    if (error) return setMsg(error.message)
    setMsg(mode === 'register' || mode === 'forgot' ? 'Check your email to continue.' : '')
    if (mode === 'login' || mode === 'reset') { setMode('login'); go('dashboard') }
  }

  const signedIn = session && mode !== 'reset'
  const auth = (
    <main className="card rise auth">
      <h1>{{ login: 'Welcome back', register: 'Create your account', forgot: 'Reset password', reset: 'New password' }[mode]}</h1>
      <form key={mode} onSubmit={submit} className="stack">
        {mode === 'register' && <input name="name" placeholder="Full name" required />}
        {mode !== 'reset' && <input name="email" type="email" placeholder="Email" required />}
        {mode !== 'forgot' && <input name="password" type="password" placeholder="Password" minLength={8} required />}
        <button>{{ login: 'Log in', register: 'Create account', forgot: 'Send reset link', reset: 'Save password' }[mode]}</button>
      </form>
      <p role="status">{msg}</p>
      {(['login', 'register', 'forgot'] as const).filter(m => m !== mode).map(m => (
        <button key={m} className="link" onClick={() => { setMode(m); setMsg('') }}>
          {{ login: 'Log in', register: 'Create account', forgot: 'Forgot password?' }[m]}
        </button>
      ))}
    </main>
  )

  return (
    <>
      <nav>
        <a href="#home" className="brand">FinWise</a>
        <div>{['features', 'dashboard', 'planner', 'budgets', 'records', 'trips', 'invest', 'about'].map(p => <a key={p} href={'#' + p}>{p}</a>)}</div>
      </nav>
      <div id="home"><Home /></div>
      <div id="features"><Features /></div>
      <div id="dashboard">{!ready ? <p className="wrap">Loading…</p> : signedIn ? <Dashboard key={session.user.id} /> : auth}</div>
      <Planner />
      {signedIn && <More key={session.user.id} />}
      {signedIn ? <Trips key={session.user.id} /> : <section id="trips" className="wrap"><h2>Trips and goals</h2><p><a href="#dashboard" className="pill">Log in to save your plans</a></p></section>}
      <Invest />
      <div id="about"><About /></div>
    </>
  )
}
