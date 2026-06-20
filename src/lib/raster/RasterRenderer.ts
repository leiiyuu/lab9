
export type RGBA = { r: number; g: number; b: number; a: number };
export type LineAlg = 'bresenham' | 'wu';

export function clampByte(v: number): number {
    return Math.min(255, Math.max(0, Math.round(v)));
}


export function hexToRGBA(hex: string, alpha = 255): RGBA {
    let r = 0, g = 0, b = 0;
    
    hex = hex.replace('#', '');
    
    if (hex.length === 3) {
        r = parseInt(hex[0] + hex[0], 16);
        g = parseInt(hex[1] + hex[1], 16);
        b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length === 6) {
        r = parseInt(hex.substring(0, 2), 16);
        g = parseInt(hex.substring(2, 4), 16);
        b = parseInt(hex.substring(4, 6), 16);
    }
    
    return { r, g, b, a: alpha };
}

export class RasterRenderer {
    private ctx: CanvasRenderingContext2D;
    private imageData: ImageData | null = null;
    private buf!: Uint8ClampedArray;
    
    width = 0;
    height = 0;
    dpr = 1;
    
    private canvas: HTMLCanvasElement;
    private _onWindowResize: () => void;
    private lineAlg: LineAlg = 'bresenham';
    
    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
            throw new Error('No 2D context');
        }
        
        this.ctx = ctx;
        this._onWindowResize = () => this.resize();
        window.addEventListener('resize', this._onWindowResize);
        
        this.resize();
    }
    
    dispose() {
        window.removeEventListener('resize', this._onWindowResize);
    }
    
    setLineAlgorithm(a: LineAlg) {
        this.lineAlg = a;
    }
    
    getLineAlgorithm(): LineAlg {
        return this.lineAlg;
    }
    
    drawLine(x0: number, y0: number, x1: number, y1: number, color: RGBA) {
        if (this.lineAlg === 'wu') {
            this.drawLineWu(x0, y0, x1, y1, color);
        } else {
            this.drawLineBrassenham(x0, y0, x1, y1, color);
        }
    }
    

    private idx(x: number, y: number): number {
        const xi = Math.floor(x);
        const yi = Math.floor(y);
        
        if (xi < 0 || xi >= this.width || yi < 0 || yi >= this.height) {
            return -1;
        }
        
        return (yi * this.width + xi) * 4;
    }
    

    setPixel(x: number, y: number, color: RGBA) {
        const index = this.idx(x, y);
        if (index === -1) return;
        
        this.buf[index] = clampByte(color.r);
        this.buf[index + 1] = clampByte(color.g);
        this.buf[index + 2] = clampByte(color.b);
        this.buf[index + 3] = clampByte(color.a);
    }
    

    private blendPixel(x: number, y: number, color: RGBA, alphaFactor = 1) {
    const index = this.idx(x, y);
    if (index === -1) return;
    
    const srcA = (color.a / 255) * alphaFactor;
    
    if (srcA <= 0) return;

    if (srcA >= 1) {
        this.buf[index] = color.r;
        this.buf[index + 1] = color.g;
        this.buf[index + 2] = color.b;
        this.buf[index + 3] = 255;
        return;
    }

    const dstR = this.buf[index];
    const dstG = this.buf[index + 1];
    const dstB = this.buf[index + 2];
    const dstA = this.buf[index + 3] / 255;

    const outA = srcA + dstA * (1 - srcA);
    
    const outR = (color.r * srcA + dstR * dstA * (1 - srcA)) / outA;
    const outG = (color.g * srcA + dstG * dstA * (1 - srcA)) / outA;
    const outB = (color.b * srcA + dstB * dstA * (1 - srcA)) / outA;
    
    this.buf[index] = clampByte(outR);
    this.buf[index + 1] = clampByte(outG);
    this.buf[index + 2] = clampByte(outB);
    this.buf[index + 3] = clampByte(outA * 255);
}

    resize() {
        this.dpr = window.devicePixelRatio || 1;
        
        const rect = this.canvas.getBoundingClientRect();
        this.width = Math.max(1, Math.floor(rect.width * this.dpr));
        this.height = Math.max(1, Math.floor(rect.height * this.dpr));
        
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.canvas.style.width = `${rect.width}px`;
        this.canvas.style.height = `${rect.height}px`;
        
        this.imageData = this.ctx.createImageData(this.width, this.height);
        this.buf = this.imageData.data;
    }

    beginFrame(clear = true) {
        if (clear && this.buf) {
            for (let i = 0; i < this.buf.length; i++) {
                this.buf[i] = 0;
            }
        }
    }

    commit() {
        if (this.imageData) {
            this.ctx.putImageData(this.imageData, 0, 0);
        }
    }

    drawLineBrassenham(x0: number, y0: number, x1: number, y1: number, color: RGBA) {
        let x = Math.round(x0);
        let y = Math.round(y0);
        const xEnd = Math.round(x1);
        const yEnd = Math.round(y1);
        
        let dx = Math.abs(xEnd - x);
        let dy = Math.abs(yEnd - y);
        const sx = x < xEnd ? 1 : -1;
        const sy = y < yEnd ? 1 : -1;
        
        let err = dx - dy;
        
        while (true) {
            this.setPixel(x, y, color);
            
            if (x === xEnd && y === yEnd) break;
            
            const e2 = 2 * err;
            if (e2 > -dy) {
                err -= dy;
                x += sx;
            }
            if (e2 < dx) {
                err += dx;
                y += sy;
            }
        }
    }


    private fpart(x: number): number {
        return x - Math.floor(x);
    }
    
    private rfpart(x: number): number {
        return 1 - this.fpart(x);
    }

    drawLineWu(x0: number, y0: number, x1: number, y1: number, color: RGBA) {
        let steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
        
        if (steep) {
            [x0, y0] = [y0, x0];
            [x1, y1] = [y1, x1];
        }
        
        if (x0 > x1) {
            [x0, x1] = [x1, x0];
            [y0, y1] = [y1, y0];
        }
        
        const dx = x1 - x0;
        const dy = y1 - y0;
        const gradient = dx === 0 ? 1 : dy / dx;

        let xEnd = Math.round(x0);
        let yEnd = y0 + gradient * (xEnd - x0);
        let xGap = this.rfpart(x0 + 0.5);
        let xPixel1 = xEnd;
        let yPixel1 = Math.floor(yEnd);
        
        if (steep) {
            this.blendPixel(yPixel1, xPixel1, color, this.rfpart(yEnd) * xGap);
            this.blendPixel(yPixel1 + 1, xPixel1, color, this.fpart(yEnd) * xGap);
        } else {
            this.blendPixel(xPixel1, yPixel1, color, this.rfpart(yEnd) * xGap);
            this.blendPixel(xPixel1, yPixel1 + 1, color, this.fpart(yEnd) * xGap);
        }
        
        let intery = yEnd + gradient;

        xEnd = Math.round(x1);
        yEnd = y1 + gradient * (xEnd - x1);
        xGap = this.fpart(x1 + 0.5);
        let xPixel2 = xEnd;
        let yPixel2 = Math.floor(yEnd);
        
        if (steep) {
            this.blendPixel(yPixel2, xPixel2, color, this.rfpart(yEnd) * xGap);
            this.blendPixel(yPixel2 + 1, xPixel2, color, this.fpart(yEnd) * xGap);
        } else {
            this.blendPixel(xPixel2, yPixel2, color, this.rfpart(yEnd) * xGap);
            this.blendPixel(xPixel2, yPixel2 + 1, color, this.fpart(yEnd) * xGap);
        }

        for (let x = xPixel1 + 1; x <= xPixel2 - 1; x++) {
            if (steep) {
                this.blendPixel(Math.floor(intery), x, color, this.rfpart(intery));
                this.blendPixel(Math.floor(intery) + 1, x, color, this.fpart(intery));
            } else {
                this.blendPixel(x, Math.floor(intery), color, this.rfpart(intery));
                this.blendPixel(x, Math.floor(intery) + 1, color, this.fpart(intery));
            }
            intery += gradient;
        }
    }

private drawHSpan(y: number, x0: number, x1: number, color: RGBA, useBlend = false) {
    const startX = Math.min(x0, x1);
    const endX = Math.max(x0, x1);
    
    for (let x = startX; x <= endX; x++) {
        if (useBlend) {
            this.blendPixel(x, y, color);
        } else {
            this.setPixel(x, y, color);
        }
    }
}

    fillPolygon(points: { x: number; y: number }[], color: RGBA) {
    if (points.length < 3) return;
    
    let minY = Infinity;
    let maxY = -Infinity;
    
    for (const p of points) {
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
    }
    
    minY = Math.max(0, Math.floor(minY));
    maxY = Math.min(this.height - 1, Math.ceil(maxY));
    
    const useBlend = color.a < 255;
    
    for (let y = minY; y <= maxY; y++) {
        const intersections: number[] = [];
        
        for (let i = 0; i < points.length; i++) {
            const p1 = points[i];
            const p2 = points[(i + 1) % points.length];
            
            if ((p1.y <= y && p2.y > y) || (p2.y <= y && p1.y > y)) {
                const t = (y - p1.y) / (p2.y - p1.y);
                const x = p1.x + t * (p2.x - p1.x);
                intersections.push(x);
            }
        }

        intersections.sort((a, b) => a - b);

        for (let i = 0; i < intersections.length; i += 2) {
            if (i + 1 < intersections.length) {
                const xStart = Math.max(0, Math.floor(intersections[i]));
                const xEnd = Math.min(this.width - 1, Math.ceil(intersections[i + 1]));
                if (xStart <= xEnd) {
                    for (let x = xStart; x <= xEnd; x++) {
                        if (useBlend) {
                            this.blendPixel(x, y, color);
                        } else {
                            this.setPixel(x, y, color);
                        }
                    }
                }
            }
        }
    }
}

fillCircle(cx: number, cy: number, radius: number, color: RGBA) {
    const r = Math.abs(radius);
    const startY = Math.max(0, Math.floor(cy - r));
    const endY = Math.min(this.height - 1, Math.ceil(cy + r));
    
    for (let y = startY; y <= endY; y++) {
        const dy = y - cy;
        const dx = Math.sqrt(r * r - dy * dy);
        
        const xStart = Math.max(0, Math.floor(cx - dx));
        const xEnd = Math.min(this.width - 1, Math.ceil(cx + dx));
        
        if (xStart <= xEnd) {
            const useBlend = color.a < 255;
            for (let x = xStart; x <= xEnd; x++) {
                if (useBlend) {
                    this.blendPixel(x, y, color);
                } else {
                    this.setPixel(x, y, color);
                }
            }
        }
    }
}
    
    strokeLine(x0: number, y0: number, x1: number, y1: number, color: RGBA, width = 1) {
        if (width <= 1) {
            this.drawLine(x0, y0, x1, y1, color);
            return;
        }
        
        const half = width / 2;
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.sqrt(dx * dx + dy * dy);
        
        if (len < 0.001) {
            this.fillCircle(x0, y0, half, color);
            return;
        }
        
        const nx = -dy / len;
        const ny = dx / len;
        
        const p1 = { x: x0 + nx * half, y: y0 + ny * half };
        const p2 = { x: x0 - nx * half, y: y0 - ny * half };
        const p3 = { x: x1 - nx * half, y: y1 - ny * half };
        const p4 = { x: x1 + nx * half, y: y1 + ny * half };
        
        this.fillPolygon([p1, p2, p3, p4], color);
        
        this.fillCircle(x0, y0, half, color);
        this.fillCircle(x1, y1, half, color);
    }
    
    strokePolygon(points: { x: number; y: number }[], color: RGBA, width = 1) {
        if (points.length < 2) return;
        
        for (let i = 0; i < points.length; i++) {
            const p1 = points[i];
            const p2 = points[(i + 1) % points.length];
            this.strokeLine(p1.x, p1.y, p2.x, p2.y, color, width);
        }
    }

    strokePolyline(points: { x: number; y: number }[], color: RGBA, width = 1) {
    console.log('strokePolyline called with', points.length, 'points, color:', color);

        if (points.length < 2) return;
    for (let i = 0; i < points.length - 1; i++) {
        this.strokeLine(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y, color, width);
    }
}


}