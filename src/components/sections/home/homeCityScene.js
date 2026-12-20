// The supplied r128 city model, scoped to the homepage hero.
/* eslint-disable */
export async function mountHomeCity(hero, T, tier, lifetime) {
  // Keep construction in seed order. Yield real browser tasks, not just microtasks.
  let sliceStart = performance.now();
  async function checkpoint(force = false) {
    const urgent = hero.getAttribute('aria-busy') === 'true';
    if (!force && performance.now() - sliceStart < (urgent ? 12 : 6)) return;
    if (window.scheduler?.yield) await window.scheduler.yield();
    else await new Promise(resolve => setTimeout(resolve, 0));
    if (lifetime.aborted || disposed) throw new DOMException('City setup stopped', 'AbortError');
    sliceStart = performance.now();
  }

  var cv=hero.querySelector('#twin'), stage=cv.parentElement;
  var RM=matchMedia('(prefers-reduced-motion:reduce)').matches, LOW=tier!=='full'||stage.clientWidth<760||Math.min(screen.width,screen.height)<760;
  const cleanups = [];
  const controller = new AbortController();
  const signal = controller.signal;
  let frameId;
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    controller.abort();
    cancelAnimationFrame(frameId);
    cleanups.reverse().forEach(fn => fn());
    hero.classList.add('no3d');
    hero.classList.remove('focus');
  }
  try {
  var R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  cleanups.push(() => { R.dispose(); R.forceContextLoss(); });
  lifetime.addEventListener('abort', dispose, {once:true, signal});
  cv.addEventListener("webglcontextlost", dispose, {signal});
  const maxRatio=Math.min(devicePixelRatio,tier==='on-demand'?1:LOW?1.25:1.5);
  R.setPixelRatio(maxRatio);
  R.shadowMap.autoUpdate=false;
  R.outputEncoding=T.sRGBEncoding; R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=1.12;
  R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap;
  var S=new T.Scene(), C=new T.PerspectiveCamera(33,1,3,9000);
  cleanups.push(() => {
    const resources = new Set();
    S.traverse(object => {
      if (object.geometry) resources.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (!material) continue;
        resources.add(material);
        Object.values(material).forEach(value => { if (value?.isTexture) resources.add(value); });
      }
    });
    if (S.environment) resources.add(S.environment);
    if (S.background?.isTexture) resources.add(S.background);
    resources.forEach(resource => resource.dispose());
  });
  var ANI=R.capabilities.getMaxAnisotropy();

  var seed=11; function rnd(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646;}
  function rr(a,b){return a+rnd()*(b-a);}
  function cvs(w,h,f){var c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c;}
  function ctex(c,srgb){var t=new T.CanvasTexture(c);if(srgb)t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=ANI;return t;}
  function put(o,x,y,z,par){o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;(par||S).add(o);return o;}

  await checkpoint();
  /* ================= SKY: blue hour with a low sun ================= */
  var SUN=new T.Vector3(-.78,.2,-.6).normalize();
  var sunU=Math.atan2(SUN.z,SUN.x)/(2*Math.PI)+.5;
  var skyC=cvs(2048,1024,function(c,w,h){
    var g=c.createLinearGradient(0,0,0,h/2);
    g.addColorStop(0,'#060b18');g.addColorStop(.5,'#0a1530');g.addColorStop(.8,'#14264f');g.addColorStop(.94,'#243a6c');g.addColorStop(1,'#34467a');
    c.fillStyle=g;c.fillRect(0,0,w,h/2);
    var g2=c.createLinearGradient(0,h/2,0,h);g2.addColorStop(0,'#34467a');g2.addColorStop(.15,'#121f42');g2.addColorStop(1,'#060b18');c.fillStyle=g2;c.fillRect(0,h/2,w,h/2);
    [0,-1,1].forEach(function(k){var sx=(sunU+k)*w, sy=h*.5-h*.006;
      var a=c.createRadialGradient(sx,sy,0,sx,sy,w*.3);a.addColorStop(0,'rgba(255,214,160,1)');a.addColorStop(.1,'rgba(255,150,96,.8)');a.addColorStop(.3,'rgba(190,110,150,.3)');a.addColorStop(1,'rgba(80,90,170,0)');
      c.save();c.translate(sx,sy);c.scale(1,.13);c.translate(-sx,-sy);c.fillStyle=a;c.fillRect(sx-w*.3,sy-w*.3,w*.6,w*.6);c.restore();});
    /* thin cloud streaks catching the light */
    for(var i=0;i<26;i++){var x=rnd()*w,y=h*(.3+rnd()*.17),l=120+rnd()*320;var cg=c.createLinearGradient(x,0,x+l,0);cg.addColorStop(0,'rgba(170,190,255,0)');cg.addColorStop(.5,'rgba(170,190,255,'+(.03+rnd()*.06)+')');cg.addColorStop(1,'rgba(170,190,255,0)');c.fillStyle=cg;c.fillRect(x,y,l,2+rnd()*5);}
    for(var i=0;i<220;i++){c.fillStyle='rgba(255,255,255,'+(rnd()*.55)+')';c.fillRect(rnd()*w,rnd()*h*.3,1.2,1.2);}
  });
  var sky=new T.CanvasTexture(skyC);sky.encoding=T.sRGBEncoding;sky.mapping=T.EquirectangularReflectionMapping;
  S.background=sky;
  await checkpoint();
  var pm=new T.PMREMGenerator(R);S.environment=pm.fromEquirectangular(sky).texture;pm.dispose();
  var SUNV=new T.Vector3(SUN.x,.022,SUN.z).normalize();
  S.fog=new T.FogExp2(0x22335e,.0005);

  S.add(new T.HemisphereLight(0x8497c4,0x1c2233,.95));
  var sun=new T.DirectionalLight(0xffc49a,1.25);sun.position.copy(SUN).multiplyScalar(900);sun.castShadow=true;
  sun.shadow.mapSize.set(LOW?1024:2048,LOW?1024:2048);var sc=sun.shadow.camera;sc.left=-520;sc.right=520;sc.top=520;sc.bottom=-520;sc.near=100;sc.far=2000;sun.shadow.bias=-.0006;sun.shadow.normalBias=.5;S.add(sun);
  var fill=new T.DirectionalLight(0x5f8cff,.6);fill.position.set(400,300,500);S.add(fill);

  /* ================= FACADES ================= */
  var TS=LOW?.5:1, TW=512*TS, TH=1024*TS, BAY=64*TS, FLR=64*TS, TILE_W=24, TILE_H=57.6; /* 8 bays x 16 floors */
  function warm(k){return 'rgb('+Math.round(255*k)+','+Math.round(198*k)+','+Math.round(132*k)+')';}
  function cool(k){return 'rgb('+Math.round(214*k)+','+Math.round(228*k)+','+Math.round(255*k)+')';}
  function facade(kind,hue){
    var col=cvs(TW,TH,function(){}),em=cvs(TW,TH,function(){}),rm=cvs(TW,TH,function(){});
    var c=col.getContext('2d'),e=em.getContext('2d'),m=rm.getContext('2d');
    e.fillStyle='#000';e.fillRect(0,0,TW,TH);
    function RM_(x,y,w,h,rough,metal){m.fillStyle='rgb(0,'+Math.round(rough*255)+','+Math.round(metal*255)+')';m.fillRect(x,y,w,h);}
    for(var f=0;f<16;f++){var y=f*FLR, floorLit=rnd(), allOn=floorLit>.9, allOff=floorLit<.25;
      for(var b=0;b<8;b++){var x=b*BAY, lit=allOn?rnd()<.9:(allOff?rnd()<.1:rnd()<.42), k=Math.pow(rnd(),1.8)*.85+.12, isCool=rnd()<.3;
        if(kind=='glass'){
          var l=30+rnd()*12, g=c.createLinearGradient(0,y,0,y+FLR);g.addColorStop(0,'hsl('+hue+',30%,'+(l+8)+'%)');g.addColorStop(1,'hsl('+hue+',34%,'+(l-4)+'%)');
          c.fillStyle=g;c.fillRect(x,y,BAY,FLR);RM_(x,y,BAY,FLR,.1,.55);
          c.fillStyle='#20262c';c.fillRect(x,y+FLR*.8,BAY,FLR*.2);RM_(x,y+FLR*.8,BAY,FLR*.2,.35,.6);
          c.fillStyle='rgba(170,180,190,.55)';c.fillRect(x,y,2*TS,FLR);
          if(lit){e.fillStyle=isCool?cool(k):warm(k);e.fillRect(x+3*TS,y+3*TS,BAY-5*TS,FLR*.76);e.fillStyle='rgba(0,0,0,.35)';e.fillRect(x+3*TS,y+FLR*.5,BAY-5*TS,FLR*.3);}
        }else if(kind=='stone'){
          c.fillStyle='hsl('+hue+',16%,'+(60+rnd()*5)+'%)';c.fillRect(x,y,BAY,FLR);RM_(x,y,BAY,FLR,.9,0);
          var wx=x+BAY*.2,wy=y+FLR*.18,ww=BAY*.6,wh=FLR*.58;
          c.fillStyle='#161c24';c.fillRect(wx,wy,ww,wh);RM_(wx,wy,ww,wh,.1,.7);
          c.fillStyle='rgba(255,255,255,.22)';c.fillRect(wx-1,wy+wh,ww+2,3*TS);
          c.fillStyle='rgba(0,0,0,.22)';c.fillRect(x,y+FLR-3*TS,BAY,3*TS);
          if(lit&&!isCool||rnd()<.12){e.fillStyle=warm(k);e.fillRect(wx+1,wy+1,ww-2,wh-2);if(rnd()<.5){e.fillStyle='rgba(0,0,0,.45)';e.fillRect(wx+1,wy+1,(ww-2)*rnd()*.6,wh-2);}}
        }else{ /* white bands + ribbon glazing */
          c.fillStyle='hsl(40,10%,'+(84+rnd()*4)+'%)';c.fillRect(x,y,BAY,FLR);RM_(x,y,BAY,FLR,.65,0);
          var ry=y+FLR*.22,rh=FLR*.5;c.fillStyle='hsl('+hue+',30%,'+(24+rnd()*8)+'%)';c.fillRect(x,ry,BAY,rh);RM_(x,ry,BAY,rh,.1,.55);
          c.fillStyle='rgba(200,205,210,.5)';c.fillRect(x,ry,2*TS,rh);
          if(lit){e.fillStyle=isCool?cool(k):warm(k);e.fillRect(x+3*TS,ry+2*TS,BAY-4*TS,rh-4*TS);}
        }
      }}
    /* grime / variation */
    for(var i=0;i<40;i++){c.fillStyle='rgba(0,0,0,'+(rnd()*.05)+')';c.fillRect(rnd()*TW,0,rnd()*40,TH);}
    var rt=ctex(rm,false);
    return new T.MeshStandardMaterial({map:ctex(col,true),emissiveMap:ctex(em,true),emissive:0xffffff,emissiveIntensity:1.15,roughnessMap:rt,metalnessMap:rt,roughness:1,metalness:1,envMapIntensity:1.7});
  }
  const MG=[], MS=[], MW=[];
  for (const [materials, kind, hues] of [
    [MG, 'glass', [208,196,222]], [MS, 'stone', [34,210]], [MW, 'white', [210,200]]
  ]) {
    for (const hue of hues) {
      await checkpoint();
      const material = facade(kind, hue);
      materials.push(material);
      // Upload the three maps separately from the first draw. Roughness and metalness share one.
      for (const texture of [material.map, material.emissiveMap, material.roughnessMap]) {
        await checkpoint();
        R.initTexture(texture);
      }
    }
  }
  var roofM=new T.MeshStandardMaterial({color:0x5b5a58,roughness:.95}), kitM=new T.MeshStandardMaterial({color:0x8a8d90,roughness:.6,metalness:.4});
  function pick(a){return a[Math.floor(rnd()*a.length)];}
  var beacons=[];
  /* a block of building: facade mapped at real scale (one bay = 3 m, one floor = 3.6 m) */
  function bld(w,h,d,x,z,mat,y0){y0=y0||0;var g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,ou=Math.floor(rnd()*8)/8,ov=Math.floor(rnd()*16)/16;
    for(var f=0;f<6;f++){if(f==2||f==3)continue;var su=(f<2?d:w)/TILE_W,sv=h/TILE_H;for(var k=0;k<4;k++){var i=f*4+k;uv.setXY(i,uv.getX(i)*su+ou,uv.getY(i)*sv+ov);}}
    var m=put(new T.Mesh(g,[mat,mat,roofM,roofM,mat,mat]),x,y0+h/2,z);
    /* parapet + roof plant */
    put(new T.Mesh(new T.BoxGeometry(w+.6,1.1,d+.6),roofM),x,y0+h+.3,z).castShadow=false;
    var n=h>50?3:1+Math.floor(rnd()*2);for(var a=0;a<n;a++)put(new T.Mesh(new T.BoxGeometry(rr(3,w*.3),rr(1.6,3.4),rr(3,d*.3)),kitM),x+rr(-w*.3,w*.3),y0+h+2,z+rr(-d*.3,d*.3));
    if(y0+h>95)beacons.push(x,y0+h+5,z);
    return m;}
  var crownM=[0xfff2d0,0xa8e4ff,0xffffff,0xffd9a0].map(function(c){return new T.MeshBasicMaterial({color:c,fog:false});});
  var shopT=ctex(cvs(256,16,function(c){c.fillStyle='#1a1410';c.fillRect(0,0,256,16);for(var i=0;i<10;i++){var k=.3+rnd()*.5;c.fillStyle=rnd()<.25?cool(k):warm(k);c.fillRect(i*26+2,3,rnd()<.3?12:22,11);}}),true);shopT.repeat.set(2,1);
  var shopM=new T.MeshBasicMaterial({map:shopT,fog:false});
  function shop(x,z,w,d){var m=new T.Mesh(new T.BoxGeometry(w+.4,3.4,d+.4),shopM);m.position.set(x,1.9,z);S.add(m);}
  function crownBox(x,y,z,w,d){if(rnd()<.62){var m=new T.Mesh(new T.BoxGeometry(w+.5,.8,d+.5),pick(crownM));m.position.set(x,y,z);S.add(m);}}
  function cyl(r,h,x,z,mat,y0,seg,rot){var g=new T.CylinderGeometry(r,r,h,seg),uv=g.attributes.uv,ou=rnd(),ov=Math.floor(rnd()*16)/16;
    for(var k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*(6.283*r/TILE_W)+ou,uv.getY(k)*(h/TILE_H)+ov);
    var m=put(new T.Mesh(g,[mat,roofM,roofM]),x,y0+h/2,z);if(rot)m.rotation.y=rot;return m;}
  function tower(x,z,fw,h,mat){ /* podium with lit shopfronts + one of several shaft shapes */
    var pw=Math.min(52,fw+14),ph=rr(9,15),v=rnd();bld(pw,ph,pw,x,z,pick(MW));shop(x,z,pw,pw);
    if(v<.3){ if(h>110&&rnd()<.6){var h1=h*rr(.6,.75);bld(fw,h1,fw,x,z,mat);bld(fw*.74,h-h1,fw*.74,x,z,mat,h1);crownBox(x,h-.6,z,fw*.74,fw*.74);}else{var dd=fw*rr(.75,1);bld(fw,h,dd,x,z,mat);crownBox(x,h-.6,z,fw,dd);} }
    else if(v<.5){ cyl(fw*.55,h,x,z,mat,0,32);if(rnd()<.6){var c=new T.Mesh(new T.CylinderGeometry(fw*.55+.3,fw*.55+.3,.8,32,1,true),pick(crownM));c.position.set(x,h-.6,z);S.add(c);}if(h>95)beacons.push(x,h+5,z); }
    else if(v<.66){ cyl(fw*.6,h,x,z,mat,0,8,Math.PI/8);if(h>95)beacons.push(x,h+5,z); }
    else if(v<.8){ /* twisting tower */ var n=Math.round(h/6),tw=rr(1.1,1.7)*(rnd()<.5?1:-1);for(var q=0;q<n;q++){var g=new T.BoxGeometry(fw,h/n+.05,fw*.82),uv=g.attributes.uv;
        for(var f=0;f<6;f++){if(f==2||f==3)continue;var su=(f<2?fw*.82:fw)/TILE_W;for(var k=0;k<4;k++){var i=f*4+k;uv.setXY(i,uv.getX(i)*su,(uv.getY(i)+q)*(h/n/TILE_H));}}
        var m=put(new T.Mesh(g,[mat,mat,roofM,roofM,mat,mat]),x,(q+.5)*h/n,z);m.rotation.y=q/n*tw;}
      if(h>95)beacons.push(x,h+5,z); }
    else { /* stepped taper */ var y=0,w=fw*1.08;for(var q=0;q<3;q++){var hh=h*[.5,.3,.2][q];bld(w,hh,w,x,z,mat,y);y+=hh;w*=.8;}crownBox(x,h-.6,z,w/.8,w/.8); }
  }

  await checkpoint();
  /* ================= GROUND, ROADS, WATER ================= */
  var N=5,P=78,BL=60,L=(2*N+1)*P,HL=L/2;
  var asph=ctex(cvs(256,256,function(c,w,h){c.fillStyle='#3b3c42';c.fillRect(0,0,w,h);for(var i=0;i<5000;i++){c.fillStyle='rgba('+(rnd()<.5?'255,255,255':'0,0,0')+','+(rnd()*.07)+')';c.fillRect(rnd()*w,rnd()*h,1.5,1.5);}}),true);asph.repeat.set(160,160);
  await checkpoint();
  var sand=ctex(cvs(256,256,function(c,w,h){c.fillStyle='#3a3f52';c.fillRect(0,0,w,h);for(var i=0;i<4000;i++){c.fillStyle='rgba('+(rnd()<.5?'255,230,190':'40,25,10')+','+(rnd()*.08)+')';c.fillRect(rnd()*w,rnd()*h,2,2);}}),true);sand.repeat.set(90,90);
  var dune=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.MeshStandardMaterial({map:sand,roughness:1}));dune.rotation.x=-Math.PI/2;dune.position.y=-.05;dune.receiveShadow=true;S.add(dune);
  asph.repeat.set(60,60);var gnd=new T.Mesh(new T.PlaneGeometry(L+70,L+70),new T.MeshStandardMaterial({map:asph,roughness:.8,metalness:.1,envMapIntensity:.6}));gnd.rotation.x=-Math.PI/2;gnd.receiveShadow=true;S.add(gnd);
  /* lane markings */
  var dash=ctex(cvs(16,64,function(c){c.fillStyle='rgba(235,235,225,.85)';c.fillRect(5,6,6,30);}),true);
  function strip(len,x,z,rot){var t=dash.clone();t.needsUpdate=true;t.repeat.set(1,len/9);var m=new T.Mesh(new T.PlaneGeometry(.45,len),new T.MeshBasicMaterial({map:t,transparent:true,opacity:.55,depthWrite:false}));m.rotation.x=-Math.PI/2;m.rotation.z=rot;m.position.set(x,.06,z);S.add(m);}
  for(var k=-N-1;k<=N;k++){var rp=(k+.5)*P;strip(L,rp,0,0);strip(L,0,rp,Math.PI/2);}
  /* pavements */
  var pave=ctex(cvs(128,128,function(c,w,h){c.fillStyle='#77746f';c.fillRect(0,0,w,h);c.strokeStyle='rgba(0,0,0,.18)';for(var i=0;i<=w;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.moveTo(0,i);c.lineTo(w,i);c.stroke();}for(var i=0;i<900;i++){c.fillStyle='rgba(0,0,0,'+(rnd()*.08)+')';c.fillRect(rnd()*w,rnd()*h,2,2);}}),true);pave.repeat.set(6,6);
  var paveM=new T.MeshStandardMaterial({map:pave,roughness:.9});
  var grassM=new T.MeshStandardMaterial({color:0x2f5a34,roughness:1});
  /* water to the far side, catching the sunset */
  var WZ=-(N-.5)*P;
  var bump=ctex(cvs(256,256,function(c,w,h){c.fillStyle='#808080';c.fillRect(0,0,w,h);for(var i=0;i<900;i++){var g=110+rnd()*40;c.fillStyle='rgba('+g+','+g+','+g+',.5)';c.beginPath();c.ellipse(rnd()*w,rnd()*h,4+rnd()*14,1+rnd()*2.5,0,0,7);c.fill();}}),false);bump.repeat.set(70,40);
  var water=new T.Mesh(new T.PlaneGeometry(5000,2600),new T.MeshStandardMaterial({color:0x0a1826,metalness:1,roughness:.07,bumpMap:bump,bumpScale:1.4,envMapIntensity:1.9}));water.rotation.x=-Math.PI/2;water.position.set(0,.12,WZ-1300);S.add(water);
  var quay=put(new T.Mesh(new T.BoxGeometry(L+60,1.4,5),paveM),0,.7,WZ+2.5);

  await checkpoint();
  /* ================= TREES + LIGHT POINTS ================= */
  var treePts=[],lampPts=[];
  var glow=new T.CanvasTexture(cvs(64,64,function(c){var g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.75)');g.addColorStop(.45,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);}));
  function points(arr,size,color,vc){var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));
    var m=new T.PointsMaterial({size:size,map:glow,color:color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true,vertexColors:!!vc,fog:false});
    var p=new T.Points(g,m);p.frustumCulled=false;S.add(p);return p;}

  function pvM0(){var c=ctex(cvs(64,64,function(c){c.fillStyle='#0c1c3a';c.fillRect(0,0,64,64);c.strokeStyle='rgba(150,180,230,.5)';for(var i=0;i<=64;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,64);c.moveTo(0,i);c.lineTo(64,i);c.stroke();}}),true);c.repeat.set(8,3);return new T.MeshStandardMaterial({map:c,roughness:.18,metalness:.85,envMapIntensity:1.6});}
  const view = new T.Frustum(), clip = new T.Matrix4();
  var fans=[],SPRAY=null;
  /* car: curved side profile extruded across its width, with wheel arches; separate glass cabin */
  var CARG=(function(){var b=new T.Shape();b.moveTo(-2.2,.28);b.lineTo(-2.27,.62);b.quadraticCurveTo(-2.26,.93,-1.9,.99);b.lineTo(-1.25,1.03);b.lineTo(.8,1.0);b.quadraticCurveTo(1.72,.95,2.12,.74);b.quadraticCurveTo(2.31,.6,2.25,.36);b.lineTo(2.1,.28);
    b.lineTo(1.8,.28);b.absarc(1.38,.3,.42,0,Math.PI,false);b.lineTo(-.96,.28);b.absarc(-1.38,.3,.42,0,Math.PI,false);b.lineTo(-2.2,.28);
    var c=new T.Shape();c.moveTo(-1.6,1.0);c.quadraticCurveTo(-1.02,1.43,-.45,1.48);c.lineTo(.12,1.47);c.quadraticCurveTo(.6,1.38,1.05,1.0);c.lineTo(-1.6,1.0);
    var gb=new T.ExtrudeGeometry(b,{depth:1.7,bevelEnabled:true,bevelThickness:.08,bevelSize:.07,bevelSegments:1,curveSegments:5});gb.translate(0,0,-.85);
    var gc=new T.ExtrudeGeometry(c,{depth:1.42,bevelEnabled:true,bevelThickness:.07,bevelSize:.05,bevelSegments:1,curveSegments:5});gc.translate(0,0,-.71);return [gb,gc];})();
  var glassM=new T.MeshStandardMaterial({color:0x0a0f17,roughness:.06,metalness:.9,envMapIntensity:1.8}),tyreM=new T.MeshStandardMaterial({color:0x101113,roughness:.9}),hubM=new T.MeshStandardMaterial({color:0xb9bec4,roughness:.3,metalness:.9});
  var wheelG=new T.CylinderGeometry(.37,.37,.26,20),hubG=new T.CylinderGeometry(.22,.22,.28,12);
  function carFull(x,y,z,rot,col){var g=new T.Group(),pm=new T.MeshStandardMaterial({color:col,roughness:.22,metalness:.7,envMapIntensity:1.6});
    var bm=new T.Mesh(CARG[0],pm);bm.castShadow=bm.receiveShadow=true;g.add(bm);var cm=new T.Mesh(CARG[1],glassM);cm.castShadow=true;g.add(cm);
    [[1.38,.86],[1.38,-.86],[-1.38,.86],[-1.38,-.86]].forEach(function(w){var t=new T.Mesh(wheelG,tyreM);t.rotation.x=Math.PI/2;t.position.set(w[0],.37,w[1]);t.castShadow=true;g.add(t);var h=new T.Mesh(hubG,hubM);h.rotation.x=Math.PI/2;h.position.set(w[0],.37,w[1]);g.add(h);});
    var hl=new T.Mesh(new T.BoxGeometry(.07,.07,1.36),new T.MeshBasicMaterial({color:0xf4f8ff,fog:false}));hl.position.set(2.24,.7,0);g.add(hl);
    var tl=new T.Mesh(new T.BoxGeometry(.07,.06,1.44),new T.MeshBasicMaterial({color:0xff2a2a,fog:false}));tl.position.set(-2.27,.8,0);g.add(tl);
    g.position.set(x,y,z);g.rotation.y=rot;S.add(g);return g;}
  await checkpoint();
  /* ================= SPECIAL SITES ================= */
  var anchors=[],bases=[],used={};
  function bx(i){return i*P;}
  function slab(i,j,mat){var m=new T.Mesh(new T.BoxGeometry(BL,.35,BL),mat||paveM);m.position.set(bx(i),.175,bx(j));m.receiveShadow=true;S.add(m);}
  function mark(i,j){used[i+','+j]=1;}
  /* -- 0. hero tower (IoTRICs): three setbacks and a spire -- */
  mark(0,0);slab(0,0);bld(56,10,56,0,0,MW[0]);shop(0,0,56,56);
  var leakM=new T.MeshBasicMaterial({color:0xff3b4e,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide}),LY=10+13.5*3.6,leakA=null;
  (function(){var y=10,n=14,HG=MG[2];
    for(var q=0;q<n;q++){var r=21*Math.pow(1-q/n,.9)+3,hh=26-q*1.2,a0=q*.42;
      cyl(r,hh,0,0,HG,y,22);
      if(q<10)for(var k=0;k<3;k++){var a=a0+k*2.0944,lr=r*.56,ld=r*.8,lh=hh*(.55+.15*((q+k)%3));cyl(lr,lh,Math.sin(a)*ld,Math.cos(a)*ld,HG,y,16);
        if(LY>y&&LY<y+lh){var lm=new T.Mesh(new T.CylinderGeometry(lr+.35,lr+.35,3.4,20,1,true),leakM);lm.position.set(Math.sin(a)*ld,LY,Math.cos(a)*ld);S.add(lm);}}
      if(LY>y&&LY<y+hh){var mm=new T.Mesh(new T.CylinderGeometry(r+.35,r+.35,3.4,28,1,true),leakM);mm.position.set(0,LY,0);S.add(mm);leakA=new T.Vector3(r*.58,LY,r*.81);}
      y+=hh;}
    put(new T.Mesh(new T.CylinderGeometry(.3,2.4,52,8),kitM),0,y+26,0);beacons.push(0,y+53,0);
    var tip=new T.Mesh(new T.CylinderGeometry(3.4,3.4,.9,20,1,true),crownM[2]);tip.position.set(0,y-1,0);S.add(tip);})();
  var leak={material:leakM};
  anchors[0]=leakA||new T.Vector3(12.4,LY,14);bases[0]=null;
  await checkpoint();
  /* -- 1. EV hub (EVOLTICS): lit canopy, chargers, parked cars -- */
  var EI=1,EJ=3,ex=bx(EI),ez=bx(EJ);mark(EI,EJ);
  var lot=ctex(cvs(256,256,function(c,w,h){c.fillStyle='#2a2b2f';c.fillRect(0,0,w,h);c.fillStyle='rgba(240,240,230,.7)';for(var i=0;i<=8;i++){c.fillRect(i*32-1,20,2,70);c.fillRect(i*32-1,166,2,70);}}),true);lot.wrapS=lot.wrapT=T.ClampToEdgeWrapping;
  slab(EI,EJ,new T.MeshStandardMaterial({map:lot,roughness:.85}));
  var canM=new T.MeshStandardMaterial({color:0xf2f2ee,roughness:.5,emissive:0xfff1d6,emissiveIntensity:.55});
  put(new T.Mesh(new T.BoxGeometry(44,.6,13),canM),ex,5.6,ez-17);
  for(var a=0;a<4;a++)put(new T.Mesh(new T.CylinderGeometry(.35,.35,5.4,8),kitM),ex-18+a*12,2.9,ez-11);
  var chg=[];for(var a=0;a<8;a++){var bad=a==5,cm=new T.MeshStandardMaterial({color:0x22262c,roughness:.4,emissive:bad?0xff2a3c:0x25d07a,emissiveIntensity:bad?.9:.45});chg.push(put(new T.Mesh(new T.BoxGeometry(.9,2.3,.7),cm),ex-19.2+a*5.5,1.5,ez-22));}
  var evL=[];for(var a=0;a<8;a++)evL.push(ex-19.2+a*5.5,3.4,ez-22);var evP=points(evL,5,0x49ff9c);
  anchors[1]=new T.Vector3(ex-19.2+5*5.5,3.2,ez-22);bases[1]=new T.Vector3(ex,0,ez-14);
  bld(18,7,12,ex+16,ez+18,MW[1]);
  (function(){var pt=new T.Mesh(new T.BoxGeometry(44,.12,13),pvM0());pt.position.set(ex,5.97,ez-17);S.add(pt);
    var bay=new T.MeshBasicMaterial({color:0x1f9a62,transparent:true,opacity:.42,depthWrite:false}),scr=new T.MeshBasicMaterial({color:0xcfeaff,fog:false});
    var cols=[0xe8e8e6,0x15171b,0x2a4a8a,0x9a9da2,0x8a1a1a,0xf2f2f0,0x1c1e22,0x5b6570];
    for(var a=0;a<8;a++){var cx=ex-19.2+a*5.5;var b=new T.Mesh(new T.PlaneGeometry(4.6,8.6),bay);b.rotation.x=-Math.PI/2;b.position.set(cx,.37,ez-16.6);S.add(b);
      var sc=new T.Mesh(new T.BoxGeometry(.55,.4,.06),scr);sc.position.set(cx,2.15,ez-21.62);S.add(sc);
      if(a==1||a==6)continue;carFull(cx,.35,ez-16.9,Math.PI/2,cols[a]);
      var cb=put(new T.Mesh(new T.CylinderGeometry(.06,.06,2.6,6),new T.MeshStandardMaterial({color:0x111})),cx+.75,1.5,ez-20.6);cb.rotation.x=.9;}})();
  await checkpoint();
  /* -- 2. farm (cropifAI): crop rows + greenhouses on the edge of town -- */
  var FI=2,FJ=4,fx=bx(FI)+P/2,fz=bx(FJ);mark(FI,FJ);mark(FI+1,FJ);
  var crop=ctex(cvs(256,256,function(c,w,h){c.fillStyle='#3a2c1e';c.fillRect(0,0,w,h);for(var i=0;i<32;i++){c.fillStyle='hsl('+(95+rnd()*25)+',45%,'+(22+rnd()*12)+'%)';c.fillRect(i*8+1,0,5,h);}for(var i=0;i<1500;i++){c.fillStyle='rgba(0,0,0,'+(rnd()*.2)+')';c.fillRect(rnd()*w,rnd()*h,3,3);}}),true);crop.repeat.set(3,1);
  var field=new T.Mesh(new T.BoxGeometry(BL+P,.5,BL),new T.MeshStandardMaterial({map:crop,roughness:1}));field.position.set(fx,.25,fz);field.receiveShadow=true;S.add(field);
  var ghM=new T.MeshStandardMaterial({color:0xcfe6f2,roughness:.12,metalness:.3,transparent:true,opacity:.5,emissive:0xffe0b0,emissiveIntensity:.35,envMapIntensity:1.4});
  for(var a=0;a<3;a++){var gh=put(new T.Mesh(new T.CylinderGeometry(5,5,56,14,1,false,0,Math.PI),ghM),fx-34+a*13,0.4,fz-0);gh.rotation.x=Math.PI/2;gh.rotation.y=Math.PI/2;gh.castShadow=false;}
  put(new T.Mesh(new T.CylinderGeometry(4,4,9,20),kitM),fx+52,4.5,fz-20);
  (function(){var n=30,W0=BL+P-8,rows=new T.InstancedMesh(new T.BoxGeometry(1.5,.9,26),new T.MeshStandardMaterial({color:0xffffff,roughness:1}),n),m4=new T.Matrix4(),q0=new T.Quaternion(),c2=new T.Color(),o=new T.Vector3(1,1,1),pv=new T.Vector3();
    for(var i=0;i<n;i++){m4.compose(pv.set(fx-W0/2+i*(W0/(n-1)),.85,fz+15),q0,o);rows.setMatrixAt(i,m4);var dry=i<8;c2.setHSL(dry?.17:.3+rnd()*.03,dry?.38:.5,dry?.2:.15+rnd()*.05);rows.setColorAt(i,c2);}
    rows.castShadow=rows.receiveShadow=true;S.add(rows);
    var rib=new T.CylinderGeometry(5.12,5.12,.3,14,1,true,0,Math.PI);for(var a=0;a<3;a++)for(var k=0;k<8;k++){var r=new T.Mesh(rib,kitM);r.position.set(fx-34+a*13,.4,fz-27+k*7.7);r.rotation.x=Math.PI/2;r.rotation.y=Math.PI/2;S.add(r);}
    var pipe=put(new T.Mesh(new T.CylinderGeometry(.35,.35,W0,8),new T.MeshStandardMaterial({color:0x2d5fa8,roughness:.5,metalness:.4})),fx,.75,fz+29.5);pipe.rotation.z=Math.PI/2;
    var sp=[];for(var i=0;i<7;i++){var px=fx-W0/2+8+i*(W0-16)/6;put(new T.Mesh(new T.CylinderGeometry(.09,.09,2.4,6),kitM),px,1.6,fz+15);put(new T.Mesh(new T.BoxGeometry(.5,.6,.35),new T.MeshStandardMaterial({color:0xf2f2f2,roughness:.4})),px,2.9,fz+15);sp.push(px,3.3,fz+15);
      put(new T.Mesh(new T.BoxGeometry(.9,.9,.9),new T.MeshStandardMaterial({color:0x2d5fa8,roughness:.5})),px,1,fz+29.5);}
    points(sp.slice(6),1.5,0x49ff9c);points(sp.slice(0,6),1.8,0xffb020);
    /* sprinklers watering zones 1 and 2 */
    var heads=[];[13,20].forEach(function(i){[6,22].forEach(function(dz){var hx=fx-W0/2+i*(W0/(n-1))+2.3,hz=fz+dz;heads.push([hx,hz,rnd()*6.28,rnd()<.5?1:-1]);
      put(new T.Mesh(new T.CylinderGeometry(.08,.08,1.9,6),kitM),hx,1.45,hz);put(new T.Mesh(new T.CylinderGeometry(.2,.14,.3,8),new T.MeshStandardMaterial({color:0x2d5fa8,roughness:.4,metalness:.5})),hx,2.5,hz);});});
    var NP=LOW?48:84,wa=new Float32Array(heads.length*NP*3),wg=new T.BufferGeometry();wg.setAttribute('position',new T.BufferAttribute(wa,3));
    var wp=new T.Points(wg,new T.PointsMaterial({size:.85,map:glow,color:0xdff2ff,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true,fog:false}));wp.frustumCulled=false;S.add(wp);
    const sprayBounds = new T.Box3();
    for (const head of heads) sprayBounds.expandByPoint(new T.Vector3(head[0], 2, head[1]));
    sprayBounds.expandByScalar(10);
    SPRAY=function(t){
      wp.visible = view.intersectsBox(sprayBounds);
      if (!wp.visible) return;
      for(var h=0;h<heads.length;h++){var H=heads[h];for(var j=0;j<NP;j++){var u=(t*.85+j/NP+h*.13)%1,jet=j%3,a=H[2]+t*.9*H[3]+jet*2.094+(j*.37%1-.5)*.22,r=u*(6.4+jet*.8),k=(h*NP+j)*3;
        wa[k]=H[0]+Math.cos(a)*r;wa[k+1]=2.6+3.9*u-6.4*u*u;wa[k+2]=H[1]+Math.sin(a)*r;}}wg.attributes.position.needsUpdate=true;};
    bld(12,5,8,fx+50,fz+18,MW[1]);})();
  anchors[2]=new T.Vector3(fx-46,3.3,fz+15);bases[2]=anchors[2].clone().setY(0);
  await checkpoint();
  /* -- 3. solar roof (ioGreen): warehouse with panel arrays -- */
  var SI=2,SJ=0,sx=bx(SI),sz=bx(SJ);mark(SI,SJ);slab(SI,SJ);
  put(new T.Mesh(new T.BoxGeometry(52,11,44),new T.MeshStandardMaterial({color:0xb9bcbd,roughness:.55,metalness:.5})),sx,5.85,sz);
  var cell=ctex(cvs(64,64,function(c){c.fillStyle='#0c1c3a';c.fillRect(0,0,64,64);c.strokeStyle='rgba(150,180,230,.5)';c.lineWidth=1;for(var i=0;i<=64;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,64);c.moveTo(0,i);c.lineTo(64,i);c.stroke();}}),true);cell.repeat.set(6,1);
  var pvM=new T.MeshStandardMaterial({map:cell,roughness:.18,metalness:.85,envMapIntensity:1.6});
  for(var a=0;a<7;a++){var pv=put(new T.Mesh(new T.BoxGeometry(46,.2,4.2),pvM),sx,12.6,sz-17+a*5.7);pv.rotation.x=-.3;}
  anchors[3]=new T.Vector3(sx+10,13.5,sz+8);bases[3]=new T.Vector3(sx,11.5,sz);
  /* -- 4. plant room (IoTRICs): rooftop chillers -- */
  var DI=-1,DJ=1,dx=bx(DI),dz=bx(DJ);mark(DI,DJ);slab(DI,DJ);
  bld(46,30,38,dx,dz,MS[1]);
  var fanM=new T.MeshStandardMaterial({color:0x1b1d20,roughness:.6});
  for(var a=0;a<3;a++)for(var b=0;b<2;b++){var ux=dx-14+a*14,uz=dz-8+b*16;put(new T.Mesh(new T.BoxGeometry(10,3.2,6),kitM),ux,32.6,uz);for(var q=0;q<2;q++){var fn=new T.Mesh(new T.CylinderGeometry(1.9,1.9,.3,18),fanM);fn.position.set(ux-2.5+q*5,34.3,uz);S.add(fn);var bl=new T.Group();bl.add(new T.Mesh(new T.BoxGeometry(3.4,.08,.5),kitM));var b2=new T.Mesh(new T.BoxGeometry(.5,.08,3.4),kitM);bl.add(b2);bl.position.set(ux-2.5+q*5,34.5,uz);S.add(bl);fans.push(bl);}}
  (function(){var pm2=new T.MeshStandardMaterial({color:0x3f6fc0,roughness:.45,metalness:.5});for(var b=0;b<2;b++){var pp=put(new T.Mesh(new T.CylinderGeometry(.5,.5,38,10),pm2),dx,31.9,dz-12.5+b*25);pp.rotation.z=Math.PI/2;}
    for(var a=0;a<3;a++){var pc=put(new T.Mesh(new T.CylinderGeometry(.4,.4,25,10),pm2),dx-19+a*19,31.7,dz);pc.rotation.x=Math.PI/2;}
    put(new T.Mesh(new T.BoxGeometry(3,2.6,1),new T.MeshStandardMaterial({color:0xd9dde2,roughness:.4,metalness:.6})),dx+19,32.6,dz+15);points([dx+18.3,33.4,dz+15.6,dx+19,33.4,dz+15.6,dx+19.7,33.4,dz+15.6],1.8,0x49ff9c);
    for(var a=0;a<4;a++){var rl=put(new T.Mesh(new T.BoxGeometry(a<2?46:.15,.12,a<2?.15:38),kitM),dx+(a==2?-23:a==3?23:0),32.6,dz+(a==0?-19:a==1?19:0));rl.castShadow=false;}})();
  anchors[4]=new T.Vector3(dx+14,34.5,dz+8);bases[4]=new T.Vector3(dx,31.5,dz);

  await checkpoint();
  /* ================= HIGHWAY (the city's spine) ================= */
  var HJ=2,HZ=bx(HJ);for(var i=-N;i<=N;i++)mark(i,HJ);
  for(var q=-5;q<=5;q++){if(q==0)continue;strip(L,0,HZ+q*3.8+(q>0?2:-2),Math.PI/2);}
  put(new T.Mesh(new T.BoxGeometry(L+200,1,1.6),new T.MeshStandardMaterial({color:0x8d8a84,roughness:.9})),0,.5,HZ);
  for(var x=-HL;x<=HL;x+=14){treePts.push(x,HZ+30,1);treePts.push(x+7,HZ-36,1);}
  for(var x=-HL;x<=HL;x+=22){lampPts.push(x,11,HZ+1.5,x,11,HZ-1.5);}
  anchors.splice(3,1);bases.splice(3,1); /* the ioGreen solar pin is gone; plant room moves up */
  /* ioGreen: coming-soon billboard on the highway median */
  var BB=new T.Vector3(118,21,HZ),BBA=1.2;
  (function(){var CW=2048,CH=768,cvB=cvs(CW,CH,function(){}),tx=new T.CanvasTexture(cvB);tx.encoding=T.sRGBEncoding;tx.anisotropy=ANI;
    var logo=new Image(),ready=false;logo.onload=function(){if(!disposed){ready=true;draw();}};logo.src='/home-hero/iogreen/ioGreen-logo-primary-reversed.svg';
    function draw(){var c=cvB.getContext('2d'),U=32;c.fillStyle='#0C2F1D';c.fillRect(0,0,CW,CH);
      /* pixel steps rising to a single gold credit, on the brand's grid */
      c.fillStyle='#184A2C';for(var i=0;i<9;i++){var h=2+i*2;c.fillRect(CW-U*(22-i*2.2),CH-U*h,U*1.9,U*h);}
      c.fillStyle='#E8B400';c.fillRect(CW-U*(22-8*2.2),CH-U*20.4,U*1.9,U*1.9);
      c.fillStyle='#0C2F1D';for(var y=U;y<CH;y+=U)c.fillRect(CW-U*23,y-1,U*23,2);
      /* paper frame line */
      c.strokeStyle='#ECEBE3';c.lineWidth=6;c.strokeRect(34,34,CW-68,CH-68);
      c.textBaseline='middle';c.fillStyle='rgba(236,235,227,.72)';c.font='500 30px '+getComputedStyle(hero).getPropertyValue('--font-sans-base')+', sans-serif';c.fillText('A NAJHUM PLATFORM',112,118);
      if(ready){c.imageSmoothingEnabled=false;var w=1008,h=Math.round(w*16.2103/56);c.drawImage(logo,112,176,w,h);}
      /* coming soon plate */
      c.fillStyle='#ECEBE3';c.fillRect(112,556,560,104);c.fillStyle='#0C2F1D';c.font='700 58px "Najhum Hero Space Grotesk", '+getComputedStyle(hero).getPropertyValue('--font-display-base')+', sans-serif';c.fillText('COMING SOON',148,611);
      c.fillStyle='rgba(236,235,227,.86)';c.font='500 32px '+getComputedStyle(hero).getPropertyValue('--font-sans-base')+', sans-serif';c.fillText('Carbon credits  ·  Carbon trading  ·  ESG reporting',112,704);
      tx.needsUpdate=true;}
    draw();if(document.fonts&&document.fonts.load)document.fonts.load('700 58px "Najhum Hero Space Grotesk"').then(()=>{if(!disposed)draw();},()=>{});
    var FW=32,FH=12,g=new T.Group(),fm=new T.MeshBasicMaterial({map:tx,color:0xececec,fog:false}),steel=new T.MeshStandardMaterial({color:0x23272e,roughness:.45,metalness:.8});
    var f1=new T.Mesh(new T.PlaneGeometry(FW,FH),fm);f1.position.z=.8;g.add(f1);var f2=new T.Mesh(new T.PlaneGeometry(FW,FH),fm);f2.position.z=-.8;f2.rotation.y=Math.PI;g.add(f2);
    var box=new T.Mesh(new T.BoxGeometry(FW+.9,FH+.9,1.0),steel);box.castShadow=true;g.add(box);
    /* catwalks with rails, and uplight arms, on both faces */
    var lp=[];[1,-1].forEach(function(sd){var cw=new T.Mesh(new T.BoxGeometry(FW+.9,.18,1.5),steel);cw.position.set(0,-FH/2-.55,sd*1.35);g.add(cw);
      var rl=new T.Mesh(new T.BoxGeometry(FW+.9,.08,.08),steel);rl.position.set(0,-FH/2+.5,sd*2.05);g.add(rl);
      for(var q=0;q<9;q++){var ps=new T.Mesh(new T.BoxGeometry(.08,1.05,.08),steel);ps.position.set(-FW/2-.4+q*(FW+.8)/8,-FH/2-.02,sd*2.05);g.add(ps);}
      for(var q=0;q<5;q++){var x=-FW/2+3.2+q*(FW-6.4)/4,arm=new T.Mesh(new T.BoxGeometry(.12,.12,2.3),steel);arm.position.set(x,-FH/2-.5,sd*3.1);g.add(arm);
        var hd=new T.Mesh(new T.BoxGeometry(1.5,.28,.5),steel);hd.position.set(x,-FH/2-.38,sd*4.2);hd.rotation.x=-sd*.5;g.add(hd);
        var gl=new T.Mesh(new T.PlaneGeometry(1.3,.34),new T.MeshBasicMaterial({color:0xfff4d8,fog:false,side:T.DoubleSide}));gl.position.set(x,-FH/2-.22,sd*4.14);gl.rotation.x=-Math.PI/2-sd*.5;g.add(gl);lp.push(x,-FH/2-.1,sd*4.1);}});
    var lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));g.add(new T.Points(lg,new T.PointsMaterial({size:5,map:glow,color:0xfff0cc,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,fog:false})));
    /* soft wash of light on the lower face */
    var wash=cvs(8,64,function(c){var gr=c.createLinearGradient(0,64,0,0);gr.addColorStop(0,'rgba(255,244,214,.34)');gr.addColorStop(.55,'rgba(255,244,214,.07)');gr.addColorStop(1,'rgba(255,244,214,0)');c.fillStyle=gr;c.fillRect(0,0,8,64);});
    [1,-1].forEach(function(sd){var wm=new T.Mesh(new T.PlaneGeometry(FW,FH),new T.MeshBasicMaterial({map:new T.CanvasTexture(wash),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));wm.position.z=sd*1.0;wm.renderOrder=2;if(sd<0)wm.rotation.y=Math.PI;g.add(wm);});
    g.position.copy(BB);g.rotation.y=BBA;S.add(g);
    var ph=BB.y-FH/2-.4;put(new T.Mesh(new T.CylinderGeometry(1.0,1.25,ph,16),steel),BB.x,ph/2,BB.z);put(new T.Mesh(new T.CylinderGeometry(1.9,2.1,.9,16),new T.MeshStandardMaterial({color:0x8d9097,roughness:.9})),BB.x,.45,BB.z);
    var cl=put(new T.Mesh(new T.BoxGeometry(3.2,.7,2.4),steel),BB.x,ph-.2,BB.z);cl.rotation.y=BBA;})();
  await checkpoint();
  /* ================= THE REST OF THE CITY ================= */
  for(var i=-N;i<=N;i++)for(var j=-N;j<=N;j++){ if(used[i+','+j])continue;
    await checkpoint();
    var x=bx(i),z=bx(j),r=Math.sqrt(x*x+z*z),u=rnd();
    if(j==-N){ /* waterfront promenade */ slab(i,j,grassM);for(var a=0;a<10;a++)treePts.push(x+rr(-26,26),z+rr(-26,26),rr(.8,1.4));if(rnd()<.5)bld(rr(16,26),rr(8,16),rr(14,22),x+rr(-8,8),z+12,pick(MW));continue;}
    if(u<.07&&r>90){slab(i,j,grassM);for(var a=0;a<22;a++)treePts.push(x+rr(-27,27),z+rr(-27,27),rr(.8,1.6));continue;}
    slab(i,j);
    if(Math.abs(j-HJ)==1&&Math.abs(i)<=4){tower(x,z,rr(22,28),rr(95,190)*(1-Math.abs(i)*.09),pick(MG));}
    else if(r<175){var h=rr(70,150)*(1-r/420);tower(x,z,rr(22,28),h,pick(MG));}
    else if(r<300){ if(rnd()<.35)tower(x,z,rr(20,26),rr(48,95),pick(rnd()<.6?MG:MW));
      else for(var a=0;a<2;a++){var bw=rr(20,24),bd=rr(40,50);bld(bw,rr(24,60),bd,x-14+a*28,z,pick(rnd()<.5?MS:MW));if(rnd()<.6)shop(x-14+a*28,z,bw,bd);} }
    else { var q=rnd()<.5?4:2; for(var a=0;a<q;a++){var px=q==4?(a%2?14:-14):(a?14:-14),pz=q==4?(a<2?-14:14):0;bld(rr(18,24),rr(9,30),q==4?rr(18,24):rr(40,50),x+px,z+pz,pick(rnd()<.6?MS:MW));} }
    for(var a=0;a<6;a++){var e=rnd()<.5,s=rnd()<.5?-1:1,o=rr(-27,27);treePts.push(x+(e?s*28.5:o),z+(e?o:s*28.5),rr(.6,1));}
  }
  function inFarm(x,z){return Math.abs(x-fx)<14&&Math.abs(z-fz)<BL/2+3;}
  await checkpoint();
  // r128 cannot cull individual instances. Group parked vehicles by city blocks.
  const parked=[];
  const simpleCar=[
    new T.BoxGeometry(4.5,.77,1.78).translate(0,.64,0),
    new T.BoxGeometry(2.38,.46,1.46).translate(-.25,1.23,0)
  ];
  const paintM=new T.MeshStandardMaterial({color:0xffffff,roughness:.25,metalness:.7});
  let detailDistance=300;
  function carBatch(count,models){
    const base=new T.InstancedMesh(models[0],paintM,count);
    const roof=new T.InstancedMesh(models[1],glassM,count);
    base.castShadow=true;
    S.add(base,roof);
    return {base,roof};
  }
  /* parked cars along the kerbs */
  (function(){var pk=[];for(var k=-N-1;k<=N;k++){var rp=(k+.5)*P;for(var q=-HL+12;q<HL-12;q+=6.2){var m=((q+HL)%P);if(m<14||m>P-14)continue;
      if(rnd()<.55)pk.push(rp-6.9,q,1);if(rnd()<.55)pk.push(rp+6.9,q,1);if(Math.abs(rp-HZ)>P*.8){if(rnd()<.5)pk.push(q,rp-6.9,0);if(rnd()<.5)pk.push(q,rp+6.9,0);}}}
    pk=(function(a){var o=[];for(var i=0;i<a.length;i+=3)if(!inFarm(a[i],a[i+1]))o.push(a[i],a[i+1],a[i+2]);return o;})(pk);
    const palette=[0x0e0f12,0xd8d8d6,0x8c8f93,0x1b2a4a,0xf2f2f0,0x2a2d31,0x5a1616];
    const cells=new Map();
    const matrix=new T.Matrix4(), color=new T.Color(), point=new T.Vector3();
    for(let i=0;i<pk.length;i+=3){
      const x=pk[i],z=pk[i+1];
      const key=Math.floor(x/(P*2))+','+Math.floor(z/(P*2));
      if(!cells.has(key)) cells.set(key,[]);
      cells.get(key).push({x,z,rotate:pk[i+2],paint:pick(palette)});
    }
    for (const group of cells.values()) {
      const bounds=new T.Box3();
      const batch=carBatch(group.length,CARG);
      group.forEach(({x,z,rotate,paint},index)=>{
        bounds.expandByPoint(point.set(x,0,z));
        matrix.makeRotationY(rotate?Math.PI/2:0).setPosition(x,0,z);
        batch.base.setMatrixAt(index,matrix);
        batch.roof.setMatrixAt(index,matrix);
        batch.base.setColorAt(index,color.setHex(paint));
      });
      // Include cars just outside the frame whose shadows can still be seen.
      parked.push({...batch,bounds:bounds.expandByScalar(14)});
    }
  })();
  function updateParking(){
    for (const {bounds,base,roof} of parked) {
      base.visible=roof.visible=view.intersectsBox(bounds);
      if (!base.visible) continue;
      const models=bounds.distanceToPoint(C.position)>detailDistance?simpleCar:CARG;
      base.geometry=models[0];
      roof.geometry=models[1];
    }
  }
  /* street lamps */
  for(var k=-N-1;k<=N;k++){var rp=(k+.5)*P;for(var q=-HL;q<=HL;q+=26){lampPts.push(rp-8.2,9,q, rp+8.2,9,q+13, q,9,rp-8.2, q+13,9,rp+8.2);}}
  lampPts=(function(a){var o=[];for(var i=0;i<a.length;i+=3)if(!inFarm(a[i],a[i+2]))o.push(a[i],a[i+1],a[i+2]);return o;})(lampPts);
  points(lampPts,17,0xffc27a);
  var pool=points(lampPts.map(function(v,i){return i%3==1?1.2:v;}),70,0xffa860);pool.material.opacity=.2;
  await checkpoint();
  /* trees: instanced canopies with trunks */
  var nT=treePts.length/3,NFR=9,frG=new T.BoxGeometry(3.6,.1,.85);frG.translate(1.8,0,0);
  var can=new T.InstancedMesh(frG,new T.MeshStandardMaterial({color:0xffffff,roughness:.9}),nT*NFR),trk=new T.InstancedMesh(new T.CylinderGeometry(.22,.34,5,6),new T.MeshStandardMaterial({color:0x4a3a2a,roughness:1}),nT);
  var M4=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),SC=new T.Vector3(),col=new T.Color(),EU=new T.Euler(),Q2=new T.Quaternion();
  for(var t=0;t<nT;t++){var tx=treePts[t*3],tz=treePts[t*3+1],ts=treePts[t*3+2],th=7.5+ts*2;
    M4.compose(V.set(tx,th/2,tz),Q,SC.set(1,th/5,1));trk.setMatrixAt(t,M4);
    for(var b=0;b<NFR;b++){EU.set(0,b/NFR*6.283+rnd()*.5,-(.25+rnd()*.5),'YXZ');Q2.setFromEuler(EU);M4.compose(V.set(tx,th,tz),Q2,SC.set(ts*(.8+rnd()*.4),1,ts));can.setMatrixAt(t*NFR+b,M4);col.setHSL(.27+rnd()*.05,.45,.1+rnd()*.07);can.setColorAt(t*NFR+b,col);}}
  can.castShadow=can.receiveShadow=true;trk.castShadow=true;S.add(can);S.add(trk);

  await checkpoint();
  /* distant skyline, lost in haze */
  var farM=new T.MeshStandardMaterial({color:0x1a2440,roughness:.8,metalness:.2,emissive:0x0a1020});
  var nF=LOW?260:420,far=new T.InstancedMesh(new T.BoxGeometry(1,1,1),farM,nF);
  var farLit=[],farGuard=0;
  for(var f=0;f<nF;f++){var a=rnd()*Math.PI*2,d=rr(520,1700),x=Math.cos(a)*d,z=Math.sin(a)*d;if(x*.58+z*.81>200){f--;if(++farGuard>4000)break;continue;}
    if(z<WZ-10){x=rr(-1800,1800);z=rr(540,1700)*(rnd()<.5?1:1);if(rnd()<.45){z=WZ-rr(900,1900);} }
    var h=rr(18,120)*(rnd()<.12?2:1),w=rr(18,40);M4.compose(V.set(x,h/2,z),Q,SC.set(w,h,w));far.setMatrixAt(f,M4);
    for(var q=0;q<5;q++)farLit.push(x+rr(-w/2,w/2),rr(4,h),z+rr(-w/2,w/2));}
  S.add(far);points(farLit,9,0xffd9a8).material.opacity=.7;

  await checkpoint();
  /* ================= ELEVATED METRO ================= */
  var MZ=HZ-32, MY=13, conc=new T.MeshStandardMaterial({color:0x9c9a94,roughness:.85});
  put(new T.Mesh(new T.BoxGeometry(L+200,1.6,7.5),conc),0,MY,MZ);
  put(new T.Mesh(new T.BoxGeometry(L+200,1,.4),conc),0,MY+1.2,MZ-3.6);put(new T.Mesh(new T.BoxGeometry(L+200,1,.4),conc),0,MY+1.2,MZ+3.6);
  for(var x=-HL-90;x<=HL+90;x+=30){put(new T.Mesh(new T.CylinderGeometry(1.2,1.2,MY-1,10),conc),x,(MY-1)/2,MZ);put(new T.Mesh(new T.BoxGeometry(2.4,1.4,7),conc),x,MY-1.4,MZ);}
  var stn=put(new T.Mesh(new T.CylinderGeometry(8.5,8.5,60,24,1,true,0,Math.PI),new T.MeshStandardMaterial({color:0xd9c08a,roughness:.25,metalness:.7,side:T.DoubleSide,emissive:0xffd9a0,emissiveIntensity:.25})),bx(0),MY+.8,MZ);stn.rotation.z=Math.PI/2;
  var train=new T.Group();S.add(train);
  var trW=ctex(cvs(256,32,function(c){c.fillStyle='#d8dde2';c.fillRect(0,0,256,32);c.fillStyle='#0e141c';c.fillRect(6,7,244,12);c.fillStyle='#1f6fd6';c.fillRect(0,23,256,3);}),true);
  var trE=ctex(cvs(256,32,function(c){c.fillStyle='#000';c.fillRect(0,0,256,32);c.fillStyle='#ffe6b8';for(var i=0;i<8;i++)c.fillRect(10+i*30,8,22,10);}),true);
  var trM=new T.MeshStandardMaterial({map:trW,emissiveMap:trE,emissive:0xffffff,emissiveIntensity:1.3,roughness:.3,metalness:.6}),trR=new T.MeshStandardMaterial({color:0xc8ccd0,roughness:.4,metalness:.6});
  for(var a=0;a<5;a++){var car=new T.Mesh(new T.BoxGeometry(17,3.4,2.9),[trR,trR,trR,trR,trM,trM]);car.position.set(a*17.6,0,0);car.castShadow=true;train.add(car);}
  train.position.set(0,MY+2.6,MZ);

  await checkpoint();
  /* ================= TRAFFIC: bodies + head and tail lights ================= */
  var lanes=[];for(var k=-N-1;k<=N;k++){var rp=(k+.5)*P;if(Math.abs(rp-MZ)<1){}lanes.push({ax:0,rp:rp,dir:1},{ax:0,rp:rp,dir:-1},{ax:1,rp:rp,dir:1},{ax:1,rp:rp,dir:-1});}
  for(var q=1;q<=5;q++){lanes.push({ax:0,rp:HZ,dir:1,off:q*3.8+.2,n:LOW?10:17,v:[20,30]},{ax:0,rp:HZ,dir:-1,off:-q*3.8-.2,n:LOW?10:17,v:[20,30]});}
  var cars=[];lanes.forEach(function(l){var n=l.n||(LOW?5:8);for(var q=0;q<n;q++)cars.push({l:l,o:rnd()*L,s:l.v?rr(l.v[0],l.v[1]):rr(9,15)});});
  const nearCars=carBatch(cars.length,CARG), farCars=carBatch(cars.length,simpleCar);
  const trafficBounds=new T.Sphere(new T.Vector3(),14);
  const cc=[0x0e0f12,0xd8d8d6,0x8c8f93,0x1b2a4a,0x7a1a1a,0xf2f2f0,0x2a2d31];
  for(const car of cars) car.paint=new T.Color(pick(cc));
  const batches=[nearCars,farCars];
  for(const {base,roof} of batches){
    base.setColorAt(0,cars[0].paint);
    for(const attr of [base.instanceColor,base.instanceMatrix,roof.instanceMatrix]) attr.setUsage(T.DynamicDrawUsage);
  }
  var lp=new Float32Array(cars.length*6),lc=new Float32Array(cars.length*6);
  for(var i=0;i<cars.length;i++){lc.set([1,.95,.82, 1,.08,.06],i*6);}
  var lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(lp,3));lg.setAttribute('color',new T.BufferAttribute(lc,3));
  var lights=new T.Points(lg,new T.PointsMaterial({size:10,map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true,fog:false}));lights.frustumCulled=false;S.add(lights);
  var YA=new T.Vector3(0,1,0),QH=[[new T.Quaternion().setFromAxisAngle(YA,Math.PI),new T.Quaternion()],[new T.Quaternion().setFromAxisAngle(YA,Math.PI/2),new T.Quaternion().setFromAxisAngle(YA,-Math.PI/2)]],ONE=new T.Vector3(1,1,1);
  function traffic(t){
    let offset=0;
    for(const {base} of batches) base.count=0;
    for(var i=0;i<cars.length;i++){var c=cars[i],l=c.l,u=((c.o+t*c.s*l.dir)%L+L)%L-HL,x,z,hx=0,hz=0;
      if(l.ax==0){x=u;z=l.rp+(l.off!==undefined?l.off:l.dir*3.4);hx=l.dir*2.3;}else{z=u;x=l.rp-l.dir*3.4;hz=l.dir*2.3;}
      // Position comes from absolute time so vehicles return in sync.
      trafficBounds.center.set(x,1,z);
      if(!view.intersectsSphere(trafficBounds)||inFarm(x,z)) continue;
      const {base,roof}=trafficBounds.center.distanceToSquared(C.position)>detailDistance*detailDistance?farCars:nearCars;
      const index=base.count++;
      M4.compose(V.set(x,0,z),QH[l.ax][l.dir>0?1:0],ONE);
      base.setMatrixAt(index,M4);
      roof.setMatrixAt(index,M4);
      base.setColorAt(index,c.paint);
      lp[offset++]=x+hx;lp[offset++]=1;lp[offset++]=z+hz;
      lp[offset++]=x-hx;lp[offset++]=1.1;lp[offset++]=z-hz;
    }
    for(const {base,roof} of batches){
      roof.count=base.count;
      if(!base.count) continue;
      for(const attr of [base.instanceColor,base.instanceMatrix,roof.instanceMatrix]){
        attr.updateRange.count=base.count*attr.itemSize;
        attr.needsUpdate=true;
      }
    }
    lg.setDrawRange(0,offset/3);
    if(offset){
      lg.attributes.position.updateRange.count=offset;
      lg.attributes.position.needsUpdate=true;
    }
  }

  var sunS=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffd2a0,blending:T.AdditiveBlending,depthWrite:false,fog:false,transparent:true}));sunS.position.copy(SUNV).multiplyScalar(6000);sunS.scale.set(3600,520,1);sunS.material.opacity=.8;S.add(sunS);
  var sunC=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xfff4e0,blending:T.AdditiveBlending,depthWrite:false,fog:false,transparent:true}));sunC.position.copy(SUNV).multiplyScalar(6000);sunC.scale.setScalar(300);S.add(sunC);
  /* aircraft warning lights on the tall roofs */
  var bea=points(beacons,10,0xff3030);

  /* ================= PIN BEAM (shows which asset the card is about) ================= */
  var beamT=new T.CanvasTexture(cvs(8,128,function(c){var g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.7,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,1)');c.fillStyle=g;c.fillRect(0,0,8,128);}));
  var beam=new T.Mesh(new T.CylinderGeometry(1.1,1.1,1,10,1,true),new T.MeshBasicMaterial({map:beamT,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));S.add(beam);
  var ringT=new T.CanvasTexture(cvs(128,128,function(c){c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(64,64,56,0,7);c.stroke();var g=c.createRadialGradient(64,64,0,64,64,56);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fill();}));
  var ring=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:ringT,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));ring.rotation.x=-Math.PI/2;S.add(ring);
  var PINC={crit:0xff4a5c,warn:0xffb020,ok:0x33d17a};

  await checkpoint();
  /* ================= POST: bloom, soft grade, vignette, grain ================= */
  var POST=null;
  if(R.capabilities.isWebGL2 && tier!=='on-demand'){(function(){
    var q=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;q.add(quad);
    var VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
    function SM(fs,u){return new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});}
    var mBright=SM('varying vec2 vUv;uniform sampler2D t;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.,l),1.);}',{t:{value:null}});
    var mBlur=SM('varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new T.Vector2()}});
    var mOut=SM('varying vec2 vUv;uniform sampler2D t,b1,b2;uniform float time;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}'+
      'void main(){vec3 c=texture2D(t,vUv).rgb;vec3 b=texture2D(b1,vUv).rgb*.7+texture2D(b2,vUv).rgb*.85;c=1.-(1.-c)*(1.-clamp(b,0.,1.));'+
      'c=mix(c,c*c*(3.-2.*c),.3);float l=dot(c,vec3(.299,.587,.114));c=mix(c,c*vec3(.9,.97,1.1),1.-smoothstep(0.,.45,l));'+
      'vec2 v=vUv-.5;c*=1.-dot(v,v)*.5;c+=(h(gl_FragCoord.xy+fract(time)*91.7)-.5)*.045;gl_FragColor=vec4(c,1.);}',{t:{value:null},b1:{value:null},b2:{value:null},time:{value:0}});
    var rs,a1,b1,a2,b2,w1,h1,w2,h2;
    function lin(w,h){return new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false});}
    function pass(m,target){quad.material=m;R.setRenderTarget(target);R.render(q,qc);}
    cleanups.push(() => { [rs,a1,b1,a2,b2,mBright,mBlur,mOut,quad.geometry].forEach(resource => resource?.dispose()); });
    POST={
      size:function(W,H){var pr=R.getPixelRatio(),w=Math.round(W*pr),h=Math.round(H*pr);[rs,a1,b1,a2,b2].forEach(function(r){r&&r.dispose();});
        rs=new T.WebGLMultisampleRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});rs.texture.encoding=T.sRGBEncoding;
        w1=w>>2;h1=h>>2;w2=w>>3;h2=h>>3;a1=lin(w1,h1);b1=lin(w1,h1);a2=lin(w2,h2);b2=lin(w2,h2);},
      render:function(time){
        R.setRenderTarget(rs);R.render(S,C);
        mBright.uniforms.t.value=rs.texture;pass(mBright,a1);
        mBlur.uniforms.t.value=a1.texture;mBlur.uniforms.d.value.set(1/w1,0);pass(mBlur,b1);
        mBlur.uniforms.t.value=b1.texture;mBlur.uniforms.d.value.set(0,1/h1);pass(mBlur,a1);
        mBlur.uniforms.t.value=a1.texture;mBlur.uniforms.d.value.set(1.6/w2,0);pass(mBlur,a2);
        mBlur.uniforms.t.value=a2.texture;mBlur.uniforms.d.value.set(0,1.6/h2);pass(mBlur,b2);
        mBlur.uniforms.t.value=b2.texture;mBlur.uniforms.d.value.set(3/w2,0);pass(mBlur,a2);
        mBlur.uniforms.t.value=a2.texture;mBlur.uniforms.d.value.set(0,3/h2);pass(mBlur,b2);
        mOut.uniforms.t.value=rs.texture;mOut.uniforms.b1.value=a1.texture;mOut.uniforms.b2.value=b2.texture;mOut.uniforms.time.value=time;pass(mOut,null);}
    };})();}

  // Prepare scene programs behind the poster, before attaching live controls.
  await checkpoint(true);
  R.compile(S,C);
  await checkpoint(true);

  /* ================= CAMERA + UI ================= */
  var W,H,mobile;
  function size(){
    const width=cv.clientWidth,height=cv.clientHeight;
    if(!width||!height||(width===W&&height===H))return;
    W=width;H=height;mobile=W<760;R.setSize(W,H,false);C.aspect=W/H;C.fov=mobile?40:33;
    // Keep full geometry until a car is about 15 CSS pixels long.
    detailDistance=Math.max(200,H*4.5/(30*Math.tan(C.fov*Math.PI/360)));
    VO.cx=VO.cy=null;C.updateProjectionMatrix();if(POST)POST.size(W,H);}
  var VO={x:.13,y:-.03,cx:null,cy:null};
  function vo(k){var tx=mobile?0:(FOC==null?.13:.17),ty=mobile?(FOC==null?0:.16):(FOC==null?-.03:.1);VO.x+=(tx-VO.x)*k;VO.y+=(ty-VO.y)*k;if(VO.cx===null||Math.abs(VO.cx-VO.x)>.0005||Math.abs(VO.cy-VO.y)>.0005){VO.cx=VO.x;VO.cy=VO.y;C.setViewOffset(W,H,-W*VO.x,H*VO.y,W,H);}}
  let firstFrame=true;
  window.addEventListener('resize',size,{signal});
  const resizeObserver = new ResizeObserver(size);
  resizeObserver.observe(cv);
  cleanups.push(() => resizeObserver.disconnect());
  size();
  if(mobile)VO.x=VO.y=0;

  var FOC=null;
  var tags=[].slice.call(hero.querySelectorAll('.tag')),route=[].slice.call(hero.querySelectorAll('.route span')),plats=[].slice.call(hero.querySelectorAll('.plat'));
  var v=new T.Vector3(),active=0,phase=0,pinCol=new T.Color(),routeEl=hero.querySelector('.route');
  function setActive(i){active=i;phase=0;var el=tags[i],pp=el.dataset.p;plats.forEach(function(c){c.classList.toggle('on',c.dataset.p===pp)});tags.forEach(function(e,k){e.classList.toggle('off',k!==i)});route.forEach(function(s){s.classList.remove('done')});
    el.lastElementChild.appendChild(routeEl);pinCol.setHex(PINC[el.classList.contains('crit')?'crit':el.classList.contains('warn')?'warn':'ok']);beam.material.color.copy(pinCol);ring.material.color.copy(pinCol);
    var a=anchors[i],b=bases[i];beam.visible=ring.visible=!!b&&FOC==null;if(b){var hgt=90;beam.scale.set(1,hgt,1);beam.position.set(a.x,a.y+hgt/2,a.z);ring.position.set(b.x,b.y+.4,b.z);}}
  const routeParent = routeEl.parentNode;
  cleanups.push(() => routeParent.appendChild(routeEl));
  setActive(0);
    const statusTimer = RM ? null : setInterval(function(){if(FOC!==null||!visible)return;phase++;if(phase<=3){if(route[phase-1])route[phase-1].classList.add('done');}else setActive((active+1)%tags.length);},1500);
  if (statusTimer !== null) cleanups.push(() => clearInterval(statusTimer));

  /* ---- click a platform: fly to its site ---- */
  var DET=[
   {k:'IoTRICs · Industrial IoT',t:'Tower · Plant room',rows:[['Chiller 2','Running',''],['Day tank level','Falling','w'],['Generator','Stopped','i'],['Level 14 · Water leak','Detected','c']],p:'Leak alert routed to the site team. Every reading sits on the model, where the equipment really is.',href:'/platforms/iotrics',go:'Explore IoTRICs',pos:[dx+58,60,dz+84],tg:[dx+2,35,dz-4]},
   {k:'EVOLTICS · EV charging',t:'Charging hub',rows:[['Charger 01','Charging',''],['Charger 02','Available',''],['Charger 03','Charging',''],['Charger 04','Faulted','c']],p:'Load balancing shares power across the sessions in progress. Fault sent to service.',href:'/platforms/evoltics',go:'Explore EVOLTICS',pos:[ex-27,9.5,ez+9],tg:[ex+2,1.8,ez-17]},
   {k:'cropifAI · Smart agriculture',t:'Farm · Irrigation',rows:[['Zones 1–2','Irrigating',''],['Zone 3 soil moisture','Low','w'],['Valve 3','Scheduled','i'],['Crop health','Normal','']],p:'Zones 1 and 2 are being watered now. Zone 3 is scheduled before sunrise, so less water is lost to evaporation.',href:'/platforms/cropifai',go:'Explore cropifAI',pos:[fx+76,22,fz+40],tg:[fx+8,2,fz+10]},
   {k:'ioGreen · Sustainability',t:'Coming soon',rows:[['Carbon footprint','Scope 1–3',''],['Carbon savings','Tracked',''],['Carbon credits','In one wallet',''],['ESG reports','Audit-ready','']],p:'ioGreen is launching soon: the same energy and building data, turned into carbon credits and ESG reports.',href:'/contact#contact-form',go:'Talk to us about ioGreen',pos:[BB.x+Math.sin(BBA)*72-Math.cos(BBA)*7.5,BB.y+.5,BB.z+Math.cos(BBA)*72+Math.sin(BBA)*7.5],tg:[BB.x-Math.cos(BBA)*7.5,BB.y-3.6,BB.z+Math.sin(BBA)*7.5]}];
  var SNAP=/[?&]snap/.test(location.search);
  var dEl=hero.querySelector('#detail');
  function focus(p){FOC=p;hero.classList.toggle('focus',p!==null);dEl.inert=p===null;beam.visible=ring.visible=false;
    plats.forEach(function(c){c.classList.toggle('on',p!==null?+c.dataset.p===p:c.dataset.p===tags[active].dataset.p)});
    if(p===null){setActive(active);return;}
    var d=DET[p];hero.querySelector('#dk').textContent=d.k;hero.querySelector('#dtt').textContent=d.t;hero.querySelector('#dp').textContent=d.p;
    hero.querySelector('#drows').innerHTML=d.rows.map(function(r){return '<div class="'+r[2]+'"><span>'+r[0]+'</span><b>'+r[1]+'</b></div>'}).join('');
    var g=hero.querySelector('#dgo');g.href=d.href;g.firstChild.textContent=d.go;
    if(mobile)cv.scrollIntoView({behavior:RM?'instant':'smooth',block:'center'});}
  plats.forEach(function(c){c.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();var p=+c.dataset.p;focus(FOC===p?null:p);},{signal})});
  hero.querySelector('#dback').addEventListener('click',function(){focus(null)},{signal});
  window.addEventListener('keydown',function(e){if(e.key==='Escape'&&FOC!==null)focus(null)},{signal});
  var fq=/[?&]focus=(\d)/.exec(location.search);if(fq&&+fq[1]<DET.length)focus(+fq[1]);

  var visible=true;
  const visibilityObserver = new IntersectionObserver(function(e){visible=e[0].isIntersecting});
  visibilityObserver.observe(stage);
  cleanups.push(() => visibilityObserver.disconnect());
  var t0=performance.now(),TL=L+240,camP=null,camT=new T.Vector3(),wantP=new T.Vector3(),wantT=new T.Vector3(),lastT=0;
  let lastDraw=-Infinity,lastShadow=-Infinity;
  const targetMs=1000/(tier==='on-demand'?24:LOW?30:60);
  let samples=0,elapsed=0,stableWindows=0;
  function adjustResolution(delta){
    // Ignore startup, background tabs and isolated stalls. Only resize the 3D buffer.
    if(!Number.isFinite(delta)||delta>1000){samples=elapsed=stableWindows=0;return;}
    elapsed+=delta;
    samples++;
    if(samples<15||elapsed<1500)return;
    const average=elapsed/samples;
    elapsed=samples=0;
    const ratio=R.getPixelRatio();
    let next=ratio;
    if(average>targetMs*1.5){
      stableWindows=0;
      next=Math.max(maxRatio*.8,ratio-.125);
    }else if(average<targetMs*1.1){
      if(++stableWindows>=3){next=Math.min(maxRatio,ratio+.125);stableWindows=0;}
    }else stableWindows=0;
    if(next!==ratio){
      R.setPixelRatio(next);
      if(POST)POST.size(W,H);
    }
  }
  function frame(now){
    if(disposed)return;
    frameId=requestAnimationFrame(frame);
    if(!visible||document.hidden||!W||!H)return;
    // Limit continuous rendering while keeping zoom transitions responsive.
    if(now-lastDraw<targetMs-1)return;
    adjustResolution(now-lastDraw);
    lastDraw=now;
    var t=RM?8:(now-t0)/1000,dt=Math.min(.1,Math.max(.001,t-lastT));lastT=t;
    if(FOC===null){var ang=.62+Math.sin(t*.045)*.12, d=mobile?980:900, hy=(mobile?300:250)+Math.sin(t*.03)*12;
      wantP.set(Math.sin(ang)*d,hy,Math.cos(ang)*d+HZ*.5);wantT.set(0,mobile?95:78,HZ*.4);}
    else{var f=DET[FOC],oa=Math.sin(t*.16)*.1,ox=f.pos[0]-f.tg[0],oz=f.pos[2]-f.tg[2],zm=mobile?1.25:1;
      wantT.set(f.tg[0],f.tg[1],f.tg[2]);wantP.set(f.tg[0]+(ox*Math.cos(oa)-oz*Math.sin(oa))*zm,f.tg[1]+(f.pos[1]-f.tg[1])*zm,f.tg[2]+(ox*Math.sin(oa)+oz*Math.cos(oa))*zm);}
    if(!camP){camP=wantP.clone();camT.copy(wantT);}
    var kk=(RM||SNAP)?1:1-Math.exp(-dt*(FOC===null?1.6:2.1));camP.lerp(wantP,kk);camT.lerp(wantT,kk);
    vo(kk);C.position.copy(camP);C.lookAt(camT);
    C.updateMatrixWorld();
    view.setFromProjectionMatrix(clip.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse));
    updateParking();
    // The sun is fixed. Refresh moving shadows more often during close-ups.
    if(now-lastShadow>=(FOC===null?100:50)){
      R.shadowMap.needsUpdate=true;
      lastShadow=now;
    }
    for(var i=0;i<fans.length;i++)fans[i].rotation.y=t*9+i;
    if(SPRAY)SPRAY(t);
    traffic(t);
    train.position.x=((t*14)%TL)-TL/2-40;
    bump.offset.set(t*.004,t*.012);
    bea.material.opacity=(t%1.6)<.8?1:.12;
    leak.material.opacity=active==0?.55+.35*Math.sin(t*4.5):0;
    chg[5].material.emissiveIntensity=.8+.6*Math.sin(t*6);
    var pu=(t*.7)%1;ring.scale.setScalar(26+pu*46);ring.material.opacity=(1-pu)*.9;beam.material.opacity=.55+.25*Math.sin(t*3);
    if(POST)POST.render(t);else R.render(S,C);
    if(firstFrame){hero.classList.remove('no3d');firstFrame=false;performance.mark('city-ready');performance.mark('city-culling-ready');}
    const left=stage.offsetLeft,top=stage.offsetTop;
    tags.forEach(function(el,i){v.copy(anchors[i]).project(C);
      var x=(v.x*.5+.5)*W+left,y=(-v.y*.5+.5)*H+top;
      if(mobile){var cd=el.lastElementChild,cw=cd.offsetWidth,lx=Math.max(12-x,Math.min(-cw/2,W-12-x-cw));el.classList.add('u');el.classList.remove('l');cd.style.left=lx+'px';}else{el.classList.remove('u');el.lastElementChild.style.left='';el.classList.toggle('l',x+290>left+W);el.classList.toggle('hi',y+90>top+H-90);}
      el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';});
  }
  frameId=requestAnimationFrame(frame);
  return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
