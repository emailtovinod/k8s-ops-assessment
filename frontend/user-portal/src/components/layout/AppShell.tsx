import { Fragment, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Dialog, Transition } from '@headlessui/react'
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline'
import { ThemeToggle } from '../ui/ThemeToggle'

const navigation = [
  { name: 'Dashboard', href: '/' },
  { name: 'Assessment', href: '/assessment/start' },
  { name: 'Results', href: '/results/123' },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="min-h-screen bg-[rgb(var(--background))] text-[rgb(var(--text))]">
      <header className="sticky top-0 z-40 border-b border-[rgb(var(--border))] bg-[rgb(var(--surface))]/70 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[rgb(var(--brand))] to-[rgb(var(--accent))] text-lg font-bold text-white">
              KA
            </span>
            <div>
              <p className="text-lg font-semibold text-[rgb(var(--text))]">K8s Maturity Assessment</p>
              <p className="text-sm text-[rgb(var(--text-muted))]">User Portal</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href || 
                (item.href !== '/' && location.pathname.startsWith(item.href))
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`transition-colors ${
                    isActive
                      ? 'text-[rgb(var(--brand-light))]'
                      : 'text-[rgb(var(--text-secondary))] hover:text-[rgb(var(--text))]'
                  }`}
                >
                  {item.name}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link
              to="/login"
              className="hidden rounded-lg border border-[rgb(var(--border-subtle))] px-4 py-2 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--surface-secondary))] md:block"
            >
              Sign In
            </Link>
            <button
              type="button"
              className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-lg text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--surface-secondary))]"
              onClick={() => setMobileMenuOpen(true)}
            >
              <span className="sr-only">Open menu</span>
              <Bars3Icon className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <Transition.Root show={mobileMenuOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50 md:hidden" onClose={setMobileMenuOpen}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/50" />
          </Transition.Child>

          <div className="fixed inset-0 z-50 overflow-y-auto">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="translate-x-full"
              enterTo="translate-x-0"
              leave="ease-in duration-200"
              leaveFrom="translate-x-0"
              leaveTo="translate-x-full"
            >
              <Dialog.Panel className="ml-auto h-full w-full max-w-sm bg-[rgb(var(--surface))] p-6 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold text-[rgb(var(--text))]">Menu</span>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center h-10 w-10 rounded-lg text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--surface-secondary))]"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <span className="sr-only">Close menu</span>
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>
                <nav className="mt-8 flex flex-col gap-4">
                  {navigation.map((item) => {
                    const isActive = location.pathname === item.href || 
                      (item.href !== '/' && location.pathname.startsWith(item.href))
                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        className={`rounded-lg px-4 py-3 text-base font-medium transition ${
                          isActive
                            ? 'bg-[rgb(var(--brand))]/10 text-[rgb(var(--brand-light))]'
                            : 'text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--surface-secondary))] hover:text-[rgb(var(--text))]'
                        }`}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {item.name}
                      </Link>
                    )
                  })}
                  <Link
                    to="/login"
                    className="mt-4 rounded-lg border border-[rgb(var(--border-subtle))] px-4 py-3 text-center text-base font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--surface-secondary))]"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Sign In
                  </Link>
                </nav>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition.Root>

      <main>{children}</main>

      <footer className="border-t border-[rgb(var(--border))] bg-[rgb(var(--surface))]/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-6 text-xs text-[rgb(var(--text-muted))] md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Kubernetes Operations Assessment. All rights reserved.</p>
          <div className="flex flex-wrap gap-4">
            <a href="#privacy" className="hover:text-[rgb(var(--text-secondary))]">
              Privacy Policy
            </a>
            <a href="#terms" className="hover:text-[rgb(var(--text-secondary))]">
              Terms of Use
            </a>
            <a href="#security" className="hover:text-[rgb(var(--text-secondary))]">
              Responsible Disclosure
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
