import * as THREE from "three";
import type { Place } from "../../data/places";
import { waveGlsl } from "../../data/sea";
import { col, rng } from "./materials";

const NOISE = /* glsl */ `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`;

/** Ground water, lava or open sea. The sea uses the shared wave list, so the hull follows it (AC-N2). */
export function liquid(theme: Place, sea: boolean): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const c = theme.liquid, fog = theme.fog;
  const g = sea ? new THREE.PlaneGeometry(130, 110, 160, 130) : new THREE.PlaneGeometry(56, 44);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: col(c.a) }, b: { value: col(c.b) }, c: { value: col(c.c) }, glow: { value: c.glow }, sea: { value: sea ? 1 : 0 }, fogC: { value: col(fog[0]) }, fogR: { value: new THREE.Vector2(fog[1], fog[2]) }, ship: { value: new THREE.Vector4(0, 0, 0, 0) } },
    vertexShader: /* glsl */ `uniform float t,sea;varying vec3 w;varying float d,hh;
      void main(){vec4 p=modelMatrix*vec4(position,1.);hh=0.;if(sea>.5){hh=${waveGlsl};p.y+=hh;}
      w=p.xyz;vec4 v=viewMatrix*p;d=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: /* glsl */ `uniform float t,glow,sea;uniform vec3 a,b,c,fogC;uniform vec2 fogR;uniform vec4 ship;varying vec3 w;varying float d,hh;${NOISE}
      void main(){vec2 p=floor(w.xz*16.)/16.;float s=floor(t*8.)/8.;
      vec2 q=p*mix(.55,.38,sea)+vec2(s*.12,s*.07);float n=fbm(q+fbm(q*1.7-s*.1)*1.4);
      float k=floor((n*.85+hh*.55*sea+.08)*6.)/6.;vec3 o=mix(a,b,smoothstep(.28,.72,k));
      float r=abs(fbm(p*mix(.9,.7,sea)-vec2(s*.16,0.))-.5);float line=step(r,mix(.022,.004+max(hh,0.)*.034,sea));o=mix(o,c,line*mix(1.,.85,sea));
      if(sea>.5){float sp=step(.985,h21(floor(p*8.)+floor(s*3.)))*smoothstep(.05,.5,hh);o+=c*sp*.9;
        vec2 e=p-ship.xy;e=vec2(e.x*ship.z+e.y*ship.w,-e.x*ship.w+e.y*ship.z);float wake=step(abs(abs(e.y)-(.8-e.x*.24)),.16+fbm(p*2.-s)*.22)*step(e.x,2.4)*smoothstep(-15.,1.,e.x);wake=max(wake,step(length(e/vec2(4.3,1.75)),1.)*step(.42,vn(p*3.+s*2.)));o=mix(o,c,wake*.8);}
      o*=mix(1.,1.+glow*line,step(.6,glow));if(glow>1.5)o*=1.+k*.9;if(sea<.5)o*=mix(1.,.22,smoothstep(7.5,11.,w.z)); // keep the near shore dark

      gl_FragColor=vec4(mix(o,fogC,smoothstep(fogR.x,fogR.y,d)),1.);}`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.position.y = sea ? 0 : -0.42;
  
  return mesh;
}

export interface Weathered { objects: THREE.Object3D[]; tick(t: number, pointScale: number): void; }
export function weather(theme: Place, scene: THREE.Scene, onTick: ((dt: number, t: number, px: number) => void)[]): void {
  const S = scene, kind = theme.weather, n = { ember: 150, snow: 620, mote: 220, bubble: 220, rain: 900, leaf: 120 }[kind], r = rng(5), rain = kind === "rain";
  const p: number[] = [], seed: number[] = []; for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 40, y = r() * 16, z = (r() - 0.5) * 30 - 2, s = r(); p.push(x, y, z); seed.push(s); if (rain) { p.push(x + 0.13, y + 0.95, z); seed.push(s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("s", new THREE.Float32BufferAttribute(seed, 1));
  const v = { ember: [0.5, 1.5, 0], snow: [-0.7, -1.7, 0.2], mote: [0.35, 0.12, 0], bubble: [0, 1.2, 0], rain: [-2.4, -21, 0], leaf: [-1.6, -1, 0.3] }[kind];
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: ["ember", "mote", "bubble"].includes(kind) ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { t: { value: 0 }, v: { value: new THREE.Vector3(...(v as [number, number, number])) }, c: { value: col(theme.weatherColor) }, px: { value: 1 }, size: { value: { ember: 1.1, snow: 1.5, mote: 1.4, bubble: 1.5, rain: 1, leaf: 1.7 }[kind] }, gain: { value: ({ ember: 2.4, mote: 1.1, bubble: 0.8 } as Record<string, number>)[kind] ?? 1 }, al: { value: rain ? 0.42 : 0.92 }, still: { value: rain ? 0 : 1 } },
    vertexShader: /* glsl */ `attribute float s;uniform float t,px,size,still;uniform vec3 v;varying float a;void main(){vec3 p=position;float k=.6+s*.8;
      p.x+=v.x*t*k+sin(t*(.8+s)+s*40.)*.5*still;p.y+=v.y*t*k;p.z+=v.z*t;float y0=position.y+v.y*t*k;float base=y0-floor(y0/16.)*16.;p.y=base;p.x=mod(p.x+20.,40.)-20.;
      a=smoothstep(0.,1.5,base)*smoothstep(16.,11.,base)*(.4+.6*fract(s*7.));vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=floor(px*size*(.7+s*.9)*22./-q.z+.5);}`,
    fragmentShader: /* glsl */ `uniform vec3 c;uniform float gain,al;varying float a;void main(){gl_FragColor=vec4(c*gain,a*al);}`,
  });
  if (rain) m.vertexShader = m.vertexShader.replace("p.y=base;p.x=mod(p.x+20.,40.)-20.;", "float e=mod(gl_VertexID%2==1?y0-.95:y0,16.);base=gl_VertexID%2==1?e+.95:e;p.y=base;float bx=gl_VertexID%2==1?p.x-.13:p.x;p.x=mod(bx+20.,40.)-20.+(gl_VertexID%2==1?.13:0.);");
  const o = rain ? new THREE.LineSegments(g, m) : new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; S.add(o);
  onTick.push((_dt, t, px) => { m.uniforms["t"]!.value = t; m.uniforms["px"]!.value = px; });
  if (theme.rays) for (let i = 0; i < 5; i++) {
    const w = 1.6 + r() * 2, q = new THREE.Mesh(new THREE.PlaneGeometry(w, 26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: col(theme.rays) }, t: { value: 0 }, o: { value: i * 1.7 } }, vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec2 u;uniform vec3 c;uniform float t,o;void main(){float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x);gl_FragColor=vec4(c,e*pow(u.y,1.3)*(.13+.05*sin(t*.6+o)));}` }));
    q.position.set(-15 + i * 6.4, 8, -6 + (i % 3) * 2.2); q.rotation.z = -0.5; q.renderOrder = 4; S.add(q); onTick.push((_dt, t) => (q.material.uniforms["t"]!.value = t));
  }
}

