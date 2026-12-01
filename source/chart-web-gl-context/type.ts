/** The WebGL context every chart on the page shares, and the canvas off the page it draws on. */
export interface ChartSharedWebGl {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
}
