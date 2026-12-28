import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

export const PITCH = THREE.MathUtils.degToRad(32);

/** Anything the engine can show. The view owns its GPU memory and frees it in dispose(). */
export interface View {
  scene: THREE.Scene;
  focus: THREE.Vector3;
  fog: [string, number, number];
  bloom: number;
  grade: [number, number, number];
  /** World half-width that must stay on screen. */
  halfWidth: number;
  /** Camera distance. 30 on foot, further in the air. */
  zoom?: number;
  tick(dt: number, time: number, pointScale: number): void;
  dispose(): void;
}

// tilt-shift, tone map, grade, sRGB and vignette in one pass
const FINAL = {
  uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(1, 1) }, focus: { value: 0.5 }, band: { value: 0.24 }, grade: { value: new THREE.Vector3(1, 1, 1) }, flash: { value: 0 } },
  vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: /* glsl */ `varying vec2 u;uniform sampler2D tDiffuse;uniform vec2 res;uniform float focus,band,flash;uniform vec3 grade;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){float d=abs(u.y-focus),r=smoothstep(band,.6,d)*res.y*.0135;vec3 c=vec3(0.);
    if(r<.6)c=texture2D(tDiffuse,u).rgb;else{float w=0.;for(int i=0;i<28;i++){float f=float(i),a=f*2.39996,k=sqrt((f+.5)/28.);vec3 s=texture2D(tDiffuse,u+vec2(cos(a),sin(a))*k*r/res).rgb;float g=1.+dot(s,vec3(.6));c+=s*g;w+=g;}c/=w;}
    c=aces(c*1.02)*grade;c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);
    vec2 q=u-.5;c*=1.-dot(q,q)*.7;gl_FragColor=vec4(c+flash,1.);}`,
};

export class TollmereEngine {
  readonly renderer: THREE.WebGLRenderer;
  readonly camera = new THREE.PerspectiveCamera(28, 1, 1, 160);
  private composer: EffectComposer;
  private pass: RenderPass;
  private bloom: UnrealBloomPass;
  private post: ShaderPass;
  private view: View | null = null;
  private dist = 30;
  private want = 30;
  /** Screen fractions covered by menus, and the world half-width to fit in what is left. */
  private clear: { right: number; top: number; bottom: number; halfWidth: number } | null = null;
  private shake = 0;
  private flash = 0;
  private eye = new THREE.Vector3();
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private readonly stage: HTMLElement, canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.pass = new RenderPass(new THREE.Scene(), this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.55, 1);
    this.post = new ShaderPass(FINAL);
    [this.pass, this.bloom, this.post].forEach((p) => this.composer.addPass(p));
    new ResizeObserver(() => this.resize()).observe(stage);
    this.resize();
  }

  get mobile(): boolean {
    return matchMedia("(pointer: coarse)").matches;
  }

  resize(): void {
    const w = this.stage.clientWidth || 1, h = this.stage.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio, this.mobile ? 1.5 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    this.bloom.enabled = !this.mobile;
    this.camera.aspect = w / h;
    (this.post.uniforms["res"]!.value as THREE.Vector2).set(w * dpr, h * dpr);
    this.frameView();
  }

  private frameView(): void {
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const c = this.clear, w = this.stage.clientWidth || 1, h = this.stage.clientHeight || 1;
    this.want = Math.max(this.view?.zoom ?? 30, (c?.halfWidth ?? this.view?.halfWidth ?? 10) / (half * this.camera.aspect * (1 - (c?.right ?? 0))));
    // slide the picture into the part of the screen that no menu covers
    if (c) this.camera.setViewOffset(w, h, (c.right * w) / 2, ((c.bottom - c.top) * h) / 2, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  /** `glide` keeps the camera where it was, so a change from ground to air is one move. */
  show(view: View, glide = false): void {
    this.view?.dispose();
    this.view = view;
    this.clear = null;
    this.pass.scene = view.scene;
    this.bloom.strength = view.bloom;
    (this.post.uniforms["grade"]!.value as THREE.Vector3).set(...view.grade);
    this.frameView();
    if (glide) return;
    this.eye.copy(view.focus);
    this.dist = this.want;
  }

  uncover(clear: NonNullable<TollmereEngine["clear"]>): void {
    this.clear = clear;
    this.frameView();
  }

  impact(): void {
    if (this.calm) return;
    this.shake = 1;
    this.flash = 0.12;
  }

  /** World point to stage pixels, for damage numbers and speech marks. */
  project(p: THREE.Vector3): { x: number; y: number } {
    const v = p.clone().project(this.camera);
    return { x: ((v.x + 1) / 2) * this.stage.clientWidth, y: ((1 - v.y) / 2) * this.stage.clientHeight };
  }

  stats(): { geometries: number; textures: number; calls: number; triangles: number } {
    const { memory, render } = this.renderer.info;
    return { geometries: memory.geometries, textures: memory.textures, calls: render.calls, triangles: render.triangles };
  }

  render(dt: number, time: number): void {
    const v = this.view;
    if (!v) return;
    const ph = (this.renderer.getPixelRatio() * this.stage.clientHeight) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 22 * 16);
    v.tick(dt, time, ph);
    this.eye.lerp(v.focus, Math.min(1, dt * 5));
    this.dist += (this.want - this.dist) * Math.min(1, dt * 4);
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.flash = Math.max(0, this.flash - dt * 1.2);
    const k = this.shake * this.shake * 0.5;
    this.camera.position.set(this.eye.x + Math.sin(time * 31) * k, this.eye.y + Math.sin(PITCH) * this.dist + Math.cos(time * 37) * k, this.eye.z + Math.cos(PITCH) * this.dist);
    this.camera.rotation.set(-PITCH, 0, 0);
    this.camera.updateMatrixWorld();
    this.post.uniforms["focus"]!.value = v.focus.clone().setY(v.focus.y - 0.6).project(this.camera).y * 0.5 + 0.5;
    this.post.uniforms["flash"]!.value = this.flash;
    const far = this.dist - 30, fog = v.scene.fog as THREE.Fog;
    fog.near = v.fog[1] + far; // a phone camera stands further back
    fog.far = v.fog[2] + far;
    this.renderer.info.reset();
    this.composer.render(dt);
  }
}
