import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'

type MaturityLevel = 'A' | 'B' | 'C' | 'D'

interface Question {
  id: string
  category: string
  question: string
  options: {
    level: MaturityLevel
    label: string
    description: string
  }[]
}

const mockQuestions: Question[] = [
  {
    id: '1',
    category: 'Infrastructure & Deployment',
    question: 'How does your organization manage Kubernetes cluster provisioning?',
    options: [
      {
        level: 'A',
        label: 'Manual Setup',
        description: 'Manual cluster creation with limited documentation',
      },
      {
        level: 'B',
        label: 'Scripted Provisioning',
        description: 'Basic automation using scripts and configuration files',
      },
      {
        level: 'C',
        label: 'Infrastructure as Code',
        description: 'Terraform/Pulumi with version control and peer review',
      },
      {
        level: 'D',
        label: 'Full Automation',
        description: 'GitOps-driven with self-service portals and compliance gates',
      },
    ],
  },
  {
    id: '2',
    category: 'Security & Compliance',
    question: 'How are RBAC policies managed in your Kubernetes clusters?',
    options: [
      {
        level: 'A',
        label: 'Ad-hoc Permissions',
        description: 'Permissions granted on request without formal process',
      },
      {
        level: 'B',
        label: 'Basic RBAC',
        description: 'Defined roles but manual assignment process',
      },
      {
        level: 'C',
        label: 'Centralized RBAC',
        description: 'Centralized management with audit trails',
      },
      {
        level: 'D',
        label: 'Automated RBAC',
        description: 'Policy-as-code with automated enforcement and attestation',
      },
    ],
  },
  {
    id: '3',
    category: 'Observability & Monitoring',
    question: 'What level of observability do you have for your Kubernetes workloads?',
    options: [
      {
        level: 'A',
        label: 'Basic Logging',
        description: 'Application logs with manual troubleshooting',
      },
      {
        level: 'B',
        label: 'Metrics Collection',
        description: 'Prometheus metrics with basic dashboards',
      },
      {
        level: 'C',
        label: 'Full Observability',
        description: 'Logs, metrics, and traces with correlation',
      },
      {
        level: 'D',
        label: 'AIOps Integration',
        description: 'Automated anomaly detection and intelligent alerting',
      },
    ],
  },
  {
    id: '4',
    category: 'Automation & GitOps',
    question: 'How are application deployments handled in your organization?',
    options: [
      {
        level: 'A',
        label: 'Manual Deployment',
        description: 'kubectl apply with manual verification',
      },
      {
        level: 'B',
        label: 'CI/CD Pipeline',
        description: 'Automated builds with manual approval for deployment',
      },
      {
        level: 'C',
        label: 'GitOps Workflow',
        description: 'ArgoCD/Flux with automated sync and rollback',
      },
      {
        level: 'D',
        label: 'Progressive Delivery',
        description: 'Canary deployments with automated rollback based on SLOs',
      },
    ],
  },
]

export function AssessmentWizard() {
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, MaturityLevel>>({})

  const currentQuestion = mockQuestions[currentStep]
  const totalSteps = mockQuestions.length
  const progress = ((currentStep + 1) / totalSteps) * 100

  const handleOptionSelect = (level: MaturityLevel) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: level,
    }))
  }

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep((prev) => prev + 1)
    } else {
      // Submit assessment
      console.log('Assessment completed:', answers)
      navigate('/results/123')
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1)
    }
  }

  const canProceed = answers[currentQuestion.id] !== undefined

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      {/* Progress Header */}
      <div className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium text-[rgb(var(--text-secondary))]">
            Question {currentStep + 1} of {totalSteps}
          </span>
          <span className="text-sm font-medium text-[rgb(var(--brand-light))]">
            {Math.round(progress)}% Complete
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[rgb(var(--surface-tertiary))]">
          <div
            className="h-2 rounded-full bg-gradient-to-r from-[rgb(var(--brand))] to-[rgb(var(--accent))] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Category Badge */}
      <div className="mb-6">
        <span className="inline-block rounded-full bg-[rgb(var(--brand))]/10 px-4 py-1.5 text-sm font-semibold text-[rgb(var(--brand-light))]">
          {currentQuestion.category}
        </span>
      </div>

      {/* Question */}
      <Card className="mb-8 p-8">
        <h2 className="text-2xl font-bold text-[rgb(var(--text))]">{currentQuestion.question}</h2>
        <p className="mt-3 text-sm text-[rgb(var(--text-muted))]">
          Select the option that best describes your current maturity level
        </p>
      </Card>

      {/* Options */}
      <div className="space-y-4">
        {currentQuestion.options.map((option) => {
          const isSelected = answers[currentQuestion.id] === option.level
          return (
            <button
              key={option.level}
              onClick={() => handleOptionSelect(option.level)}
              className={`w-full rounded-xl border-2 p-6 text-left transition ${
                isSelected
                  ? 'border-[rgb(var(--brand))] bg-[rgb(var(--brand))]/5'
                  : 'border-[rgb(var(--border))] hover:border-[rgb(var(--border-subtle))] hover:bg-[rgb(var(--surface-secondary))]'
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-2 font-semibold transition ${
                    isSelected
                      ? 'border-[rgb(var(--brand))] bg-[rgb(var(--brand))] text-white'
                      : 'border-[rgb(var(--border-subtle))] text-[rgb(var(--text-muted))]'
                  }`}
                >
                  {option.level}
                </div>
                <div className="flex-1">
                  <h3
                    className={`text-lg font-semibold ${
                      isSelected ? 'text-[rgb(var(--brand-light))]' : 'text-[rgb(var(--text))]'
                    }`}
                  >
                    {option.label}
                  </h3>
                  <p className="mt-1 text-sm text-[rgb(var(--text-secondary))]">{option.description}</p>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Navigation */}
      <div className="mt-10 flex items-center justify-between">
        <Button variant="secondary" onClick={handleBack} disabled={currentStep === 0}>
          <ChevronLeftIcon className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button onClick={handleNext} disabled={!canProceed}>
          {currentStep < totalSteps - 1 ? (
            <>
              Next
              <ChevronRightIcon className="ml-2 h-4 w-4" />
            </>
          ) : (
            'Complete Assessment'
          )}
        </Button>
      </div>
    </div>
  )
}
