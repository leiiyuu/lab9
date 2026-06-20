import type { RGBA } from '../raster/RasterRenderer';

export interface Transform {
    x: number;
    y: number;
    rotation: number;
    scaleX: number;
    scaleY: number;
}

export interface Bounds {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
}

export interface ShapeStyle {
    fillStyle: RGBA;
    fillOpacity: number;
    strokeStyle: RGBA;
    strokeWidth: number;
    strokeOpacity: number;
}

export interface RectGeometry {
    width: number;
    height: number;
}

export interface LineGeometry {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
}

export interface OvalGeometry {
    radiusX: number;
    radiusY: number;
}