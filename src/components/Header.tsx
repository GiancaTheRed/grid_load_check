import { Logo } from './Logo'

export function Header() {
  return (
    <header>
      <div className="wrap">
        <h1><Logo />Grid Load Check</h1>
        <p>A country's electricity load, read every 15 minutes and checked against the forecast made the day before.</p>
      </div>
    </header>
  )
}
