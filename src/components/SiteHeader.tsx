import { NavLink } from 'react-router-dom';

/*
*****************************************************************************
*                                SiteHeader                                 *
* ------------------------------------------------------------------------- *
* Renders the branding and primary navigation.                              *
* Returns: The header JSX so React can render it in the application shell.  *
*****************************************************************************
*/
export default function SiteHeader()
{
  return (
    <header className="site-header">
      <div className="brand">
        <img
          src="/images/paint-logo.png"
          alt="pAIn-t Logo"
          width="58"
          height="58"
        />
        <div>
          <strong>p<span>AI</span>n-t</strong>
          <small lang="en">You paint. AI guess!</small>
        </div>
      </div>

      <div className="header-right">
        <nav className="page-nav" aria-label="Seiten">
          <NavLink to="/" end>
            <span aria-hidden="true">✎</span> Zeichnen
          </NavLink>
          <NavLink to="/history">
            <span aria-hidden="true">▤</span> Verlauf
          </NavLink>
          <NavLink to="/academy">
            <span aria-hidden="true">🎨</span> Bot Ross Paint Academy
          </NavLink>
        </nav>
        <span className="phase-pill">
          <span className="phase-dot" aria-hidden="true" /> GEMINI · LIVE-RATEN
        </span>
      </div>
    </header>
  );
}
