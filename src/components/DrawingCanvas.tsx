import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import type { BrushColor, BrushSize, BrushTool } from '../types';

const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 400;
const BACKGROUND_COLOR = '#ffffff';

const BRUSH_SIZES: BrushSize[] = [2, 6, 12, 24];

const BRUSH_COLORS: BrushColor[] =
[
  { name: 'Schwarz', value: '#000000' },
  { name: 'Rot', value: '#d32f2f' },
  { name: 'Orange', value: '#f57c00' },
  { name: 'Gelb', value: '#fbc02d' },
  { name: 'Grün', value: '#388e3c' },
  { name: 'Blau', value: '#1976d2' },
  { name: 'Violett', value: '#7b1fa2' },
  { name: 'Braun', value: '#795548' },
];

export interface DrawingCanvasProps
{
  onDrawingChange?: (image: string | null) => void;
}

type CanvasPosition =
{
  x: number;
  y: number;
};

/*
*****************************************************************************
*                              DrawingCanvas                                *
* ------------------------------------------------------------------------- *
* Renders a mouse-only painting canvas with brush sizes, colors, eraser and *
* a clear button.                                                           *
* Returns: The canvas JSX so players can paint and hand the picture on as   *
* a data URL through the callback.                                          *
*****************************************************************************
*/
export default function DrawingCanvas({ onDrawingChange }: DrawingCanvasProps)
{
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [brushSize, setBrushSize] = useState<BrushSize>(6);
  const [color, setColor] = useState<string>(BRUSH_COLORS[0].value);
  const [tool, setTool] = useState<BrushTool>('brush');
  const [hasContext, setHasContext] = useState(true);

  /*
  *****************************************************************************
  *                              getContext2d                                 *
  * ------------------------------------------------------------------------- *
  * Reads the 2D context of the canvas without assuming that it exists.       *
  * Returns: The context, or null when the canvas or its context is missing.  *
  *****************************************************************************
  */
  const getContext2d = useCallback((): CanvasRenderingContext2D | null =>
  {
    const canvas = canvasRef.current;

    if (!canvas)
    {
      return null;
    }

    return canvas.getContext('2d');
  }, []);

  /*
  *****************************************************************************
  *                              fillBackground                               *
  * ------------------------------------------------------------------------- *
  * Paints the canvas in the background color.                                *
  * Returns: True when painting worked, false when no context is available.   *
  *****************************************************************************
  */
  const fillBackground = useCallback((): boolean =>
  {
    const context = getContext2d();

    if (!context)
    {
      return false;
    }

    context.fillStyle = BACKGROUND_COLOR;
    context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    return true;
  }, [getContext2d]);

  useEffect(() =>
  {
    fillBackground();
  }, [fillBackground]);

  /*
  *****************************************************************************
  *                              getPosition                                  *
  * ------------------------------------------------------------------------- *
  * Converts a mouse event into canvas coordinates.                           *
  * Returns: The x and y position inside the canvas, or null without canvas.  *
  *****************************************************************************
  */
  function getPosition(event: MouseEvent<HTMLCanvasElement>): CanvasPosition | null
  {
    const canvas = canvasRef.current;

    if (!canvas)
    {
      return null;
    }

    const rect = canvas.getBoundingClientRect();

    if (rect.width === 0 || rect.height === 0)
    {
      return null;
    }

    return {
      x: (event.clientX - rect.left) * (CANVAS_WIDTH / rect.width),
      y: (event.clientY - rect.top) * (CANVAS_HEIGHT / rect.height),
    };
  }

  /*
  *****************************************************************************
  *                             handleMouseDown                               *
  * ------------------------------------------------------------------------- *
  * Starts a stroke at the mouse position.                                    *
  * Returns: Nothing because the function draws a dot as a side effect.       *
  *****************************************************************************
  */
  function handleMouseDown(event: MouseEvent<HTMLCanvasElement>): void
  {
    const context = getContext2d();
    const position = getPosition(event);

    if (!context)
    {
      setHasContext(false);
      return;
    }

    if (!position)
    {
      return;
    }

    isDrawingRef.current = true;
    context.strokeStyle = tool === 'eraser' ? BACKGROUND_COLOR : color;
    context.lineWidth = brushSize;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(position.x, position.y);
    context.lineTo(position.x, position.y);
    context.stroke();
  }

  /*
  *****************************************************************************
  *                             handleMouseMove                               *
  * ------------------------------------------------------------------------- *
  * Extends the current stroke while the mouse button is held.                *
  * Returns: Nothing because the function draws a line as a side effect.      *
  *****************************************************************************
  */
  function handleMouseMove(event: MouseEvent<HTMLCanvasElement>): void
  {
    if (!isDrawingRef.current)
    {
      return;
    }

    const context = getContext2d();
    const position = getPosition(event);

    if (!context || !position)
    {
      return;
    }

    context.lineTo(position.x, position.y);
    context.stroke();
  }

  /*
  *****************************************************************************
  *                              finishStroke                                 *
  * ------------------------------------------------------------------------- *
  * Ends the current stroke and reports the picture as data URL.              *
  * Returns: Nothing because the function triggers the callback.              *
  *****************************************************************************
  */
  function finishStroke(): void
  {
    if (!isDrawingRef.current)
    {
      return;
    }

    isDrawingRef.current = false;

    const canvas = canvasRef.current;

    if (canvas && onDrawingChange)
    {
      onDrawingChange(canvas.toDataURL('image/png'));
    }
  }

  /*
  *****************************************************************************
  *                              handleClear                                  *
  * ------------------------------------------------------------------------- *
  * Empties the canvas and reports that no picture exists anymore.            *
  * Returns: Nothing because the function repaints the canvas as side effect. *
  *****************************************************************************
  */
  function handleClear(): void
  {
    isDrawingRef.current = false;
    setHasContext(fillBackground());
    onDrawingChange?.(null);
  }

  return (
    <section className="panel" aria-label="Malleinwand">
      {!hasContext && (
        <p role="alert">Die Malleinwand wird von diesem Browser nicht unterstützt.</p>
      )}
      <div role="group" aria-label="Farben">
        {BRUSH_COLORS.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-label={item.name}
            aria-pressed={tool === 'brush' && color === item.value}
            style={{ backgroundColor: item.value, width: 28, height: 28 }}
            onClick={() =>
            {
              setColor(item.value);
              setTool('brush');
            }}
          />
        ))}
      </div>
      <div role="group" aria-label="Pinselgröße">
        {BRUSH_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            aria-pressed={brushSize === size}
            onClick={() => setBrushSize(size)}
          >
            {size} px
          </button>
        ))}
      </div>
      <div>
        <button
          type="button"
          aria-pressed={tool === 'eraser'}
          onClick={() => setTool(tool === 'eraser' ? 'brush' : 'eraser')}
        >
          Radierer
        </button>
        <button type="button" onClick={handleClear}>Leeren</button>
      </div>
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        style={{ border: '1px solid #888', maxWidth: '100%', cursor: 'crosshair' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={finishStroke}
        onMouseLeave={finishStroke}
      />
    </section>
  );
}
