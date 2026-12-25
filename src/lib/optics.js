import { T, stage, mesh } from "./stage";
// Use the original plate for every pixel, including the glass core and the sky
// between the meridians. Coordinates below are in the artist's pixel space.
export function optics(canvas, source, inside, motion, mask) {
  const [w, h] = inside ? [1586, 992] : [320, 256];
  const view = stage(
    canvas,
    w,
    h,
    inside
      ? Math.min(2, Math.max(1, (canvas.clientWidth * devicePixelRatio) / w))
      : 2,
  );
  if (!view) return;
  const plate = new T.CanvasTexture(source);
  plate.generateMipmaps = false;
  plate.minFilter = T.LinearFilter;
  const glass = mask ? new T.CanvasTexture(mask) : plate;
  const uniforms = {
    plate: { value: plate },
    glass: { value: glass },
    clock: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader:
      "varying vec2 coord;void main(){coord=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
 varying vec2 coord;
 uniform sampler2D plate,glass;
 uniform float clock;
 const vec2 size=${inside ? "vec2(1586.,992.)" : "vec2(1536.,1024.)"};
 vec2 uvAt(vec2 p){return vec2(p.x/size.x,1.-p.y/size.y);}
 vec3 sampleAt(vec2 p){return texture2D(plate,uvAt(p)).rgb;}
 vec2 rotateAt(vec2 d,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*d;}
 void main(){
 float t=clock;
 vec2 p=${inside ? "coord*size" : "coord*vec2(320.,256.)+vec2(690.,137.)"};
 vec2 q=p;
 ${
   inside
     ? `
 // Shore line follows the dais, including the reflected water at both sides.
 vec2 lake=(p-vec2(798.,690.))/vec2(594.,68.);
 float shore=max(632.,690.+68.*sqrt(max(0.,1.-lake.x*lake.x))-72.*smoothstep(.98,1.02,abs(lake.x)));
 float wave=smoothstep(shore,shore+14.,p.y);
 float phase=.32*p.y+.65*sin(p.x*.022+t);
 q+=wave*vec2(1.72*sin(phase-t*2.)+.92*sin(.16*p.y+t*1.42),.8*cos(phase+t)+.36*sin(.8*p.y-t*2.));
 // The large engraved arc rotates around the artwork's vanishing point.
 vec2 e=(p-vec2(751.,403.))/vec2(539.,261.);
 float rim=(1.-smoothstep(.03,.108,abs(length(e)-1.)))*(1.-smoothstep(500.,598.,p.y));
 q+=(rotateAt(e,.016*sin(t*.54)*rim)-e)*vec2(539.,261.);
 vec2 shift=texture2D(glass,uvAt(p)).rg*2.-1.;
 q.y-=dot(shift,vec2(sin(.72*t),cos(.72*t)))*5.2;
 vec2 d=p-vec2(815.,157.);
 float rot=.043*sin(t*.65)*smoothstep(56.,99.,length(d))*(1.-smoothstep(124.,189.,length(d)));
 q+=rotateAt(d,rot)-d;
 `
     : `
 vec2 d=p-vec2(850.,265.);
 float r=length(d);
 float a=.032*(1.-cos(min(t,2.3)*1.65))*smoothstep(36.,74.,r)*(1.-smoothstep(88.,136.,r))*(1.-smoothstep(75.,100.,abs(d.y)));
 q+=rotateAt(d,a)-d;
 `
 }
 vec3 color=sampleAt(q);
 ${
   inside
     ? `
 if(p.y<80. && abs(p.x-812.)<180.){
   float k=(1.-smoothstep(0.,19.,p.y))*(1.-smoothstep(25.,165.,abs(p.x-812.)));
   vec3 gradient=mix(sampleAt(vec2(652.,p.y)),sampleAt(vec2(978.,p.y)),smoothstep(652.,978.,p.x));
   color=mix(color,gradient,k);
 }
 vec2 offset=vec2(.85,0.);
 color+=.18*(4.*sampleAt(q)-sampleAt(q+offset)-sampleAt(q-offset)-sampleAt(q+offset.yx)-sampleAt(q-offset.yx));
 `
     : ""
 }
 // A moving highlight follows the original engraved metal, never the sky.
 float metal=smoothstep(.07,.34,color.r-color.b)*smoothstep(.3,.72,color.r);
 float glint=pow(.5+.5*cos(atan(d.y,d.x)*5.-t*2.8),6.);
 float weight=1.-smoothstep(118.,155.,length(d));
 ${inside ? "weight=max(weight,rim);" : ""}
 color+=vec3(.28,.18,.055)*metal*weight*glint;
 gl_FragColor=vec4(color,1.);
 }`,
  });
  mesh(view.scene, new T.PlaneGeometry(2, 2), material);
  let raf,
    start = performance.now();
  function draw(now) {
    uniforms.clock.value = motion ? (now - start) / 1000 : 0;
    view.draw();
    if (motion) raf = requestAnimationFrame(draw);
  }
  draw(start);
  return () => {
    cancelAnimationFrame(raf);
    plate.dispose();
    if (mask) glass.dispose();
    view.dispose();
  };
}
