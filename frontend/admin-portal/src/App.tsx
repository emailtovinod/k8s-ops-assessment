import { useMemo } from 'react'

type Metric = {
  label: string
  value: string
  trend: string
  change: string
}

type AuditEvent = {
  id: number
  actor: string
  action: string
  resource: string
  timestamp: string
  status: 'Success' | 'Failure'
}

type AccessRequest = {
  id: number
  name: string
  role: string
  requested: string
  justification: string
}

function App() {
  const metrics: Metric[] = useMemo(
    () => [
      {
        label: 'Cluster Coverage',
        value: '92%',
        trend: 'Up 4.3% from last week',
        change: '+4.3%'
      },
      {
        label: 'Policy Compliance',
        value: '98%',
        trend: 'All CIS benchmarks satisfied',
        change: '0 critical drift'
      },
      {
        label: 'Automation Index',
        value: '76%',
        trend: '13 playbooks executed in the past 24h',
        change: '+2 playbooks'
      }
    ],
    []
  )

  const auditLog: AuditEvent[] = useMemo(
    () => [
      {
        id: 1,
        actor: 'svc-deployer',
        action: 'Applied policy set',
        resource: 'prod-cluster01',
        timestamp: '2 minutes ago',
        status: 'Success'
      },
      {
        id: 2,
        actor: 'alex.lee',
        action: 'Updated network baseline',
        resource: 'staging-cluster02',
        timestamp: '17 minutes ago',
        status: 'Success'
      },
      {
        id: 3,
        actor: 'security-bot',
        action: 'Quarantined pod',
        resource: 'prod-cluster03',
        timestamp: '28 minutes ago',
        status: 'Success'
      },
      {
        id: 4,
        actor: 'unknown',
        action: 'Failed login attempt',
        resource: 'admin-portal',
        timestamp: '41 minutes ago',
        status: 'Failure'
      }
    ],
    []
  )

  const accessRequests: AccessRequest[] = useMemo(
    () => [
      {
        id: 1,
        name: 'Priya Desai',
        role: 'SRE - On-call',
        requested: '15 minutes ago',
        justification: 'Emergency fix for ingress controller cert rotation'
      },
      {
        id: 2,
        name: 'Diego Ramirez',
        role: 'Platform Engineer',
        requested: '38 minutes ago',
        justification: 'Scheduled upgrade for ArgoCD controllers'
      }
    ],
    []
  )

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-lg font-bold">
              KA
            </span>
            <div>
              <p className="text-lg font-semibold">K8s Operations Control Center</p>
              <p className="text-sm text-slate-400">Administrator Console</p>
            </div>
          </div>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <a href="#overview" className="text-indigo-300 hover:text-indigo-200">
              Overview
            </a>
            <a href="#clusters" className="text-slate-300 hover:text-white">
              Clusters
            </a>
            <a href="#security" className="text-slate-300 hover:text-white">
              Security Posture
            </a>
            <a href="#automation" className="text-slate-300 hover:text-white">
              Automation
            </a>
          </nav>
          <div className="flex items-center gap-4">
            <button className="hidden rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-indigo-400 hover:text-white md:block">
              Zero Trust Mode
            </button>
            <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-2 text-left">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500" />
              <div>
                <p className="text-xs text-slate-400">Signed in as</p>
                <p className="text-sm font-semibold">morgan.chen@company.dev</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10">
        <section
          id="overview"
          className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-8"
        >
          <div className="absolute -right-12 -top-10 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="absolute -bottom-16 left-6 h-36 w-36 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="relative grid gap-10 md:grid-cols-[1.2fr,1fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-indigo-300">
                Secure Admin Workspace
              </p>
              <h1 className="mt-3 text-3xl font-bold text-white md:text-4xl">
                Real-time control for every Kubernetes environment
              </h1>
              <p className="mt-4 max-w-2xl text-base text-slate-300">
                Monitor fleet health, enforce guardrails, and approve automation with built-in governance.
                This dashboard surfaces actionable intelligence while keeping least-privilege workflows front and center.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-200">
                <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/40 bg-indigo-500/10 px-4 py-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Continuous Policy Sync
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-4 py-2">
                  <span className="h-2 w-2 rounded-full bg-cyan-300" />
                  RBAC Guardrails
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-fuchsia-400/40 bg-fuchsia-500/10 px-4 py-2">
                  <span className="h-2 w-2 rounded-full bg-fuchsia-300" />
                  Audit-ready Evidence
                </span>
              </div>
            </div>
            <div className="grid gap-4">
              {metrics.map((metric) => (
                <div key={metric.label} className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5 shadow-xl shadow-indigo-900/10">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-400">{metric.label}</p>
                    <span className="text-xs text-emerald-400">{metric.change}</span>
                  </div>
                  <p className="mt-3 text-3xl font-semibold text-white">{metric.value}</p>
                  <p className="text-sm text-slate-400">{metric.trend}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-12 grid gap-8 lg:grid-cols-[2fr,1fr]">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">Policy Enforcement Snapshot</h2>
                <p className="text-sm text-slate-400">
                  Guardrails mapped against each cluster with automated remediation enabled by default.
                </p>
              </div>
              <button className="rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/20">
                Manage Policies
              </button>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {["Production", "Staging", "Development"].map((tier) => (
                <div key={tier} className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
                  <p className="text-sm font-semibold text-slate-400">{tier} clusters</p>
                  <p className="mt-4 text-3xl font-bold text-white">{tier === 'Production' ? '12' : tier === 'Staging' ? '6' : '9'}</p>
                  <p className="mt-2 text-sm text-slate-400">{tier === 'Production' ? '100% policy coverage' : tier === 'Staging' ? '96% policy coverage' : '91% policy coverage'}</p>
                  <div className="mt-4 flex items-center gap-2 text-xs font-medium">
                    <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    {tier === 'Development' ? '2 pending remediation items' : 'All guardrails satisfied'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6">
              <h3 className="text-lg font-semibold text-white">Security Controls</h3>
              <ul className="mt-4 space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-3">
                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  Enforce hardware security keys and session anomaly detection for privileged roles.
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-cyan-400" />
                  Mandatory approval flow for cluster-level changes with full audit capture.
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-fuchsia-400" />
                  Policy-as-code validated through signed pipelines before promotion to production.
                </li>
              </ul>
              <button className="mt-6 w-full rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-indigo-400 hover:text-white">
                Review Security Baselines
              </button>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6">
              <h3 className="text-lg font-semibold text-white">Privileged Access Requests</h3>
              <div className="mt-4 space-y-4">
                {accessRequests.map((request) => (
                  <div key={request.id} className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-white">{request.name}</p>
                        <p className="text-xs text-slate-400">{request.role}</p>
                      </div>
                      <span className="text-xs text-slate-400">{request.requested}</span>
                    </div>
                    <p className="mt-3 text-sm text-slate-300">{request.justification}</p>
                    <div className="mt-4 flex gap-2 text-sm">
                      <button className="flex-1 rounded-lg border border-emerald-500/60 bg-emerald-500/10 px-3 py-2 font-semibold text-emerald-200 transition hover:bg-emerald-500/20">
                        Approve
                      </button>
                      <button className="flex-1 rounded-lg border border-rose-500/60 bg-rose-500/10 px-3 py-2 font-semibold text-rose-200 transition hover:bg-rose-500/20">
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-12 rounded-3xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white">Real-time Audit Log</h2>
              <p className="text-sm text-slate-400">
                Immutable trail of administrative actions with anomaly detection indicators.
              </p>
            </div>
            <div className="flex gap-3 text-sm">
              <button className="rounded-lg border border-slate-700 px-4 py-2 font-semibold text-slate-200 transition hover:border-indigo-400 hover:text-white">
                Export JSON
              </button>
              <button className="rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 font-semibold text-indigo-200 transition hover:bg-indigo-500/20">
                Configure SIEM Stream
              </button>
            </div>
          </div>
          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800">
            <table className="min-w-full divide-y divide-slate-800 text-left text-sm">
              <thead className="bg-slate-950/60 text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Actor
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Action
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Resource
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Timestamp
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {auditLog.map((event) => (
                  <tr key={event.id} className="bg-slate-950/40 hover:bg-slate-950/70">
                    <td className="px-4 py-3 font-medium text-white">{event.actor}</td>
                    <td className="px-4 py-3 text-slate-300">{event.action}</td>
                    <td className="px-4 py-3 text-slate-300">{event.resource}</td>
                    <td className="px-4 py-3 text-slate-400">{event.timestamp}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                          event.status === 'Success'
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : 'bg-rose-500/10 text-rose-300'
                        }`}
                      >
                        {event.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
