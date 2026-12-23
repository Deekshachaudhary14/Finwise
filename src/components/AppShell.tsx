import { useEffect, useState, type ReactNode } from 'react'
import { AccountsPage } from '../features/AccountsPage'
import { BudgetsAndRecords } from '../features/BudgetsAndRecords'
import { Dashboard } from '../features/Dashboard'
import { DiaryPage } from '../features/DiaryPage'
import { IncomePlanner } from '../features/IncomePlanner'
import { InvestmentPlanner } from '../features/InvestmentPlanner'
import {
  BillsAndSubscriptions,
  InvestmentPortfolio,
  LoansAndEmis,
  ShoppingTracker,
} from '../features/Modules'
import { NetWorthPage } from '../features/NetWorthPage'
import { TripsAndGoals } from '../features/TripsAndGoals'
import { supabase } from '../lib/supabase'

/** Sidebar groups: [view id, label]. The view id is the URL hash. */
const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: 'Overview',
    items: [
      ['overview', 'Dashboard'],
      ['diary', 'Daily diary'],
      ['networth', 'Net worth'],
    ],
  },
  {
    title: 'Money',
    items: [
      ['accounts', 'Accounts'],
      ['shopping', 'Shopping'],
      ['bills', 'Bills and subscriptions'],
    ],
  },
  {
    title: 'Planning',
    items: [
      ['budgets', 'Budgets and records'],
      ['goals', 'Savings goals'],
      ['planner', 'Income planner'],
    ],
  },
  {
    title: 'Wealth',
    items: [
      ['loans', 'Loans and EMIs'],
      ['investments', 'Investments'],
      ['calculator', 'SIP calculator'],
    ],
  },
]
const VIEW_IDS = GROUPS.flatMap((group) => group.items.map(([id]) => id))
const readView = () =>
  VIEW_IDS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'overview'

function renderView(view: string): ReactNode {
  switch (view) {
    case 'diary':
      return <DiaryPage />
    case 'networth':
      return <NetWorthPage />
    case 'accounts':
      return <AccountsPage />
    case 'shopping':
      return <ShoppingTracker />
    case 'bills':
      return <BillsAndSubscriptions />
    case 'budgets':
      return <BudgetsAndRecords />
    case 'goals':
      return <TripsAndGoals />
    case 'planner':
      return <IncomePlanner />
    case 'loans':
      return <LoansAndEmis />
    case 'investments':
      return <InvestmentPortfolio />
    case 'calculator':
      return <InvestmentPlanner />
    default:
      return <Dashboard />
  }
}

/** Signed-in layout: collapsible grouped sidebar plus the page for the selected module. */
export function AppShell({ userId }: { userId: string }) {
  const [view, setView] = useState(readView)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    const onHashChange = () => {
      setView(readView())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <div className={collapsed ? 'shell collapsed' : 'shell'}>
      <aside>
        <a href="#overview" className="brand">
          FinWise
        </a>
        <div className="side-links" role="navigation" aria-label="Main">
          {GROUPS.map((group) => (
            <div key={group.title} className="side-group">
              <p className="side-title">{group.title}</p>
              {group.items.map(([id, label]) => (
                <a key={id} href={'#' + id} aria-current={view === id ? 'page' : undefined}>
                  {label}
                </a>
              ))}
            </div>
          ))}
        </div>
        <button className="link" onClick={() => supabase.auth.signOut()}>
          Log out
        </button>
      </aside>
      <main className="panel">
        <button
          className="link menu-toggle"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? 'Show menu' : 'Hide menu'}
        </button>
        <div key={view + userId}>{renderView(view)}</div>
      </main>
    </div>
  )
}
