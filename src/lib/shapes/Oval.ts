import { Shape } from './Shape';
import type { RasterRenderer } from '../raster/RasterRenderer';
import type { Bounds, Transform, ShapeStyle, OvalGeometry } from './types';
import type { Point2D } from '../math/mat3';

export class Oval extends Shape {
    radiusX: number;
    radiusY: number;

    constructor(id: string, transform: Transform, style: ShapeStyle, geometry: OvalGeometry) {
        super(id, transform, style);
        this.radiusX = geometry.radiusX;
        this.radiusY = geometry.radiusY;
    }

    // Получить точки для аппроксимации эллипса (36 точек достаточно)
    private getLocalPoints(segments: number = 36): Point2D[] {
        const points: Point2D[] = [];
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            const x = this.radiusX * Math.cos(angle);
            const y = this.radiusY * Math.sin(angle);
            points.push({ x, y });
        }
        return points;
    }

    drawRaster(renderer: RasterRenderer): void {
        const localPoints = this.getLocalPoints();
        const worldPoints = localPoints.map(p => this.transformPointToDevice(p.x, p.y));

        const fillColor = this.getFillRGBA();
        if (fillColor.a > 0) {
            renderer.fillPolygon(worldPoints, fillColor);
        }

        const strokeColor = this.getStrokeRGBA();
        if (strokeColor.a > 0 && this.style.strokeWidth > 0) {
            renderer.strokePolygon(worldPoints, strokeColor, this.style.strokeWidth);
        }
    }

    hitTest(px: number, py: number): boolean {
        const local = this.transformPointToLocal(px, py);
        if (!local) return false;
        const nx = local.x / this.radiusX;
        const ny = local.y / this.radiusY;
        return nx * nx + ny * ny <= 1.0;
    }

    getLocalBounds(): Bounds {
        return {
            minX: -this.radiusX,
            minY: -this.radiusY,
            maxX: this.radiusX,
            maxY: this.radiusY,
        };
    }

    getBounds(): Bounds {
        const localPoints = this.getLocalPoints();
        const worldPoints = localPoints.map(p => this.transformPointToDevice(p.x, p.y));
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const p of worldPoints) {
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x);
            maxY = Math.max(maxY, p.y);
        }
        return { minX, minY, maxX, maxY };
    }

    clone(): Oval {
        return new Oval(
            `${this.id}_copy`,
            { ...this.transform },
            { ...this.style },
            { radiusX: this.radiusX, radiusY: this.radiusY }
        );
    }

    toJSON() {
        return {
            type: 'oval',
            id: this.id,
            transform: this.transform,
            style: this.style,
            radiusX: this.radiusX,
            radiusY: this.radiusY,
        };
    }
}
