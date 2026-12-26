import { T, stage, mesh } from "./stage";
import { instrument } from "./armillary";
export function optics(canvas, source, motion, mask) {
  const w = 1586,
    h = 992;
  const view = stage(
    canvas,
    w,
    h,
    Math.min(
      3840 / w,
      Math.max(1.52, (canvas.clientWidth * devicePixelRatio) / w),
    ),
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
 // Circular ripples projected onto the perspective of the floor.
 vec2 ripple(vec2 p,vec2 origin,float offset,float t){
   vec2 d=(p-origin)*vec2(1.,3.2);
   float r=length(d);
   float crest=sin(r*.085-1.45*t+offset);
   return d/max(1.,r)*crest*vec2(2.25,1.8)*exp(-r*.00095)*smoothstep(0.,18.,r);
 }
 void main(){
 float t=clock;
 vec2 p=coord*size,q=p;
 float x=abs((p.x-798.)/594.);
 float shore=max(632.,690.+68.*sqrt(max(0.,1.-x*x))-72.*smoothstep(.98,1.02,x));
 float wave=smoothstep(shore,shore+13.,p.y);
 q+=wave*(ripple(p,vec2(790.,737.),0.,t)+ripple(p,vec2(251.,685.),1.8,t*.83)+ripple(p,vec2(1380.,672.),4.,t*.92));
 vec2 shift=texture2D(glass,uvAt(q)).rg*2.-1.;
 q.y-=dot(shift,vec2(sin(.72*t),cos(.72*t)))*5.2;
 vec3 color=sampleAt(q);
 vec2 off=vec2(.9,0.);
 color+=.21*(4.*color-sampleAt(q+off)-sampleAt(q-off)-sampleAt(q+off.yx)-sampleAt(q-off.yx));
 // Only the cosmos is visible through the aperture, even at the two arcades.
 vec2 local=(p-vec2(793.,409.))/vec2(487.,278.);
 float inside=1.-smoothstep(.995,1.008,length(local));
 float left=1.-smoothstep(0.,14.,p.x-(p.y*.55+98.));
 float right=smoothstep(0.,13.,p.x-(1452.-p.y*.55));
 float sides=max(left,right);
 sides=max(sides,smoothstep(1206.,1220.,p.x)*(1.-smoothstep(312.,343.,p.y)));
 sides=max(sides,1.-smoothstep(0.,9.,p.x-316.));
 float mask=inside*sides*smoothstep(230.,260.,p.y)*(1.-smoothstep(607.,623.,p.y));
 vec2 starUV=floor(p*.84);
 float noise=fract(sin(dot(starUV,vec2(12.9898,78.233)))*43758.);
 vec3 space=vec3(.055,.063,.232)+vec3(.064,.057,.15)*(.5+.5*sin(.024*p.y+.015*p.x))+.56*pow(noise,195.);
 color=mix(color,space,mask);
 float d=length((p-vec2(780.,745.))*vec2(1.,3.2));
 float crest=sin(.085*d-1.45*t);
 color+=wave*(.042*crest+.088*pow(max(0.,crest),14.))*vec3(.69,.83,1.);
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
