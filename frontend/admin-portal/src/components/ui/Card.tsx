import React from 'react'

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'bordered'
}

export function Card({ children, variant = 'default', className = '', ...props }: CardProps) {
  const baseStyles = 'rounded-[var(--radius-xl)] bg-[rgb(var(--surface))]'
  
  const variantStyles = {
    default: 'border border-[rgb(var(--border))]',
    elevated: 'shadow-lg border border-[rgb(var(--border))]',
    bordered: 'border-2 border-[rgb(var(--border-subtle))]'
  }

  return (
    <div className={`${baseStyles} ${variantStyles[variant]} ${className}`} {...props}>
      {children}
    </div>
  )
}

export function CardHeader({ children, className = '', ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`px-6 py-5 border-b border-[rgb(var(--border))] ${className}`} {...props}>
      {children}
    </div>
  )
}

export function CardBody({ children, className = '', ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`px-6 py-5 ${className}`} {...props}>
      {children}
    </div>
  )
}

export function CardFooter({ children, className = '', ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`px-6 py-5 border-t border-[rgb(var(--border))] ${className}`} {...props}>
      {children}
    </div>
  )
}
