import type { ReactNode } from 'react'

interface Props {
  title: string
  /** The period on screen, shown next to the title. */
  period: string
  zoomed: boolean
  onReset: () => void
  actions?: ReactNode
  children: ReactNode
}

/** A block of the dashboard, with its own way back to the full period. */
export function Card({ title, period, zoomed, onReset, actions, children }: Props) {
  return (
    <section className="card">
      <div className="card-head">
        <h2>{title} <span>{period}</span></h2>
        <div className="card-actions">
          {/* Kept in the layout when hidden, so nothing moves under the pointer. */}
          <button className={zoomed ? 'reset' : 'reset hidden'} onClick={onReset} aria-label={`Show full period in ${title}`}>
            <span aria-hidden="true">↺</span> <span className="wide">Show full period</span><span className="narrow">Reset</span>
          </button>
          {actions}
        </div>
      </div>
      {children}
    </section>
  )
}
