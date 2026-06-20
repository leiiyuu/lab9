import { Shape } from './Shape';
import type { RasterRenderer } from '../raster/RasterRenderer';
import type { Transform, ShapeStyle } from './types';
import type { Point2D } from '../math/mat3';

type Point = { x: number; y: number };

export class Triangle extends Shape {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    x3: number;
    y3: number;

    constructor(
        id: string,
        transform: Transform,
        style: ShapeStyle,
        geometry: { x1: number; y1: number; x2: number; y2: number; x3: number; y3: number }
    ) {
        super(id, transform, style);
        this.x1 = geometry.x1;
        this.y1 = geometry.y1;
        this.x2 = geometry.x2;
        this.y2 = geometry.y2;
        this.x3 = geometry.x3;
        this.y3 = geometry.y3;
    }

    drawRaster(renderer: RasterRenderer): void {
        const pts = [
            this.transformPointToDevice(this.x1, this.y1),
            this.transformPointToDevice(this.x2, this.y2),
            this.transformPointToDevice(this.x3, this.y3),
        ];

        const fillColor = this.getFillRGBA();
        if (fillColor.a > 0) {
            renderer.fillPolygon(pts, fillColor);
        }

        const strokeColor = this.getStrokeRGBA();
        if (strokeColor.a > 0 && this.style.strokeWidth > 0) {
            renderer.strokePolygon(pts, strokeColor, this.style.strokeWidth);
        }
    }

    hitTest(px: number, py: number): boolean {
        const local = this.transformPointToLocal(px, py);
        if (!local) return false;

        const sign = (p1: Point, p2: Point, p3: Point) =>
            (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);

        const a = { x: this.x1, y: this.y1 };
        const b = { x: this.x2, y: this.y2 };
        const c = { x: this.x3, y: this.y3 };

        const d1 = sign(local, a, b);
        const d2 = sign(local, b, c);
        const d3 = sign(local, c, a);

        const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
        const hasPos = d1 > 0 || d2 > 0 || d3 > 0;

        return !(hasNeg && hasPos);
    }

    getLocalBounds() {
        const xs = [this.x1, this.x2, this.x3];
        const ys = [this.y1, this.y2, this.y3];
        return {
            minX: Math.min(...xs),
            minY: Math.min(...ys),
            maxX: Math.max(...xs),
            maxY: Math.max(...ys),
        };
    }

    getBounds() {
        const pts = [
            this.transformPointToDevice(this.x1, this.y1),
            this.transformPointToDevice(this.x2, this.y2),
            this.transformPointToDevice(this.x3, this.y3),
        ];
        return {
            minX: Math.min(...pts.map(p => p.x)),
            minY: Math.min(...pts.map(p => p.y)),
            maxX: Math.max(...pts.map(p => p.x)),
            maxY: Math.max(...pts.map(p => p.y)),
        };
    }

    getControlPoints(): Point2D[] {
        return [
            { x: this.x1, y: this.y1 },
            { x: this.x2, y: this.y2 },
            { x: this.x3, y: this.y3 },
        ];
    }

    setControlPoint(i: number, localPt: Point2D): void {
        if (i === 0) { this.x1 = localPt.x; this.y1 = localPt.y; }
        else if (i === 1) { this.x2 = localPt.x; this.y2 = localPt.y; }
        else if (i === 2) { this.x3 = localPt.x; this.y3 = localPt.y; }
    }

    clone(): Triangle {
        return new Triangle(
            `${this.id}_copy`,
            { ...this.transform },
            { ...this.style },
            { x1: this.x1, y1: this.y1, x2: this.x2, y2: this.y2, x3: this.x3, y3: this.y3 }
        );
    }

    toJSON() {
        return {
            type: 'triangle',
            id: this.id,
            transform: this.transform,
            style: this.style,
            x1: this.x1, y1: this.y1,
            x2: this.x2, y2: this.y2,
            x3: this.x3, y3: this.y3,
        };
    }
}