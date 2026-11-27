import { useState } from 'react';
import DrawingCanvas from '../components/DrawingCanvas';

/*
*****************************************************************************
*                               AcademyPage                                 *
* ------------------------------------------------------------------------- *
* Renders the painting academy with the mouse painting canvas.              *
* Returns: The page JSX so the route /academy shows the canvas.             *
*****************************************************************************
*/
export default function AcademyPage()
{
  const [image, setImage] = useState<string | null>(null);

  return (
    <section className="page">
      <h2>Bot Ross Paint Academy</h2>
      <p>Übe das Malen mit der Maus: Wähle Farbe und Pinselgröße und male los.</p>
      <DrawingCanvas onDrawingChange={setImage} />
      <p role="status">{image ? 'Bild gespeichert.' : 'Die Leinwand ist leer.'}</p>
    </section>
  );
}
