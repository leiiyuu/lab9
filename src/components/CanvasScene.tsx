import { useRef, useEffect, useCallback } from 'react';
import { RasterRenderer, LineAlg } from '../lib/raster/RasterRenderer';
import { Rect, Oval, Line, Triangle, QuadraticBezier, CubicBezier, PathBezier } from '../lib/shapes';
import type { Shape } from '../lib/shapes/Shape';
import type { Point2D } from '../lib/math/mat3';

type InteractionMode = 'none' | 'drag' | 'resize' | 'rotate' | 'controlPoint';

interface CanvasSceneProps {
  lineAlg: LineAlg;
  shapes: Shape[];
  selectedId?: string | null;
  onSelectShape?: (id: string | null) => void;
  onShapesChange?: (shapes: Shape[]) => void;
}

const CanvasScene = ({ 
  lineAlg, 
  shapes, 
  selectedId, 
  onSelectShape, 
  onShapesChange 
}: CanvasSceneProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<RasterRenderer | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const shapesRef = useRef(shapes);
  const selectedIdRef = useRef(selectedId);
  const hoveredIdRef = useRef<string | null>(null);
  const modeRef = useRef<InteractionMode>('none');
  const lineAlgRef = useRef(lineAlg);

  const dragStart = useRef<Point2D>({ x: 0, y: 0 });
  const dragStartTransform = useRef<{ x: number; y: number } | null>(null);
  const resizeStartBounds = useRef<{ minX: number; minY: number; maxX: number; maxY: number } | null>(null);
  const resizeCorner = useRef<string>('');
  const rotateStartAngle = useRef<number>(0);
  const rotateStartMouseAngle = useRef<number>(0);
  const controlPointInfo = useRef<{ shape: Shape; index: number } | null>(null);

  useEffect(() => {
    shapesRef.current = shapes;
  }, [shapes]);
  
  useEffect(() => { 
    selectedIdRef.current = selectedId; 
  }, [selectedId]);
  
  useEffect(() => { 
    lineAlgRef.current = lineAlg; 
    if (rendererRef.current) rendererRef.current.setLineAlgorithm(lineAlg); 
  }, [lineAlg]);

  const updateShapes = useCallback((newShapes: Shape[]) => {
    shapesRef.current = newShapes;
    if (onShapesChange) onShapesChange(newShapes);
  }, [onShapesChange]);

  //коорд мыши
  const getCanvasPoint = useCallback((e: React.MouseEvent<HTMLCanvasElement>): Point2D => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);


  //фигуры под курсором
  const findShapeAtPoint = useCallback((point: Point2D): Shape | null => {
    const currentShapes = shapesRef.current;
    for (let i = currentShapes.length - 1; i >= 0; i--) {
      if (currentShapes[i].hitTest(point.x, point.y)) return currentShapes[i];
    }
    return null;
  }, []);

  const drawSelectionHandles = useCallback((r: RasterRenderer, shape: Shape) => {
    const bounds = shape.getBounds();
    const half = 6 * r.dpr;
    const corners = [
      { x: bounds.minX, y: bounds.minY },
      { x: bounds.maxX, y: bounds.minY },
      { x: bounds.maxX, y: bounds.maxY },
      { x: bounds.minX, y: bounds.maxY }
    ];
    r.strokePolygon(corners, { r: 0, g: 120, b: 255, a: 255 }, 2);
    for (const c of corners) {
      r.fillCircle(c.x, c.y, half, { r: 255, g: 255, b: 255, a: 255 });
      r.fillCircle(c.x, c.y, half - 2, { r: 0, g: 120, b: 255, a: 255 });
    }
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const rotateY = bounds.minY - 20;
    r.drawLine(centerX, (bounds.minY + bounds.maxY) / 2, centerX, rotateY, { r: 0, g: 120, b: 255, a: 255 });
    r.fillCircle(centerX, rotateY, half, { r: 255, g: 255, b: 255, a: 255 });
    r.fillCircle(centerX, rotateY, half - 2, { r: 0, g: 255, b: 0, a: 255 });
  }, []);

  const drawControlPoints = useCallback((r: RasterRenderer, shape: Shape) => {
    if (!('getControlPoints' in shape)) return;
    const points = (shape as any).getControlPoints();
    const radius = 5 * r.dpr;
    for (const pt of points) {
      const device = shape.transformPointToDevice(pt.x, pt.y);
      r.fillCircle(device.x, device.y, radius + 2, { r: 255, g: 255, b: 255, a: 255 });
      r.fillCircle(device.x, device.y, radius, { r: 255, g: 140, b: 0, a: 255 });
    }
  }, []);

  const drawHoverHighlight = useCallback((r: RasterRenderer, shape: Shape) => {
    const bounds = shape.getBounds();
    r.strokePolygon([
      { x: bounds.minX, y: bounds.minY }, { x: bounds.maxX, y: bounds.minY },
      { x: bounds.maxX, y: bounds.maxY }, { x: bounds.minX, y: bounds.maxY }
    ], { r: 255, g: 255, b: 0, a: 200 }, 2);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const point = getCanvasPoint(e);
    const currentShapes = shapesRef.current;
    const currentSelectedId = selectedIdRef.current;
    const selectedShape = currentShapes.find(s => s.id === currentSelectedId);

    if (selectedShape) {
      const bounds = selectedShape.getBounds();
      const half = 12;
      const corners = [
        { type: 'nw', x: bounds.minX, y: bounds.minY },
        { type: 'ne', x: bounds.maxX, y: bounds.minY },
        { type: 'se', x: bounds.maxX, y: bounds.maxY },
        { type: 'sw', x: bounds.minX, y: bounds.maxY }
      ];
      for (const c of corners) {
        if (Math.hypot(point.x - c.x, point.y - c.y) <= half) {
          modeRef.current = 'resize';
          resizeCorner.current = c.type;
          resizeStartBounds.current = { minX: bounds.minX, minY: bounds.minY, maxX: bounds.maxX, maxY: bounds.maxY };
          dragStart.current = point;
          return;
        }
      }

      const centerX = (bounds.minX + bounds.maxX) / 2;
      const rotateY = bounds.minY - 20;
      if (Math.hypot(point.x - centerX, point.y - rotateY) <= half) {
        modeRef.current = 'rotate';
        const shapeCenter = { x: centerX, y: (bounds.minY + bounds.maxY) / 2 };
        const dx = point.x - shapeCenter.x;
        const dy = point.y - shapeCenter.y;
        rotateStartMouseAngle.current = Math.atan2(dy, dx);
        rotateStartAngle.current = selectedShape.transform.rotation;
        dragStart.current = point;
        return;
      }
    }

    if (selectedShape && 'getControlPoints' in selectedShape) {
      const points = (selectedShape as any).getControlPoints();
      const threshold = 10;
      for (let i = 0; i < points.length; i++) {
        const device = selectedShape.transformPointToDevice(points[i].x, points[i].y);
        if (Math.hypot(point.x - device.x, point.y - device.y) <= threshold) {
          modeRef.current = 'controlPoint';
          controlPointInfo.current = { shape: selectedShape, index: i };
          dragStart.current = point;
          return;
        }
      }
    }

    const hit = findShapeAtPoint(point);
    if (hit) {
      if (onSelectShape) onSelectShape(hit.id);
      modeRef.current = 'drag';
      dragStartTransform.current = { x: hit.transform.x, y: hit.transform.y };
      dragStart.current = point;
    } else {
      if (onSelectShape) onSelectShape(null);
      modeRef.current = 'none';
    }
  }, [getCanvasPoint, findShapeAtPoint, onSelectShape]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const point = getCanvasPoint(e);
    const currentMode = modeRef.current;
    
    if (currentMode === 'none') {
      const hit = findShapeAtPoint(point);
      hoveredIdRef.current = hit ? hit.id : null;
    }

    if (currentMode === 'drag' && selectedIdRef.current) {
      const shape = shapesRef.current.find(s => s.id === selectedIdRef.current);
      if (shape && dragStartTransform.current) {
        const dx = point.x - dragStart.current.x;
        const dy = point.y - dragStart.current.y;
        shape.transform.x = dragStartTransform.current.x + dx;
        shape.transform.y = dragStartTransform.current.y + dy;
        updateShapes([...shapesRef.current]);
      }
    } else if (currentMode === 'resize' && selectedIdRef.current && resizeStartBounds.current) {
      const shape = shapesRef.current.find(s => s.id === selectedIdRef.current);
      if (shape) {
        const dx = point.x - dragStart.current.x;
        const dy = point.y - dragStart.current.y;
        let { minX, minY, maxX, maxY } = resizeStartBounds.current;
        switch (resizeCorner.current) {
          case 'nw': minX += dx; minY += dy; break;
          case 'ne': maxX += dx; minY += dy; break;
          case 'se': maxX += dx; maxY += dy; break;
          case 'sw': minX += dx; maxY += dy; break;
        }
        if (maxX - minX < 10) maxX = minX + 10;
        if (maxY - minY < 10) maxY = minY + 10;
        shape.setBounds(minX, minY, maxX, maxY);
        updateShapes([...shapesRef.current]);
      }
    } else if (currentMode === 'rotate' && selectedIdRef.current) {
      const shape = shapesRef.current.find(s => s.id === selectedIdRef.current);
      if (shape) {
        const bounds = shape.getBounds();
        const center = { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 };
        const dx = point.x - center.x;
        const dy = point.y - center.y;
        let delta = Math.atan2(dy, dx) - rotateStartMouseAngle.current;
        shape.transform.rotation = rotateStartAngle.current + delta;
        updateShapes([...shapesRef.current]);
      }
    } else if (currentMode === 'controlPoint' && controlPointInfo.current) {
      const { shape, index } = controlPointInfo.current;
      const localPoint = shape.transformPointToLocal(point.x, point.y);
      if (localPoint && 'setControlPoint' in shape) {
        (shape as any).setControlPoint(index, localPoint);
        updateShapes([...shapesRef.current]);
      }
    }
  }, [getCanvasPoint, findShapeAtPoint, updateShapes]);

  const handleMouseUp = useCallback(() => {
    modeRef.current = 'none';
    dragStartTransform.current = null;
    resizeStartBounds.current = null;
    controlPointInfo.current = null;
  }, []);

  const handleMouseLeave = useCallback(() => {
    handleMouseUp();
    hoveredIdRef.current = null;
  }, [handleMouseUp]);


  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const renderer = new RasterRenderer(canvas);
    rendererRef.current = renderer;
    renderer.setLineAlgorithm(lineAlg);

    const resizeObserver = new ResizeObserver(() => renderer.resize());
    if (containerRef.current) resizeObserver.observe(containerRef.current);
    else resizeObserver.observe(canvas);

    let frameId: number;
    const frame = () => {
      const r = rendererRef.current;
      if (r && r.width > 0 && r.height > 0) {
        r.beginFrame(true);

        for (const shape of shapesRef.current) {
          shape.drawRaster(r);
        }

        const selected = shapesRef.current.find(s => s.id === selectedIdRef.current);
        if (selected) {
          drawSelectionHandles(r, selected);
          if (modeRef.current === 'controlPoint') drawControlPoints(r, selected);
        }

        const hovered = shapesRef.current.find(s => s.id === hoveredIdRef.current);
        if (hovered && hovered.id !== selectedIdRef.current) {
          drawHoverHighlight(r, hovered);
        }

        if (lineAlgRef.current === 'wu') {
          r.drawLineWu(50, 50, 750, 120, { r: 255, g: 0, b: 255, a: 255 });
        } else {
          r.drawLineBrassenham(50, 50, 750, 120, { r: 255, g: 165, b: 0, a: 255 });
        }
        r.commit();
      }
      frameId = requestAnimationFrame(frame);
    };
    frame();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      renderer.dispose();
    };
  }, [drawSelectionHandles, drawControlPoints, drawHoverHighlight, lineAlg]);

  return (
    <div ref={containerRef} className="w-full h-full bg-white overflow-auto">
      <canvas
        ref={canvasRef}
        width={3000}
        height={1500}
        style={{ 
          width: '100%', 
          height: '100%', 
          display: 'block',
          minWidth: '800px',
          minHeight: '600px'
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      />
    </div>
  );
};


export function createInitialShapes(): Shape[] {
  const rectStyle = {
    fillStyle: { r: 0, g: 0, b: 255, a: 255 },
    fillOpacity: 1,
    strokeStyle: { r: 0, g: 0, b: 0, a: 255 },
    strokeWidth: 3,
    strokeOpacity: 1,
  };
  const rect = new Rect('rect1', { x: 400, y: 300, rotation: 0.2, scaleX: 1.2, scaleY: 0.8 }, rectStyle, { width: 120, height: 80 });

  const ovalStyle = {
    fillStyle: { r: 255, g: 0, b: 0, a: 255 },
    fillOpacity: 0.5,
    strokeStyle: { r: 0, g: 0, b: 0, a: 255 },
    strokeWidth: 2,
    strokeOpacity: 1,
  };
  const oval = new Oval('oval1', { x: 380, y: 400, rotation: 0, scaleX: 2, scaleY: 3 }, ovalStyle, { radiusX: 70, radiusY: 40 });

  const lineStyle = {
    fillStyle: { r: 0, g: 0, b: 0, a: 0 },
    fillOpacity: 0,
    strokeStyle: { r: 0, g: 255, b: 0, a: 255 },
    strokeWidth: 4,
    strokeOpacity: 1,
  };
  const line = new Line('line1', { x: 600, y: 200, rotation: 0.5, scaleX: 1, scaleY: 1 }, lineStyle, { x1: -60, y1: -30, x2: 60, y2: 30 });

  const triangle = new Triangle('triRed', { x: 250, y: 200, rotation: 0, scaleX: 1, scaleY: 1 },
    { fillStyle: { r: 255, g: 0, b: 0, a: 255 }, fillOpacity: 1, strokeStyle: { r: 0, g: 0, b: 0, a: 255 }, strokeWidth: 2, strokeOpacity: 1 },
    { x1: -120, y1: -90, x2: 120, y2: -90, x3: 0, y3: 110 }
  );
  const triYellow = new Triangle('triYellow', { x: 650, y: 430, rotation: 0, scaleX: 1, scaleY: 1 },
    { fillStyle: { r: 255, g: 200, b: 0, a: 255 }, fillOpacity: 1, strokeStyle: { r: 0, g: 0, b: 0, a: 255 }, strokeWidth: 2, strokeOpacity: 1 },
    { x1: -80, y1: 60, x2: 80, y2: 60, x3: 0, y3: -60 }
  );
  const quad = new QuadraticBezier('quad1', { x: 800, y: 200, rotation: 0, scaleX: 1, scaleY: 1 },
    { fillStyle: { r: 0, g: 0, b: 0, a: 0 }, fillOpacity: 0, strokeStyle: { r: 255, g: 20, b: 147, a: 255 }, strokeWidth: 4, strokeOpacity: 1 },
    { x0: -80, y0: 0, x1: 0, y1: -80, x2: 80, y2: 0 }, 40
  );
  const cubic = new CubicBezier('cubic1', { x: 350, y: 650, rotation: 0, scaleX: 1, scaleY: 1 },
    { fillStyle: { r: 0, g: 0, b: 0, a: 0 }, fillOpacity: 0, strokeStyle: { r: 0, g: 255, b: 255, a: 255 }, strokeWidth: 4, strokeOpacity: 1 },
    { x0: -110, y0: 0, x1: -50, y1: -110, x2: 50, y2: 110, x3: 110, y3: 0 }, 50
  );
  const path = new PathBezier('path1', { x: 500, y: 600, rotation: 0, scaleX: 1, scaleY: 1 },
    { fillStyle: { r: 0, g: 0, b: 0, a: 0 }, fillOpacity: 0, strokeStyle: { r: 255, g: 165, b: 0, a: 255 }, strokeWidth: 4, strokeOpacity: 1 },
    [{ x: -100, y: -50 }, { x: -80, y: -100 }, { x: 0, y: -30 }, { x: 100, y: -90 }, { x: 100, y: -80 }],
    'catmull', true, 50
  );
  return [rect, oval, line, triangle, triYellow, quad, cubic, path];
}

export default CanvasScene;