import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { ArrowTrendingUpIcon, UsersIcon, DocumentCheckIcon, ChartBarIcon } from '@heroicons/react/24/outline'

const kpis = [
  {
    name: 'Total Assessments',
    value: '1,247',
    change: '+12.3%',
    trend: 'up',
    icon: DocumentCheckIcon,
  },
  {
    name: 'Active Users',
    value: '342',
    change: '+8.1%',
    trend: 'up',
    icon: UsersIcon,
  },
  {
    name: 'Avg. Score',
    value: '72.5',
    change: '+5.2%',
    trend: 'up',
    icon: ChartBarIcon,
  },
  {
    name: 'Completion Rate',
    value: '89%',
    change: '+3.4%',
    trend: 'up',
    icon: ArrowTrendingUpIcon,
  },
]

const insights = [
  {
    id: 1,
    title: 'Infrastructure & Deployment shows highest scores',
    description: 'Organizations are excelling in basic infrastructure setup with 85% average score.',
    category: 'Trend',
    time: '2 hours ago',
  },
  {
    id: 2,
    title: 'Automation adoption remains low',
    description: 'Only 45% of assessed organizations have implemented GitOps workflows.',
    category: 'Opportunity',
    time: '5 hours ago',
  },
  {
    id: 3,
    title: 'Security compliance improving',
    description: 'RBAC implementation scores increased by 15% this quarter.',
    category: 'Positive',
    time: '1 day ago',
  },
]

export function AdminDashboard() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-[rgb(var(--text))]">Dashboard</h1>
        <p className="mt-2 text-sm text-[rgb(var(--text-muted))]">
          Overview of assessment platform metrics and insights
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.name} className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[rgb(var(--brand))]/10">
                <kpi.icon className="h-6 w-6 text-[rgb(var(--brand-light))]" />
              </div>
              <span
                className={`text-sm font-semibold ${
                  kpi.trend === 'up' ? 'text-[rgb(var(--success))]' : 'text-[rgb(var(--error))]'
                }`}
              >
                {kpi.change}
              </span>
            </div>
            <div className="mt-4">
              <p className="text-sm font-medium text-[rgb(var(--text-secondary))]">{kpi.name}</p>
              <p className="mt-2 text-3xl font-bold text-[rgb(var(--text))]">{kpi.value}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.5fr,1fr]">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold text-[rgb(var(--text))]">Recent Activity</h2>
            <p className="mt-1 text-sm text-[rgb(var(--text-muted))]">
              Latest assessment completions and user actions
            </p>
          </CardHeader>
          <CardBody>
            <div className="space-y-4">
              {[
                { user: 'Sarah Chen', action: 'Completed assessment', time: '5 minutes ago', score: 85 },
                { user: 'Michael Rodriguez', action: 'Started new assessment', time: '12 minutes ago', score: null },
                { user: 'Emma Wilson', action: 'Completed assessment', time: '1 hour ago', score: 72 },
                { user: 'James Taylor', action: 'Updated profile', time: '2 hours ago', score: null },
                { user: 'Lisa Anderson', action: 'Completed assessment', time: '3 hours ago', score: 91 },
              ].map((activity, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between border-b border-[rgb(var(--border))] pb-4 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[rgb(var(--brand))] to-[rgb(var(--accent))]" />
                    <div>
                      <p className="text-sm font-medium text-[rgb(var(--text))]">{activity.user}</p>
                      <p className="text-xs text-[rgb(var(--text-muted))]">{activity.action}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    {activity.score !== null && (
                      <p className="text-sm font-semibold text-[rgb(var(--brand-light))]">
                        Score: {activity.score}
                      </p>
                    )}
                    <p className="text-xs text-[rgb(var(--text-muted))]">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        {/* Insights */}
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold text-[rgb(var(--text))]">Key Insights</h2>
            <p className="mt-1 text-sm text-[rgb(var(--text-muted))]">
              Data-driven observations from recent assessments
            </p>
          </CardHeader>
          <CardBody>
            <div className="space-y-4">
              {insights.map((insight) => (
                <div
                  key={insight.id}
                  className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="inline-block rounded-full bg-[rgb(var(--brand))]/10 px-2 py-1 text-xs font-semibold text-[rgb(var(--brand-light))]">
                      {insight.category}
                    </span>
                    <span className="text-xs text-[rgb(var(--text-muted))]">{insight.time}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-[rgb(var(--text))]">
                    {insight.title}
                  </h3>
                  <p className="mt-1 text-xs text-[rgb(var(--text-secondary))]">
                    {insight.description}
                  </p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Quick Stats */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold text-[rgb(var(--text))]">Category Performance</h2>
        <div className="mt-6 space-y-5">
          {[
            { category: 'Infrastructure & Deployment', avg: 85, total: 523 },
            { category: 'Security & Compliance', avg: 72, total: 498 },
            { category: 'Observability & Monitoring', avg: 68, total: 456 },
            { category: 'Automation & GitOps', avg: 55, total: 412 },
          ].map((stat) => (
            <div key={stat.category}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[rgb(var(--text))]">{stat.category}</span>
                <span className="text-sm text-[rgb(var(--text-muted))]">
                  Avg: {stat.avg} ({stat.total} assessments)
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[rgb(var(--surface-tertiary))]">
                <div
                  className="h-2.5 rounded-full bg-gradient-to-r from-[rgb(var(--brand))] to-[rgb(var(--accent))]"
                  style={{ width: `${stat.avg}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
