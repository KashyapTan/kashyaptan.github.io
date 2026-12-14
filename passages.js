import * as T from "./vendor/three.module.min.js";
import { particles } from "./shaders.js";
import { group, mesh } from "./studio.js";
import { ease } from "./flight.js";

// The local time of each passage is the distance scrolled between two orbits.
// Clock time only modulates the fine wisps, so stopping or reversing is safe.
export function passages(scene) {
  const root = group(scene, 0, 0, 700);
  const uniforms = {
    mode: { value: 0 },
    clock: { value: 0 },
    stepAlong: { value: 0 },
    ratio: { value: 1 },
    aspect: { value: 1 },
    strength: { value: 0 },
  };
  const common = `uniform float clock,ratio,stepAlong,aspect;
 uniform int mode;
 const float TAU=6.2831853;
 mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 vec3 peach=vec3(1.,.4,.18),sky=vec3(.16,.43,1.),iris=vec3(.59,.22,1.);
 vec2 throat(float u){return vec2(.096*cos(8.3*u),-.071*sin(8.3*u)-.024);}
 `;
  const veil = mesh(
    root,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader:
        "varying vec2 v;void main(){v=position.xy;gl_Position=vec4(v,-.09,1.);}",
      fragmentShader:
        common +
        `uniform float strength;varying vec2 v;
   void main(){
    float u=stepAlong;
    vec2 p=v*vec2(aspect,1.)*.5;
    vec3 col;
    if(mode==0){
      vec2 q=p-throat(u);
      float r=length(q);
      float a=atan(q.y,q.x);
      float z=log(.001+r);
      float depth=z-5.*u-clock*.23;
      float swirl=a*5.+depth*2.8+.42*sin(7.*a+z*4.-clock*.6);
      float wave=.5+.5*sin(swirl);
      float filament=pow(.5+.5*sin(17.*depth+2.*wave+sin(6.*a+depth*2.)),12.);
      vec3 tint=mix(peach,sky,smoothstep(.25,.74,u+.17*sin(a*2.+depth*.6)));
      col=mix(iris,tint,.72)*(.18+.48*wave*wave+.88*filament)*exp(-2.68*r)*smoothstep(.045,.135,r);
      col+=mix(tint,vec3(1.),.52)*exp(-81.*abs(r-.062))*.91;
      col+=vec3(.2,.31,.67)*exp(-12.*abs(r-.13));
    }else if(mode==1){
      vec2 q=spin(.46)*p;
      float d=abs(q.x+.013*sin(q.y*18.-10.*u-clock)*cos(q.y*11.+clock));
      float pulse=fract(u*2.-.5*q.y+.07*clock);
      col=sky*exp(-d*11.)*(.57+.39*cos(q.y*18.-u*24.))+iris*exp(-d*6.)*.44;
      col+=vec3(.38,.67,1.)*exp(-d*99.)*.94;
      float r=length(q*vec2(1.,3.1));
      col+=vec3(.33,.76,1.)*exp(-79.*abs(fract(r*1.81-2.6*u-clock*.13)-.46))*exp(-r*1.6);
      col+=vec3(.51,.27,1.)*pulse*exp(-abs(d-.049)*72.);
    }else if(mode==2){
      float r=length(p);
      float a=atan(p.y,p.x);
      float k=pow(.5+.5*sin(19.*a+sin(43.*a+clock*.4)+sin(11.*a)*9.),4.);
      float edge=abs(r-.032-.93*u*u*(1.+.04*sin(a*13.+clock)));
      col=mix(vec3(1.,.22,.14),peach,k)*exp(-6.*r)*(.83+.88*k);
      col+=vec3(1.,.73,.43)*exp(-edge*39.)*.59;
      col+=vec3(1.,.72,.79)*exp(-abs(p.y+.14*p.x)*83.-abs(p.x)*3.)+vec3(1.)*exp(-r*13.);
    }else{
      vec2 q=spin(-.46+.32*u)*p;
      float y=q.y+.38-u*.73;
      float stripe=.024*sin(6.*q.x+clock*.48)+.018*cos(14.*q.x+u*8.);
      float d=abs(y+stripe);
      col=mix(iris,sky,.5+.5*sin(4.*q.x))*exp(-d*7.)*.75;
      col+=vec3(.94,.54,.41)*exp(-abs(y)*26.-abs(q.x)*3.);
    }
    gl_FragColor=vec4(col*strength*.65,1.);
   }`,
    }),
  );
  veil.frustumCulled = false;
  veil.renderOrder = 4;
  const dust = particles(
    root,
    96000,
    uniforms,
    common +
      `
 void main(){
   float u=stepAlong;
   float a=position.x*TAU, f=position.y, seed=position.z;
   float offset=fract(seed*418.);
   vec2 p;
   float size=1.32+1.8*seed;
   if(mode==0){
     float z=fract(f+u*1.63+.067*clock);
     float arm=floor(position.x*22.);
     float width=fract(position.x*22.)-.5;
     float r=.063*exp(2.84*z);
     a=arm*.2856-1.92*z+u*4.+clock*.146+.52*pow(seed,3.)*width;
     p=throat(u)+r*vec2(cos(a),sin(a))+.19*z*z*vec2(sin(u*9.),cos(u*7.));
     light=mix(peach,sky,smoothstep(.16,.83,u+.26*sin(arm*1.44)))*(.21+.84*seed)*smoothstep(0.,.09,z);
     size*=.36+2.4*z*z;
   }else if(mode==1){
     float z=fract(f+.19*clock+2.1*u);
     float y=(z-.5)*2.8;
     float phase=floor(position.x*33.);
     float x=(.051+.74*pow(seed,4.))*sin(phase*43.+y*6.-u*9.+clock*.76);
     p=spin(-.46)*vec2(x,y);
     light=mix(iris,vec3(.21,.89,1.),offset)*(.12+pow(offset,6.))*(1.-abs(z-.5));
     size*=.68+1.6*pow(offset,7.);
   }else if(mode==2){
     float speed=.36+1.42*seed;
     float r=(.02+u*u)*speed*(.27+f);
     float shell=pow(.5+.5*cos(a*23.+sin(a*7.)*4.),3.);
     p=vec2(cos(a),sin(a))*r*(1.+.07*shell);
     light=mix(vec3(.06,.75,.99),peach,.5+.5*sin(a*5.+f*2.))*(.18+shell*.78+pow(seed,8.));
     size*=.51+r*2.79;
   }else{
     float x=(f-.5)*2.64;
     float y=u*.73-.38+.38*(seed-.5)*sin(a*21.)+.21*pow(offset,5.)*cos(a);
     p=spin(.46-.32*u)*vec2(x,y+.018*cos(6.*x+clock*.42));
     light=mix(iris,vec3(1.,.72,.46),.5+.5*sin(a+6.*seed))*(.16+pow(seed,8.));
     size*=.83+pow(offset,10.)*2.3;
   }
   gl_Position=vec4(p*2./vec2(aspect,1.),0.,1.);
   gl_PointSize=size*ratio;
 }`,
  );
  dust.renderOrder = 4;
  const count = dust.geometry.drawRange.count;
  function update(p, ratio, load) {
    const u = p.u;
    root.visible = u > 0.025 && u < 0.976 && !p.expanded;
    if (!root.visible) return;
    const fraction = 0.26 + 0.4 * load;
    dust.geometry.setDrawRange(0, Math.round(count * fraction));
    uniforms.clock.value = p.time;
    uniforms.aspect.value = innerWidth / innerHeight;
    uniforms.stepAlong.value = u;
    uniforms.mode.value = p.leg;
    uniforms.strength.value =
      ease((u - 0.025) / 0.387) * ease((0.976 - u) / 0.39);
    uniforms.ratio.value =
      (ratio * Math.min(1.6, Math.max(0.72, innerHeight / 850))) /
      Math.sqrt(fraction);
  }
  return { root, update };
}
