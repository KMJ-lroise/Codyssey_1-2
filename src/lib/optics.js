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
 vec2 center=vec2(793.,409.);
 vec2 delta=p-center;
 float aperture=length(delta/vec2(488.,278.));
 float inside=1.-smoothstep(.992,1.005,aperture);
 float ax=abs(p.x-791.);
 float floorY=660.-18.*smoothstep(178.,368.,ax);
 float stone=smoothstep(264.,277.,ax)*smoothstep(620.,626.,p.y);
 float lampX=min(abs(p.x-538.),abs(p.x-1040.));
 float lamp=(1.-smoothstep(10.,17.,lampX))*smoothstep(596.,609.,p.y);
 inside*=1.-max(max(stone,lamp),smoothstep(floorY-2.,floorY+2.,p.y));
 // The upper colonnade continues under the outer bezel. Keep the sunlit sky
 // through the western arcade, and preserve the stonework in front of it.
 // Carry the lamp and balustrade around the curve with the next, smaller bay.
 vec2 bay=q;
 float blend=0.;
 float west=smoothstep(254.,265.,p.x)*(1.-smoothstep(321.,360.,p.x));
 if(p.y>227. && p.y<422. && west>0.){
   bay=vec2(192.+(p.x-263.)*1.12,270.+(p.y-302.)*1.08);
   blend=west*smoothstep(227.,253.,p.y)*(1.-smoothstep(368.,422.,p.y));
 }
 vec3 color=sampleAt(q);
 vec2 off=vec2(.9,0.);
 color+=.2*(4.*color-sampleAt(q+off)-sampleAt(q-off)-sampleAt(q+off.yx)-sampleAt(q-off.yx));
 color=mix(color,sampleAt(bay),blend);
 float day=smoothstep(208.,213.,p.x)*(1.-smoothstep(247.,252.,p.x))*smoothstep(349.,370.,p.y)*(1.-smoothstep(491.,508.,p.y));
 color=mix(color,sampleAt(vec2(148.+.42*(p.x-244.),355.+.31*(p.y-350.))),day);
 vec2 starUV=floor(p*.84);
 float noise=fract(sin(dot(starUV,vec2(12.9898,78.233)))*43758.);
 vec3 space=vec3(.055,.063,.232)+vec3(.064,.057,.15)*(.5+.5*sin(.024*p.y+.015*p.x))+.56*pow(noise,195.);
 // Inside the aperture reproject the whole set, including the six media masks.
 vec2 g=center+delta/vec2(.89,.944);
 vec2 shift=texture2D(glass,uvAt(g)).rg*2.-1.;
 g.y-=dot(shift,vec2(sin(.72*t),cos(.72*t)))*5.2;
 float l=287.+max(0.,g.y-351.)*.585;
 float r=1237.-max(0.,g.y-350.)*.51;
 float clean=smoothstep(l-6.,l+5.,g.x)*(1.-smoothstep(r-26.,r+5.,g.x));
 clean*=1.-smoothstep(650.,660.,g.y);
 // Stone belongs to the foreground, never to the projected image.
 float anchors=smoothstep(218.,246.,abs(g.x-790.))*smoothstep(575.,593.,g.y);
 clean*=1.-anchors;
 vec3 inset=sampleAt(g);
 inset+=.16*(4.*inset-sampleAt(g+off)-sampleAt(g-off)-sampleAt(g+off.yx)-sampleAt(g-off.yx));
 float side=smoothstep(.963,1.,aperture)*smoothstep(233.,301.,p.y);
 space=mix(space,sampleAt(vec2(775.+52.*sin(.014*p.x+.008*p.y),238.+13.*cos(.025*p.y-.004*p.x))),.42);
 clean*=1.-smoothstep(619.,656.,g.y)*smoothstep(182.,245.,abs(g.x-790.));
 vec3 cosmos=mix(space,inset,clean*(1.-side));
 cosmos+=vec3(.25,.102,.028)*exp(-.027*length(vec2(lampX,p.y-619.)));
 cosmos+=vec3(.32,.18,.14)*exp(-.046*abs(p.y-floorY));
 // Open air between the rings. Reuse clear areas of the original sky
 // and keep the bases and lamps in front of both rims.
 float outer=length(delta/vec2(516.,290.));
 float gap=smoothstep(.983,1.,aperture)*(1.-smoothstep(.995,1.01,outer));
 vec3 air=sampleAt(vec2(p.x,87.+.18*p.y));
 if(p.x<793.){
   vec3 sun=sampleAt(vec2(224.+14.*sin(.031*p.x),419.+.61*(p.y-421.)));
   float window=smoothstep(320.,331.,p.x)*(1.-smoothstep(403.,438.,p.x))*smoothstep(488.,521.,p.y)*(1.-smoothstep(581.,597.,p.y));
   color=mix(color,sun,window);
   air=mix(air,sun,smoothstep(315.,469.,p.y));
   if(wave>0.) color+=vec3(.16,.14,.09)*wave*exp(-pow(abs(q.x-361.)/43.,2.)-abs(q.y-758.)*.009);
 }else{
   air=mix(air,sampleAt(vec2(1375.+12.*sin(.02*p.x),409.+.35*(p.y-420.))),smoothstep(322.,545.,p.y));
 }
 color=mix(color,air,gap*(1.-smoothstep(599.,625.,p.y))*(1.-blend));
 color=mix(color,cosmos,inside);
 // Reflected arcs are foreshortened and broken up by the same surface current.
 if(wave>0.){
   vec2 mirror=vec2(q.x+4.*sin(q.y*.67+t),660.-(q.y-660.)*.93);
   for(int j=0;j<2;j++){
     vec2 radii=j==0?vec2(516.,290.):vec2(488.,278.);
     vec2 m=(mirror-center)/radii;
     float distanceToRing=abs(length(m)-1.)*360.;
     color*=1.-wave*.5*exp(-distanceToRing*.105);
     float glint=.62+.38*cos(48.*(atan(m.y,m.x)+(j==0?.067:-.091)*t));
     color+=vec3(1.,.69,.28)*wave*(.48+glint)*(.86*exp(-distanceToRing*.32)+.115*exp(-distanceToRing*.082));
   }
 }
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
