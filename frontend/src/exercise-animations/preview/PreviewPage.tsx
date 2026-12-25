import { useEffect, useRef, useState } from 'react'
import { ExerciseAnimation } from '../ExerciseAnimation.tsx'
import { ExerciseStage } from '../ExerciseStage.tsx'
import type { StageHandle } from '../ExerciseStage.tsx'
import { onTick } from '../engine/ticker.ts'
import { loopSeconds } from '../engine/timing.ts'
import type { Exercise } from '../engine/types.ts'
import { EXERCISES } from '../exercises.ts'
import { HINGE } from '../exercises/hinge.ts'
import { CORE } from '../exercises/core.ts'
import { PULL } from '../exercises/pull.ts'
import { PUSH } from '../exercises/push.ts'
import { SQUAT } from '../exercises/squat.ts'
import { FULL, SMALL } from '../engine/scene.ts'

const EARLY_PUSH = ['Push-Up', 'Dumbbell Lateral Raise', 'Pec Deck']
const GROUPS = [
  { title: 'Squat', exercises: SQUAT },
  { title: 'Hinge', exercises: HINGE },
  { title: 'Push', exercises: [...EXERCISES.filter(({ name }) => EARLY_PUSH.includes(name)), ...PUSH] },
  { title: 'Pull', exercises: [...EXERCISES.filter(({ name }) => name === 'Lat Pulldown'), ...PULL] },
  { title: 'Core', exercises: CORE },
]

/** Development only. Open /src/exercise-animations/preview/index.html on the dev server. */
export function PreviewPage() {
  const [playing, setPlaying] = useState(true)
  const [slow, setSlow] = useState(false)
  const [showJoints, setShowJoints] = useState(false)
  return (
    <main className="mx-auto max-w-6xl p-4">
      <h1 className="text-2xl font-bold">Exercise animation preview</h1>
      <div className="sticky top-0 z-10 my-4 flex flex-wrap gap-2 bg-bg py-3">
        <Toggle on={playing} onClick={() => setPlaying(!playing)}>
          {playing ? 'Pause all' : 'Play all'}
        </Toggle>
        <Toggle on={slow} onClick={() => setSlow(!slow)}>0.25× speed</Toggle>
        <Toggle on={showJoints} onClick={() => setShowJoints(!showJoints)}>
          Joints and contacts
        </Toggle>
      </div>
      {GROUPS.map(({ title, exercises }) => (
        <section key={title} aria-label={title}>
          <h2 className="mt-6 mb-3 text-lg font-semibold">
            {title} ({exercises.length})
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {exercises.map((exercise) => (
              <PreviewCard
                key={exercise.name}
                exercise={exercise}
                playing={playing}
                speed={slow ? 0.25 : 1}
                showJoints={showJoints}
              />
            ))}
          </div>
        </section>
      ))}
      <h2 className="mt-8 text-lg font-semibold">The real component at 96 px</h2>
      <p className="text-sm text-muted">Always playing, as it will in the app.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        {EXERCISES.map(({ name }) => (
          <ExerciseAnimation key={name} name={name} size={96} />
        ))}
      </div>
    </main>
  )
}

type PreviewCardProps = {
  exercise: Exercise
  playing: boolean
  speed: number
  showJoints: boolean
}

function PreviewCard({ exercise, playing, speed, showJoints }: PreviewCardProps) {
  const total = loopSeconds(exercise.timing)
  const time = useRef(0)
  const card = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)
  const stages = useRef<(StageHandle | null)[]>([])
  const slider = useRef<HTMLInputElement>(null)
  const label = useRef<HTMLOutputElement>(null)

  function show(seconds: number) {
    time.current = seconds % total
    for (const stage of stages.current) stage?.draw(time.current)
    if (slider.current) slider.current.value = String(time.current / total)
    if (label.current) label.current.value = `${Math.round((time.current / total) * 100)}%`
  }

  useEffect(() => {
    if (!card.current) return
    const observer = new IntersectionObserver((entries) => setVisible(entries[entries.length - 1].isIntersecting))
    observer.observe(card.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!playing || !visible) return
    return onTick((elapsed) => {
      time.current = (time.current + elapsed * speed) % total
      for (const stage of stages.current) stage?.draw(time.current)
      if (slider.current) slider.current.value = String(time.current / total)
      if (label.current) label.current.value = `${Math.round((time.current / total) * 100)}%`
    })
  }, [playing, visible, speed, total])

  return (
    <article ref={card} className="overflow-x-auto rounded-3xl border border-border bg-surface p-4">
      <h3 className="mb-3 text-lg font-semibold">{exercise.name}</h3>
      <div className="flex flex-wrap items-end gap-3">
        <ExerciseStage
          ref={(stage) => {
            stages.current[0] = stage
          }}
          exercise={exercise}
          size={400}
          initialTime={0}
          look={FULL}
          showJoints={showJoints}
        />
        <ExerciseStage
          ref={(stage) => {
            stages.current[1] = stage
          }}
          exercise={exercise}
          size={96}
          initialTime={0}
          look={SMALL}
        />
      </div>
      <label className="mt-3 flex items-center gap-3 text-sm text-muted">
        Timeline
        <input
          ref={slider}
          type="range"
          min={0}
          max={0.999}
          step={0.001}
          defaultValue={0}
          onChange={(event) => show(Number(event.target.value) * total)}
          className="flex-1 accent-accent"
        />
        <output ref={label} className="w-10 text-right tabular-nums">0%</output>
      </label>
    </article>
  )
}

type ToggleProps = { on: boolean; onClick: () => void; children: React.ReactNode }

function Toggle({ on, onClick, children }: ToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-medium ${
        on ? 'border-accent text-accent' : 'border-border text-muted'
      }`}
    >
      {children}
    </button>
  )
}
