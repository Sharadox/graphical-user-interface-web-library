import { vi } from "vitest";

/** The constants a chart's WebGL drawing uses, each its own number. */
const CONSTANTS = {
  VERTEX_SHADER: 1,
  FRAGMENT_SHADER: 2,
  COMPILE_STATUS: 3,
  LINK_STATUS: 4,
  ARRAY_BUFFER: 5,
  DYNAMIC_DRAW: 6,
  STATIC_DRAW: 14,
  FLOAT: 7,
  TRIANGLES: 8,
  POINTS: 15,
  COLOR_BUFFER_BIT: 16,
  DEPTH_BUFFER_BIT: 32,
  BLEND: 9,
  ONE: 10,
  ONE_MINUS_SRC_ALPHA: 11,
  DEPTH_TEST: 12,
  LESS: 13,
};

/** A WebGL context that draws nothing and remembers every call. */
export type FakeWebGlContext = typeof CONSTANTS & Record<string, ReturnType<typeof vi.fn> | number | unknown>;

/**
 * A WebGL context that draws nothing and records every call (each a `vi.fn`), for testing what a chart draws without
 * a graphics card. Its shaders compile unless `compiles` is false.
 *
 * @example
 * const context = fakeWebGlContext();
 * vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
 */
export function fakeWebGlContext({ compiles = true }: { compiles?: boolean } = {}) {
  return {
    ...CONSTANTS,
    drawingBufferWidth: 300,
    drawingBufferHeight: 150,
    createShader: vi.fn((type: number) => ({ type })),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => compiles),
    isContextLost: vi.fn(() => false),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({ program: true })),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    useProgram: vi.fn(),
    getAttribLocation: vi.fn(() => 0),
    getUniformLocation: vi.fn((_: unknown, name: string) => ({ name })),
    createBuffer: vi.fn(() => ({ buffer: true })),
    deleteBuffer: vi.fn(),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    viewport: vi.fn(),
    clearColor: vi.fn(),
    clearDepth: vi.fn(),
    clear: vi.fn(),
    enable: vi.fn(),
    blendFunc: vi.fn(),
    depthFunc: vi.fn(),
    uniform2f: vi.fn(),
    uniform1f: vi.fn(),
    uniform1i: vi.fn(),
    uniform4f: vi.fn(),
    uniform4fv: vi.fn(),
    uniform1fv: vi.fn(),
    drawArrays: vi.fn(),
  };
}
