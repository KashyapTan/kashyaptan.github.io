import * as T from "./vendor/three.module.min.js";
import { group, mesh, glow } from "./studio.js";
import { particles } from "./shaders.js";

// The outer half of the first path in icons/xpdite-logo-transparent.svg,
// rotated onto its axis. Station and radius are in the logo's SVG units.
// Revolving the profile retains the mark's silhouette as the ship rolls.
const profile = [
  [0, 37.037],
  [92.593, 37.037],
  [185.185, 18.519],
  [339.815, 18.519],
  [370.37, 27.778],
  [555.556, 27.778],
  [625, 0],
];
const unit = 2.7 / 625;
export function rocket(root) {
  const ship = group(root);
  const uniforms = {
    clock: { value: 0 },
    ratio: { value: 1 },
    thrust: { value: 1 },
  };
  const contours = profile.map(
    ([y, r]) => new T.Vector2(r * unit, y * unit - 1.35),
  );
  const shell = new T.LatheGeometry(contours, 48);
  mesh(
    ship,
    shell,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
   varying vec3 n,local;
   void main(){
     n=normalMatrix*normal; local=position;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
      fragmentShader: `
   uniform float clock;
   varying vec3 n,local;
   void main(){
     vec3 N=normalize(n);
     float edge=pow(1.-abs(N.z),1.35);
     float side=smoothstep(-.82,.83,-N.x);
     float glint=.5+.5*cos(local.y*5.2-clock*2.);
     vec3 col=mix(vec3(.11,.20,.4),vec3(.77,.88,1.),side);
     col+=vec3(.5,.66,1.)*(edge+.17*glint);
     gl_FragColor=vec4(col,1.);
   }`,
    }),
  );
  // Sample the same profile for a moving dust layer just above the hull.
  const stations = profile
    .map(([y, r]) => "vec2(" + y.toFixed(3) + "," + r.toFixed(3) + ")")
    .join(",");
  const spark = particles(
    ship,
    4900,
    uniforms,
    `
   uniform float clock,ratio;
   const vec2 stops[7]=vec2[7](${stations});
   void main(){
    float u=position.x*625.;
    float r=0.;
    for(int i=1;i<7;i++){
      vec2 a=stops[i-1],b=stops[i];
      if(u>=a.x && u<=b.x)r=mix(a.y,b.y,(u-a.x)/(b.x-a.x));
    }
    float phase=position.y*6.283185+clock*.16;
    r*=.00432*(1.02+.21*pow(position.z,8.));
    vec3 p=vec3(r*cos(phase),u*.00432-1.35,r*sin(phase));
    float shimmer=.5+.5*cos(u*.017+phase*4.-clock*1.4);
    light=mix(vec3(.2,.5,1.),vec3(1.),position.z)*(.17+.74*shimmer)*position.z;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=(1.+position.z)*ratio;
   }`,
  );
  spark.renderOrder = 6;
  const jet = particles(
    ship,
    7600,
    uniforms,
    `
   uniform float clock,ratio,thrust;
   void main(){
    float t=fract(position.y+clock*(.74+.27*position.z));
    float a=position.x*6.283185;
    float r=(.085+.43*t*t)*pow(position.z,2.);
    vec3 p=vec3(r*cos(a),-1.35-2.24*t*thrust,r*sin(a));
    p.x+=.032*sin(t*12.-clock*4.)*t;
    light=mix(vec3(.21,.51,1.),vec3(.66,.25,1.),t)*(.27+position.z*.38)*pow(1.-t,2.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=(1.07+position.z*1.67)*ratio;
   }`,
  );
  jet.renderOrder = 6;
  const flare = glow(ship, 0.72, 0x699eff, 0.67, 0, -1.42, 0.12);
  flare.renderOrder = 6;
  return (t, p, ratio) => {
    const size = Math.min(1.25, p.ship.length / 116);
    ship.rotation.set(0.055, -0.16 + 0.31 * Math.sin(0.86 * t), 0);
    uniforms.clock.value = t;
    uniforms.strength.value = size * 0.7;
    uniforms.thrust.value = 0.9 + p.speed + 0.28 * Math.sin(Math.PI * p.u);
    uniforms.ratio.value = ratio * Math.sqrt(size);
    flare.scale.x = 0.7 + 0.11 * Math.cos(t * 8);
  };
}
