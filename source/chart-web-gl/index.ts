import type {
  ChartWebGlPaint,
  ChartWebGlScene,
} from "@sharadox/graphical-user-interface-web-library/chart-web-gl/type";

/** The most colors a gradient drawn by the graphics card holds (the first ones, past it). */
export const MAXIMUM_GRADIENT_STOPS = 8;

/** Places each vertex (pixels, mirrored if asked) in the drawing, and hands its place on to color it. */
const VERTEX_SHADER = `
attribute vec3 position;
uniform vec2 size;
uniform float mirrored;
varying vec2 pixel;
void main() {
  pixel = vec2(mirrored > 0.5 ? size.x - position.x : position.x, position.y);
  gl_Position = vec4(pixel.x / size.x * 2.0 - 1.0, 1.0 - pixel.y / size.y * 2.0, position.z, 1.0);
}`;

/** Paints a flat color, or a gradient along its line; premultiplied, as the page composes it. */
const FRAGMENT_SHADER = `
precision mediump float;
uniform vec4 color;
uniform int stops;
uniform vec4 stopColors[${MAXIMUM_GRADIENT_STOPS}];
uniform float stopOffsets[${MAXIMUM_GRADIENT_STOPS}];
uniform vec2 gradientStart;
uniform vec2 gradientEnd;
varying vec2 pixel;
void main() {
  vec4 paint = color;
  if (stops > 1) {
    vec2 line = gradientEnd - gradientStart;
    float along = clamp(dot(pixel - gradientStart, line) / max(dot(line, line), 0.0001), 0.0, 1.0);
    paint = stopColors[0];
    for (int index = 1; index < ${MAXIMUM_GRADIENT_STOPS}; index++) {
      if (index >= stops) break;
      float from = stopOffsets[index - 1];
      float to = stopOffsets[index];
      if (along >= from) paint = mix(stopColors[index - 1], stopColors[index], clamp((along - from) / max(to - from, 0.00001), 0.0, 1.0));
    }
  }
  gl_FragColor = vec4(paint.rgb * paint.a, paint.a);
}`;

/** A context's program, its buffer and where its inputs are. */
interface Program {
  program: WebGLProgram;
  /** Each array's buffer on the card, uploaded once. */
  buffers: Map<Float32Array, WebGLBuffer>;
  position: number;
  uniform: (name: string) => WebGLUniformLocation | null;
}

/** Each context's program, made once (none where its card can't compile or link it). */
const programs = new WeakMap<WebGLRenderingContext, Program | null>();

/** Compiles a shader, or none where the card can't. */
function shader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const made = gl.createShader(type)!;
  gl.shaderSource(made, source);
  gl.compileShader(made);
  if (gl.getShaderParameter(made, gl.COMPILE_STATUS)) return made;
  gl.deleteShader(made);
  return null;
}

/** Makes a context's program, or none. */
function makeProgram(gl: WebGLRenderingContext): Program | null {
  const vertex = shader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = shader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vertex || !fragment) return null;
  const program = gl.createProgram()!;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const locations = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    buffers: new Map(),
    position: gl.getAttribLocation(program, "position"),
    uniform: (name) => {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
      return locations.get(name)!;
    },
  };
}

/** Sets a batch's paint: its flat color, or its gradient's line and colors. */
function setPaint(gl: WebGLRenderingContext, { uniform }: Program, { color, gradient }: ChartWebGlPaint) {
  gl.uniform4f(uniform("color"), ...color);
  const stops = gradient?.stops.slice(0, MAXIMUM_GRADIENT_STOPS) ?? [];
  gl.uniform1i(uniform("stops"), stops.length);
  if (!gradient) return;
  const colors = new Float32Array(4 * MAXIMUM_GRADIENT_STOPS);
  const offsets = new Float32Array(MAXIMUM_GRADIENT_STOPS);
  stops.forEach((stop, index) => {
    colors.set(stop.color, 4 * index);
    offsets[index] = stop.offset;
  });
  gl.uniform4fv(uniform("stopColors"), colors);
  gl.uniform1fv(uniform("stopOffsets"), offsets);
  gl.uniform2f(uniform("gradientStart"), gradient.start.x, gradient.start.y);
  gl.uniform2f(uniform("gradientEnd"), gradient.end.x, gradient.end.y);
}

/**
 * Draws a chart's scene with the graphics card: the whole drawing cleared, then each batch's triangles in its paint,
 * blended over what is under them; each mark's vertices carry its depth, so a mark is over the ones before it and
 * never blends with itself where its own triangles overlap (a line's round joins). Its program is made once per
 * context, and each array uploaded once (the buffers of arrays no longer drawn deleted). False, drawing nothing, where the card can't compile or link it (then draw in SVG instead).
 *
 * @example
 * drawWebGl(canvas.getContext("webgl")!, chartWebGlScene({ marks, paintOf, width, height, mirrored, lineWidth }));
 */
export function drawWebGl(gl: WebGLRenderingContext, scene: ChartWebGlScene): boolean {
  if (!programs.has(gl)) programs.set(gl, makeProgram(gl));
  const program = programs.get(gl);
  if (!program) return false;
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.clearColor(0, 0, 0, 0);
  gl.clearDepth(1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LESS);
  gl.useProgram(program.program);
  gl.uniform2f(program.uniform("size"), scene.width, scene.height);
  gl.uniform1f(program.uniform("mirrored"), scene.mirrored ? 1 : 0);
  gl.enableVertexAttribArray(program.position);
  const drawn = new Set<Float32Array>();
  for (const batch of scene.batches) {
    drawn.add(batch.vertices);
    let buffer = program.buffers.get(batch.vertices);
    if (buffer) gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    else {
      buffer = gl.createBuffer()!;
      program.buffers.set(batch.vertices, buffer);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, batch.vertices, gl.STATIC_DRAW);
    }
    gl.vertexAttribPointer(program.position, 3, gl.FLOAT, false, 0, 0);
    setPaint(gl, program, batch.paint);
    gl.drawArrays(gl.TRIANGLES, 0, batch.vertices.length / 3);
  }
  for (const [vertices, buffer] of program.buffers)
    if (!drawn.has(vertices)) {
      gl.deleteBuffer(buffer);
      program.buffers.delete(vertices);
    }
  return true;
}
