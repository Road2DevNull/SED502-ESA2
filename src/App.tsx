import { Activity } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import SiteHeader from './components/SiteHeader';
import AcademyPage from './pages/AcademyPage';
import GuessPage from './pages/GuessPage';
import HistoryPage from './pages/HistoryPage';
import './App.css';

/*
*****************************************************************************
*                                    App                                    *
* ------------------------------------------------------------------------- *
* Renders the application shell and routes the pages.                       *
* Returns: The shell JSX so React can render the whole application.         *
*****************************************************************************
*/
export default function App()
{
  const { pathname } = useLocation();

  return (
    <div className="app-shell">
      <SiteHeader />
      <main>
        {/* Stays mounted while hidden so an unfinished round survives navigation. */}
        <Activity mode={pathname === '/' ? 'visible' : 'hidden'}>
          <GuessPage />
        </Activity>
        <Routes>
          <Route path="/" element={null} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/academy" element={<AcademyPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
