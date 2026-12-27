import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { BackButton } from '../components/BackButton'

const CONTACT_EMAIL = 'firstrep.help@gmail.com'
const LAST_UPDATED = '27 December 2026'

function ContactLink() {
  return (
    <a
      href={`mailto:${CONTACT_EMAIL}`}
      className="text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
    >
      {CONTACT_EMAIL}
    </a>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 flex flex-col gap-3 leading-relaxed text-soft">{children}</div>
    </section>
  )
}

export function PrivacyPage({ onBack }: { onBack: () => void }) {
  // Opened from the bottom of the profile page, the browser would keep that scroll position.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <main className="mx-auto min-h-dvh max-w-md px-6 pb-16 pt-5">
      <BackButton label="Back" onClick={onBack} />
      <h1 className="mt-6 text-3xl font-bold tracking-tight">Privacy</h1>
      <p className="mt-2 text-sm text-muted">Last updated: {LAST_UPDATED}</p>

      <Section title="What we store">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>The email address of your Google account, and when your account was created.</li>
          <li>Your profile: goal, days per week, session length and equipment.</li>
          <li>Your workouts, and the weight, reps and time of every set you log.</li>
          <li>
            Your sign-ins. For each device we store the sign-in data we get from Google, which
            includes your email and your Google account ID.
          </li>
        </ul>
        <p>
          We use this to keep you signed in, to build your workouts and to choose your next weights.
          The app has no ads and no tracking.
        </p>
      </Section>

      <Section title="Google sign-in">
        <p>
          You sign in on Google's own page. We never see your Google password, and we don't ask
          Google for your name or picture.
        </p>
      </Section>

      <Section title="Cookies">
        <p>The app uses two cookies, and both are needed for it to work:</p>
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>SESSION keeps you signed in.</li>
          <li>XSRF-TOKEN protects you from other websites sending requests in your name.</li>
        </ul>
      </Section>

      <Section title="AI explanations">
        <p>
          An AI service may write the short text that explains why an exercise suits you. For that
          we send your goal, your equipment, and the names, movement types and order of the
          exercises to OpenRouter, which passes them to an AI model. We never send your email, your
          weights or your logged sets.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          We keep your account, profile and workouts until you delete your account. A sign-in is
          deleted when you sign out, or after 30 days without use.
        </p>
      </Section>

      <Section title="Delete your account">
        <p>
          Open Profile and choose "Delete my account". This deletes your account, your profile, all
          your workouts and logged sets, and your sign-ins on all devices. It can't be undone.
        </p>
        <p>
          You can also ask us by email, for example if you didn't finish the setup and can't open
          your profile. Write to <ContactLink /> from the email address you sign in with.
        </p>
      </Section>

      <Section title="Contact">
        <p>Questions about your data? Write to <ContactLink />.</p>
      </Section>
    </main>
  )
}
