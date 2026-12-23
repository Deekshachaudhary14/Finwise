import { useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { AppShell } from './components/AppShell'
import { AuthForm, type AuthMode } from './components/AuthForm'
import { IncomePlanner } from './features/IncomePlanner'
import { InvestmentPlanner } from './features/InvestmentPlanner'
import { supabase } from './lib/supabase'
import { About, Features, Home } from './pages/Landing'

const go = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView(), 100)

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<AuthMode>('login')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') {
        setMode('reset')
        go('dashboard')
      }
    })
    return () => {
      data.subscription.unsubscribe()
    }
  }, [])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const redirect = location.origin
    const { error } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email: f.email, password: f.password })
        : mode === 'register'
          ? await supabase.auth.signUp({
              email: f.email,
              password: f.password,
              options: { data: { full_name: f.name }, emailRedirectTo: redirect },
            })
          : mode === 'forgot'
            ? await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: redirect })
            : await supabase.auth.updateUser({ password: f.password })
    if (error) return setMsg(error.message)
    setMsg(mode === 'register' || mode === 'forgot' ? 'Check your email to continue.' : '')
    if (mode === 'login' || mode === 'reset') {
      setMode('login')
      go('dashboard')
    }
  }

  const signedIn = session && mode !== 'reset'
  const changeMode = (next: AuthMode) => {
    setMode(next)
    setMsg('')
  }
  const auth = <AuthForm mode={mode} message={msg} onSubmit={submit} onModeChange={changeMode} />

  if (signedIn) return <AppShell userId={session.user.id} />

  return (
    <>
      <nav>
        <a href="#home" className="brand">
          FinWise
        </a>
        <div>
          {[
            'features',
            'dashboard',
            'planner',
            'budgets',
            'records',
            'trips',
            'invest',
            'about',
          ].map((p) => (
            <a key={p} href={'#' + p}>
              {p}
            </a>
          ))}
        </div>
      </nav>
      <div id="home">
        <Home />
      </div>
      <div id="features">
        <Features />
      </div>
      <div id="dashboard">{!ready ? <p className="wrap">Loading…</p> : auth}</div>
      <IncomePlanner />
      <section id="trips" className="wrap">
        <h2>Trips and goals</h2>
        <p>
          <a href="#dashboard" className="pill">
            Log in to save your plans
          </a>
        </p>
      </section>
      <InvestmentPlanner />
      <div id="about">
        <About />
      </div>
    </>
  )
}
