import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card, CardBody, CardHeader } from '../components/ui/Card'

const questionSchema = z.object({
  category: z.string().min(1, 'Category is required'),
  question: z.string().min(10, 'Question must be at least 10 characters'),
  optionA: z.object({
    label: z.string().min(1, 'Label is required'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
  }),
  optionB: z.object({
    label: z.string().min(1, 'Label is required'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
  }),
  optionC: z.object({
    label: z.string().min(1, 'Label is required'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
  }),
  optionD: z.object({
    label: z.string().min(1, 'Label is required'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
  }),
})

type QuestionFormData = z.infer<typeof questionSchema>

const categories = ['Infrastructure', 'Security', 'Observability', 'Automation', 'Reliability']

const defaultValues: QuestionFormData = {
  category: 'Infrastructure',
  question: '',
  optionA: { label: '', description: '' },
  optionB: { label: '', description: '' },
  optionC: { label: '', description: '' },
  optionD: { label: '', description: '' },
}

export function QuestionEditor() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isEditMode = id !== 'new'

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<QuestionFormData>({
    resolver: zodResolver(questionSchema),
    defaultValues: isEditMode
      ? {
          category: 'Infrastructure',
          question: 'How does your organization handle deployment automation?',
          optionA: {
            label: 'Manual Deployment',
            description: 'kubectl apply with manual verification and documentation',
          },
          optionB: {
            label: 'CI/CD Pipeline',
            description: 'Automated builds with manual approval gates for production',
          },
          optionC: {
            label: 'GitOps Workflow',
            description: 'ArgoCD or Flux with automated sync and rollback capabilities',
          },
          optionD: {
            label: 'Progressive Delivery',
            description: 'Canary deployments with automated rollback based on SLO metrics',
          },
        }
      : defaultValues,
  })

  const onSubmit = async (data: QuestionFormData) => {
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))
    console.log('Question data:', data)
    navigate('/admin/questions')
  }

  const renderOption = (level: 'A' | 'B' | 'C' | 'D', maturityLevel: string) => {
    const optionKey = `option${level}` as 'optionA' | 'optionB' | 'optionC' | 'optionD'
    const labelPath = `${optionKey}.label` as const
    const descPath = `${optionKey}.description` as const
    const optionErrors = errors[optionKey]
    const labelError = optionErrors && 'label' in optionErrors ? optionErrors.label : undefined
    const descError = optionErrors && 'description' in optionErrors ? optionErrors.description : undefined
    
    return (
      <Card key={level} className="p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[rgb(var(--brand))] bg-[rgb(var(--brand))]/10 font-semibold text-[rgb(var(--brand-light))]">
            {level}
          </div>
          <div>
            <h3 className="font-semibold text-[rgb(var(--text))]">Option {level}</h3>
            <p className="text-xs text-[rgb(var(--text-muted))]">{maturityLevel}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor={labelPath}
              className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2"
            >
              Label
            </label>
            <input
              id={labelPath}
              type="text"
              className={`w-full rounded-lg border px-4 py-2.5 text-[rgb(var(--text))] bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                labelError
                  ? 'border-[rgb(var(--error))] focus:ring-[rgb(var(--error))]'
                  : 'border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))]'
              }`}
              {...register(labelPath)}
              aria-invalid={labelError ? 'true' : 'false'}
              aria-describedby={labelError ? `${optionKey}-label-error` : undefined}
            />
            {labelError && (
              <p
                id={`${optionKey}-label-error`}
                className="mt-1.5 text-sm text-[rgb(var(--error))]"
                role="alert"
              >
                {labelError.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={descPath}
              className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2"
            >
              Description
            </label>
            <textarea
              id={descPath}
              rows={3}
              className={`w-full rounded-lg border px-4 py-2.5 text-[rgb(var(--text))] bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                descError
                  ? 'border-[rgb(var(--error))] focus:ring-[rgb(var(--error))]'
                  : 'border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))]'
              }`}
              {...register(descPath)}
              aria-invalid={descError ? 'true' : 'false'}
              aria-describedby={descError ? `${optionKey}-desc-error` : undefined}
            />
            {descError && (
              <p
                id={`${optionKey}-desc-error`}
                className="mt-1.5 text-sm text-[rgb(var(--error))]"
                role="alert"
              >
                {descError.message}
              </p>
            )}
          </div>
        </div>
      </Card>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-[rgb(var(--text))]">
          {isEditMode ? 'Edit Question' : 'New Question'}
        </h1>
        <p className="mt-2 text-sm text-[rgb(var(--text-muted))]">
          {isEditMode ? `Editing question ${id}` : 'Create a new assessment question with maturity levels'}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {/* Question Details */}
        <Card>
          <CardHeader>
            <h2 className="text-xl font-semibold text-[rgb(var(--text))]">Question Details</h2>
          </CardHeader>
          <CardBody>
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="category"
                  className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2"
                >
                  Category
                </label>
                <select
                  id="category"
                  className={`w-full rounded-lg border px-4 py-2.5 text-[rgb(var(--text))] bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    errors.category
                      ? 'border-[rgb(var(--error))] focus:ring-[rgb(var(--error))]'
                      : 'border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))]'
                  }`}
                  {...register('category')}
                  aria-invalid={errors.category ? 'true' : 'false'}
                  aria-describedby={errors.category ? 'category-error' : undefined}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p id="category-error" className="mt-1.5 text-sm text-[rgb(var(--error))]" role="alert">
                    {errors.category.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="question"
                  className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2"
                >
                  Question Text
                </label>
                <textarea
                  id="question"
                  rows={3}
                  className={`w-full rounded-lg border px-4 py-2.5 text-[rgb(var(--text))] bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    errors.question
                      ? 'border-[rgb(var(--error))] focus:ring-[rgb(var(--error))]'
                      : 'border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))]'
                  }`}
                  {...register('question')}
                  aria-invalid={errors.question ? 'true' : 'false'}
                  aria-describedby={errors.question ? 'question-error' : undefined}
                  placeholder="How does your organization..."
                />
                {errors.question && (
                  <p id="question-error" className="mt-1.5 text-sm text-[rgb(var(--error))]" role="alert">
                    {errors.question.message}
                  </p>
                )}
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Maturity Model Options */}
        <div>
          <h2 className="mb-4 text-xl font-semibold text-[rgb(var(--text))]">
            Maturity Model Options (A–D)
          </h2>
          <p className="mb-6 text-sm text-[rgb(var(--text-muted))]">
            Define four options representing increasing maturity levels from basic (A) to advanced (D)
          </p>
          <div className="space-y-4">
            {renderOption('A', 'Level 1: Initial / Ad-hoc')}
            {renderOption('B', 'Level 2: Managed / Repeatable')}
            {renderOption('C', 'Level 3: Defined / Standardized')}
            {renderOption('D', 'Level 4: Optimized / Automated')}
          </div>
        </div>

        {/* Actions */}
        <Card className="p-6">
          <div className="flex gap-4">
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Saving...' : isEditMode ? 'Update Question' : 'Create Question'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/admin/questions')}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </Card>
      </form>
    </div>
  )
}
