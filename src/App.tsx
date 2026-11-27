import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';

import AcademyPage from './pages/AcademyPage';
import GuessPage from './pages/GuessPage';
import HistoryPage from './pages/HistoryPage';

/*
*****************************************************************************
*                                    App                                    *
* ------------------------------------------------------------------------- *
* Composes the application shell with navigation and routes.                *
* Returns: The shell JSX so React can render the whole application.         *
*****************************************************************************
*/
export default function App()
{
  return (
    <BrowserRouter>
      <div className="app-shell">
        <header className="site-header">
          <h1 className="brand"><strong>pAIn<span>-t</span></strong></h1>
          <nav className="page-nav" aria-label="Hauptnavigation">
            <NavLink to="/" end>Raten</NavLink>
            <NavLink to="/history">Verlauf</NavLink>
            <NavLink to="/academy">Akademie</NavLink>
          </nav>
        </header>
        <main>
          <Routes>
            <Route path="/" element={<GuessPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/academy" element={<AcademyPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
