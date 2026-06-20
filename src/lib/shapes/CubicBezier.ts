import { Shape } from './Shape';
import type { RasterRenderer } from '../raster/RasterRenderer';
import type { Transform, ShapeStyle } from './types';
import type { Point2D } from '../math/mat3';

export class CubicBezier extends Shape {
    x0: number; y0: number;
    x1: number; y1: number;
    x2: number; y2: number;
    x3: number; y3: number;
    steps: number;

    constructor(
        id: string,
        transform: Transform,
        style: ShapeStyle,
        geometry: { x0: number; y0: number; x1: number; y1: number; x2: number; y2: number; x3: number; y3: number },
        steps = 40
    ) {
        super(id, transform, style);
        this.x0 = geometry.x0; this.y0 = geometry.y0;
        this.x1 = geometry.x1; this.y1 = geometry.y1;
        this.x2 = geometry.x2; this.y2 = geometry.y2;
        this.x3 = geometry.x3; this.y3 = geometry.y3;
        this.steps = steps;
    }

    evalLocal(t: number): Point2D {
        const mt = 1 - t;
        const mt2 = mt * mt;
        const mt3 = mt2 * mt;
        const t2 = t * t;
        const t3 = t2 * t;
        return {
            x: mt3 * this.x0 + 3 * mt2 * t * this.x1 + 3 * mt * t2 * this.x2 + t3 * this.x3,
            y: mt3 * this.y0 + 3 * mt2 * t * this.y1 + 3 * mt * t2 * this.y2 + t3 * this.y3,
        };
    }

    flattenDevicePoints(): Point2D[] {
        const pts: Point2D[] = [];
        for (let i = 0; i <= this.steps; i++) {
            const p = this.evalLocal(i / this.steps);
            pts.push(this.transformPointToDevice(p.x, p.y));
        }
        return pts;
    }

    drawRaster(renderer: RasterRenderer): void {
        const pts = this.flattenDevicePoints();
        if (pts.length < 2) return;
        const strokeColor = this.getStrokeRGBA();
        if (strokeColor.a > 0 && this.style.strokeWidth > 0) {
            renderer.strokePolyline(pts, strokeColor, this.style.strokeWidth);
        }
    }

    hitTest(px: number, py: number): boolean {
        const pts = this.flattenDevicePoints();
        const threshold = this.style.strokeWidth / 2 + 4;
        for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            const dx = b.x - a.x, dy = b.y - a.y;
            const lenSq = dx * dx + dy * dy;
            if (lenSq === 0) continue;
            let t = ((px - a.x) * dx + (py - a.y) * dy) / lenSq;
            t = Math.max(0, Math.min(1, t));
            const cx = a.x + t * dx;
            const cy = a.y + t * dy;
            if (Math.hypot(px - cx, py - cy) <= threshold) return true;
        }
        return false;
    }

    getLocalBounds() {
        const pts = Array.from({ length: this.steps + 1 }, (_, i) => this.evalLocal(i / this.steps));
        return {
            minX: Math.min(...pts.map(p => p.x)),
            minY: Math.min(...pts.map(p => p.y)),
            maxX: Math.max(...pts.map(p => p.x)),
            maxY: Math.max(...pts.map(p => p.y)),
        };
    }

    getBounds() {
        const pts = this.flattenDevicePoints();
        return {
            minX: Math.min(...pts.map(p => p.x)),
            minY: Math.min(...pts.map(p => p.y)),
            maxX: Math.max(...pts.map(p => p.x)),
            maxY: Math.max(...pts.map(p => p.y)),
        };
    }

    getControlPoints(): Point2D[] {
        return [
            { x: this.x0, y: this.y0 },
            { x: this.x1, y: this.y1 },
            { x: this.x2, y: this.y2 },
            { x: this.x3, y: this.y3 },
        ];
    }

    setControlPoint(i: number, pt: Point2D) {
        if (i === 0) { this.x0 = pt.x; this.y0 = pt.y; }
        else if (i === 1) { this.x1 = pt.x; this.y1 = pt.y; }
        else if (i === 2) { this.x2 = pt.x; this.y2 = pt.y; }
        else if (i === 3) { this.x3 = pt.x; this.y3 = pt.y; }
    }

    clone(): CubicBezier {
        return new CubicBezier(
            `${this.id}_copy`,
            { ...this.transform },
            { ...this.style },
            { x0: this.x0, y0: this.y0, x1: this.x1, y1: this.y1, x2: this.x2, y2: this.y2, x3: this.x3, y3: this.y3 },
            this.steps
        );
    }

    toJSON() {
        return {
            type: 'cubic',
            id: this.id,
            transform: this.transform,
            style: this.style,
            x0: this.x0, y0: this.y0,
            x1: this.x1, y1: this.y1,
            x2: this.x2, y2: this.y2,
            x3: this.x3, y3: this.y3,
            steps: this.steps,
        };
    }
}