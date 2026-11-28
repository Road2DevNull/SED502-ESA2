import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, PointerEvent } from 'react';

import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../canvasSize';
const BACKGROUND_COLOR = '#160e25';
const COLORS = ['#f8f5ff', '#c66bff', '#8d6bff', '#ff82b2', '#65d6df', '#f8c76a', '#161023'];
const DEFAULT_COLOR = '#f8f5ff';
const DEFAULT_SIZE = 9;
const MAX_UNDO = 20;
const EXPORT_QUALITY = 0.72;

type Tool = 'brush' | 'eraser';

type Point = { x: number; y: number };

type DrawingCanvasProps =
{
  onDrawingChange?: (image: string | null) => void;
  mouseOnly?: boolean;
};

/*
*****************************************************************************
*                              getCanvasImage                               *
* ------------------------------------------------------------------------- *
* Exports the current canvas pixels as a compressed JPEG data URL.          *
* Returns: The data URL, or null when the canvas is not mounted.            *
*****************************************************************************
*/
function getCanvasImage(canvas: HTMLCanvasElement | null): string | null
{
  return canvas?.toDataURL('image/jpeg', EXPORT_QUALITY) ?? null;
}

/*
*****************************************************************************
*                              paintBackground                              *
* ------------------------------------------------------------------------- *
* Fills the whole canvas with the dark studio background.                   *
* Returns: Nothing because the canvas is painted as a side effect.          *
*****************************************************************************
*/
function paintBackground(canvas: HTMLCanvasElement | null): void
{
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;

  ctx.fillStyle = BACKGROUND_COLOR;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

/*
*****************************************************************************
*                                drawSegment                                *
* ------------------------------------------------------------------------- *
* Draws a round brush stroke between two points including a dot for a       *
* single click.                                                             *
* Returns: Nothing because the stroke is drawn on the context as a side     *
* effect.                                                                   *
*****************************************************************************
*/
function drawSegment(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  color: string,
  width: number,
): void
{
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  // Also draw a dot for a single click or tap.
  ctx.beginPath();
  ctx.arc(to.x, to.y, width / 2, 0, Math.PI * 2);
  ctx.fill();
}

/*
*****************************************************************************
*                               DrawingCanvas                               *
* ------------------------------------------------------------------------- *
* Renders the drawing surface with brush, eraser, colors, undo and clear.   *
* Returns: The section JSX so the guess and academy pages can collect       *
* drawings.                                                                 *
*****************************************************************************
*/
export default function DrawingCanvas(
  {
    onDrawingChange,
    mouseOnly = false,
  }: DrawingCanvasProps,
)
{
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const paintedRef = useRef(false);
  const lastRef = useRef<Point | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [tool, setTool] = useState<Tool>('brush');
  const [canUndo, setCanUndo] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  // Runs again when a hidden Activity is re-shown; the canvas keeps its pixels, so only paint once.
  useEffect(() =>
  {
    if (paintedRef.current) return;

    paintedRef.current = true;
    paintBackground(canvasRef.current);
  }, []);

  /*
  *****************************************************************************
  *                                 saveUndo                                  *
  * ------------------------------------------------------------------------- *
  * Stores the current pixels so the next change can be undone.               *
  * Returns: Nothing because the undo history is updated as a side effect.    *
  *****************************************************************************
  */
  function saveUndo(): void
  {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    historyRef.current.push(ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT));
    if (historyRef.current.length > MAX_UNDO) historyRef.current.shift();
    setCanUndo(true);
  }

  /*
  *****************************************************************************
  *                                 getPoint                                  *
  * ------------------------------------------------------------------------- *
  * Converts a pointer position into canvas coordinates.                      *
  * Returns: The point in canvas pixels so strokes match the scaled canvas.   *
  *****************************************************************************
  */
  function getPoint(event: PointerEvent<HTMLCanvasElement>): Point
  {
    const bounds = event.currentTarget.getBoundingClientRect();

    return {
      x: ((event.clientX - bounds.left) / bounds.width) * CANVAS_WIDTH,
      y: ((event.clientY - bounds.top) / bounds.height) * CANVAS_HEIGHT,
    };
  }

  /*
  *****************************************************************************
  *                                paintStroke                                *
  * ------------------------------------------------------------------------- *
  * Paints the current tool between two points with the selected color and    *
  * size.                                                                     *
  * Returns: Nothing because the stroke is drawn as a side effect.            *
  *****************************************************************************
  */
  function paintStroke(from: Point, to: Point): void
  {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const isEraser = tool === 'eraser';
    drawSegment(ctx, from, to, isEraser ? BACKGROUND_COLOR : color, isEraser ? size * 3 : size);
  }

  /*
  *****************************************************************************
  *                             handlePointerDown                             *
  * ------------------------------------------------------------------------- *
  * Starts a stroke when the pointer presses the canvas.                      *
  * Returns: Nothing because the stroke state is updated as a side effect.    *
  *****************************************************************************
  */
  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>): void
  {
    if (mouseOnly && event.pointerType !== 'mouse') return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    saveUndo();
    drawingRef.current = true;
    const point = getPoint(event);
    lastRef.current = point;
    paintStroke(point, point);
    setHasDrawn(true);
  }

  /*
  *****************************************************************************
  *                             handlePointerMove                             *
  * ------------------------------------------------------------------------- *
  * Extends the active stroke while the pointer moves.                        *
  * Returns: Nothing because the stroke is drawn as a side effect.            *
  *****************************************************************************
  */
  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>): void
  {
    if (!drawingRef.current || !lastRef.current) return;

    const point = getPoint(event);
    paintStroke(lastRef.current, point);
    lastRef.current = point;
  }

  /*
  *****************************************************************************
  *                             handlePointerEnd                              *
  * ------------------------------------------------------------------------- *
  * Finishes the active stroke and reports the new drawing.                   *
  * Returns: Nothing because the drawing is sent to the parent as a side      *
  * effect.                                                                   *
  *****************************************************************************
  */
  function handlePointerEnd(event: PointerEvent<HTMLCanvasElement>): void
  {
    if (drawingRef.current) onDrawingChange?.(getCanvasImage(canvasRef.current));

    drawingRef.current = false;
    lastRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
    {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  /*
  *****************************************************************************
  *                                handleUndo                                 *
  * ------------------------------------------------------------------------- *
  * Restores the previous canvas state and reports the drawing.               *
  * Returns: Nothing because the canvas is updated as a side effect.          *
  *****************************************************************************
  */
  function handleUndo(): void
  {
    const snapshot = historyRef.current.pop();
    const ctx = canvasRef.current?.getContext('2d');
    if (snapshot && ctx) ctx.putImageData(snapshot, 0, 0);

    setCanUndo(historyRef.current.length > 0);
    onDrawingChange?.(getCanvasImage(canvasRef.current));
  }

  /*
  *****************************************************************************
  *                                handleClear                                *
  * ------------------------------------------------------------------------- *
  * Clears the canvas and reports that no drawing is left.                    *
  * Returns: Nothing because the canvas is cleared as a side effect.          *
  *****************************************************************************
  */
  function handleClear(): void
  {
    saveUndo();
    paintBackground(canvasRef.current);
    setHasDrawn(false);
    onDrawingChange?.(null);
  }

  /*
  *****************************************************************************
  *                              handleExportPng                              *
  * ------------------------------------------------------------------------- *
  * Downloads the current canvas as a PNG file.                               *
  * Returns: Nothing because the browser download is triggered as a side      *
  * effect.                                                                   *
  *****************************************************************************
  */
  function handleExportPng(): void
  {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = 'paint-zeichnung.png';
    link.click();
  }

  /*
  *****************************************************************************
  *                             handleSelectColor                             *
  * ------------------------------------------------------------------------- *
  * Selects a preset brush color and switches back to the brush.              *
  * Returns: Nothing because the color state is updated as a side effect.     *
  *****************************************************************************
  */
  function handleSelectColor(nextColor: string): void
  {
    setColor(nextColor);
    setTool('brush');
  }

  /*
  *****************************************************************************
  *                             handleCustomColor                             *
  * ------------------------------------------------------------------------- *
  * Applies a color picked by the user and switches back to the brush.        *
  * Returns: Nothing because the color state is updated as a side effect.     *
  *****************************************************************************
  */
  function handleCustomColor(event: ChangeEvent<HTMLInputElement>): void
  {
    handleSelectColor(event.target.value);
  }

  /*
  *****************************************************************************
  *                              handleSizeChange                             *
  * ------------------------------------------------------------------------- *
  * Updates the brush size from the range input.                              *
  * Returns: Nothing because the size state is updated as a side effect.      *
  *****************************************************************************
  */
  function handleSizeChange(event: ChangeEvent<HTMLInputElement>): void
  {
    setSize(Number(event.target.value));
  }

  return (
    <section className="drawing-panel" aria-label="Zeichenbereich">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">DEIN ATELIER</span>
          <h2>Zeichenfläche <span className="heading-star">✳</span></h2>
        </div>
        <span className="canvas-hint">✦ Lass deiner Fantasie freien Lauf</span>
      </div>
      <div className="canvas-frame">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          aria-label={mouseOnly ? 'Hier mit der Maus zeichnen' : 'Hier mit Maus, Finger oder Stift zeichnen'}
        />
        {!hasDrawn && (
          <span className="canvas-placeholder" aria-hidden="true">Hier beginnt dein Meisterwerk ✨</span>
        )}
      </div>
      <div className="toolbar">
        <div className="tool-row">
          <button
            type="button"
            className={`tool-button ${tool === 'brush' ? 'active' : ''}`}
            onClick={() => setTool('brush')}
          >
            ✎ <span>Pinsel</span>
          </button>
          <button
            type="button"
            className={`tool-button ${tool === 'eraser' ? 'active' : ''}`}
            onClick={() => setTool('eraser')}
          >
            ▱ <span>Radierer</span>
          </button>
          <div className="tool-divider" />
          <label className="size-control">
            Stärke{' '}
            <input
              aria-label="Pinselstärke"
              type="range"
              min="2"
              max="38"
              value={size}
              onChange={handleSizeChange}
            />
            <span>{size}px</span>
          </label>
        </div>
        <div className="tool-row bottom-tools">
          <div className="swatches" role="group" aria-label="Pinselfarben">
            {COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                className={`swatch ${color === swatch && tool === 'brush' ? 'selected' : ''}`}
                style={{ backgroundColor: swatch }}
                aria-label={`Farbe ${swatch}`}
                title={swatch}
                onClick={() => handleSelectColor(swatch)}
              />
            ))}
            <label className="custom-color" title="Eigene Farbe">
              ＋
              <input
                aria-label="Eigene Farbe wählen"
                type="color"
                value={color}
                onChange={handleCustomColor}
              />
            </label>
          </div>
          <div className="canvas-actions">
            <button
              type="button"
              className="secondary-button"
              disabled={!canUndo}
              onClick={handleUndo}
            >
              ↶ Rückgängig
            </button>
            <button type="button" className="secondary-button" onClick={handleClear}>
              ⌫ Löschen
            </button>
            <button type="button" className="primary-button" onClick={handleExportPng}>
              ↓ PNG
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
