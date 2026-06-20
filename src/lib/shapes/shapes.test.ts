import { describe, it, expect } from 'vitest';
import { Rect, Line, Oval } from './index';
import type { Transform, ShapeStyle } from './types';

const defaultTransform: Transform = { x: 100, y: 100, rotation: 0, scaleX: 1, scaleY: 1 };
const defaultStyle: ShapeStyle = {
    fillStyle: { r: 255, g: 0, b: 0, a: 255 },
    fillOpacity: 1,
    strokeStyle: { r: 0, g: 0, b: 0, a: 255 },
    strokeWidth: 2,
    strokeOpacity: 1,
};

describe('Rect', () => {
    const rect = new Rect('r1', defaultTransform, defaultStyle, { width: 80, height: 40 });

    it('hitTest inside', () => {
        const worldCenter = rect.transformPointToDevice(0, 0);
        expect(rect.hitTest(worldCenter.x, worldCenter.y)).toBe(true);
    });

    it('hitTest outside', () => {
        const farPoint = rect.transformPointToDevice(100, 0);
        expect(rect.hitTest(farPoint.x, farPoint.y)).toBe(false);
    });

    it('local bounds', () => {
        const lb = rect.getLocalBounds();
        expect(lb.minX).toBe(-40);
        expect(lb.maxX).toBe(40);
        expect(lb.minY).toBe(-20);
        expect(lb.maxY).toBe(20);
    });
});

describe('Line', () => {
    const line = new Line('l1', defaultTransform, defaultStyle, { x1: -50, y1: 0, x2: 50, y2: 0 });
    line.style.strokeWidth = 6;

    it('hitTest near line', () => {
        const nearPoint = line.transformPointToDevice(0, 2);
        expect(line.hitTest(nearPoint.x, nearPoint.y)).toBe(true);
    });

    it('hitTest far from line', () => {
        const farPoint = line.transformPointToDevice(0, 20);
        expect(line.hitTest(farPoint.x, farPoint.y)).toBe(false);
    });
});

describe('Oval', () => {
    const oval = new Oval('o1', defaultTransform, defaultStyle, { radiusX: 60, radiusY: 30 });

    it('hitTest inside', () => {
        const inside = oval.transformPointToDevice(30, 15);
        expect(oval.hitTest(inside.x, inside.y)).toBe(true);
    });

    it('hitTest outside', () => {
        const outside = oval.transformPointToDevice(70, 0);
        expect(oval.hitTest(outside.x, outside.y)).toBe(false);
    });
});
