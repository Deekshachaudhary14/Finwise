import { useState } from 'react'

const FEATURES = [
  ['📊', 'Dashboard', 'Record income and expenses and see live charts.', '#dashboard'],
  ['🧮', 'Income planner', 'Split your monthly income into a plan.', '#planner'],
  ['✈️', 'Trips and goals', 'Plan yearly trips and save towards them.', '#trips'],
  ['🌱', 'Investment planner', 'Estimate what a monthly SIP could grow to.', '#invest'],
]

function Cards({ items }: { items: string[][] }) {
  return <section className="grid-cards">{items.map(([icon, title, text, tag], i) => (
    <article key={title} className={`card rise tint${i % 3}`} style={{ animationDelay: `${i * 90}ms` }}>
      <span className="icon">{icon}</span><h3>{title}</h3><p>{text}</p>{tag && <a className="link" href={tag}>Open →</a>}
    </article>))}</section>
}

export function Home() {
  const [monthly, setMonthly] = useState(5000)
  return (
    <main className="wrap">
      <section className="hero">
        <div className="rise">
          <h1>Money, made calm.</h1>
          <p>Know where your salary goes and what you can keep.</p>
          <a href="#planner" className="pill">Get started</a>
        </div>
        <svg viewBox="0 0 320 260" role="img" aria-label="Illustration of growing savings">
          <circle className="float" cx="230" cy="80" r="70" fill="#f4cfc4" />
          <circle className="float slow" cx="80" cy="150" r="60" fill="#cfe0cc" />
          {[70, 110, 150, 200].map((h, i) => <rect key={h} className="grow" style={{ animationDelay: `${i * 150}ms` }} x={60 + i * 55} y={240 - h} width="38" height={h} rx="12" fill={['#d9cbb2', '#c9c3e3', '#b9d3df', '#a9c5a5'][i]} />)}
          <g className="float"><circle cx="150" cy="55" r="28" fill="#f3dfa2" /><text x="150" y="65" textAnchor="middle" fontSize="28" fill="#4a4238">₹</text></g>
        </svg>
      </section>
      <section className="card">
        <h2>Try it: save ₹{monthly.toLocaleString('en-IN')} a month</h2>
        <input type="range" min="500" max="50000" step="500" value={monthly} aria-label="Monthly saving" onChange={e => setMonthly(+e.target.value)} />
        <div className="grid-cards">{[1, 3, 5].map(y => <p key={y} className="stat"><b>₹{(monthly * 12 * y).toLocaleString('en-IN')}</b><br />in {y} year{y > 1 && 's'}</p>)}</div>
        <small>Money set aside only, without interest or returns.</small>
      </section>
    </main>
  )
}

export function Features() {
  return <main className="wrap"><h1>Features</h1><Cards items={FEATURES} /></main>
}

export function About() {
  return (
    <main className="wrap">
      <h1>About FinWise</h1>
      <p>FinWise is a personal finance project that helps you understand your salary, spending and savings in one place.</p>
      <Cards items={[['1️⃣', 'Record', 'Add your income and expenses.', ''], ['2️⃣', 'Understand', 'Read your charts and savings rate.', ''], ['3️⃣', 'Decide', 'Adjust next month with real numbers.', '']]} />
    </main>
  )
}
