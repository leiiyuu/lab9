import { mat3, type Mat3, type Point2D } from '../math/mat3';
import type { RasterRenderer, RGBA } from '../raster/RasterRenderer';
import type { Transform, Bounds, ShapeStyle } from './types';

export abstract class Shape {
    id: string;
    transform: Transform;
    style: ShapeStyle;

    constructor(id: string, transform: Transform, style: ShapeStyle) {
        this.id = id;
        this.transform = { ...transform };
        this.style = { ...style };
    }

    // матричные преобразования
    getLocalToDeviceMatrix(): Mat3 {
        const { x, y, rotation, scaleX, scaleY } = this.transform;
        return mat3.fromTransform(x, y, rotation, scaleX, scaleY);
    }

    getDeviceToLocalMatrix(): Mat3 | null {
        const m = this.getLocalToDeviceMatrix();
        return mat3.invert(m);
    }

    transformPointToDevice(px: number, py: number): Point2D {
        const m = this.getLocalToDeviceMatrix();
        return mat3.transformPoint(m, px, py);
    }

    transformPointToLocal(px: number, py: number): Point2D | null {
        const inv = this.getDeviceToLocalMatrix();
        if (!inv) return null;
        return mat3.transformPoint(inv, px, py);
    }

    //Центр и границы
    getCenter(): Point2D {
        const bounds = this.getBounds();
        return {
            x: (bounds.minX + bounds.maxX) / 2,
            y: (bounds.minY + bounds.maxY) / 2,
        };
    }

    resizeFromDeviceAABB(minX: number, minY: number, maxX: number, maxY: number): void {
        const localCenter = this.transformPointToLocal(
            (minX + maxX) / 2,
            (minY + maxY) / 2
        );
        if (!localCenter) return;


        const oldBounds = this.getBounds();
        const oldW = oldBounds.maxX - oldBounds.minX;
        const oldH = oldBounds.maxY - oldBounds.minY;
        const newW = maxX - minX;
        const newH = maxY - minY;

        if (oldW > 0 && oldH > 0) {
            this.transform.scaleX *= newW / oldW;
            this.transform.scaleY *= newH / oldH;
        }

        this.transform.x = (minX + maxX) / 2;
        this.transform.y = (minY + maxY) / 2;
    }

    setBounds(minX: number, minY: number, maxX: number, maxY: number): void {
        this.resizeFromDeviceAABB(minX, minY, maxX, maxY);
    }


    abstract drawRaster(renderer: RasterRenderer): void;
    abstract hitTest(px: number, py: number): boolean;
    abstract getBounds(): Bounds;
    abstract getLocalBounds(): Bounds;
    abstract toJSON(): any;
    abstract clone(): Shape;

    protected getFillRGBA(): RGBA {
        const { r, g, b } = this.style.fillStyle;
        const a = Math.round(this.style.fillOpacity * 255);
        return { r, g, b, a };
    }

    protected getStrokeRGBA(): RGBA {
        const { r, g, b } = this.style.strokeStyle;
        const a = Math.round(this.style.strokeOpacity * 255);
        return { r, g, b, a };
    }
}