// Erfurt Latrine Disaster (1184): cathedral town, great hall, rotten-beam
// cutaway, stone alcove, ladders, bookshelf analogy, load physics, memorial
// callback. Respectful: no bodies, pit shown only as a dark void, no captions.
// Bridge look values unchanged (day az75/el48, golden az6/el7).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, prop, Kit, kitClone } from "./build";
import { beam, ctex, planksHD, grassHD, cloudHD, roofHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, sparkFx } from "./cast";
import { FPS, D0, SHOTS, camAt, smooth, clamp01, FOREGROUND, ShotDef } from "./story";

const KENNEY = ["tree_oak", "tree_default", "tree_fat", "tree_cone", "tree-high-round", "plant_bushLarge",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 128 - 128, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {}; // locked look: day az75/el48, golden az6/el7 from lights.ts
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = D0 + dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
};
const bx = (mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), mat);
const sph = (mat: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 18, 14), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 16) =>
  mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);
const cableBetween = (mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r = 0.045) => {
  const d = b.clone().sub(a), len = d.length();
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private exterior = new THREE.Group(); private hall = new THREE.Group();
  private cutaway = new THREE.Group(); private shelf = new THREE.Group(); private physics = new THREE.Group();
  private floorG = new THREE.Group(); private brokenG = new THREE.Group(); private alcove = new THREE.Group();
  private ladders = new THREE.Group(); private candles = new THREE.Group();
  private flames: THREE.Mesh[] = []; private arrows: THREE.Group[] = []; private birds: THREE.Mesh[] = [];
  private shelfBoard: THREE.Mesh | null = null; private physBeam: THREE.Mesh | null = null;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph2 = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    const M = (key: string, color: string) => lam(key, () => ({ color }));
    const cream=M("cream","#f0d9a8"), white=M("white","#f7f2e4"), stone=M("stone","#ecdab4"), stoneD=M("stoneD","#c8ab80");
    const wood=lam("woodBeam",()=>({map:beam()})), planks=lam("planksHD",()=>({map:planksHD()}));
    const glass=M("glass","#8fc3d9"), red=M("red","#c0353a"), terra=M("terra","#b85c38"), gold=M("gold","#d9a83a");
    const grass=M("grass","#6f9a48"), sand=M("sand","#d9bd8a"), dark=M("dark","#3a2f28"), pitM=M("pit","#241d18");
    const blue=M("blue","#2f5f8f"), green=M("green","#2f7a3e"), steel=M("steel","#8d949c"), purple=M("purple","#6a4a8a");
    const roofM=lam("erfurtRoof",()=>({map:roofHD("#a34a3a",false)}));
    const slateM=lam("erfurtSlate",()=>({map:roofHD("#5a6a7a",true)}));

    // ---------- exterior: Erfurt cathedral + medieval town ----------
    {
      const G=this.exterior;
      G.add(bx(grass,-45,-0.08,-18,45,0,24));
      G.add(bx(sand,-3,0,-9,3,0.04,16));
      for(let i=0;i<6;i++){const h=sph(M("hill","#5d8a4a"),9,-40+i*16,0,-36-(i%2)*5,1.4,0.4,0.8);h.castShadow=false;G.add(h);}
      // cathedral: nave, twin towers, spires, arched windows (no signs/captions)
      const C=new THREE.Group(); C.position.set(0,0,-10);
      C.add(bx(stone,-7,0,-3,7,7.5,3));
      const roof=mesh(new THREE.ConeGeometry(7.6,3.4,4),slateM,0,9.2,0); roof.rotation.y=Math.PI/4; roof.scale.set(1.25,1,0.62); C.add(roof);
      for(const sx of [-1,1]){
        C.add(bx(stoneD,sx*5.2-1.5,0,1.8,sx*5.2+1.5,11.5,4.6));
        const sp=mesh(new THREE.ConeGeometry(2.2,5.2,4),slateM,sx*5.2,14.1,3.2); sp.rotation.y=Math.PI/4; C.add(sp);
        C.add(bx(glass,sx*5.2-0.65,6.2,4.6,sx*5.2+0.65,9.8,4.78));
        C.add(bx(white,sx*5.2-0.85,6.0,4.55,sx*5.2+0.85,6.25,4.8));
        C.add(sph(gold,0.28,sx*5.2,16.9,3.2));
      }
      for(let i=0;i<5;i++){const x=-4.8+i*2.4; if(Math.abs(x)<1.3) continue;
        C.add(bx(white,x-0.7,2.2,3.0,x+0.7,5.6,3.14)); C.add(bx(glass,x-0.52,2.4,3.14,x+0.52,5.4,3.24));}
      C.add(bx(wood,-1.05,0,3.0,1.05,3.6,3.2));
      C.add(sph(gold,0.42,0,6.7,3.25,1,1,0.35)); // rose-window medallion, no text
      G.add(C);
      // timber houses flanking
      for(const [x,z,w,h,col] of [[-13,-7,7,5.5,cream],[13,-7,7,6,terra],[-16,-1,6,4.8,white],[16,-1,6,5.2,cream]] as const){
        const H=new THREE.Group(); H.position.set(x,0,z);
        H.add(bx(col,-w/2,0,-2.4,w/2,h,2.4));
        const r=mesh(new THREE.ConeGeometry(w*0.72,2.6,4),roofM,0,h+1.25,0); r.rotation.y=Math.PI/4; r.scale.set(1,1,0.62); H.add(r);
        for(const sx of [-1,1]){H.add(bx(wood,sx*w/4-0.55,1.6,2.4,sx*w/4+0.55,3.1,2.55));H.add(bx(glass,sx*w/4-0.4,1.75,2.55,sx*w/4+0.4,2.95,2.62));}
        H.add(bx(wood,-0.55,0,2.4,0.55,2.2,2.56));
        G.add(H);
      }
      // banners on poles (plain heraldic colours, no text)
      for(const sx of [-1,1]){
        G.add(cyl(wood,0.07,0.09,6.4,sx*6.8,3.2,2.5,10));
        G.add(bx(sx<0?red:blue,sx*6.8+(sx<0?-1.5:0.1),4.3,2.42,sx*6.8+(sx<0?-0.1:1.5),6.15,2.58));
        G.add(sph(gold,0.16,sx*6.8,6.55,2.5));
      }
      const b=new Batch();
      for(const [x,z,h] of [[-10,-4,7],[10,-4,8],[-13,4,6],[13,5,6.5],[-8,7,5.5],[8.5,8,6]] as const) prop(b,kit,"tree_oak",x,0,z,h);
      for(let i=0;i<12;i++) prop(b,kit,i%3?"flower_redA":"flower_yellowA",-9+i*1.65,0,6.2+(i%2),0.55);
      for(let i=0;i<7;i++) prop(b,kit,"plant_bush",-10+i*3.4,0,-3.8,1.1);
      b.build(G,false);
      R.add(G);
    }
    // ---------- great hall: stone walls, arched windows, timber floor ----------
    {
      const G=this.hall;
      {const bw=bx(stone,-17,0,-8.8,17,16,-8.2); bw.castShadow=false; G.add(bw);}
      for(let i=0;i<5;i++){const x=-11+i*5.5;
        G.add(bx(white,x-1.15,3.0,-8.2,x+1.15,7.8,-8.02));
        G.add(bx(glass,x-0.9,3.25,-8.02,x+0.9,7.55,-7.92));
        G.add(bx(stoneD,x-0.08,3.25,-7.92,x+0.08,7.55,-7.86));
      }
      for(const sx of [-1,1]){ // side walls + banners
        {const sw=bx(stone,sx*12.5,0,-8,sx*13.1,16,10); sw.castShadow=false; G.add(sw);}
        G.add(bx(sx<0?red:blue,sx*11.6-0.85,4.6,-7.9,sx*11.6+0.85,8.4,-7.78));
        G.add(sph(gold,0.5,sx*11.6,6.7,-7.72,1,1,0.3));
      }
      // roof beams high above
      for(let i=0;i<4;i++) G.add(bx(wood,-12.5,8.9,-6+i*4.2,12.5,9.35,-5.6+i*4.2));
      // stone window alcove / ledge at back centre-right (Henry + Conrad)
      const A=this.alcove; A.position.set(3.4,0,-6.4); A.scale.setScalar(0.88);
      A.add(bx(stoneD,-2.3,0,-1.1,2.3,1.05,1.1));          // solid stone ledge
      A.add(bx(stone,-2.5,1.05,-1.25,2.5,1.28,1.25));      // ledge cap
      A.add(bx(stoneD,-2.3,1.28,-1.25,-1.75,5.6,-0.7));    // alcove posts
      A.add(bx(stoneD,1.75,1.28,-1.25,2.3,5.6,-0.7));
      A.add(bx(stoneD,-2.3,5.15,-1.25,2.3,5.75,-0.7));     // lintel
      A.add(bx(M("alcoveGlass","#bcd9e8"),-1.7,1.6,-1.18,1.7,5.1,-1.05)); // window glow behind
      A.add(bx(stoneD,-0.09,1.6,-1.02,0.09,5.1,-0.92));
      A.add(bx(stoneD,-1.7,3.25,-1.02,1.7,3.43,-0.92));
      G.add(A);
      // long meeting table with map scrolls (no text) + goblets
      const T=new THREE.Group(); T.position.set(-3.6,0,-4.6); T.scale.setScalar(0.82);
      T.add(bx(wood,-4.4,0.92,-1.15,4.4,1.12,1.15));
      for(const sx of [-1,1]) T.add(bx(dark,sx*3.9-0.18,0,-0.9,sx*3.9+0.18,0.92,0.9));
      T.add(bx(cream,-2.6,1.12,-0.8,0.6,1.2,0.8));         // parchment map
      T.add(bx(green,-2.3,1.2,-0.55,-0.9,1.26,0.45));
      T.add(bx(terra,-0.6,1.2,-0.45,0.35,1.26,0.55));
      for(let i=0;i<4;i++) T.add(cyl(gold,0.13,0.09,0.34,1.4+i*0.75,1.3,0.45-(i%2)*0.9,10));
      G.add(T);
      // timber floor: animated group (sags, then collapses in shot 6; broken in 7-10)
      const F=this.floorG;
      for(let i=0;i<9;i++){const z=-4.6+i*1.35;
        F.add(bx(planks,-9.5,-0.22,z,9.5,0,z+1.22));}
      for(let i=0;i<6;i++){const x=-8+i*3.2;
        F.add(bx(wood,x-0.22,-0.62,-5.2,x+0.22,-0.2,6.4));}
      G.add(F);
      // broken floor remnants (shown after collapse instead of floorG centre)
      const BF=this.brokenG;
      BF.add(bx(planks,-9.5,-0.22,-4.6,-4.2,0,6.4));
      BF.add(bx(planks,4.6,-0.22,-4.6,9.5,0,6.4));
      const tilt1=bx(planks,-4.2,-0.18,-1.5,0.6,0.02,0.4); tilt1.rotation.z=-0.34; tilt1.position.y=-1.75; BF.add(tilt1);
      const tilt2=bx(planks,0.4,-0.18,1.2,4.6,0.02,3.0); tilt2.rotation.z=0.3; tilt2.position.y=-1.95; BF.add(tilt2);
      BF.add(bx(pitM,-4.2,-3.4,-4.4,4.6,-1.9,6.2)); // dark void below, no contents shown
      G.add(BF);
      // ground around hall set
      G.add(bx(sand,-17,-0.35,-9,17,-0.22,18));
      // ladders (shot 10, animated rise)
      const L=this.ladders;
      for(const lx of [1.55,5.25]){
        const lad=new THREE.Group(); lad.position.set(lx,0,-3.6); lad.rotation.x=-0.32;
        for(const sx of [-1,1]) lad.add(bx(wood,sx*0.42-0.07,0,-0.07,sx*0.42+0.07,4.6,0.07));
        for(let i=0;i<7;i++) lad.add(bx(wood,-0.42,0.45+i*0.62,-0.06,0.42,0.6+i*0.62,0.06));
        L.add(lad);
      }
      G.add(L);
      // memorial candles (shot 7 + callback)
      const Cn=this.candles;
      for(let i=0;i<14;i++){const x=-3.5+i*0.54, z=3.3+(i%2)*0.55;
        Cn.add(cyl(white,0.09,0.1,0.42+(i%3)*0.14,x,0.21+(i%3)*0.07,z,10));
        const fl=sph(gold,0.09,x,0.55+(i%3)*0.14,z,0.75,1.35,0.75); fl.castShadow=false; Cn.add(fl); this.flames.push(fl);
      }
      G.add(Cn);
      R.add(G);
    }
    // ---------- cutaway: rotten beams over a dark pit (abstract, respectful) ----------
    {
      const G=this.cutaway; G.position.z=-2.5;
      {const bw=bx(stone,-17,0,-6.3,17,16,-5.7); bw.castShadow=false; G.add(bw);}
      G.add(bx(planks,-8,4.6,-2.5,8,4.9,2.5));               // upper floor slab
      for(let i=0;i<3;i++){const z=-1.7+i*1.7;                // long rotten beams spanning the hall
        G.add(bx(i%2?dark:wood,-8,3.95,z-0.42,8,4.6,z+0.42));
      }
      for(let i=0;i<6;i++){const x=-6.8+i*2.72;
        G.add(sph(M("rot","#5a6a3a"),0.32,x,4.02,2.15,1.2,0.55,0.7)); // rot patches on front beam
      }
      G.add(bx(wood,-8,1.35,-2.5,8,1.6,2.5));                // ground floor slab
      G.add(bx(M("pitFront","#6a4a30"),-8,-1.6,-2.5,8,1.35,2.5)); // dark pit void, nothing shown inside
      G.add(bx(stoneD,-8.8,-1.6,-2.7,-8,4.9,2.7));
      G.add(bx(stoneD,8,-1.6,-2.7,8.8,4.9,2.7));
      G.add(bx(sand,-17,-1.85,-6,17,-1.6,14));
      R.add(G);
    }
    // ---------- bookshelf analogy ----------
    {
      const G=this.shelf;
      G.add(bx(cream,-17,0,-8.8,17,16,-8.2));
      G.add(bx(planks,-17,-0.1,-9,17,0,18));
      const cols=[red,blue,green,gold,purple,terra];
      for(const sx of [-1,1]) G.add(bx(wood,sx*6.4-0.35,0,-3.4,sx*6.4+0.35,8.6,-2.2));
      G.add(bx(wood,-6.75,8.3,-3.4,6.75,8.75,-2.2));
      for(let shelfI=0;shelfI<3;shelfI++){const y=1.1+shelfI*2.45;
        const board=bx(wood,-6.4,y,-3.35,6.4,y+0.32,-2.25);
        if(shelfI===2){board.rotation.z=0; this.shelfBoard=board;}
        G.add(board);
        for(let i=0;i<11;i++){const x=-5.6+i*1.12; if(shelfI===2&&i>3&&i<8) continue;
          G.add(bx(cols[(i+shelfI)%6],x-0.42,y+0.32,-3.2,x+0.42,y+2.05,-2.4));}
      }
      R.add(G);
    }
    // ---------- physics: beam + load arrows ----------
    {
      const G=this.physics;
      G.add(bx(cream,-17,0,-8.8,17,16,-8.2));
      G.add(bx(sand,-17,-0.1,-9,17,0,18));
      for(const sx of [-1,1]) G.add(bx(stoneD,sx*6.2-0.8,0,-2.6,sx*6.2+0.8,2.2,-0.6));
      const beamP=bx(wood,-7.4,2.2,-2.5,7.4,2.85,-0.7); beamP.rotation.z=0.0; this.physBeam=beamP; G.add(beamP);
      G.add(sph(M("rot2","#5a6a3a"),0.55,0,2.35,-1.55,1.6,0.6,1)); // rot at centre
      for(let i=0;i<5;i++){const x=-4.8+i*2.4;
        const ar=new THREE.Group(); ar.position.set(x,5.6,-1.6);
        ar.add(cyl(red,0.16,0.16,1.5,0,0.45,0,10));
        const tip=mesh(new THREE.ConeGeometry(0.48,0.95,12),red,0,-0.75,0); tip.rotation.x=Math.PI; ar.add(tip);
        this.arrows.push(ar); G.add(ar);
      }
      R.add(G);
    }
    // birds for golden callback
    {
      for(let i=0;i<5;i++){
        const bd=mesh(new THREE.ConeGeometry(0.22,0.85,6),dark,0,0,0);
        bd.castShadow=false; this.birds.push(bd); R.add(bd);
      }
    }
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = [2,11,14].includes(id);
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // ---- sets per shot ----
    this.exterior.visible = [2,11,14].includes(id);
    this.hall.visible = [1,3,5,6,7,8,9,10].includes(id);
    this.cutaway.visible = id===4 || id===13;
    if(id===13) this.cutaway.visible=false;
    this.shelf.visible = id===12;
    this.physics.visible = id===13;
    // floor: intact+sagging before collapse, dropping in 6, broken after
    const collapseT = 24.578;
    if(id<=5){ this.floorG.visible=true; this.brokenG.visible=false;
      const sag = id===1?0.05:id===3?0.08:id===5?0.16+0.05*Math.sin(t*9):0.05;
      this.floorG.position.y=-sag; this.floorG.rotation.z=id===5?0.012*Math.sin(t*7):0;
    } else if(id===6){ const u=smooth((tau-collapseT)/0.85);
      this.floorG.visible=u<0.92; this.brokenG.visible=u>=0.55;
      this.floorG.position.y=-0.16-2.6*u*u; this.floorG.rotation.z=-0.14*u;
    } else { this.floorG.visible=false; this.brokenG.visible=true; this.floorG.position.y=0; this.floorG.rotation.z=0; }
    this.alcove.visible = true;
    this.ladders.visible = id===10;
    if(id===10) this.ladders.position.y=-1.6+1.6*smooth((tau-39.222)/1.4);
    this.candles.visible = id===7;
    this.flames.forEach((fl,i)=>{const s=1+0.16*Math.sin(t*11+i*1.7); fl.scale.set(0.75*s,1.35*(2-s)*0.72,0.75*s);});
    if(this.shelfBoard){ const u=id===12?smooth((tau-45.546)/2.6):0;
      this.shelfBoard.position.y=-0.34*u; this.shelfBoard.rotation.z=0.018*u; }
    if(this.physBeam){ const u=id===13?smooth((tau-52.017)/2.2):0;
      this.physBeam.position.y=-0.3*u; this.physBeam.rotation.z=0.02*Math.sin(t*6)*u; }
    this.arrows.forEach((ar,i)=>{ ar.visible=id===13;
      if(id===13) ar.position.y=6.9-0.85*smooth((tau-52.017-i*0.18)/1.6)+0.08*Math.sin(t*5+i); });
    this.birds.forEach((bd,i)=>{
      bd.visible=id===14;
      if(!bd.visible) return;
      const cyc=((t*0.07)+i/5)%1;
      bd.position.set(-14+cyc*28, 8.6+Math.sin(t*2+i*2)*0.35+(i%3)*0.6, -13-i*1.4);
      bd.rotation.set(0,0,-Math.PI/2+Math.sin(t*7+i)*0.25);
    });

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right }, 0);
    splashFx(tau, st); sparkFx(tau, st, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
