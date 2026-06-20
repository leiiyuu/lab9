import { Shape } from './Shape';
import type { RasterRenderer } from '../raster/RasterRenderer';
import type { Bounds, Transform, ShapeStyle, RectGeometry } from './types';
import type { Point2D } from '../math/mat3';

export class Rect extends Shape {
    width: number;
    height: number;

    //лок 
    constructor(id: string, transform: Transform, style: ShapeStyle, geometry: RectGeometry) {
        super(id, transform, style);
        this.width = geometry.width;
        this.height = geometry.height;
    }

    // лок углы (центр в (0,0))
    private getLocalCorners(): Point2D[] {
        const w2 = this.width / 2;
        const h2 = this.height / 2;
        return [
            { x: -w2, y: -h2 },
            { x:  w2, y: -h2 },
            { x:  w2, y:  h2 },
            { x: -w2, y:  h2 },
        ];
    }

    drawRaster(renderer: RasterRenderer): void {
        const corners = this.getLocalCorners();
        const worldCorners = corners.map(p => this.transformPointToDevice(p.x, p.y));

        const fillColor = this.getFillRGBA();
        if (fillColor.a > 0) {
            renderer.fillPolygon(worldCorners, fillColor);
        }

        const strokeColor = this.getStrokeRGBA();
        if (strokeColor.a > 0 && this.style.strokeWidth > 0) {
            renderer.strokePolygon(worldCorners, strokeColor, this.style.strokeWidth);
        }
    }

    hitTest(px: number, py: number): boolean {
        const local = this.transformPointToLocal(px, py);
        if (!local) return false;
        const w2 = this.width / 2;
        const h2 = this.height / 2;
        return local.x >= -w2 && local.x <= w2 && local.y >= -h2 && local.y <= h2;
    }

    getLocalBounds(): Bounds {
        const w2 = this.width / 2;
        const h2 = this.height / 2;
        return {
            minX: -w2,
            minY: -h2,
            maxX:  w2,
            maxY:  h2,
        };
    }

    getBounds(): Bounds {
        const corners = this.getLocalCorners();
        const worldCorners = corners.map(p => this.transformPointToDevice(p.x, p.y));
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const p of worldCorners) {
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x);
            maxY = Math.max(maxY, p.y);
        }
        return { minX, minY, maxX, maxY };
    }

    clone(): Rect {
        return new Rect(
            `${this.id}_copy`,
            { ...this.transform },
            { ...this.style },
            { width: this.width, height: this.height }
        );
    }

    toJSON() {
        return {
            type: 'rect',
            id: this.id,
            transform: this.transform,
            style: this.style,
            width: this.width,
            height: this.height,
        };
    }
}
