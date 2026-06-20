import { Shape } from './Shape';
import type { RasterRenderer } from '../raster/RasterRenderer';
import type { Bounds, Transform, ShapeStyle, LineGeometry } from './types';
import type { Point2D } from '../math/mat3';

export class Line extends Shape {
    x1: number;
    y1: number;
    x2: number;
    y2: number;

    constructor(id: string, transform: Transform, style: ShapeStyle, geometry: LineGeometry) {
        super(id, transform, style);
        this.x1 = geometry.x1;
        this.y1 = geometry.y1;
        this.x2 = geometry.x2;
        this.y2 = geometry.y2;
    }

    private getLocalEndpoints(): [Point2D, Point2D] {
        return [
            { x: this.x1, y: this.y1 },
            { x: this.x2, y: this.y2 },
        ];
    }

    drawRaster(renderer: RasterRenderer): void {
        const [p1, p2] = this.getLocalEndpoints();
        const worldP1 = this.transformPointToDevice(p1.x, p1.y);
        const worldP2 = this.transformPointToDevice(p2.x, p2.y);

        const strokeColor = this.getStrokeRGBA();
        if (strokeColor.a > 0 && this.style.strokeWidth > 0) {
            renderer.strokeLine(worldP1.x, worldP1.y, worldP2.x, worldP2.y, strokeColor, this.style.strokeWidth);
        }
    }

    hitTest(px: number, py: number): boolean {
        const local = this.transformPointToLocal(px, py);
        if (!local) return false;

        const ax = this.x1, ay = this.y1;
        const bx = this.x2, by = this.y2;
        const px_ = local.x, py_ = local.y;

        const abx = bx - ax;
        const aby = by - ay;
        const len2 = abx * abx + aby * aby;
        if (len2 === 0) {
            const dx = px_ - ax;
            const dy = py_ - ay;
            const dist2 = dx * dx + dy * dy;
            const threshold = this.style.strokeWidth / 2;
            return dist2 <= threshold * threshold;
        }

        let t = ((px_ - ax) * abx + (py_ - ay) * aby) / len2;
        t = Math.max(0, Math.min(1, t));

        const projX = ax + t * abx;
        const projY = ay + t * aby;

        const dx = px_ - projX;
        const dy = py_ - projY;
        const dist2 = dx * dx + dy * dy;

        const threshold = this.style.strokeWidth / 2;
        return dist2 <= threshold * threshold;
    }

    getLocalBounds(): Bounds {
        const [p1, p2] = this.getLocalEndpoints();
        return {
            minX: Math.min(p1.x, p2.x),
            minY: Math.min(p1.y, p2.y),
            maxX: Math.max(p1.x, p2.x),
            maxY: Math.max(p1.y, p2.y),
        };
    }

    getBounds(): Bounds {
        const [p1, p2] = this.getLocalEndpoints();
        const wp1 = this.transformPointToDevice(p1.x, p1.y);
        const wp2 = this.transformPointToDevice(p2.x, p2.y);
        return {
            minX: Math.min(wp1.x, wp2.x),
            minY: Math.min(wp1.y, wp2.y),
            maxX: Math.max(wp1.x, wp2.x),
            maxY: Math.max(wp1.y, wp2.y),
        };
    }

    clone(): Line {
        return new Line(
            `${this.id}_copy`,
            { ...this.transform },
            { ...this.style },
            { x1: this.x1, y1: this.y1, x2: this.x2, y2: this.y2 }
        );
    }

    toJSON() {
        return {
            type: 'line',
            id: this.id,
            transform: this.transform,
            style: this.style,
            x1: this.x1, y1: this.y1,
            x2: this.x2, y2: this.y2,
        };
    }
}
