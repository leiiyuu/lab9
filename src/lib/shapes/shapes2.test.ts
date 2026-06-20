import { describe, it, expect } from 'vitest';
import { Triangle, QuadraticBezier, CubicBezier, PathBezier } from './index';
import type { Transform, ShapeStyle } from './types';


const defaultTransform: Transform = { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 };
const testStyle: ShapeStyle = {
    fillStyle: { r: 255, g: 0, b: 0, a: 255 },
    fillOpacity: 1,
    strokeStyle: { r: 0, g: 0, b: 0, a: 255 },
    strokeWidth: 6,
    strokeOpacity: 1,
};

// ========== Triangle ==========
describe('Triangle', () => {
    const triangle = new Triangle(
        'tri1',
        defaultTransform,
        testStyle,
        { x1: -40, y1: -30, x2: 40, y2: -30, x3: 0, y3: 40 }
    );

    it('hitTest inside', () => {
   
        expect(triangle.hitTest(0, -5)).toBe(true);

        expect(triangle.hitTest(0, 20)).toBe(true);
    });

    it('hitTest on boundary (approx)', () => {
  
        expect(triangle.hitTest(0, -30)).toBe(true);
    });

    it('hitTest outside', () => {
        expect(triangle.hitTest(100, 100)).toBe(false);
        expect(triangle.hitTest(0, -50)).toBe(false);
    });

    it('local bounds', () => {
        const bounds = triangle.getLocalBounds();
        expect(bounds.minX).toBe(-40);
        expect(bounds.maxX).toBe(40);
        expect(bounds.minY).toBe(-30);
        expect(bounds.maxY).toBe(40);
    });

    it('bounds after transformation', () => {
        const moved = new Triangle(
            'tri2',
            { x: 100, y: 100, rotation: 0.5, scaleX: 2, scaleY: 2 },
            testStyle,
            { x1: -40, y1: -30, x2: 40, y2: -30, x3: 0, y3: 40 }
        );
        const bounds = moved.getBounds();
        expect(bounds.minX).toBeLessThan(bounds.maxX);
        expect(bounds.minY).toBeLessThan(bounds.maxY);
    });
});

// ========== QuadraticBezier ==========
describe('QuadraticBezier', () => {
    const bezier = new QuadraticBezier(
        'quad1',
        defaultTransform,
        testStyle,
        { x0: -50, y0: 0, x1: 0, y1: -80, x2: 50, y2: 0 },
        20
    );

    it('hitTest near curve', () => {

        const mid = bezier.evalLocal(0.5);
        expect(bezier.hitTest(mid.x, mid.y)).toBe(true);
    
        expect(bezier.hitTest(0, -35)).toBe(true);
    });

    it('hitTest far from curve', () => {
        expect(bezier.hitTest(100, 100)).toBe(false);
        expect(bezier.hitTest(0, -100)).toBe(false);
    });

    it('local bounds', () => {
    const bounds = bezier.getLocalBounds();
    expect(bounds.minX).toBeLessThanOrEqual(-50);
    expect(bounds.maxX).toBeGreaterThanOrEqual(50);
    expect(bounds.minY).toBeLessThanOrEqual(-30);
    expect(bounds.maxY).toBeGreaterThanOrEqual(0);
});

    it('control point modification', () => {
        const ctrlPoints = bezier.getControlPoints();
        expect(ctrlPoints.length).toBe(3);

        bezier.setControlPoint(1, { x: 0, y: -40 });
        const newMid = bezier.evalLocal(0.5);
        expect(newMid.y).toBeGreaterThan(-80); 
    });
});

// ========== CubicBezier ==========
describe('CubicBezier', () => {
    const cubic = new CubicBezier(
        'cubic1',
        defaultTransform,
        testStyle,
        { x0: -80, y0: 0, x1: -40, y1: -60, x2: 40, y2: -60, x3: 80, y3: 0 },
        30
    );

    it('hitTest near curve', () => {
        const mid = cubic.evalLocal(0.5);
        expect(cubic.hitTest(mid.x, mid.y)).toBe(true);

        expect(cubic.hitTest(0, -45)).toBe(true);
    });

    it('hitTest outside', () => {
        expect(cubic.hitTest(0, 20)).toBe(false);
        expect(cubic.hitTest(100, 0)).toBe(false);
    });

    it('local bounds', () => {
    const bounds = cubic.getLocalBounds();
    expect(bounds.minX).toBeLessThanOrEqual(-80);
    expect(bounds.maxX).toBeGreaterThanOrEqual(80);
    expect(bounds.minY).toBeLessThanOrEqual(-40);
    expect(bounds.maxY).toBeGreaterThanOrEqual(0);
});

    it('serialization toJSON', () => {
        const json = cubic.toJSON();
        expect(json.type).toBe('cubicBezier');
        expect(json.id).toBe('cubic1');
        expect(json.x0).toBe(-80);
        expect(json.x3).toBe(80);
        expect(json.steps).toBe(30);
    });
});

// ========== PathBezier ==========
describe('PathBezier', () => {
    const points = [
        { x: 0, y: 0 },
        { x: 50, y: -30 },
        { x: 100, y: 0 },
        { x: 150, y: 40 },
    ];

    it('polyline mode – hitTest', () => {
        const path = new PathBezier('path1', defaultTransform, testStyle, points, 'polyline', false, 10);

        expect(path.hitTest(25, -15)).toBe(true);

        expect(path.hitTest(0, 100)).toBe(false);
    });

    it('closed polyline – bounds', () => {
        const closed = new PathBezier('path2', defaultTransform, testStyle, points, 'polyline', true, 10);
        const bounds = closed.getLocalBounds();
        expect(bounds.minX).toBe(0);
        expect(bounds.maxX).toBe(150);
        expect(bounds.minY).toBe(-30);
        expect(bounds.maxY).toBe(40);
    });

    it('catmull mode – smoothing', () => {
    const catmull = new PathBezier('path3', defaultTransform, testStyle, points, 'catmull', false, 20);
    const bounds = catmull.getLocalBounds();
    expect(bounds.minX).toBeLessThanOrEqual(0);
    expect(bounds.maxX).toBeGreaterThanOrEqual(150);
    expect(catmull.hitTest(50, -30)).toBe(true);
    const devicePoints = catmull.flattenDevicePoints();
    expect(devicePoints.length).toBeGreaterThan(0);
});

    it('adding and removing control points', () => {
        const path = new PathBezier('path4', defaultTransform, testStyle, [{ x: 0, y: 0 }], 'polyline', false);
        expect(path.getControlPoints().length).toBe(1);
        path.addPointLocal({ x: 10, y: 10 });
        expect(path.getControlPoints().length).toBe(2);
        path.removePoint(0);
        expect(path.getControlPoints().length).toBe(1);
    });

    it('toJSON serialization', () => {
        const path = new PathBezier('path5', defaultTransform, testStyle, points, 'catmull', true, 50);
        const json = path.toJSON();
        expect(json.type).toBe('pathBezier');
        expect(json.mode).toBe('catmull');
        expect(json.closed).toBe(true);
        expect(json.points.length).toBe(4);
    });
});