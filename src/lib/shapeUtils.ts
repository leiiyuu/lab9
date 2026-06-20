import {
  Rect,
  Oval,
  Line,
  Triangle,
  QuadraticBezier,
  CubicBezier,
  PathBezier,
} from './shapes';
import type { Shape } from './shapes/Shape';
import type { Transform, ShapeStyle } from './shapes/types';

export function shapeFromJSON(data: any): Shape | null {
  const { type, id, transform, style } = data;

  switch (type) {
    case 'rect':
      return new Rect(
        id,
        transform as Transform,
        style as ShapeStyle,
        { width: data.width, height: data.height }
      );

    case 'oval':
      return new Oval(
        id,
        transform as Transform,
        style as ShapeStyle,
        { radiusX: data.radiusX, radiusY: data.radiusY }
      );

    case 'line':
      return new Line(
        id,
        transform as Transform,
        style as ShapeStyle,
        { x1: data.x1, y1: data.y1, x2: data.x2, y2: data.y2 }
      );

    case 'triangle':
      return new Triangle(
        id,
        transform as Transform,
        style as ShapeStyle,
        { x1: data.x1, y1: data.y1, x2: data.x2, y2: data.y2, x3: data.x3, y3: data.y3 }
      );

    case 'quadratic':
      return new QuadraticBezier(
        id,
        transform as Transform,
        style as ShapeStyle,
        { x0: data.x0, y0: data.y0, x1: data.x1, y1: data.y1, x2: data.x2, y2: data.y2 },
        data.steps || 40
      );

    case 'cubic':
      return new CubicBezier(
        id,
        transform as Transform,
        style as ShapeStyle,
        { x0: data.x0, y0: data.y0, x1: data.x1, y1: data.y1, x2: data.x2, y2: data.y2, x3: data.x3, y3: data.y3 },
        data.steps || 50
      );

    case 'path':
      return new PathBezier(
        id,
        transform as Transform,
        style as ShapeStyle,
        data.points || [],
        data.mode || 'catmull',
        data.closed || false,
        data.steps || 50
      );

    default:
      console.warn('Неизвестный тип фигуры:', type);
      return null;
  }
}

export function shapesFromJSON(shapesData: any[]): Shape[] {
  const result: Shape[] = [];
  for (const data of shapesData) {
    const shape = shapeFromJSON(data);
    if (shape) result.push(shape);
  }
  return result;
}