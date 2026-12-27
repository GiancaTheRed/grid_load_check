export function SimulationNotice({ detected, total }: { detected: number; total: number }) {
  return (
    <p className="notice" role="status">
      <b>This data has been altered on purpose.</b> {total} known errors were added across the full period, and the
      checks found {detected} of {total}.
    </p>
  )
}
