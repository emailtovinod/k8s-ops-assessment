import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useState } from 'react'

const registerSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Please enter a valid email address'),
    organizationName: z.string().min(2, 'Organization name must be at least 2 characters'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
    confirmPassword: z.string(),
    agreeToTerms: z.boolean().refine((val) => val === true, {
      message: 'You must accept the terms and conditions',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

type RegisterFormData = z.infer<typeof registerSchema>

export function Register() {
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  const password = watch('password', '')

  const getPasswordStrength = () => {
    let strength = 0
    if (password.length >= 8) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/[a-z]/.test(password)) strength++
    if (/[0-9]/.test(password)) strength++
    if (/[^A-Za-z0-9]/.test(password)) strength++
    return strength
  }

  const passwordStrength = getPasswordStrength()
  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong']
  const strengthColors = ['', 'bg-[rgb(var(--error))]', 'bg-[rgb(var(--warning))]', 'bg-[rgb(var(--accent))]', 'bg-[rgb(var(--success))]', 'bg-[rgb(var(--success))]']

  const onSubmit = async (data: RegisterFormData) => {
    setSubmitError(null)

    try {
      const response = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          password: data.password,
          organizationName: data.organizationName,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || result.message || 'Registration failed')
      }

      console.log('Registration successful:', result)
      // Navigate to dashboard or login page after successful registration
      // For now, redirect to login as per typical flow, or dashboard if auto-logged in
      navigate('/login')
    } catch (error) {
      console.error('Registration error:', error)
      setSubmitError(error instanceof Error ? error.message : 'An unexpected error occurred')
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-6 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-[rgb(var(--text))]">Create Account</h1>
          <p className="mt-2 text-sm text-[rgb(var(--text-muted))]">
            Join us to start your K8s maturity assessment
          </p>
        </div>

        {submitError && (
          <div className="mb-6 p-4 rounded-lg bg-[rgb(var(--error))]/10 border border-[rgb(var(--error))]/20 text-[rgb(var(--error))] text-sm">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-5">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2"
              >
                Full name
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                className={`w-full rounded-lg border px-4 py-2.5 text-[rgb(var(--text))] bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  errors.name
                    ? 'border-[rgb(var(--error))] focus:ring-[rgb(var(--error))]'
                    : 'border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))]'
                }`}
                {...register('name')}
                aria-invalid={errors.name ? 'true' : 'false'}
                aria-describedby={errors.name ? 'name-error' : undefined}
              />
              {errors.name && (
                <p id="name-error" className="mt-1.5 text-sm text-[rgb(var(--error))]" role="alert">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                className={`w-full rounded-lg border px-4 py-2.5 text-[rgb(var(--text))] bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  errors.email
                    ? 'border-[rgb(var(--error))] focus:ring-[rgb(var(--error))]'
                    : 'border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))]'
                }`}
                {...register('email')}
                aria-invalid={errors.email ? 'true' : 'false'}
                aria-describedby={errors.email ? 'email-error' : undefined}
              />
              {errors.email && (
                <p id="email-error" className="mt-1.5 text-sm text-[rgb(var(--error))]" role="alert">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="organizationName"
                className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2"
              >
                Organization Name
              </label>
              <input
                id="organizationName"
                type="text"
                autoComplete="organization"
                className={`w-full rounded-lg border px-4 py-2.5 text-[rgb(var(--text))] bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  errors.organizationName
                    ? 'border-[rgb(var(--error))] focus:ring-[rgb(var(--error))]'
                    : 'border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))]'
                }`}
                {...register('organizationName')}
                aria-invalid={errors.organizationName ? 'true' : 'false'}
                aria-describedby={errors.organizationName ? 'organization-error' : undefined}
              />
              {errors.organizationName && (
                <p id="organization-error" className="mt-1.5 text-sm text-[rgb(var(--error))]" role="alert">
                  {errors.organizationName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                className={`w-full rounded-lg border px-4 py-2.5 text-[rgb(var(--text))] bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  errors.password
                    ? 'border-[rgb(var(--error))] focus:ring-[rgb(var(--error))]'
                    : 'border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))]'
                }`}
                {...register('password')}
                aria-invalid={errors.password ? 'true' : 'false'}
                aria-describedby={errors.password ? 'password-error password-strength' : 'password-strength'}
              />
              {password && (
                <div id="password-strength" className="mt-2" aria-live="polite">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <div
                        key={level}
                        className={`h-1 flex-1 rounded-full transition ${
                          level <= passwordStrength ? strengthColors[passwordStrength] : 'bg-[rgb(var(--surface-tertiary))]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-[rgb(var(--text-muted))]">
                    Strength: {strengthLabels[passwordStrength]}
                  </p>
                </div>
              )}
              {errors.password && (
                <p id="password-error" className="mt-1.5 text-sm text-[rgb(var(--error))]" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2"
              >
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                className={`w-full rounded-lg border px-4 py-2.5 text-[rgb(var(--text))] bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  errors.confirmPassword
                    ? 'border-[rgb(var(--error))] focus:ring-[rgb(var(--error))]'
                    : 'border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))]'
                }`}
                {...register('confirmPassword')}
                aria-invalid={errors.confirmPassword ? 'true' : 'false'}
                aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
              />
              {errors.confirmPassword && (
                <p id="confirmPassword-error" className="mt-1.5 text-sm text-[rgb(var(--error))]" role="alert">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-start">
                <input
                  id="agreeToTerms"
                  type="checkbox"
                  className={`mt-1 h-4 w-4 rounded border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))] ${
                    errors.agreeToTerms ? 'border-[rgb(var(--error))]' : ''
                  }`}
                  {...register('agreeToTerms')}
                  aria-invalid={errors.agreeToTerms ? 'true' : 'false'}
                  aria-describedby={errors.agreeToTerms ? 'terms-error' : undefined}
                />
                <label htmlFor="agreeToTerms" className="ml-2 text-sm text-[rgb(var(--text-secondary))]">
                  I agree to the{' '}
                  <a href="#terms" className="font-medium text-[rgb(var(--brand-light))] hover:text-[rgb(var(--brand))]">
                    Terms and Conditions
                  </a>{' '}
                  and{' '}
                  <a href="#privacy" className="font-medium text-[rgb(var(--brand-light))] hover:text-[rgb(var(--brand))]">
                    Privacy Policy
                  </a>
                </label>
              </div>
              {errors.agreeToTerms && (
                <p id="terms-error" className="mt-1.5 text-sm text-[rgb(var(--error))]" role="alert">
                  {errors.agreeToTerms.message}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </Button>
          </div>
        </form>

        <p className="mt-6 text-center text-sm text-[rgb(var(--text-muted))]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-[rgb(var(--brand-light))] hover:text-[rgb(var(--brand))] transition"
          >
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  )
}
