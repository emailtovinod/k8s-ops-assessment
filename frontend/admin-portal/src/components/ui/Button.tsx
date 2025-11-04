import React from 'react'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const baseStyles = 'inline-flex items-center justify-center font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'
  
  const variantStyles = {
    primary: 'bg-[rgb(var(--brand))] text-white hover:bg-[rgb(var(--brand-hover))] focus:ring-[rgb(var(--brand))]',
    secondary: 'border border-[rgb(var(--border-subtle))] bg-[rgb(var(--surface))] text-[rgb(var(--text))] hover:bg-[rgb(var(--surface-secondary))] focus:ring-[rgb(var(--border-subtle))]',
    ghost: 'text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--surface-secondary))] focus:ring-[rgb(var(--border))]',
    danger: 'bg-[rgb(var(--error))] text-white hover:bg-[rgb(var(--error-light))] focus:ring-[rgb(var(--error))]'
  }
  
  const sizeStyles = {
    sm: 'text-sm px-3 py-1.5 rounded-lg',
    md: 'text-sm px-4 py-2 rounded-xl',
    lg: 'text-base px-6 py-3 rounded-xl'
  }

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  )
}
