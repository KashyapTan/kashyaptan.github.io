import * as T from "./vendor/three.module.min.js";
import { group, glow } from "./studio.js";
import { particles } from "./shaders.js";

// The same moving points feed the particles and their HTML hit targets.
const formulas = {
  arc: `
   int k=int(mod(i,5.));
   float u=t*3.141593;
   vec3 d=nodes[k];
   vec3 side=normalize(vec3(-d.y,d.x,0.));
   p=d*sin(u)*sin(u)+side*(.46+.12*s)*sin(2.*u)*sin(u);
   p.z+=sin(2.*u)*.41;
   p+=d*.052*s*sin(u);
   color=mix(ice,violet,.5+.45*sin(2.*u+i+clock*.28));
   power=(.34+on(float(k))*.55)*(.56+.44*sin(u*8.-clock*3.+i))*smoothstep(.165,.28,length(p.xy));
 `,
  fold: `
   int k=int(mod(i,5.));
   vec3 d=nodes[k];
   float a=(t-.5)*1.5;
   p=vec3(rot(a)*d.xy,d.z+.17*sin(5.*a+clock));
   p*=1.+.14*s+.097*sin(a*6.)*sin(a*7.+clock*.6);
   color=mix(peach,ice,smoothstep(-.35,.76,p.x+p.y));
   power=pow(sin(t*3.14159),2.)*(.21+on(float(k))*.88);
 `,
};
const common = `
 const float TAU=6.2831853;
 uniform float clock,ratio,focus;
 uniform vec3 nodes[6];
 mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 float on(float i){return 1.-smoothstep(0.,.85,abs(focus-i));}
 vec3 ice=vec3(.114,.48,1.);
 vec3 violet=vec3(.57,.17,1.);
 vec3 peach=vec3(1.,.34,.15);
`;
const palette = [0xff9765, 0xff7186, 0x54eaff, 0x5da8ff, 0xffaf59, 0xff7890];
function parameters() {
  return {
    ratio: { value: 1 },
    clock: { value: 0 },
    focus: { value: -1 },
    strength: { value: 1 },
    nodes: { value: Array.from({ length: 6 }, () => new T.Vector3()) },
  };
}
function update(u, t, p) {
  u.clock.value = t;
  u.focus.value = p.phase;
  u.ratio.value = p.ratio;
  u.strength.value = p.strength;
  p.stage.points.forEach((q, i) => u.nodes.value[i].copy(q));
}
function mist(root, u, key, lanes, n, powerScale) {
  particles(
    root,
    n,
    u,
    common +
      `
 void main(){
   float i=floor(position.x*${lanes}.);
   float s=(fract(position.x*${lanes}.)-.5)*2.8;
   float t=fract(position.y+.035*clock);
   vec3 p,color;
   float power;
   ${formulas[key]}
   vec3 scatter=vec3(sin(position.y*38429.),cos(position.x*4714.),cos(position.z*537.));
   p+=scatter*(.005+.085*pow(position.z,6.));
   light=color*power*${powerScale.toFixed(3)}*(.28+.9*position.z);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=ratio*(1.08+position.z*1.23);
 }`,
  );
}
// NGC 6302. A pinched waist feeds two hollow, corrugated lobes.
// The dense inner walls and slower outer streamers have separate flow clocks.
export function butterfly(root) {
  const u = parameters();
  const wings = group(root);
  particles(
    wings,
    340000,
    u,
    common +
      `
  void main() {
    float side=sign(position.x-.5);
    float a=TAU*fract(position.x*2.);
    float seed=position.z;
    float shell=step(.69,seed);
    float v=fract(position.y+clock*(.036+.013*shell));
    float lane=a+.17*sin(v*5.+a*3.+clock*.28)+.11*side;
    float furrow=sin(lane*7.+sin(lane*5.+v*6.)+.27*clock);
    float lace=sin(lane*17.+2.7*furrow-v*7.);
    float shock=sin(v*29.+furrow*2.+sin(a*4.)+clock*.61);
    float rim=.06*furrow+.034*lace+.026*shock;
    float haze=pow(fract(seed*3.93),7.);
    float lengthwise=(1.64-.49*shell)*v*(1.+.086*furrow+.07*cos(lane*2.));
    float width=(.045+(.87-.41*shell)*sin(v*1.94)*(.41+.59*v));
    width*=1.+rim+.13*sin(lane*3.+side+.25*clock);
    // The tip rolls back, exposing a brighter folded rim at grazing angles.
    float curl=smoothstep(.62,1.,v);
    float flare=sin(v*10.-.49+sin(lane*3.)+.34*clock);
    width*=1.+.19*flare-.22*curl;
    float x=side*(.035+lengthwise-.24*curl+.074*v*sin(lane*5.+side+4.*v));
    float y=width*cos(lane)+x*.14+.063*sin(x*6.+.37*clock)*v;
    float z=width*.68*sin(lane);
    vec3 p=vec3(x,y,z);
    p+=vec3(sin(seed*762.),sin(position.x*45678.),cos(seed*1573.))*
       (.003+.073*haze)*(.14+v);
    float band=pow(.5+.5*shock,5.);
    float thread=pow(.5+.5*lace,4.);
    float wisp=pow(.5+.5*sin(lane*41.+v*10.+shock+2.*furrow),7.);
    float lightness=(.14+.62*thread+.61*band+.11*furrow+.42*wisp)*(.48+.7*seed);
    float edge=smoothstep(.0,.14,v)*(1.-smoothstep(.76,1.,v));
    vec3 blue=mix(vec3(.05,.28,1.),vec3(.17,1.,.95),.53+.43*furrow);
    vec3 fire=mix(vec3(.99,.08,.22),vec3(1.,.6,.18),.43+.38*lace+.18*band);
    float heat=v+rim+.12*cos(lane*2.)-.48*shell;
    vec3 col=mix(blue,vec3(.51,.19,.95),smoothstep(.26,.49,heat));
    col=mix(col,fire,smoothstep(.44,.7,heat));
    col=mix(col,vec3(.72,.95,1.),.85*(1.-smoothstep(.07,.42,v)));
    light=col*edge*lightness*(.58+v*1.13);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=ratio*(1.06+1.31*fract(seed*13.));
  }`,
  );
  // Fine strands peel off the rim in the faster polar wind.
  particles(
    wings,
    48700,
    u,
    common +
      `
  void main(){
    float t=fract(position.y+clock*.064);
    float side=sign(position.x-.5);
    float lane=floor(fract(position.x*2.)*42.);
    float seed=position.z;
    float a=lane*2.4+.21*sin(t*7.+side+lane+.49*clock);
    float x=.16+t*(1.24+.39*fract(lane*.618));
    float r=(.032+.52*x)*(.51+.43*sin(lane*32.))+.04*cos(10.*x+a+.51*clock);
    vec3 p=vec3(side*x,r*cos(a)+side*x*.14,r*sin(a)*.72);
    p+=vec3(cos(seed*307.),sin(seed*231.),cos(seed*731.))*(.003+.027*pow(seed,5.));
    light=mix(ice,peach,smoothstep(.29,.74,t))*(.12+.51*seed)*sin(t*3.14159);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=ratio*(1.+seed*.93);
  }`,
  );
  const ember = glow(wings, 0.31, 0xff976a, 0.75, 0, 0, 0.1);
  glow(wings, 0.09, 0xfff6e8, 1, 0, 0, 0.13);
  const ray = glow(wings, 0.48, 0xfbdad1, 0.98, 0, 0, 0.15);
  ray.scale.y = 0.014;
  ray.material.rotation = 0.14;
  return (t, p) => {
    update(u, t, p);
    const { pitch, yaw, portrait } = p.stage.orientation;
    wings.scale.set(1.12, 0.91, 1);
    wings.rotation.set(pitch, yaw, 0);
    if (portrait) {
      wings.rotateZ(Math.PI / 2);
      wings.rotateY(Math.PI);
    }
    ember.scale.setScalar(0.29 + 0.047 * Math.cos(t * 2.1));
  };
}
export function landmarks(root, id) {
  const u = parameters(),
    dust = group(root),
    lights = group(root);
  const key = id === 1 ? "arc" : "fold";
  if (id !== 2) {
    mist(dust, u, key, 5, 94700, id === 1 ? 1.54 : 0.93);
  }
  const objects = Array.from({ length: id === 2 ? 6 : 5 }, (_, i) => {
    const g = group(lights),
      c =
        id === 2
          ? palette[i]
          : id === 1
            ? 0x548bff
            : [0x73ceff, 0x69cfff, 0xff7141, 0xff7044, 0xffad73][i];
    glow(g, id === 2 ? 0.35 : 0.47, c, 0.74);
    glow(g, 0.129, 0xfffbef, 0.98);
    for (let a = 0; a < 2; a++) {
      const ray = glow(g, a ? 0.35 : 0.59, c, 1);
      ray.scale.y = 0.016;
      ray.material.rotation = 0.18 + a * 1.571;
    }
    return g;
  });
  return (t, p) => {
    const show = !p.expanded && !p.detail;
    dust.visible = show;
    lights.visible = show || id === 2;
    if (!lights.visible) return;
    update(u, t, p);
    objects.forEach((o, i) => {
      const amount = Math.max(0, 1 - Math.abs(p.phase - i));
      o.position.copy(u.nodes.value[i]);
      o.position.z += 0.04;
      o.scale.setScalar(0.66 + 0.39 * amount + 0.065 * Math.cos(t * 2 + i));
    });
  };
}
