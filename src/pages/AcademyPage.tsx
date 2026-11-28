import { useState } from 'react';

import CoachPanel from '../components/CoachPanel';
import DrawingCanvas from '../components/DrawingCanvas';
import { useCoachGrade } from '../hooks/useCoachGrade';
import { usePageMeta } from '../hooks/usePageMeta';

/*
*****************************************************************************
*                                AcademyPage                                *
* ------------------------------------------------------------------------- *
* Renders the painting academy with the canvas and the coach panel.         *
* Returns: The page JSX so the router can show the academy route.           *
*****************************************************************************
*/
export default function AcademyPage()
{
  const [image, setImage] = useState<string | null>(null);
  const { state, requestGrade } = useCoachGrade();

  usePageMeta('Bot Ross Paint Academy | pAIn-t', 'Bot Ross bewertet dein Bild und gibt dir Tipps zum Malen.');

  /*
  *****************************************************************************
  *                            handleRequestGrade                             *
  * ------------------------------------------------------------------------- *
  * Asks the coach to grade the current drawing.                              *
  * Returns: Nothing because the function triggers the request as a side      *
  * effect.                                                                   *
  *****************************************************************************
  */
  function handleRequestGrade(): void
  {
    if (image) void requestGrade(image);
  }

  return (
    <section className="academy-page">
      <div className="intro">
        <span className="eyebrow">MALEN LERNEN MIT DER MAUS</span>
        <h1>Bot Ross <span>Paint Academy</span></h1>
        <p>Male drauflos, dann bewertet dich die Akademie und gibt dir Tipps.</p>
      </div>
      <div className="workspace">
        <DrawingCanvas onDrawingChange={setImage} mouseOnly />
        <CoachPanel
          hasDrawing={image !== null}
          state={state}
          onRequest={handleRequestGrade}
        />
      </div>
    </section>
  );
}
