import { Link } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ChartBarIcon, CheckCircleIcon, ClockIcon } from '@heroicons/react/24/outline'

const categories = [
  {
    name: 'Infrastructure & Deployment',
    score: 85,
    maxScore: 100,
    status: 'completed',
    progress: 85,
  },
  {
    name: 'Security & Compliance',
    score: 72,
    maxScore: 100,
    status: 'completed',
    progress: 72,
  },
  {
    name: 'Observability & Monitoring',
    score: 68,
    maxScore: 100,
    status: 'completed',
    progress: 68,
  },
  {
    name: 'Automation & GitOps',
    score: 0,
    maxScore: 100,
    status: 'pending',
    progress: 0,
  },
]

const overallScore = Math.round(
  categories.reduce((sum, cat) => sum + cat.score, 0) / categories.length
)

export function Dashboard() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      {/* Hero Section */}
      <Card variant="elevated" className="p-8 bg-gradient-to-br from-[rgb(var(--surface))] via-[rgb(var(--surface))] to-[rgb(var(--brand))]/10">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[rgb(var(--brand-light))]">
              Kubernetes Maturity Program
            </p>
            <h1 className="mt-3 text-3xl font-bold text-[rgb(var(--text))] md:text-4xl">
              Your Assessment Dashboard
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[rgb(var(--text-secondary))]">
              Track your progress across key operational domains and unlock expert-backed recommendations
              tailored to your team's maturity level.
            </p>
          </div>
          <div className="flex flex-col items-center rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--background))]/60 px-8 py-6">
            <p className="text-sm uppercase tracking-wide text-[rgb(var(--text-muted))]">Overall Score</p>
            <p className="mt-2 text-5xl font-bold text-[rgb(var(--brand-light))]">{overallScore}</p>
            <p className="text-sm text-[rgb(var(--text-muted))]">out of 100</p>
          </div>
        </div>
      </Card>

      {/* Category Scores */}
      <section className="mt-10">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-[rgb(var(--text))]">Category Breakdown</h2>
          <Link to="/assessment/start">
            <Button variant="secondary" size="sm">
              Continue Assessment
            </Button>
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {categories.map((category) => (
            <Card key={category.name} className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-[rgb(var(--text))]">{category.name}</h3>
                  <div className="mt-4 flex items-center gap-3">
                    {category.status === 'completed' ? (
                      <CheckCircleIcon className="h-5 w-5 text-[rgb(var(--success))]" />
                    ) : (
                      <ClockIcon className="h-5 w-5 text-[rgb(var(--warning))]" />
                    )}
                    <span className="text-sm text-[rgb(var(--text-muted))]">
                      {category.status === 'completed' ? 'Completed' : 'Pending'}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-[rgb(var(--text))]">{category.score}</p>
                  <p className="text-sm text-[rgb(var(--text-muted))]">/ {category.maxScore}</p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-5">
                <div className="h-2.5 w-full rounded-full bg-[rgb(var(--surface-tertiary))]">
                  <div
                    className="h-2.5 rounded-full bg-gradient-to-r from-[rgb(var(--brand))] to-[rgb(var(--accent))] transition-all"
                    style={{ width: `${category.progress}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[rgb(var(--text-muted))]">{category.progress}% complete</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section className="mt-10">
        <h2 className="mb-6 text-2xl font-semibold text-[rgb(var(--text))]">Quick Actions</h2>
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="p-6 transition hover:border-[rgb(var(--brand))] hover:shadow-lg">
            <ChartBarIcon className="h-8 w-8 text-[rgb(var(--brand-light))]" />
            <h3 className="mt-4 text-lg font-semibold text-[rgb(var(--text))]">View Detailed Results</h3>
            <p className="mt-2 text-sm text-[rgb(var(--text-muted))]">
              Explore your assessment results with charts and insights
            </p>
            <Link to="/results/123" className="mt-4 inline-block">
              <Button variant="ghost" size="sm">
                View Results →
              </Button>
            </Link>
          </Card>

          <Card className="p-6 transition hover:border-[rgb(var(--brand))] hover:shadow-lg">
            <CheckCircleIcon className="h-8 w-8 text-[rgb(var(--success-light))]" />
            <h3 className="mt-4 text-lg font-semibold text-[rgb(var(--text))]">Start New Assessment</h3>
            <p className="mt-2 text-sm text-[rgb(var(--text-muted))]">
              Begin a fresh assessment to track your improvements
            </p>
            <Link to="/assessment/start" className="mt-4 inline-block">
              <Button variant="ghost" size="sm">
                Start Now →
              </Button>
            </Link>
          </Card>

          <Card className="p-6 transition hover:border-[rgb(var(--brand))] hover:shadow-lg">
            <svg className="h-8 w-8 text-[rgb(var(--accent))]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="mt-4 text-lg font-semibold text-[rgb(var(--text))]">Download Report</h3>
            <p className="mt-2 text-sm text-[rgb(var(--text-muted))]">
              Export your assessment as a PDF for sharing
            </p>
            <Link to="/results/123" className="mt-4 inline-block">
              <Button variant="ghost" size="sm">
                Download →
              </Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* Recent Activity */}
      <section className="mt-10">
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-[rgb(var(--text))]">Recent Activity</h2>
          <div className="mt-6 space-y-4">
            {[
              { action: 'Completed Security & Compliance assessment', time: '2 hours ago' },
              { action: 'Started Observability & Monitoring section', time: '1 day ago' },
              { action: 'Completed Infrastructure & Deployment assessment', time: '3 days ago' },
            ].map((item, index) => (
              <div key={index} className="flex items-center justify-between border-b border-[rgb(var(--border))] pb-4 last:border-b-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <div className="h-2 w-2 rounded-full bg-[rgb(var(--brand-light))]" />
                  <span className="text-sm text-[rgb(var(--text-secondary))]">{item.action}</span>
                </div>
                <span className="text-xs text-[rgb(var(--text-muted))]">{item.time}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </div>
  )
}
