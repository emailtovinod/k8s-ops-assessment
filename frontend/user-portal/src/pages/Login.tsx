import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

type LoginFormData = z.infer<typeof loginSchema>

export function Login() {
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))
    console.log('Login data:', data)
    // Navigate to dashboard after successful login
    navigate('/')
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-6 py-12">
      <Card className="w-full max-w-md p-8">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-[rgb(var(--text))]">Welcome Back</h1>
          <p className="mt-2 text-sm text-[rgb(var(--text-muted))]">
            Sign in to continue to your assessment
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-5">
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
                htmlFor="password"
                className="block text-sm font-medium text-[rgb(var(--text-secondary))] mb-2"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                className={`w-full rounded-lg border px-4 py-2.5 text-[rgb(var(--text))] bg-[rgb(var(--surface-secondary))] transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                  errors.password
                    ? 'border-[rgb(var(--error))] focus:ring-[rgb(var(--error))]'
                    : 'border-[rgb(var(--border-subtle))] focus:ring-[rgb(var(--brand))]'
                }`}
                {...register('password')}
                aria-invalid={errors.password ? 'true' : 'false'}
                aria-describedby={errors.password ? 'password-error' : undefined}
              />
              {errors.password && (
                <p id="password-error" className="mt-1.5 text-sm text-[rgb(var(--error))]" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 rounded border-[rgb(var(--border-subtle))] text-[rgb(var(--brand))] focus:ring-[rgb(var(--brand))]"
                />
                <label htmlFor="remember-me" className="ml-2 text-sm text-[rgb(var(--text-secondary))]">
                  Remember me
                </label>
              </div>

              <a
                href="#forgot"
                className="text-sm font-medium text-[rgb(var(--brand-light))] hover:text-[rgb(var(--brand))] transition"
              >
                Forgot password?
              </a>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </div>
        </form>

        <p className="mt-6 text-center text-sm text-[rgb(var(--text-muted))]">
          Don't have an account?{' '}
          <Link
            to="/register"
            className="font-medium text-[rgb(var(--brand-light))] hover:text-[rgb(var(--brand))] transition"
          >
            Sign up
          </Link>
        </p>
      </Card>
    </div>
  )
}
