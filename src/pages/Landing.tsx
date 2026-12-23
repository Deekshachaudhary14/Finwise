import { useState } from 'react'

const FEATURES = [
  ['chart', 'Dashboard', 'Record income and expenses and see live charts.', '#dashboard'],
  ['calc', 'Income planner', 'Split your monthly income into a plan.', '#planner'],
  ['trip', 'Trips and goals', 'Plan yearly trips and save towards them.', '#trips'],
  ['growth', 'Investment planner', 'Estimate what a monthly SIP could grow to.', '#invest'],
]

const PATHS: Record<string, string> = {
  chart: 'M5 20V10M12 20V4M19 20v-7',
  calc: 'M6 3h12v18H6zM9 7h6M9 12h2M13 12h2M9 16h2M13 16h2',
  trip: 'M3 11l18-8-8 18-2-8z',
  growth: 'M3 17l6-6 4 4 8-8M15 7h6v6',
}
function Icon({ name }: { name: string }) {
  return /^\d$/.test(name) ? (
    <b>{name}</b>
  ) : (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

function Cards({ items }: { items: string[][] }) {
  return (
    <section className="grid-cards">
      {items.map(([icon, title, text, tag], i) => (
        <article
          key={title}
          className={`card rise tint${i % 3}`}
          style={{ animationDelay: `${i * 90}ms` }}
        >
          <span className="icon">
            <Icon name={icon} />
          </span>
          <h3>{title}</h3>
          <p>{text}</p>
          {tag && (
            <a className="link" href={tag}>
              Open →
            </a>
          )}
        </article>
      ))}
    </section>
  )
}

export function Home() {
  const [monthly, setMonthly] = useState(5000)
  return (
    <main className="wrap">
      <section className="hero">
        <div className="rise">
          <h1>Money, made calm.</h1>
          <p>Know where your salary goes and what you can keep.</p>
          <a href="#planner" className="pill">
            Get started
          </a>
        </div>
        <svg
          viewBox="0 0 360 320"
          role="img"
          aria-label="Piggy bank with a coin and a growing plant on a soft platform"
        >
          <defs>
            <linearGradient id="pb" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="1" stopColor="#A9C8E5" />
            </linearGradient>
            <linearGradient id="pl" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F8FBFE" />
              <stop offset="1" stopColor="#C6DCF0" />
            </linearGradient>
            <linearGradient id="cn" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#C6DCF0" />
              <stop offset="1" stopColor="#789BBE" />
            </linearGradient>
          </defs>
          <ellipse cx="180" cy="285" rx="150" ry="20" fill="#789BBE" opacity=".18" />
          <rect x="30" y="215" width="300" height="62" rx="30" fill="#A9C8E5" />
          <rect x="30" y="200" width="300" height="62" rx="30" fill="url(#pl)" />
          <g className="float slow">
            <ellipse cx="150" cy="40" rx="20" ry="26" fill="url(#cn)" />
            <ellipse
              cx="150"
              cy="40"
              rx="11"
              ry="17"
              fill="none"
              stroke="#F8FBFE"
              strokeWidth="3"
              opacity=".8"
            />
          </g>
          <ellipse cx="150" cy="150" rx="95" ry="68" fill="url(#pb)" />
          <path d="M92 105q-6-30 22-26-6 14-22 26zM195 90q18-26 34-6-14 4-34 6z" fill="#DCEAF5" />
          <ellipse cx="68" cy="160" rx="26" ry="22" fill="#C6DCF0" />
          <circle cx="60" cy="160" r="3.5" fill="#789BBE" />
          <circle cx="74" cy="160" r="3.5" fill="#789BBE" />
          <circle cx="92" cy="125" r="4.5" fill="#425B73" />
          <rect x="108" y="198" width="24" height="26" rx="12" fill="#C6DCF0" />
          <rect x="178" y="198" width="24" height="26" rx="12" fill="#C6DCF0" />
          <path d="M140 80h26" stroke="#789BBE" strokeWidth="5" strokeLinecap="round" />
          <g className="float">
            <path d="M290 190v-58" stroke="#789BBE" strokeWidth="4" strokeLinecap="round" />
            <path
              d="M290 150q-34-4-38-34 34 2 38 34zM290 135q30-6 34-34-32 6-34 34z"
              fill="#A9C8E5"
            />
            <path d="M268 190h44l-6 34h-32z" fill="#789BBE" />
          </g>
        </svg>
      </section>
      <section className="card">
        <h2>Try it: save ₹{monthly.toLocaleString('en-IN')} a month</h2>
        <input
          type="range"
          min="500"
          max="50000"
          step="500"
          value={monthly}
          aria-label="Monthly saving"
          onChange={(e) => setMonthly(+e.target.value)}
        />
        <div className="grid-cards">
          {[1, 3, 5].map((y) => (
            <p key={y} className="stat">
              <b>₹{(monthly * 12 * y).toLocaleString('en-IN')}</b>
              <br />
              in {y} year{y > 1 && 's'}
            </p>
          ))}
        </div>
        <small>Money set aside only, without interest or returns.</small>
      </section>
    </main>
  )
}

export function Features() {
  return (
    <main className="wrap">
      <h1>Features</h1>
      <Cards items={FEATURES} />
    </main>
  )
}

export function About() {
  return (
    <main className="wrap">
      <h1>About FinWise</h1>
      <p>
        FinWise is a personal finance project that helps you understand your salary, spending and
        savings in one place.
      </p>
      <Cards
        items={[
          ['1', 'Record', 'Add your income and expenses.', ''],
          ['2', 'Understand', 'Read your charts and savings rate.', ''],
          ['3', 'Decide', 'Adjust next month with real numbers.', ''],
        ]}
      />
    </main>
  )
}
