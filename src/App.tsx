import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';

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
      <header>
        <h1>pAIn-t</h1>
        <nav aria-label="Hauptnavigation">
          <Link to="/">Raten</Link>
          {' | '}
          <Link to="/history">Verlauf</Link>
          {' | '}
          <Link to="/academy">Akademie</Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<GuessPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/academy" element={<AcademyPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
