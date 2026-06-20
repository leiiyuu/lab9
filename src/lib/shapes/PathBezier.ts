import { Shape } from './Shape';
import type { RasterRenderer } from '../raster/RasterRenderer';
import type { Transform, ShapeStyle } from './types';
import type { Point2D } from '../math/mat3';

export type PathMode = 'polyline' | 'bezier' | 'catmull';
type CubicSegment = {
    x0: number; y0: number;
    x1: number; y1: number;
    x2: number; y2: number;
    x3: number; y3: number;
};

export class PathBezier extends Shape {
    points: Point2D[];
    mode: PathMode;
    closed: boolean;
    steps: number;

    constructor(
        id: string,
        transform: Transform,
        style: ShapeStyle,
        points: Point2D[] = [],
        mode: PathMode = 'polyline',
        closed = false,
        steps = 40
    ) {
        super(id, transform, style);
        this.points = points.map(p => ({ x: p.x, y: p.y }));
        this.mode = mode;
        this.closed = closed;
        this.steps = steps;
    }

    getControlPoints(): Point2D[] {
        return this.points.map(p => ({ x: p.x, y: p.y }));
    }

    setControlPoint(index: number, pt: Point2D): void {
        if (index >= 0 && index < this.points.length) {
            this.points[index] = { x: pt.x, y: pt.y };
        }
    }

    addPointLocal(pt: Point2D, insertAtIndex?: number): void {
        if (insertAtIndex !== undefined && insertAtIndex >= 0 && insertAtIndex <= this.points.length) {
            this.points.splice(insertAtIndex, 0, { x: pt.x, y: pt.y });
        } else {
            this.points.push({ x: pt.x, y: pt.y });
        }
    }

    removePoint(index: number): void {
        if (index >= 0 && index < this.points.length) {
            this.points.splice(index, 1);
        }
    }

    private evalCubic(seg: CubicSegment, t: number): Point2D {
        const mt = 1 - t;
        const mt2 = mt * mt;
        const mt3 = mt2 * mt;
        const t2 = t * t;
        const t3 = t2 * t;
        return {
            x: mt3 * seg.x0 + 3 * mt2 * t * seg.x1 + 3 * mt * t2 * seg.x2 + t3 * seg.x3,
            y: mt3 * seg.y0 + 3 * mt2 * t * seg.y1 + 3 * mt * t2 * seg.y2 + t3 * seg.y3,
        };
    }

    private catmullToBeziers(): CubicSegment[] {
        const pts = this.points;
        const n = pts.length;
        if (n < 2) return [];

        const get = (i: number): Point2D => {
            if (this.closed) {
                return pts[(i + n) % n];
            } else {
                if (i < 0) return pts[0];
                if (i >= n) return pts[n - 1];
                return pts[i];
            }
        };

        const beziers: CubicSegment[] = [];
        const segmentCount = this.closed ? n : n - 1;

        for (let i = 0; i < segmentCount; i++) {
            const p0 = get(i - 1);
            const p1 = get(i);
            const p2 = get(i + 1);
            const p3 = get(i + 2);
            beziers.push({
                x0: p1.x, y0: p1.y,
                x1: p1.x + (p2.x - p0.x) / 6,
                y1: p1.y + (p2.y - p0.y) / 6,
                x2: p2.x - (p3.x - p1.x) / 6,
                y2: p2.y - (p3.y - p1.y) / 6,
                x3: p2.x, y3: p2.y,
            });
        }
        return beziers;
    }

    private getApproxLocalPoints(): Point2D[] {
        if (this.points.length === 0) return [];

        if (this.mode === 'polyline') {
            return this.points.map(p => ({ x: p.x, y: p.y }));
        }

        if (this.mode === 'bezier') {
            const result: Point2D[] = [];
            for (let i = 0; i + 3 < this.points.length; i += 3) {
                const seg: CubicSegment = {
                    x0: this.points[i].x, y0: this.points[i].y,
                    x1: this.points[i+1].x, y1: this.points[i+1].y,
                    x2: this.points[i+2].x, y2: this.points[i+2].y,
                    x3: this.points[i+3].x, y3: this.points[i+3].y,
                };
                for (let s = 0; s <= this.steps; s++) {
                    if (result.length > 0 && s === 0) continue; // избегаем дублирования точек стыка
                    result.push(this.evalCubic(seg, s / this.steps));
                }
            }
            return result;
        }

        if (this.mode === 'catmull') {
            const beziers = this.catmullToBeziers();
            const result: Point2D[] = [];
            for (const seg of beziers) {
                for (let s = 0; s <= this.steps; s++) {
                    if (result.length > 0 && s === 0) continue;
                    result.push(this.evalCubic(seg, s / this.steps));
                }
            }
            return result;
        }

        return [];
    }

    flattenDevicePoints(): Point2D[] {
        return this.getApproxLocalPoints().map(p => this.transformPointToDevice(p.x, p.y));
    }

    drawRaster(renderer: RasterRenderer): void {
        const pts = this.flattenDevicePoints();
        if (pts.length < 2) return;
        const strokeColor = this.getStrokeRGBA();
        if (strokeColor.a > 0 && this.style.strokeWidth > 0) {
            if (this.closed) {
                renderer.strokePolygon(pts, strokeColor, this.style.strokeWidth);
            } else {
                renderer.strokePolyline(pts, strokeColor, this.style.strokeWidth);
            }
        }
    }


    hitTest(px: number, py: number): boolean {
        const pts = this.flattenDevicePoints();
        if (pts.length < 2) return false;
        const threshold = this.style.strokeWidth / 2 + 4;
        const count = this.closed ? pts.length : pts.length - 1;
        for (let i = 0; i < count; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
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
        const pts = this.getApproxLocalPoints();
        if (pts.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
        return {
            minX: Math.min(...pts.map(p => p.x)),
            minY: Math.min(...pts.map(p => p.y)),
            maxX: Math.max(...pts.map(p => p.x)),
            maxY: Math.max(...pts.map(p => p.y)),
        };
    }

    getBounds() {
        const pts = this.flattenDevicePoints();
        if (pts.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
        return {
            minX: Math.min(...pts.map(p => p.x)),
            minY: Math.min(...pts.map(p => p.y)),
            maxX: Math.max(...pts.map(p => p.x)),
            maxY: Math.max(...pts.map(p => p.y)),
        };
    }

    clone(): PathBezier {
        return new PathBezier(
            `${this.id}_copy`,
            { ...this.transform },
            { ...this.style },
            this.points.map(p => ({ x: p.x, y: p.y })),
            this.mode,
            this.closed,
            this.steps
        );
    }

    toJSON() {
        return {
            type: 'path',
            id: this.id,
            transform: this.transform,
            style: this.style,
            points: this.points.map(p => ({ x: p.x, y: p.y })),
            mode: this.mode,
            closed: this.closed,
            steps: this.steps,
        };
    }
}