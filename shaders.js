import * as T from "./vendor/three.module.min.js";
import { group, mesh, glow } from "./studio.js";

let seed = 568909;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const noise = new T.DataTexture(
  Uint8Array.from({ length: 256 * 256 * 4 }, () => random() * 256),
  256,
  256,
);
noise.wrapS = noise.wrapT = T.RepeatWrapping;
noise.minFilter = noise.magFilter = T.LinearFilter;
noise.needsUpdate = true;
const common = `uniform sampler2D randomMap;
mat2 rotate(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
float noise2(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  return textureLod(randomMap, (i+f*f*(3.-2.*f)+.5)/256.,0.).r;
}
float clouds(vec2 p) {
  float f=0., w=.52;
  for (int i=0; i<8; i++) {
    f+=w*noise2(p);
    p=mat2(1.63,1.25,-1.25,1.63)*p+35.7;
    w*=.52;
  }
  return f;
}
`;
const vertex = `varying vec2 coord;
 void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// Cache the dust lanes. Only their depth offset changes in flight.
export function background(scene, renderer) {
  const sky = new T.Scene(),
    camera = new T.Camera();
  const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const uniform = {
    randomMap: { value: noise },
    size: { value: new T.Vector2() },
  };
  const plane = mesh(
    sky,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: uniform,
      vertexShader:
        "varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader:
        common +
        `varying vec2 coord;uniform vec2 size;
vec3 stars(vec2 p, float scale, float seed) {
  vec2 id=floor(p/scale);
  vec4 rnd=texelFetch(randomMap,ivec2(mod(id+seed,256.)),0);
  vec2 d=(fract(p/scale)-.12-.76*rnd.xy)*scale;
  float r=length(d);
  float m=pow(rnd.z,9.);
  float brightness=(.1+1.31*m)*min(1.,scale/55.);
  float halo=exp(-r*.4)*.25;
  float core=exp(-r*r/(.19+.011*scale*m));
  float spikes=exp(-min(abs(d.x),abs(d.y))*2.7-r*.32)*.8*smoothstep(.72,.95,m);
  vec3 tint=mix(vec3(.55,.72,1),vec3(1,.73,.55),rnd.w);
  return (tint+.28*m)*brightness*(core+halo+spikes);
}
void main() {
  vec2 p=(coord-.5)*vec2(size.x/size.y,1.);
  vec2 q=rotate(-.42)*p;
  float n=clouds(q*vec2(2.,4.)+4.3);
  float mist=clouds(q*vec2(4.,8.)+n*1.45);
  float dust=clouds(q*vec2(9.,16.)+mist*2.5);
  float band=exp(-abs(q.y+.11+(n-.5)*.4)*4.);
  float column=pow(max(0.,mist*.7+dust*.5-.31),2.5);
  vec3 col=vec3(.009,.014,.038);
  col+=mix(vec3(.074,.21,.64),vec3(.32,.19,.59),smoothstep(.34,.72,n))*column*(.18+.86*band);
  vec2 pixel=p*max(size.y,840.);
  col+=stars(pixel,133.,3.)+stars(pixel,32.,48.)+stars(pixel,15.,111.)*.3;
  col+=stars(pixel,7.,61.)*band*.52;
 gl_FragColor=vec4(col,1.);
 }`,
    }),
  );
  plane.frustumCulled = false;
  const image = mesh(
    scene,
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { skyMap: { value: target.texture } },
      vertexShader: vertex,
      fragmentShader:
        "uniform sampler2D skyMap;varying vec2 coord;void main(){gl_FragColor=texture2D(skyMap,coord);}",
    }),
    0,
    0,
    -4300,
  );
  return {
    resize(force) {
      const r = Math.min(
        1.4,
        devicePixelRatio,
        Math.sqrt(2100000 / (innerWidth * innerHeight)),
      );
      const w = Math.round(innerWidth * r),
        h = Math.round(innerHeight * r);
      if (!force && w === target.width && h === target.height) return;
      target.setSize(w, h);
      uniform.size.value.set(w, h);
      renderer.setRenderTarget(target);
      renderer.render(sky, camera);
      renderer.setRenderTarget(null);
      image.scale.set(innerWidth * 1.08, innerHeight * 1.08, 1);
    },
    move(p) {
      image.position.x = 9 * p.px;
      image.position.y =
        innerHeight * 0.008 * Math.sin(p.travel * 2) + 6 * p.py;
    },
  };
}

export function blackHole(scene) {
  const root = group(scene);
  const uniforms = {
    ratio: { value: 1 },

    angles: { value: new T.Vector2() },
    time: { value: 0 },
    randomMap: { value: noise },
  };
  const field = mesh(
    root,
    new T.PlaneGeometry(9, 9),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: vertex,
      fragmentShader:
        common +
        `uniform float time;uniform vec2 angles;varying vec2 coord;
// Warped polar coordinates on the inclined disk. The orbital clock follows
// Kepler's r^(-3/2) law. Wrap the angle on a circle to keep turbulence seamless.
float bands(float R, float a) {
  float u=1.37*R+.071*sin(a*3.-time*.53)+.033*sin(11.*R+a*2.-time*.8);
  float filaments=pow(.5+.5*cos(42.*u),6.);
  float ribbon=smoothstep(-.78,.66,sin(10.3*u+.55*cos(a*5.-time*.7)));
  return .45+.31*ribbon+.73*filaments+.21*sin(4.*a-1.8*time+R*2.8);
}
vec3 heat(float e) {
  return 1.-exp(-vec3(1.49,.476,.186)*e*vec3(1.,1.+e*.15,1.+e*.29));
}
void main(){
 vec2 p=(coord-.5)*9.;
 float r=length(p);
 vec2 q=rotate(-.224+angles.x)*p;
 float tilt=clamp(.145+angles.y,.075,.48);
 vec2 plane=vec2(q.x,q.y/tilt);
 float dist=max(length(plane),.001);
 float f=plane.y/dist;
 float bend=(.219-.14*max(0.,tilt-.105))*(1.+f)*(1.+f)*smoothstep(-.4,.996,f);
 float R=max(.1,dist*(1.-bend/max(.001,r)));
 float edge=r-1.;
 float phi=atan(plane.y,plane.x);
 float outside=smoothstep(-.01,.003,edge);
 float halo=.44*exp(-4.*abs(edge))+2.4*exp(-34.*abs(edge))+3.3*exp(-136.*abs(edge));
 float glow=exp(-abs(q.y+.12)*1.9-abs(q.x)*.69);
 float lens=pow(.5+.5*cos(103.*edge-.21*time),6.)*exp(-4.*abs(edge))*.57;
 float disk=smoothstep(1.28,1.55,R)*exp(-max(0.,R-1.55)*1.06)*bands(min(R,12.),phi);
 float ring=pow(.5+.5*cos(27.*R),13.)*smoothstep(1.3,1.6,R)*exp(-max(0.,R-1.6)*.9);
 float taper=1.-smoothstep(2.38,3.91,r);
 float front=smoothstep(.0,.09,-q.y);
 float energy=halo*(.11+.89*outside)+(lens+.165*glow)*outside;
 energy+=mix(outside,1.,front)*(disk*2.08+ring*1.5);
   float gas=exp(-3.2*abs(edge));
   vec3 shade=vec3(.006,.006,.022)+vec3(.119,.086,.37)*gas*outside;
   shade+=heat(energy*.114)*(.07+.29*outside);
   gl_FragColor=vec4(shade,max(1.-outside,taper*clamp(energy*.6+gas*1.3,0.,1.)));
 }`,
    }),
  );
  field.renderOrder = 2;
  // A separate, grain-resolved disk for the stardust treatment. Some
  // material is lifted into a narrow halo around the hole's shadow.
  const cloud = particles(
    root,
    246000,
    uniforms,
    `
    uniform float time,ratio;
    uniform vec2 angles;
    void main(){
      float seed=position.z,phi=position.y*6.283185;
      float scatter=fract(position.x*8131.)-.5;
      float R=1.28+pow(position.x*1.42,1.28)*2.49;
      float a=phi+time*1.47/pow(R,1.5);
      float f=sin(a);
      float tilt=clamp(.145+angles.y,.075,.48);
      vec2 q=vec2(cos(a),f*tilt);
      float bend=(.219-.14*max(0.,tilt-.105))*(1.+f)*(1.+f)*smoothstep(-.4,.996,f);
      q=q*R+normalize(q)*bend;
      q.y+=scatter*(.087+.45*pow(seed,4.))+.033*sin(7.*a+R*11.);
      float m=.53+.35*cos(3.*phi+R*9.)+.12*sin(R*34.+phi*5.);
      vec3 col=mix(vec3(1.,.275,.064),vec3(1.,.775,.52),seed);
      float power=(.18+.86*m)*(.32+.61*seed)*(1.-smoothstep(1.75,3.9,R));
      if(position.x>.7){
        float arc=phi+time*.27;
        float r=1.002+pow((position.x-.7)/.3,2.)*(.085+.48*seed);
        q=vec2(cos(arc),sin(arc))*(r+scatter*.035);
        col=mix(vec3(1.,.33,.22),vec3(.23,.26,1.),smoothstep(1.01,1.29,r));
        power=(.075+.42*seed)*(.7+.3*cos(3.*phi+22.*r));
      }
      float theta=.224-angles.x;
      q=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*q;
      light=col*power;
      gl_PointSize=(1.19+seed*1.67)*ratio;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,.13,1.);
    }`,
  );
  cloud.renderOrder = 3;
  return {
    root,
    update(t, p) {
      root.rotation.set(0, 0, 0);
      uniforms.time.value = t;
      uniforms.ratio.value = p.ratio;
      uniforms.strength.value = p.strength;
      uniforms.angles.value.set(
        p.angle + p.px * 0.08 + 0.024 * Math.sin(t * 0.27),
        p.tilt - p.py * 0.049 + 0.022 * Math.sin(t * 0.37),
      );
    },
  };
}

// Every point shader consumes the same three random coordinates. A single
// immutable GPU buffer can feed all of them, including the passages.
const seeds = new T.BufferAttribute(
  Float32Array.from({ length: 340000 * 3 }, random),
  3,
);
export function particles(parent, count, uniforms, vertexShader) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", seeds);
  geometry.setDrawRange(0, count);
  // Points are displaced by their shader. Skip Three's per-geometry scan
  // of the shared attribute when sorting transparent objects.
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1);
  uniforms.strength ??= { value: 1 };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: "varying vec3 light;" + vertexShader,
    fragmentShader: `uniform float strength;varying vec3 light;void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(strength*light*exp(-dot(p,p)*16.),1.);}`,
  });
  const points = new T.Points(geometry, mat);
  points.frustumCulled = false;
  parent.add(points);
  return points;
}

// Bundles of dipole field lines. Each parcel has its own phase, pitch and
// distance from the pole. Dense tangent views build up a luminous edge.
export function magnetar(root) {
  const uniforms = { clock: { value: 0 }, ratio: { value: 1 } };
  const axis = group(root);
  const star = mesh(
    axis,
    new T.SphereGeometry(0.168, 48, 36),
    new T.ShaderMaterial({
      uniforms: { ...uniforms, randomMap: { value: noise } },
      vertexShader: `varying vec3 v,n;void main(){
    v=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
  }`,
      fragmentShader:
        common +
        `varying vec3 v,n;uniform float clock;void main(){
    // Local coordinates keep the surface attached as the star spins.
    vec3 q=normalize(v);
    vec2 uv=q.xy*3.8+q.z*vec2(1.37,-2.31);
    float grain=clouds(uv*2.6+clock*.08);
    float flow=clouds(uv+grain*.51-clock*.055);
    float line=1.-smoothstep(.0,.052,abs(flow-.52));
    float rim=1.-clamp(normalize(n).z,0.,1.);
    vec3 c=mix(vec3(.035,.10,.45),vec3(.13,.63,1.),smoothstep(.21,.67,flow));
    c=mix(c,vec3(.79,.96,1.),.72*smoothstep(.36,.86,grain)+line*.24);
    c+=vec3(.39,.72,1.)*pow(rim,2.2)+vec3(.55,.65,.9)*pow(rim,6.);
    gl_FragColor=vec4(c,1.);
  }`,
    }),
  );
  particles(
    axis,
    159000,
    uniforms,
    `
 uniform float clock,ratio;
 void main(){
  float bundle=floor(position.y*18.);
  float a=fract(position.x+clock*(.046+.015*sin(bundle*2.5)));
  float theta=.24+a*2.66159;
  float phase=bundle*2.4+clock*.28;
  float spread=fract(position.y*18.)-.5;
  float tilt=phase+spread*.035+.16*cos(theta*2.+clock*.53+bundle);
  float R=.54+.93*fract(bundle*.618)+.022*spread+.024*sin(clock+theta*8.+bundle);
  float s=sin(theta);
  float d=R*s*s;
  vec3 point=d*vec3(s*cos(tilt),cos(theta)*1.456,s*sin(tilt));
  point+=.049*pow(position.z,6.)*vec3(sin(position.z*738.),sin(position.x*903.),cos(position.y*371.));
  float stream=pow(.5+.5*cos(a*19.-clock*2.8+bundle),6.);
  float field=.058+stream*.55+.22*pow(position.z,9.);
  light=mix(vec3(.06,.32,1.),vec3(.61,.23,1.),.5+.5*sin(bundle*7.088))*field;
  light*=(.58+smoothstep(.01,.9,point.z))*smoothstep(.17,.3,d);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
  gl_PointSize=(1.13+position.z*1.24)*ratio;
 }`,
  );
  particles(
    axis,
    46200,
    uniforms,
    `
 uniform float clock,ratio;
 void main(){
  float t=fract(position.y+clock*(.206+.079*position.z));
  float h=.159+2.36*t;
  float strand=floor(position.x*16.);
  float a=strand*2.4+h*6.3-clock*2.6;
  float width=.009+.037*h;
  float r=width*(.13+.84*fract(strand*.618))*(.79+.18*sin(h*9.-clock*4.));
  r+=width*(fract(position.x*16.)-.5)*(.07+.9*pow(position.z,4.));
  if(position.z<.32) r*=.15;
  vec3 p=vec3(r*cos(a),h*sign(position.x-.5),r*sin(a));
  p.x+=.008*sin(7.*h-clock*2.)*h;
  float pulse=pow(.5+.5*cos(13.*h-clock*6.3),5.);
  light=mix(vec3(.37,.87,1.),vec3(.13,.34,1.),position.z)*
        (.38+.38*pulse+.26*position.z)*pow(1.-t,1.35);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  gl_PointSize=ratio*(1.05+1.35*position.z);
 }`,
  );
  return (t, p) => {
    uniforms.clock.value = t;
    uniforms.ratio.value = p.ratio;
    uniforms.strength.value = p.strength;
    star.rotation.set(0.24, t * 0.29, t * 0.41);
    axis.rotation.set(
      0.3 * Math.cos(0.35 * t),
      0,
      0.47 + 0.132 * Math.sin(0.71 * t),
      "ZXY",
    );
  };
}

export function remnant(scene) {
  const root = group(scene),
    shell = group(root);
  const uniforms = {
    clock: { value: 0 },
    ratio: { value: 1 },
    focus: { value: -1 },
  };
  // A rippled shell of displaced ejecta. Fold adjacent directions together
  // into fine strands, with empty space between the faster moving knots.
  particles(
    shell,
    298000,
    uniforms,
    `
 uniform float clock,ratio,focus;
 vec3 perturb(vec3 p){
   return sin(p.zxy*3.81+sin(2.14*p.xyz)+p.yzx*.57);
 }
 void main(){
   float a=position.x*6.283185,b=position.y*2.-1.;
   float s=sqrt(1.-b*b);
   vec3 dir=vec3(cos(a)*s,b,sin(a)*s);
   vec3 knot=perturb(dir*1.04+clock*.026);
   vec3 warp=perturb(knot*.58+dir*2.21);
   vec3 fold=perturb(warp*.52+dir*5.46);
   float inner=smoothstep(.34,.36,position.z);
   float motion=fract(position.z*5.013+.071*clock);
   float r=.83+inner*.29+.132*warp.y+.097*knot.z+.048*motion;
   vec3 p=dir*r+knot*.113+warp*.056+fold*.029;
   p+=.044*pow(fract(position.x*7183.),4.)*vec3(sin(a*654.),cos(position.z*943.),sin(3071.*b));
   p*=vec3(1.02,.94,.94);
   float cool=smoothstep(-.31,.48,knot.x+.29*warp.x+.51*(inner-.5));
   vec3 c=mix(vec3(1.,.242,.117),vec3(.126,.684,.832),cool);
   c+=vec3(.68,.38,.12)*pow(max(0.,fold.z),5.);
   float region=floor(position.x*4.);
   float signal=abs(region-focus)<.2?2.2:1.;
   // Tangled sheets of ejecta catch the light along narrow ridges.
  float seam=abs(sin(4.*knot.y+2.7*warp.z+1.1*fold.x));
  float ridge=1.-smoothstep(.02,.28,seam);
  float sparks=pow(fract(position.z*695.),6.);
  c+=vec3(.29,.19,.11)*ridge;
  light=c*signal*pow(sin(motion*3.14159),.64)*(.19+.69*sparks+.64*ridge)*(.82+.48*knot.y);

   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=(1.18+fract(position.z*368.)*1.39)*ratio;
 }`,
  );
  particles(
    shell,
    32510,
    uniforms,
    `
 uniform float clock,ratio;
 void main(){
   float a=position.x*6.283185,b=position.y*2.-1.;
   float s=sqrt(1.-b*b);
   float r=fract(position.z+.178*clock);
   vec3 dir=vec3(cos(a)*s,b,sin(a)*s);
   vec3 p=dir*(.024+1.67*r);
   float streak=pow(max(0.,cos(73.*a+sin(b*14.))),4.);
   light=mix(vec3(.25,.55,1.),vec3(1.,.425,.26),r)*(.033+.46*streak)*(1.-r);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=ratio*(1.23+1.5*streak);
 }`,
  );
  // Expanding shock fronts trace corrugated folds of the remnant.
  particles(
    shell,
    54000,
    uniforms,
    `
 uniform float clock,ratio;
 void main(){
  float a=6.283185*position.x;
  float phase=fract(position.y+.043*clock);
  float layer=floor(position.z*9.);
  float ripple=sin(a*7.+sin(a*11.+.31*clock)+layer*.31+clock*.36);
  float r=.728+.108*ripple+.326*phase+.044*sin(33.*a+layer*.4);
  float z=.44*cos(a*4.+layer*.9)+.107*sin(a*21.+layer);
  vec3 p=vec3(r*cos(a),r*sin(a),z);
  light=mix(vec3(1.,.314,.116),vec3(.087,.492,.678),.5+.5*sin(a*4.+layer))*.29*sin(phase*3.14159);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  gl_PointSize=ratio*(1.28+1.23*fract(layer*.77));
 }`,
  );
  const center = glow(root, 0.68, 0x6daaff, 1);
  glow(root, 2.4, 0x55288a, 0.18);
  glow(root, 0.19, 0xfff5dd, 1);
  const rays = [0, 1, 2].map((i) => {
    const ray = glow(root, 1.04, 0xffdca8, 0.83);
    ray.scale.y = 0.017;
    ray.material.rotation = 0.18 + i * 1.0472;
    return ray;
  });
  return {
    root,
    update(t, p) {
      uniforms.clock.value = t;
      uniforms.focus.value = p.tool;
      uniforms.ratio.value = p.ratio;
      uniforms.strength.value = p.strength;
      shell.rotation.set(0.24 * Math.sin(t * 0.247), t * 0.083, 0.29);
      center.scale.setScalar(0.51 + 0.123 * Math.cos(1.91 * t));
      rays.forEach(
        (r, i) => (r.scale.x = 0.88 + 0.164 * Math.cos(1.91 * t + i)),
      );
    },
  };
}

// A shallow view across the spiral arms behind the docking platform.
// Unequal orbital periods let the stars shear gently around the bright bulge.
export function galaxy(root) {
  const center = group(root, 0, 0, -5);
  center.rotation.z = 0.106;
  const haze = glow(center, 6, 0x6359cf, 0.45);
  haze.scale.y = 1.14;
  haze.material.rotation = 0.106;
  const core = glow(center, 2.43, 0xffba83, 0.69);
  core.scale.y = 0.5;
  core.material.rotation = 0.106;
  const uniforms = { clock: { value: 0 }, ratio: { value: 1 } };
  particles(
    center,
    235000,
    uniforms,
    `
 uniform float clock,ratio;
 void main(){
    float r=pow(position.x,.85)*6.;
    float spread=fract(position.y*4.)-.5;
    float phase=floor(position.y*4.)*1.5708+log(1.+r)*4.4+spread*spread*spread*8.+.17*position.z+clock*.083/(.5+r);
    float scatter=position.z-.5;
    float height=scatter*(.21+.39*exp(-1.69*r))*sin(position.y*7921.)+.08*spread;
    float z=sin(phase)*r;
    float near=exp(-.5*r);
    float lane=smoothstep(.022,.095,abs(height+.029*z));
    float sparkle=pow(.5+.5*cos(position.x*7182.+clock*.54),13.);
    vec3 color=mix(vec3(.28,.48,1.),vec3(1.,.61,.31),near);
    light=color*(.14+.56*near+.58*sparkle)*(.24+.76*lane)*(1.-smoothstep(1.,6.,r));
    gl_PointSize=(1.42+sparkle*1.42)*ratio;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(r*cos(phase),height+z*.21,z*.35,1.);
 }`,
  );
  return (t, p) => {
    uniforms.clock.value = t;
    uniforms.ratio.value = p.ratio;
    uniforms.strength.value = p.strength;
    center.rotation.z = 0.177 + 0.034 * p.py + (1 - p.dock) * 0.26;
    center.position.x = 0.13 * p.px;
  };
}
