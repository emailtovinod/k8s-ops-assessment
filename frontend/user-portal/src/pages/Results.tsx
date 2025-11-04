import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline'
import { exportSectionToPDF } from '../lib/pdf'

const radarData = [
  {
    category: 'Infrastructure',
    score: 85,
    fullMark: 100,
  },
  {
    category: 'Security',
    score: 72,
    fullMark: 100,
  },
  {
    category: 'Observability',
    score: 68,
    fullMark: 100,
  },
  {
    category: 'Automation',
    score: 55,
    fullMark: 100,
  },
  {
    category: 'Reliability',
    score: 78,
    fullMark: 100,
  },
]

const barData = [
  { name: 'Infrastructure', Current: 85, Target: 95 },
  { name: 'Security', Current: 72, Target: 90 },
  { name: 'Observability', Current: 68, Target: 85 },
  { name: 'Automation', Current: 55, Target: 80 },
  { name: 'Reliability', Current: 78, Target: 92 },
]

const recommendations = [
  {
    priority: 'High',
    category: 'Automation',
    title: 'Implement GitOps Workflow',
    description: 'Transition to a GitOps-based deployment strategy using ArgoCD or Flux for better traceability and automated rollbacks.',
  },
  {
    priority: 'High',
    category: 'Observability',
    title: 'Enable Distributed Tracing',
    description: 'Implement OpenTelemetry for end-to-end tracing across your microservices to improve debugging capabilities.',
  },
  {
    priority: 'Medium',
    category: 'Security',
    title: 'Enhance RBAC Policies',
    description: 'Move to policy-as-code for RBAC management with automated enforcement and compliance verification.',
  },
]

export function Results() {
  const { id } = useParams<{ id: string }>()
  const [isExporting, setIsExporting] = useState(false)

  const handleExportPDF = async () => {
    setIsExporting(true)
    try {
      await exportSectionToPDF('results-content', `assessment-results-${id}`)
    } catch (error) {
      console.error('Failed to export PDF:', error)
      alert('Failed to export PDF. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  const overallScore = Math.round(
    radarData.reduce((sum, item) => sum + item.score, 0) / radarData.length
  )

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      {/* Header with Export Button */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[rgb(var(--text))]">Assessment Results</h1>
          <p className="mt-2 text-sm text-[rgb(var(--text-muted))]">
            Assessment ID: {id} • Completed on {new Date().toLocaleDateString()}
          </p>
        </div>
        <Button onClick={handleExportPDF} disabled={isExporting}>
          <ArrowDownTrayIcon className="mr-2 h-5 w-5" />
          {isExporting ? 'Exporting...' : 'Export PDF'}
        </Button>
      </div>

      {/* Results Content - This section will be exported to PDF */}
      <div id="results-content" className="space-y-8 bg-[rgb(var(--background))] p-6">
        {/* Overall Score Card */}
        <Card variant="elevated" className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--brand))]/10">
          <CardBody>
            <div className="flex flex-col items-center justify-center py-8">
              <p className="text-sm font-semibold uppercase tracking-wider text-[rgb(var(--brand-light))]">
                Overall Maturity Score
              </p>
              <p className="mt-4 text-7xl font-bold text-[rgb(var(--brand-light))]">{overallScore}</p>
              <p className="mt-2 text-lg text-[rgb(var(--text-muted))]">out of 100</p>
              <p className="mt-4 max-w-md text-center text-sm text-[rgb(var(--text-secondary))]">
                Your organization demonstrates strong foundation in infrastructure and reliability,
                with opportunities for growth in automation and observability.
              </p>
            </div>
          </CardBody>
        </Card>

        {/* Charts Section */}
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Radar Chart */}
          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold text-[rgb(var(--text))]">Maturity Radar</h2>
              <p className="mt-1 text-sm text-[rgb(var(--text-muted))]">
                Visual representation of your scores across all categories
              </p>
            </CardHeader>
            <CardBody>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgb(var(--border-subtle))" />
                  <PolarAngleAxis
                    dataKey="category"
                    tick={{ fill: 'rgb(var(--text-secondary))', fontSize: 12 }}
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 100]}
                    tick={{ fill: 'rgb(var(--text-muted))', fontSize: 10 }}
                  />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="rgb(var(--brand))"
                    fill="rgb(var(--brand))"
                    fillOpacity={0.3}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>

          {/* Bar Chart */}
          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold text-[rgb(var(--text))]">Current vs Target</h2>
              <p className="mt-1 text-sm text-[rgb(var(--text-muted))]">
                Compare your current scores with recommended target levels
              </p>
            </CardHeader>
            <CardBody>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: 'rgb(var(--text-secondary))', fontSize: 11 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: 'rgb(var(--text-muted))', fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgb(var(--surface))',
                      border: '1px solid rgb(var(--border))',
                      borderRadius: '8px',
                    }}
                    labelStyle={{ color: 'rgb(var(--text))' }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', color: 'rgb(var(--text-secondary))' }}
                  />
                  <Bar dataKey="Current" fill="rgb(var(--brand))" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="Target" fill="rgb(var(--accent))" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>
        </div>

        {/* Detailed Scores */}
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold text-[rgb(var(--text))]">Category Scores</h2>
          </CardHeader>
          <CardBody>
            <div className="space-y-6">
              {radarData.map((item) => (
                <div key={item.category}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-[rgb(var(--text))]">{item.category}</span>
                    <span className="text-sm font-semibold text-[rgb(var(--brand-light))]">
                      {item.score} / {item.fullMark}
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-[rgb(var(--surface-tertiary))]">
                    <div
                      className="h-3 rounded-full bg-gradient-to-r from-[rgb(var(--brand))] to-[rgb(var(--accent))]"
                      style={{ width: `${item.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        {/* Recommendations */}
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold text-[rgb(var(--text))]">Top Recommendations</h2>
            <p className="mt-1 text-sm text-[rgb(var(--text-muted))]">
              Prioritized actions to improve your Kubernetes maturity
            </p>
          </CardHeader>
          <CardBody>
            <div className="space-y-4">
              {recommendations.map((rec, index) => (
                <div
                  key={index}
                  className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-5"
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        rec.priority === 'High'
                          ? 'bg-[rgb(var(--error))]/10 text-[rgb(var(--error-light))]'
                          : 'bg-[rgb(var(--warning))]/10 text-[rgb(var(--warning))]'
                      }`}
                    >
                      {rec.priority}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[rgb(var(--text-muted))]">
                          {rec.category}
                        </span>
                      </div>
                      <h3 className="mt-1 text-lg font-semibold text-[rgb(var(--text))]">
                        {rec.title}
                      </h3>
                      <p className="mt-2 text-sm text-[rgb(var(--text-secondary))]">
                        {rec.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
