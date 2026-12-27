/** A load curve that turns into a check mark, with the flagged reading at its tip. */
export function Logo() {
  return (
    <svg className="logo" viewBox="3 3 27 24" aria-hidden="true">
      <path d="M5 17.5c2.2 0 3-3.5 5-3.5 2.6 0 2.8 9 5.6 9 3 0 4.4-8 8.4-13" />
      <circle cx="25" cy="8.5" r="3.6" />
    </svg>
  )
}
