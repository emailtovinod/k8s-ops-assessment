const journeySteps = [
  {
    title: 'Readiness Assessment',
    description:
      'Complete a curated questionnaire so we can tailor Kubernetes recommendations to your environment and team maturity.',
    status: 'In Progress'
  },
  {
    title: 'Personalized Roadmap',
    description:
      'Review your prioritized next steps across resilience, security, and automation with expert-backed guidance.',
    status: 'Pending'
  },
  {
    title: 'Enablement Sessions',
    description:
      'Book workshops with our specialists to accelerate adoption of approved playbooks and tooling.',
    status: 'Pending'
  }
]

const securePractices = [
  'All sessions protected with adaptive MFA and device posture checks.',
  'Your assessment data is encrypted in transit and at rest using industry standards.',
  'Granular consent controls let you decide which stakeholders can view your results.'
]

const resources = [
  {
    title: 'Quick Start Guide',
    category: 'Documentation',
    description: 'Step-by-step instructions to navigate the assessment and share insights with your team.'
  },
  {
    title: 'Security Overview',
    category: 'Whitepaper',
    description: 'Understand how we safeguard your organizational data throughout the maturity journey.'
  },
  {
    title: 'Office Hours',
    category: 'Advisory',
    description: 'Reserve time with our platform engineers for tailored walkthroughs and Q&A.'
  }
]

function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-indigo-300">
              Kubernetes Maturity Program
            </p>
            <h1 className="mt-3 text-3xl font-bold text-white md:text-4xl">Participant Experience Portal</h1>
            <p className="mt-4 max-w-2xl text-base text-slate-300">
              Stay informed on your progress, collaborate securely with administrators, and unlock expert resources designed
              to help your teams master cloud-native operations.
            </p>
          </div>
          <div className="w-full max-w-xs rounded-3xl border border-slate-800 bg-slate-950/60 p-5 text-sm text-slate-300">
            <p className="text-xs uppercase tracking-wide text-slate-400">Session Security</p>
            <div className="mt-3 flex items-center gap-2 text-emerald-300">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
              Device posture verified
            </div>
            <div className="mt-2 flex items-center gap-2 text-emerald-300">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
              MFA enforced for sensitive actions
            </div>
            <button className="mt-5 w-full rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/20">
              View Trusted Devices
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <section className="grid gap-6 lg:grid-cols-[1.8fr,1fr]">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">Your Program Journey</h2>
                <p className="text-sm text-slate-400">
                  Follow each milestone to unlock advanced automation and governance capabilities.
                </p>
              </div>
              <button className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-sm font-semibold text-indigo-200 transition hover:bg-indigo-500/20">
                Continue Assessment
              </button>
            </div>
            <div className="mt-6 space-y-4">
              {journeySteps.map((step) => (
                <div key={step.title} className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-indigo-200">{step.status}</p>
                      <h3 className="mt-1 text-lg font-semibold text-white">{step.title}</h3>
                      <p className="mt-2 text-sm text-slate-300">{step.description}</p>
                    </div>
                    <button className="h-fit rounded-full border border-slate-700 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-200 transition hover:border-indigo-400 hover:text-white">
                      View details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="grid gap-6">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6">
              <h2 className="text-lg font-semibold text-white">Secure Collaboration</h2>
              <p className="mt-2 text-sm text-slate-400">
                We protect your workspace using enterprise-grade security controls aligned with SOC 2 and ISO 27001 practices.
              </p>
              <ul className="mt-4 space-y-3 text-sm text-slate-300">
                {securePractices.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-1 inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    {item}
                  </li>
                ))}
              </ul>
              <button className="mt-6 w-full rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-indigo-400 hover:text-white">
                Review Privacy Controls
              </button>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6">
              <h2 className="text-lg font-semibold text-white">Need Support?</h2>
              <p className="mt-2 text-sm text-slate-400">
                Reach out to our enablement team for onboarding help, roadmap reviews, or technical troubleshooting.
              </p>
              <div className="mt-4 flex flex-col gap-3 text-sm text-slate-300">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-400">Dedicated Advisor</p>
                  <p className="mt-2 text-white">Jordan Matthews</p>
                  <p className="text-xs text-slate-400">Response time &lt; 4 business hours</p>
                </div>
                <button className="rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-4 py-2 font-semibold text-emerald-200 transition hover:bg-emerald-500/20">
                  Open Secure Message
                </button>
              </div>
            </div>
          </aside>
        </section>

        <section className="mt-12 rounded-3xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white">Resources to help you succeed</h2>
              <p className="text-sm text-slate-400">Curated materials aligned to your current maturity stage.</p>
            </div>
            <button className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-indigo-400 hover:text-white">
              View Resource Library
            </button>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {resources.map((resource) => (
              <div key={resource.title} className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-200">{resource.category}</p>
                <h3 className="mt-3 text-lg font-semibold text-white">{resource.title}</h3>
                <p className="mt-2 text-sm text-slate-300">{resource.description}</p>
                <button className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-200 transition hover:text-indigo-100">
                  Access now
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800 bg-slate-900/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 text-xs text-slate-500 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Kubernetes Operations Assessment. All rights reserved.</p>
          <div className="flex flex-wrap gap-4">
            <a href="#privacy" className="hover:text-slate-300">
              Privacy Policy
            </a>
            <a href="#terms" className="hover:text-slate-300">
              Terms of Use
            </a>
            <a href="#security" className="hover:text-slate-300">
              Responsible Disclosure
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
