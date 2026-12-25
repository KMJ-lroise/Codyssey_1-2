import { T, stage, mesh } from "./stage";
import { instrument } from "./armillary";
export function optics(canvas, source, motion, mask) {
  const w = 1586,
    h = 992;
  const view = stage(
    canvas,
    w,
    h,
    Math.min(2, Math.max(1.12, (canvas.clientWidth * devicePixelRatio) / w)),
  );
  if (!view) return;
  const plate = new T.CanvasTexture(source),
    glass = new T.CanvasTexture(mask);
  const uniforms = {
    plate: { value: plate },
    glass: { value: glass },
    clock: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader:
      "varying vec2 coord;void main(){coord=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
 varying vec2 coord;
 uniform sampler2D plate,glass;
 uniform float clock;
 const vec2 size=vec2(1586.,992.);
 vec2 uvAt(vec2 p){return vec2(p.x/size.x,1.-p.y/size.y);}
 vec3 sampleAt(vec2 p){return texture2D(plate,uvAt(p)).rgb;}
 float hash(vec2 p){return fract(sin(dot(p,vec2(83.32,13.72)))*4132.4);}
 void main(){
 float t=clock;
 vec2 p=coord*size,q=p;
 float x=abs((p.x-798.)/594.);
 float shore=max(632.,690.+68.*sqrt(max(0.,1.-x*x))-72.*smoothstep(.98,1.02,x));
 float wave=smoothstep(shore,shore+28.,p.y);
 float phase=.089*p.y+.68*sin(p.x*.012+t*.37);
 q+=wave*vec2(.83*sin(phase-t*.83)+.44*sin(.052*p.y+t*.52),.27*cos(phase+t*.54));
 vec2 shift=texture2D(glass,uvAt(p)).rg*2.-1.;
 q.y-=dot(shift,vec2(sin(.72*t),cos(.72*t)))*5.2;
 vec3 color=sampleAt(q);
 vec2 off=vec2(.9,0.);
 color+=.19*(4.*color-sampleAt(q+off)-sampleAt(q-off)-sampleAt(q+off.yx)-sampleAt(q-off.yx));
 // A single sky spanning blue daylight, indigo twilight and night.
 float dusk=smoothstep(482.,1060.,p.x+40.*sin(.017*p.y));
 vec3 sky=mix(vec3(.23,.58,.98),vec3(.025,.052,.19),dusk);
 sky+=vec3(.11,.068,.18)*exp(-pow(abs((p.x-786.)*.009),2.));
 vec2 cell=floor(p/5.);
 float stars=step(.88,hash(cell))*(1.-smoothstep(.04,.23,length(fract(p/5.)-.5)));
 sky+=stars*.55;
 vec2 e=(p-vec2(753.,403.))/vec2(524.,260.);
 float r=length(e);
 float centre=1.-smoothstep(178.,268.,abs(p.x-815.));
 float blank=centre*(1.-smoothstep(272.,316.,p.y));
 vec3 nebula=vec3(.067,.085,.27)+stars*.54+vec3(.07,.025,.09)*sin(.03*p.x+.027*p.y);
 vec3 fill=mix(nebula,sky,smoothstep(.98,1.02,r));
 color=mix(color,fill,blank);
 gl_FragColor=vec4(color,1.);
 }`,
  });
  mesh(view.scene, new T.PlaneGeometry(2, 2), material).renderOrder = -10;
  const turn = instrument(view.scene, true);
  let raf,
    start = performance.now();
  function draw(now) {
    const t = motion ? (now - start) / 1000 : 0;
    uniforms.clock.value = t;
    turn(t);
    view.draw();
    if (motion) raf = requestAnimationFrame(draw);
  }
  draw(start);
  return () => {
    cancelAnimationFrame(raf);
    plate.dispose();
    glass.dispose();
    view.dispose();
  };
}
