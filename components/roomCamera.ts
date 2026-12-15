import type { buildRoom, Seat } from "./roomGeometry";
export type Camera = {
  angle: number;
  tilt: number;
  zoom: number;
  x: number;
  y: number;
};
export function startCamera(numbered: boolean): Camera {
  return {
    angle: numbered ? 0.18 : 0.58,
    tilt: numbered ? 1.13 : 0.64,
    zoom: 1,
    x: 0,
    y: 0,
  };
}
export function cameraFrame(
  cam: Camera,
  room: ReturnType<typeof buildRoom>,
  width: number,
  height: number,
) {
  const a = Math.cos(cam.angle),
    b = Math.sin(cam.angle),
    c = Math.cos(cam.tilt),
    s = Math.sin(cam.tilt);
  const horizontal = room.w * Math.abs(a) + room.d * Math.abs(b);
  const vertical = (room.w * Math.abs(b) + room.d * Math.abs(a)) * s + 3.45 * c;
  const scale =
    Math.min(width / (horizontal + 0.8), height / (vertical + 0.8)) * cam.zoom;
  const pitch = 1.24 * c;
  const project = ({ x, y, z }: Seat) => ({
    left: width * (0.5 + cam.x) + (x * a - z * b) * scale,
    top: height * (0.5 + cam.y) + ((x * b + z * a) * s - y * c + pitch) * scale,
  });
  return { project, scale, a, b, c, s, pitch, width, height, cam };
}

// Vertex and label projection use the same camera basis. Depth testing keeps
// the correct surfaces visible even when looking through an aisle.
export function renderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram()!;
  function shader(kind: number, source: string) {
    const sh = gl!.createShader(kind)!;
    gl!.shaderSource(sh, source);
    gl!.compileShader(sh);
    gl!.attachShader(program, sh);
    gl!.deleteShader(sh);
  }
  shader(
    gl.VERTEX_SHADER,
    `
 attribute vec3 position, color;
 attribute float wall;
 uniform vec4 axes, view;
 uniform float pitch;
 varying lowp vec3 paint;
 void main(){
 float lateral=position.x*axes.x-position.z*axes.y;
 float depth=position.x*axes.y+position.z*axes.x;
 float vertical=position.y*axes.z-depth*axes.w-pitch;
 gl_Position=vec4(lateral*view.x+view.z,vertical*view.y-view.w,-(depth*axes.z+position.y*axes.w)/20.,1.);
 if ((wall==1. && axes.x<0.) || (wall==2. && axes.y<0.) || (wall==3. && axes.x>=0.)) gl_Position=vec4(2.,2.,2.,1.);
 paint=color;
 }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `precision mediump float;varying lowp vec3 paint;void main(){gl_FragColor=vec4(paint,1.);}`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [name, size, offset] of [
    ["position", 3, 0],
    ["color", 3, 12],
    ["wall", 1, 24],
  ] as const) {
    const index = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, 28, offset);
  }
  gl.enable(gl.DEPTH_TEST);
  const axes = gl.getUniformLocation(program, "axes"),
    view = gl.getUniformLocation(program, "view"),
    pitch = gl.getUniformLocation(program, "pitch");
  let last: Float32Array | undefined;
  return {
    draw(data: Float32Array, f: ReturnType<typeof cameraFrame>) {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.round(f.width * ratio),
        height = Math.round(f.height * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      if (data !== last) {
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        last = data;
      }
      gl.uniform4f(axes, f.a, f.b, f.c, f.s);
      gl.uniform4f(
        view,
        (2 * f.scale) / f.width,
        (2 * f.scale) / f.height,
        f.cam.x * 2,
        f.cam.y * 2,
      );
      gl.uniform1f(pitch, f.pitch);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 7);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
