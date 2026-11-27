import { useState } from 'react';
import CoachPanel from '../components/CoachPanel';
import DrawingCanvas from '../components/DrawingCanvas';
import { useCoachGrade } from '../hooks/useCoachGrade';

/*
*****************************************************************************
*                               AcademyPage                                 *
* ------------------------------------------------------------------------- *
* Renders the painting academy with the mouse painting canvas and the coach.*
* Returns: The page JSX so the route /academy shows the canvas and grading. *
*****************************************************************************
*/
export default function AcademyPage()
{
  const [image, setImage] = useState<string | null>(null);
  const { state, requestGrade, retry } = useCoachGrade();

  const handleRequest = (): void =>
  {
    if (image) void requestGrade(image);
  };

  return (
    <section className="page">
      <h2>Bot Ross Paint Academy</h2>
      <p>Übe das Malen mit der Maus: Wähle Farbe und Pinselgröße und male los.</p>
      <div className="workspace">
        <div>
          <DrawingCanvas onDrawingChange={setImage} />
          <p role="status">{image ? 'Bild gespeichert.' : 'Die Leinwand ist leer.'}</p>
        </div>
        <CoachPanel
          state={state}
          hasDrawing={image !== null}
          onRequest={handleRequest}
          onRetry={retry}
        />
      </div>
    </section>
  );
}
