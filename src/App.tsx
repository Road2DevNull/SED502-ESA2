import GuessPage from './pages/GuessPage';

/*
*****************************************************************************
*                                    App                                    *
* ------------------------------------------------------------------------- *
* Composes the application from its pages.                                  *
* Returns: The shell JSX so React can render the whole application.         *
*****************************************************************************
*/
export default function App()
{
  return (
    <main>
      <h1>pAIn-t</h1>
      <GuessPage />
    </main>
  );
}
