/* The light and weather, drawn on the graphics chip at the game's own chunky pixel size.
   First pass: the sea (waves, foam, sun glints) and the land (hills carved by erosion, lit as sand, grass, rock or snow).
   Second pass, over the finished picture: cloud shadows, clouds with depth, haze and sunlight through the air, lamps at night and colour grading.
   If a phone can't do this, the game keeps its older, plainer sea. */
const GFX = (() => {
  const COMMON = `precision highp float; uniform sampler2D NT; uniform vec2 R; uniform float T;
float nz(vec2 p){ return texture2D(NT,(p+.5)/256.).r; }
float bayer(vec2 p){ vec2 a=mod(floor(p),2.), b=mod(floor(p*.5),2.); return (mod(2.*a.x+3.*a.y,4.)*4.+mod(2.*b.x+3.*b.y,4.))/16.-.47; }
float ggx(vec3 n, vec3 h, float r){ float a=r*r, d=max(dot(n,h),0.); d=d*d*(a*a-1.)+1.; return a*a/(3.1416*d*d); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
`;
  const SEAFX = COMMON + `uniform sampler2D M; uniform vec2 cam, MS; uniform float Z, rot, calm, wild; uniform vec3 sun, sunC, skyC;
// smooth noise with its slope
vec3 gn(vec2 p){ vec2 i=floor(p), f=fract(p), u=f*f*f*(f*(f*6.-15.)+10.), du=30.*f*f*(f*(f-2.)+1.); vec2 a=h2(i)*2.-1., b=h2(i+vec2(1,0))*2.-1., c=h2(i+vec2(0,1))*2.-1., d=h2(i+vec2(1,1))*2.-1.;
  float va=dot(a,f), vb=dot(b,f-vec2(1,0)), vc=dot(c,f-vec2(0,1)), vd=dot(d,f-vec2(1,1)); return vec3(va+u.x*(vb-va)+u.y*(vc-va)+u.x*u.y*(va-vb-vc+vd), a+u.x*(b-a)+u.y*(c-a)+u.x*u.y*(a-b-c+d)+du*(u.yx*(va-vb-vc+vd)+vec2(vb,vc)-va)); }
// erosion: little gullies that run down the slope, blended from cell to cell
vec3 gully(vec2 p, vec2 dir){ vec2 i=floor(p), f=fract(p); vec3 s=vec3(0); float wt=0.; for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec2 o=vec2(float(x),float(y)), q=f-o+(h2(i+o)-.5)*.6; float w=exp(-dot(q,q)*2.2), m=dot(q,dir)*6.2832; s+=vec3(cos(m),-sin(m)*dir)*w; wt+=w; } return s/wt; }
vec3 land(vec2 p, float rise){ vec3 h=vec3(0); float a=.5, f=1.7; vec2 d=vec2(0); for(int i=0;i<4;i++){ vec3 n=gn(p*f); d+=n.yz*.6; h+=vec3(n.x,n.yz*f)*a/(1.+dot(d,d)); a*=.5; f*=2.05; }
  h*=rise; vec2 sl=h.yz; float ga=.15*rise, gf=4.; for(int i=0;i<3;i++){ vec2 dir=vec2(-sl.y,sl.x); float L=length(dir); dir*=min(1.,1.6/max(L,.001)); vec3 g=gully(p*gf,dir); float st=smoothstep(.05,.9,L); h+=vec3(g.x,g.yz*gf*6.2832*.16)*ga*st; sl+=g.yz*gf*ga*st; ga*=.5; gf*=2.; } return h; }
void main(){
  vec2 fc=gl_FragCoord.xy, s=vec2(fc.x-.5-R.x*.5, R.y*.5-fc.y+.5); float co=cos(rot), si=sin(rot); vec2 w=cam+vec2(s.x*co-s.y*si, s.x*si+s.y*co)/Z; float by=bayer(vec2(fc.x,R.y-fc.y));
  vec4 m=texture2D(M,w/MS); float F=m.r*255., S=m.a; if(calm>.5){ F=0.; S=.25; } float e=calm>.5?0.:F+(nz(w*64.)-.5)*34.+(nz(w*21.+9.)-.5)*46.+(nz(w*6.+77.)-.5)*52.; vec3 V=normalize(vec3(0.,-.25,1.)), H=normalize(sun+V), col;
  if(e>128. && calm<.5){
    float t=(e-128.)/127., wob=(nz(w*6.)-.5)*5.6, lon=w.x/${WS}.-100., lat=67.-w.y/${WS}.+wob, inl=smoothstep(.42,.95,S), mt=smoothstep(.42,.72,nz(w*3.3+31.)); float rise=.5+1.15*inl*mt+.6*inl;
    vec3 h=land(w*1.0, rise); vec2 gr=vec2(h.y*co+h.z*si, -(-h.y*si+h.z*co)); vec3 n=normalize(vec3(-gr*1.05,1.)); float steep=1.-n.z, up=h.x*.8+inl*.62*mt;
    vec3 lo=vec3(.20,.39,.18), hi=vec3(.40,.58,.27); if(lat>57.||lat<-40.){ lo=vec3(.50,.56,.52); hi=vec3(.80,.84,.82); } else if((lat>14.&&lat<32.&&lon>-18.)||(lat>26.&&lat<33.&&lon>-18.&&lon<36.)){ lo=vec3(.70,.49,.27); hi=vec3(.88,.70,.44); } else if((lat>30.&&lat<37.&&lon>-10.&&lon<36.)||lat<-30.){ lo=vec3(.50,.47,.27); hi=vec3(.70,.65,.40); } else if(abs(lat)<20.){ lo=vec3(.14,.34,.17); hi=vec3(.33,.52,.23); }
    vec3 alb=mix(lo,hi,clamp(.5+h.x*.9+(nz(w*22.)-.5)*.9,0.,1.)); float rough=.9; vec3 rock=mix(vec3(.36,.31,.28),vec3(.55,.49,.43),nz(w*50.));
    float rk=smoothstep(.27,.46,steep+(nz(w*40.)-.5)*.1); alb=mix(alb,rock,rk); rough=mix(rough,.6,rk); float sn=smoothstep(.70,.86,up+(nz(w*30.)-.5)*.12)*smoothstep(12.,32.,abs(lat)+mt*8.); alb=mix(alb,vec3(.93,.95,.98),sn); rough=mix(rough,.45,sn);
    float beach=1.-smoothstep(.10,.18,t); if(lat<57.){ alb=mix(alb,mix(vec3(.80,.69,.48),vec3(.93,.84,.63),nz(w*70.)),beach); n=normalize(mix(n,vec3(0,0,1),beach*.8)); rough=mix(rough,.95,beach); float ws=.045+.04*sin(T*1.15+nz(w*5.+3.)*22.)+(nz(w*52.)-.5)*.02, wet=1.-smoothstep(.03,.10,t); alb*=1.-.32*wet; rough=mix(rough,.35,wet); float sh2=step(t,ws), rim=step(abs(t-ws),.012); alb=mix(alb,vec3(.62,.86,.86),sh2*.55); alb=mix(alb,vec3(1.05,1.1,1.1),max(rim,sh2*step(abs(nz(w*38.+T*.3)-nz(w*38.-T*.25+77.)),.05))); }
    float ao=clamp(.80+h.x*.75,.45,1.15), df=max(dot(n,sun),0.); float lv=(df*1.12)*ao; alb*=.80+.40*nz(w*150.)*.6+.16*nz(w*330.+40.); lv=floor(lv*7.+by*1.1+.5)/7.; vec3 F0=vec3(.04); float sp=min(ggx(n,H,rough),4.)*.05; col=alb*(sunC*lv+skyC*ao*.55)+sunC*sp*F0*8.;
  } else {
    // long rolling swells with finer waves riding on them, all smooth; the light only sparkles in loose patches
    float amp=calm>.5?.35:1.+wild*.8; vec2 g=vec2(0); float hh=0., big=0., L=1.9; vec2 d=normalize(vec2(1.,.55)), wp=vec2(nz(w*5.),nz(w*5.+61.))-.5; for(int i=0;i<7;i++){ float k=6.2832/L, vis=smoothstep(4.,12.,L*Z), sp=.17*sqrt(L)*k; vec2 q=w+wp*(.16+L*.35); float ph=dot(q,d)*k-T*sp+float(i)*1.7, a=.013*L*amp*vis; float pk=exp(sin(ph)-1.); hh+=pk*a*(i==0?.7:1.6); if(i==0) big=pk; else if(i==1) big=big*.75+pk*.35; g+=d*k*a*cos(ph)*pk*2.2; L*=.58; d=mat2(.76,-.65,.65,.76)*d; }
    vec2 rip=vec2(nz(w*20.+vec2(T*.45,T*.2)),nz(w*20.+vec2(-T*.3,T*.42)+99.))-.5; g+=rip*.13*amp; float near=smoothstep(130.,240.,Z); g*=1.-near*.55; g+=near*(vec2(nz(w*64.+vec2(T*1.1,T*.4)),nz(w*64.+vec2(-T*.7,T)+50.))-.5)*.09; float q1=nz(w*26.+vec2(T*.5,T*.3)); vec2 gs=vec2(g.x*co+g.y*si, -(-g.x*si+g.y*co)); vec3 n=normalize(vec3(-gs*1.35,1.));
    float dp=S+(q1-.5)*.09; vec3 deep=vec3(.040,.225,.375), mid=vec3(.065,.385,.500), shal=vec3(.16,.60,.66), pale=vec3(.50,.83,.80); vec3 body=mix(deep,mid,smoothstep(.02,.17,dp)); body=mix(body,shal,smoothstep(.24,.42,dp)); body=mix(body,pale,smoothstep(.42,.60,dp)*.8);
    float ca=pow(max(0.,1.-abs(nz(w*42.+vec2(T*.8,0.))-nz(w*46.-vec2(0.,T*.9)+90.))*2.6),6.)*smoothstep(.2,.45,dp); body+=vec3(.08,.13,.11)*ca;
    float df=clamp(.74+dot(n.xy,sun.xy)*.85,.35,1.3); df=mix(df,floor(df*14.+by*1.1+.5)/14.,.6); float fr=.02+.98*pow(clamp(1.-dot(n,V),0.,1.),5.); float cres=clamp(hh*20.-.35,0.,1.);
    col=body*(sunC*df*.95+skyC*.42)+vec3(.02,.12,.12)*cres*sunC*(1.-near)+skyC*fr*.8; float pat=smoothstep(.55,.85,nz(w*7.+vec2(T*.10,T*.06))); float gl=min(ggx(n,H,.30),2.5); gl=floor(gl*3.+by*1.2+.2)/3.; col+=sunC*vec3(.75,.95,1.)*max(gl,0.)*(.035+.09*pat)*(1.-smoothstep(130.,240.,Z)*.85);
    { float sb=calm>.5?0.:smoothstep(.36,1.02,big+(q1-.5)*.16); sb=floor(sb*7.+by*1.1+.5)/7.; col*=mix(1.,.80+.52*sb,calm>.5?0.:1.-near*.6); }
    // a few long, soft crests of foam, torn at the edges
    float cl=nz(w*vec2(9.,9.)+vec2(T*.12,T*.07)), wc=hh*26.*smoothstep(.62-wild*.2,.90,cl)+(q1-.5)*.35; float cap=calm>.5?0.:smoothstep(.78-wild*.16,1.0,wc+by*.12)*smoothstep(.46,.72,nz(w*vec2(75.,95.)+vec2(T*.8,T*.5))+by*.1); float sw=e/128., run=sin(sw*17.-T*1.5+nz(w*14.)*7.); vec2 al=vec2(dot(w,vec2(.876,.482))-T*.16,dot(w,vec2(-.482,.876))); float lip=calm>.5?0.:smoothstep(.95,1.05,big+(nz(al*vec2(26.,7.))-.5)*.22)*smoothstep(.42,.66,nz(al*vec2(5.,3.)+17.))*(1.-near*.7); lip*=smoothstep(.42,.60,nz(al*vec2(95.,17.)+40.)+by*.16); float foam=max(cap*.55,lip*.75);
    if(calm<.5 && S>.10){ float n5=nz(w*5.+3.), n9=nz(w*52.+vec2(T*.5,-T*.35)), cc=S*3.1+sw*1.15, ph=cc*1.55-T*.21+n5*1.5, bk=fract(-ph), id=floor(-ph), zn=smoothstep(.55,1.25,cc+(n5-.5)*.5), am=zn*smoothstep(.30,.52,nz(w*7.+vec2(id*13.,id*29.))+zn*.22);
      col+=vec3(.05,.15,.13)*sunC*smoothstep(.70,1.,bk)*am; col*=1.-.16*am*smoothstep(.0,.12,bk)*(1.-smoothstep(.12,.45,bk));
      float lp=(1.-smoothstep(.045,.10,bk+(n9-.5)*.10))*am, l1=abs(nz(w*38.+vec2(T*.35,T*.2))-nz(w*38.+vec2(-T*.25,T*.3)+77.)), tr=(1.-smoothstep(.02,.085*am*(1.-bk),l1))*step(bk,.62)*am;
      foam=max(foam,step(.42,lp+by*.25)); foam=max(foam,step(.45,tr+by*.35)*.72);
      float ed=smoothstep(.68,.97,sw+(n9-.5)*.10+sin(T*1.15+n5*22.)*.055); foam=max(foam,step(.5,ed+by*.3)); foam=max(foam,step(.40,ed)*step(l1,.055)*.85);
      // spray leaping where a wave meets the shore
      if(sw>.62){ vec2 q=w*13., ic=floor(q), rr=h2(ic+7.); float bt=fract(T*.27+rr.x), li=bt/.28; if(li<1.){ vec2 dl=fract(q)-.5-(rr-.5)*.4; float d=length(dl), an=nz(vec2(atan(dl.y,dl.x)*9.+rr.x*200.,ic.x+ic.y*7.)); foam=max(foam,step(abs(d-li*.42),.075*(1.-li*.5))*step(.45,an+by*.2)); foam=max(foam,step(d,.17*(1.-li*1.6))); } } } col=mix(col,vec3(.90,.98,.98)*(sunC*.72+skyC*.35),foam*.85);
  }
  gl_FragColor=vec4(col,1.); }`;
  const POST = COMMON + `uniform sampler2D C; uniform vec2 cam; uniform float Z, rot, cover, night, storm, warm, high, over; uniform vec3 sunC, skyC, haze; uniform vec4 L[10]; uniform vec3 ST[3];
float dens(vec3 p, float cv){ float a=nz(p.xy*11.+p.z*3.), b=nz(p.xy*29.+vec2(p.z*13.,-p.z*7.)), c=nz(p.xy*71.-p.z*17.); float shape=a*.60+b*.26+c*.14, prof=smoothstep(0.,.25,p.z)*(1.-smoothstep(.45,1.,p.z)); return clamp((shape-1.+cv)*4.2,0.,1.)*prof; }
void main(){
  vec2 fc=gl_FragCoord.xy, uv=fc/R, s=vec2(fc.x-.5-R.x*.5, R.y*.5-fc.y+.5), nc=s/R.x; float rr=length(nc*vec2(1.,.8)); float co=cos(rot), si=sin(rot); float by=bayer(vec2(fc.x,R.y-fc.y));
  vec3 col=texture2D(C,uv).rgb;
  col=pow(col,vec3(1.08));
  float st=0.; for(int i=0;i<3;i++) st=max(st,(1.-smoothstep(ST[i].z*.55,ST[i].z*1.05,length(s-ST[i].xy)))*step(1.,ST[i].z));
  vec2 dr=vec2(T*.012,T*.005); float sc=high; vec2 w=cam+vec2(s.x*co-s.y*si, s.x*si+s.y*co)/Z*sc; float cv=cover+st*.20;
  // the clouds' shadows, on sea, land and ships alike
  float sh=dens(vec3(w+dr+vec2(.16,.2),.32),cv)*smoothstep(.55,1.,over); col*=1.-vec3(.36,.32,.24)*sh*(1.-night*.6);
  col*=mix(vec3(1.),vec3(.62,.66,.76),st*(1.-night*.5));
  // lamps after dark
  vec3 lamp=vec3(0); for(int i=0;i<10;i++){ float r=L[i].z; if(r>0.){ float d=length(s-L[i].xy)/r; lamp+=vec3(1.,.66,.32)*L[i].w*exp(-d*d*3.); } } vec3 amb=mix(mix(vec3(1.),vec3(1.12,.86,.70),warm*.85),vec3(.46,.56,.86),night); lamp=floor(lamp*9.+by+.5)/9.; col=col*(amb+max(lamp,0.)*night*1.25)+max(lamp,0.)*night*vec3(.13,.08,.035);
  // clouds: march down through the layer, and toward the sun at each step
  float keep=smoothstep(.24,.66,rr)*over; float T2=1.; vec3 cl=vec3(0); if(keep>.01 && nz((w+dr)*11.+1.5)*.62+.42>1.-cv){ for(int i=0;i<9;i++){ float z=1.-(float(i)+.5+by*.7)/9.; vec3 p=vec3(w+dr+nc*z*.35,z); float d=dens(p,cv); if(d>.01){ float od=dens(p+vec3(-.10,-.11,.16),cv)+dens(p+vec3(-.2,-.22,.32),cv)*.8; float lit=exp(-od*1.15), pw=1.-exp(-d*3.); vec3 c=sunC*(lit*(.62+.38*pw)*.98)+skyC*.62+.06; c=mix(c,c*vec3(.42,.45,.55),st); float a=1.-exp(-d*.62); cl+=T2*a*c; T2*=1.-a; if(T2<.05) break; } } }
  float ca=(1.-T2)*keep*.86; ca=floor(ca*10.+by*.7+.5)/10.; if(T2<.99) col=mix(col,cl/max(1.-T2,.05)*mix(1.,.62,night),clamp(ca,0.,.9));
  // the air itself: blue scattered light with distance, gold toward a low sun
  float far=smoothstep(.1,1.,uv.y)*.75+rr*.18; vec3 ext=exp(-vec3(.10,.17,.30)*far*(.55+warm)); col=col*ext+haze*(1.-ext)*(.75-night*.45); float mie=pow(max(0.,1.-length(uv-vec2(.05,1.02))*.85),3.); col+=sunC*mie*(.10+.30*warm)*(1.-night)*(1.-st);
  // colour grade: a soft film curve, cool shadows, warm lights, a little more colour, darker corners
  float lum=dot(col,vec3(.3,.59,.11)); col=mix(vec3(lum),col,1.16-st*.45-storm*.2); col+=mix(vec3(-.012,.004,.026),vec3(.030,.010,-.028),smoothstep(.12,.75,lum)); col=clamp(col,0.,1.6); col=col*(1.+col*.12)/(1.+col*.22); col=mix(col,col*col*(3.-2.*col),.28); col*=1.-.26*smoothstep(.45,1.15,length(nc*vec2(1.,.62))*1.25);
  gl_FragColor=vec4(col+by*.012,1.); }`;
  let gl = null, cv, sea, post, texM, texN, texC, W = 0, H = 0, slow = 0, seen = 0; const G = { on: false, ok: false };
  function prog(fs) { const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }')); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; return { p, u: n => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) }; }
  function tex(filter, wrap) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; }
  G.init = () => {
    try {
      cv = document.createElement('canvas'); cv.width = cv.height = 8; gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl || !gl.createShader) { gl = null; return; }
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.ok = G.on = false; });
      if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < W0 || gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision < 20) { G.why = 'small'; return; }
      sea = prog(SEAFX); post = prog(POST); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      const fs = new Uint8Array(W0 * H0 * 2); for (let i = 0; i < W0 * H0; i++) { fs[i * 2] = F[i]; fs[i * 2 + 1] = S[i]; } texM = tex(gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, W0, H0, 0, gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, fs);
      texN = tex(gl.LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, NZ); texC = tex(gl.LINEAR, gl.CLAMP_TO_EDGE); const er = gl.getError(); if (er) { G.why = 'gl ' + er; return; } G.ok = G.on = true;
    } catch (e) { G.why = String(e.message || e); G.ok = G.on = false; }
  };
  // the hour of the day: about ten minutes from one dawn to the next, with a short night
  G.sky = T => { const d = ((T / 600 + .2) % 1 + 1) % 1, el = Math.sin(d * 6.2832) * .75 + .42, day = clamp(el * 2.4 + .35, 0, 1), low = clamp(1 - Math.abs(el - .12) / .40, 0, 1) * day, air = 1 / (Math.max(el, 0) + .13), sun = [.055, .125, .30].map(b => Math.exp(-b * air * .62) * 1.22), k = lerp(.95, 1, day), moon = [.62, .74, 1]; return { night: 1 - day, warm: low, sunC: sun.map((v, i) => lerp(moon[i] * .8, v, day) * k), skyC: [.50, .66, .92].map((v, i) => lerp([.46, .58, .86][i], lerp(v, [.86, .58, .62][i], low * .55), day) * .62), haze: [.52, .70, .90].map((v, i) => lerp([.12, .17, .32][i], lerp(v, [1, .62, .40][i], low * .8), day)) }; };
  const start = (p, w, h) => { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.useProgram(p.p); gl.uniform2f(p.u('R'), w, h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texN); gl.uniform1i(p.u('NT'), 1); };
  G.sea = (v, w, moored) => { const T = w.T, c = v.cam, k = G.now = G.sky(T); start(sea, v.W, v.H); const p = sea; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texM); gl.uniform1i(p.u('M'), 0); gl.uniform1f(p.u('T'), T % 3600); gl.uniform2f(p.u('cam'), c.x, c.y); gl.uniform2f(p.u('MS'), MW, MH); gl.uniform1f(p.u('Z'), c.z); gl.uniform1f(p.u('rot'), c.rot); gl.uniform1f(p.u('calm'), moored ? 1 : 0); gl.uniform1f(p.u('wild'), w.me ? clamp((SEA.rough(w.me.x, w.me.y, T) - 1) / 1.5, -.3, 1.15) : 0); gl.uniform3f(p.u('sun'), -.46, .50, .734); gl.uniform3fv(p.u('sunC'), k.sunC); gl.uniform3fv(p.u('skyC'), k.skyC); gl.drawArrays(gl.TRIANGLES, 0, 3); v.g.drawImage(cv, 0, 0); };
  G.post = (v, w) => { const T = w.T, c = v.cam, k = w.deck?.inCave ? { ...G.now, night: 0, warm: 0, sunC: [1, 1, 1], skyC: [.5, .6, .8], haze: [.1, .1, .16] } : G.now, deck = !!w.deck; start(post, v.W, v.H); const p = post; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texC); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v.cv); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.uniform1i(p.u('C'), 0);
    gl.uniform1f(p.u('T'), T % 3600); gl.uniform2f(p.u('cam'), c.x, c.y); gl.uniform1f(p.u('Z'), deck ? w.me.d.zoom : c.z); gl.uniform1f(p.u('rot'), c.rot); gl.uniform1f(p.u('high'), 1.12); gl.uniform1f(p.u('over'), G.over = lerp(G.over ?? 1, deck ? 0 : 1, .06));
    G.cov = lerp(G.cov ?? .3, deck && (w.deck.lv || w.deck.inCave) ? 0 : w.calmSky ? .24 : .33, .03); gl.uniform1f(p.u('cover'), G.cov); gl.uniform1f(p.u('night'), k.night); gl.uniform1f(p.u('warm'), k.warm); gl.uniform1f(p.u('storm'), 0); gl.uniform3fv(p.u('sunC'), k.sunC); gl.uniform3fv(p.u('skyC'), k.skyC); gl.uniform3fv(p.u('haze'), k.haze);
    const st = new Float32Array(9), sz = deck ? w.me.d.zoom : c.z; w.storms.map(s => { const [x, y] = v.spot(s.x, s.y); return [x - v.W / 2, y - v.H / 2, s.r * c.z]; }).filter(q => Math.hypot(q[0], q[1]) < q[2] + v.H).slice(0, 3).forEach((q, i) => st.set(q, i * 3)); gl.uniform3fv(p.u('ST[0]'), st);
    const L = new Float32Array(40); let n = 0; const add = (x, y, r, a) => { if (n < 10 && x > -r && y > -r && x < v.W + r && y < v.H + r) L.set([x - v.W / 2, y - v.H / 2, r, a], n++ * 4); }; if (k.night > .02) { if (deck) { const [x, y] = v.deckAt, l = w.deck.g.L * 5; add(x, y + l * .8, 80, .9); add(x, y - l * .8, 70, .7); if (w.deck.ashore) for (const d of w.deck.cove.doors) add(x + d.x * 10, y - d.z * 10 * Math.sin(.92), 95, .95); add(x + w.deck.x, y + w.deck.y * .8, 60, .6); } else { for (const s of [w.me, ...w.ships]) if (!s.sink) { const [x, y] = v.at(s.x, s.y); add(x, y, 34, .8); } for (const q of PORTS) { const [x, y] = v.at(q.tx, q.ty); add(x, y, 62, 1); } } } gl.uniform4fv(p.u('L[0]'), L);
    gl.drawArrays(gl.TRIANGLES, 0, 3); v.g.drawImage(cv, 0, 0); };
  // if the fine drawing ever fails, the plain sea takes over at once, never a black screen
  const fail = e => { G.why = String(e && e.message || e); G.ok = G.on = false; console.error(e); }, sea0 = G.sea, post0 = G.post;
  G.sea = (v, w, moored) => { try { sea0(v, w, moored); } catch (e) { fail(e); v.sea(w.T, moored); } };
  G.post = (v, w) => { if (!G.on) return; try { post0(v, w); } catch (e) { fail(e); } };
  // a phone that can't keep up goes back to the plain sea by itself
  G.watch = dt => { if (!G.on || dt > .3) return; seen += dt; if (seen < 4) return; slow = lerp(slow, dt, .02); if (slow > .034) { G.on = false; G.tired = 1; } };
  return G;
})();
