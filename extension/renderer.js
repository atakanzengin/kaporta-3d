/* Small, dependency-free 3D polygon renderer. All vertices are actual XYZ geometry. */
(() => {
  'use strict';
  const BODY_LABELS = {sedan:'Sedan / Liftback', hatch:'Hatchback · 5 kapı', hatch3:'Hatchback · 3 kapı', suv:'SUV / Crossover', wagon:'Station wagon', coupe:'Coupe', cabrio:'Cabrio', pickup:'Pick-up', van:'Minivan / Panelvan'};
  const config = {
    sedan:{roof:1.64, front:-.25, rear:.75, back:1.4, end:2.15},
    hatch:{roof:1.7, front:-.35, rear:1.05, back:1.77, end:1.85},
    hatch3:{roof:1.65, front:-.3, rear:1.0, back:1.77, end:1.85, two:true},
    suv:{roof:1.96, front:-.4, rear:1.18, back:1.91, end:2.12, tall:true},
    wagon:{roof:1.7, front:-.25, rear:1.45, back:2.0, end:2.2},
    coupe:{roof:1.53, front:-.25, rear:.65, back:1.5, end:2.13, two:true},
    cabrio:{roof:1.53, front:-.25, rear:.6, back:1.4, end:2.13, two:true, open:true},
    pickup:{roof:1.94, front:-.45, rear:.45, back:.72, end:2.35, bed:true},
    van:{roof:2.16, front:-.8, rear:1.55, back:2.05, end:2.18, tall:true}
  };
  function activeParts(body) {
    const c = config[body] || config.sedan;
    return KaportaParser.PARTS.filter(p=>!(c.two && /RearDoor/.test(p.id)) && !(c.open && p.id==='roof'));
  }
  function buildModel(body) {
    const names={sedan:'NormalCar1',hatch:'NormalCar2',hatch3:'NormalCar2',suv:'SUV',wagon:'SUV',coupe:'SportsCar2',cabrio:'SportsCar2',pickup:'SUV',van:'SUV'};
    const source=globalThis.KaportaModels?.[names[body]||'NormalCar1'];if(!source)return [];
    const two=['coupe','cabrio','hatch3'].includes(body),faces=[];
    const yScale=body==='wagon'?.84:body==='van'?1.16:body==='coupe'||body==='cabrio'?.96:1;
    const zScale=body==='wagon'?1.06:body==='van'?1.035:body==='pickup'?1.10:1;
    const verts=source.v.map(v=>[v[0],v[1]*yScale,v[2]*zScale]);
    const height=Math.max(...verts.map(v=>v[1]));
    const bodyMaterials=new Set(['Blue','LightBlue','White','Orange','DarkOrange','Material.007','Yellow']);
    const materialColors={Black:'#18232d',Grey:'#a3b1be',Windows:'#223c50',Headlights:'#e5f7ff',TailLights:'#ef5268'};
    const normal=v=>{const u=v[1].map((x,i)=>x-v[0][i]),w=v[2].map((x,i)=>x-v[0][i]);const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;return n.map(x=>x/l);};
    const isPaint=f=>!f[4]&&bodyMaterials.has(f[3]);
    const key=v=>v.map(x=>x.toFixed(4)).join(',');
    const adjacent=new Map();
    const normals=source.f.map(f=>normal(f.slice(0,3).map(i=>verts[i])));
    source.f.forEach((f,i)=>f.slice(0,3).forEach(id=>{const k=key(verts[id])+'|'+(isPaint(f)?'paint':f[3]);if(!adjacent.has(k))adjacent.set(k,[]);adjacent.get(k).push(normals[i]);}));
    function clip(poly,axis,value,positive){
      const out=[];for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length],da=(a.p[axis]-value)*(positive?1:-1),db=(b.p[axis]-value)*(positive?1:-1);
        if(da>=-1e-7)out.push(a);
        if((da>1e-7&&db< -1e-7)||(da< -1e-7&&db>1e-7)){
          const t=(value-a.p[axis])/(b.p[axis]-a.p[axis]);out.push({p:a.p.map((x,j)=>x+(b.p[j]-x)*t),n:a.n.map((x,j)=>x+(b.n[j]-x)*t)});
        }
      }return out;
    }
    function split(polys,axis,value){
      return polys.flatMap(poly=>{
        const lo=Math.min(...poly.map(v=>v.p[axis])),hi=Math.max(...poly.map(v=>v.p[axis]));
        if(lo>=value-1e-6||hi<=value+1e-6)return[poly];
        return[clip(poly,axis,value,true),clip(poly,axis,value,false)].filter(p=>p.length>=3);
      });
    }
    function partAt([x,y,z],n){
      const side=x<0?'left':'right',ny=Math.abs(n[1]),nx=Math.abs(n[0]);
      if(y>height*.79&&ny>.55&&Math.abs(x)<.78)return 'roof';
      if(z<-.7&&ny>.55&&Math.abs(x)<.78&&y>height*.35)return 'hood';
      if(z>.92&&ny>.5&&Math.abs(x)<.78&&y>height*.35)return 'trunk';
      if(z< -1.78&&y<height*.50)return 'frontBumper';
      if(z>1.78&&y<height*.50)return 'rearBumper';
      if(z>1.82&&nx<.5)return 'trunk';
      if(z<-.70)return side+'FrontFender';
      if(z<(two?.88:.20))return side+'FrontDoor';
      if(!two&&z<(body==='pickup'?.47:1.02))return side+'RearDoor';
      return side+'RearFender';
    }
    source.f.forEach((f,fi)=>{
      const paint=isPaint(f),mat=f[3];
      let polys=[f.slice(0,3).map(id=>{
        const p=verts[id],k=key(p)+'|'+(paint?'paint':mat),n=normals[fi];
        const ns=(adjacent.get(k)||[n]).filter(m=>m[0]*n[0]+m[1]*n[1]+m[2]*n[2]>.62);
        const avg=ns.reduce((a,b)=>a.map((x,j)=>x+b[j]),[0,0,0]),l=Math.hypot(...avg)||1;
        return{p,n:avg.map(x=>x/l)};
      })];
      if(paint){
        for(const z of [-1.78,-.70,.20,...(two?[.88]:[body==='pickup'?.47:1.02]),1.78])polys=split(polys,2,z);
        for(const x of [-.78,0,.78])polys=split(polys,0,x);
        for(const y of [height*.50,height*.79])polys=split(polys,1,y);
      }
      if(body==='cabrio'&&!f[4]){polys=split(polys,2,-.38);polys=split(polys,2,1.12);polys=split(polys,1,height*.64);}
      if(body==='pickup'&&!f[4]){polys=split(polys,2,.50);polys=split(polys,1,height*.54);}
      for(const poly of polys){
        const center=poly.reduce((a,b)=>a.map((x,j)=>x+b.p[j]/poly.length),[0,0,0]);
        if(body==='cabrio'&&center[2]>-.38&&center[2]<1.12&&center[1]>height*.64)continue;
        if(body==='pickup'&&center[2]>.50&&center[1]>height*.54)continue;
        if(body==='pickup'&&paint&&center[2]>.56&&Math.abs(normals[fi][1])>.65&&center[1]>height*.4)continue;
        let part=paint?partAt(center,normals[fi]):null;
        if(body==='cabrio'&&part==='roof')part='trunk';
        faces.push({v:poly.map(v=>v.p),normals:poly.map(v=>v.n),part,color:paint?null:materialColors[mat]||'#647788',emissive:mat==='Headlights'||mat==='TailLights',glass:mat==='Windows'});
      }
    });
    const add=(v,color,part=null)=>faces.push({v,color,part});
    if(body==='cabrio'){
      const box=(x,z,w,d,y,h,color)=>{
        const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
        add([[a,y,c],[b,y,c],[b,y+h,c],[a,y+h,c]],color);add([[a,y,e],[b,y,e],[b,y+h,e],[a,y+h,e]],color);
        add([[a,y,c],[a,y,e],[a,y+h,e],[a,y+h,c]],color);add([[b,y,c],[b,y,e],[b,y+h,e],[b,y+h,c]],color);
        add([[a,y+h,c],[b,y+h,c],[b,y+h,e],[a,y+h,e]],color);
      };
      add([[-.72,.50,-.38],[.72,.50,-.38],[.72,.50,1.12],[-.72,.50,1.12]],'#17232e');
      for(const x of [-.37,.37]){box(x,.10,.48,.13,.55,.34,'#5d443c');box(x,.10,.25,.11,.88,.15,'#795b4f');box(x,-.14,.48,.42,.53,.09,'#654b40');}
      box(0,.86,1.20,.18,.55,.25,'#493a36');
    }
    if(body==='pickup'){
      const y=height*.52;
      add([[-.75,.55,.52],[.75,.55,.52],[.75,.55,2.18],[-.75,.55,2.18]],'#24313c');
      for(const s of [-1,1])add([[s*.75,.55,.52],[s*.75,y,.52],[s*.75,y,2.18],[s*.75,.55,2.18]],'#344450');
      add([[-.75,.55,.51],[.75,.55,.51],[.75,height*.92,.51],[-.75,height*.92,.51]],null,'trunk');
      add([[-.58,y+.12,.517],[.58,y+.12,.517],[.58,height*.85,.517],[-.58,height*.85,.517]],'#263f52');
    }
    return faces;
  }

  class Viewer {
    constructor(canvas, onSelect) {
      this.canvas=canvas; this.gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false});this.ctx=this.gl?null:canvas.getContext('2d');this.onSelect=onSelect;
      if(this.gl)this.initGL();
      this.yaw=-.72;this.pitch=.32;this.zoom=1;this.selected=null;this.highlightStatus=null;this.states={};this.body='sedan';this.mesh=buildModel(this.body);this.drawn=[];
      canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','3D araç şeması. Sürükleyerek veya yön tuşlarıyla döndürün. Parça bilgileri aşağıdaki listede.');
      this.resize=new ResizeObserver(()=>this.draw());this.resize.observe(canvas);
      canvas.addEventListener('pointerdown',e=>{this.drag={x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);});
      canvas.addEventListener('pointermove',e=>{
        if(!this.drag) return;
        const d=this.drag; if(Math.hypot(e.clientX-d.ox,e.clientY-d.oy)>4)d.moved=true;
        this.yaw+=(e.clientX-d.x)*.011;this.pitch=Math.max(-.25,Math.min(1.35,this.pitch+(e.clientY-d.y)*.008));d.x=e.clientX;d.y=e.clientY;this.draw();
      });
      canvas.addEventListener('pointerup',e=>{if(this.drag&&!this.drag.moved)this.pick(e);this.drag=null;});
      canvas.addEventListener('pointercancel',()=>{this.drag=null;});
      canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoomBy(-e.deltaY*.001);},{passive:false});
      canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();this.yaw+=e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0;this.pitch=Math.max(-.25,Math.min(1.35,this.pitch+(e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0)));this.draw();});
    }
    update(body,states) {if(this.body!==body){this.body=body;this.mesh=buildModel(body);}this.states=states;this.draw();}
    view(name) {const views={front:[-.72,.32],rear:[2.42,.32],left:[-Math.PI/2,.12],right:[Math.PI/2,.12],top:[0,1.35]};[this.yaw,this.pitch]=views[name]||views.front;this.zoom=1;this.draw();}
    zoomBy(amount){this.zoom=Math.max(.75,Math.min(1.5,this.zoom+amount));this.draw();}
    resetView(){this.selected=null;this.highlightStatus=null;this.view('front');}
    select(id){this.selected=id;this.draw();}
    highlight(status){this.highlightStatus=status;this.selected=null;this.draw();}
    faceColor(face){
      const status=this.states[face.part]||'unknown';
      const color=face.color||KaportaParser.STATUSES[status].color;
      const matches=face.part&&status===this.highlightStatus;
      const dimmed=this.highlightStatus&&!matches;
      return color.slice(1).match(/../g).map(hex=>{
        const value=parseInt(hex,16)/255;
        if(dimmed)return value*.24;
        if(matches)return Math.min(1,value*1.12+.06);
        return value;
      });
    }
    project([x,y,z],w,h){
      const a=this.yaw,p=this.pitch;
      const rx=x*Math.cos(a)+z*Math.sin(a),rz=-x*Math.sin(a)+z*Math.cos(a);
      const ry=(y-.9)*Math.cos(p)+rz*Math.sin(p),depth=-(y-.9)*Math.sin(p)+rz*Math.cos(p);
      const scale=Math.min(w/5.5,h/3.4)*this.zoom*7/(7+depth);
      return {x:w/2+rx*scale,y:h*.46-ry*scale,z:depth};
    }
    initGL(){
      const gl=this.gl;
      const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
      const vs=shader(gl.VERTEX_SHADER,`
        attribute vec3 a_position;attribute vec3 a_color;attribute vec3 a_normal;attribute vec2 a_material;
        uniform vec2 u_size;uniform highp vec3 u_view;varying vec3 v_color;varying vec3 v_normal;varying vec3 v_position;varying vec2 v_material;
        void main(){
          float a=u_view.x,p=u_view.y;
          float rx=a_position.x*cos(a)+a_position.z*sin(a);
          float rz=-a_position.x*sin(a)+a_position.z*cos(a);
          float ry=(a_position.y-.9)*cos(p)+rz*sin(p);
          float depth=-(a_position.y-.9)*sin(p)+rz*cos(p);
          float r=7.+depth;
          float k=min(u_size.x/5.5,u_size.y/3.4)*u_view.z*7.;
          gl_Position=vec4(rx*k*2./u_size.x,ry*k*2./u_size.y+.08*r,21./19.*r-40./19.,r);
          v_color=a_color;v_normal=a_normal;v_position=a_position;v_material=a_material;
        }`);
      const fs=shader(gl.FRAGMENT_SHADER,`
        precision mediump float;
        uniform highp vec3 u_view;varying vec3 v_color;varying vec3 v_normal;varying vec3 v_position;varying vec2 v_material;
        void main(){
          vec3 camera=vec3(sin(u_view.x)*cos(u_view.y),sin(u_view.y),-cos(u_view.x)*cos(u_view.y))*7.+vec3(0.,.9,0.);
          vec3 V=normalize(camera-v_position),N=normalize(v_normal);if(dot(N,V)<0.)N=-N;
          vec3 L=normalize(vec3(-3.,5.,-4.)),F=normalize(vec3(4.,3.,2.));
          float diffuse=.38+.53*max(dot(N,L),0.)+.18*max(dot(N,F),0.)+.07*max(N.y,0.);
          vec3 R=reflect(-V,N);float spec=pow(max(dot(N,normalize(L+V)),0.),44.);
          float softbox=pow(max(1.-abs(R.y-.55)*2.5,0.),5.);
          float fresnel=pow(1.-max(dot(N,V),0.),3.);
          vec3 base=pow(v_color,vec3(2.2));
          vec3 lit=base*diffuse+(spec*.6+softbox*.14+fresnel*.10)*v_material.x*vec3(.85,.94,1.);
          lit=mix(lit,base*1.4,v_material.y);
          gl_FragColor=vec4(pow(clamp(lit,0.,1.),vec3(.4545)),1.);
        }`);
      const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.deleteShader(vs);gl.deleteShader(fs);this.program=program;this.buffer=gl.createBuffer();
      this.locations={position:gl.getAttribLocation(program,'a_position'),color:gl.getAttribLocation(program,'a_color'),normal:gl.getAttribLocation(program,'a_normal'),material:gl.getAttribLocation(program,'a_material'),size:gl.getUniformLocation(program,'u_size'),view:gl.getUniformLocation(program,'u_view')};
      this.canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
      this.canvas.addEventListener('webglcontextrestored',()=>{this.initGL();this.gpuSignature='';this.draw();});
    }
    uploadGeometry(){
      const gl=this.gl,sums=new Map(),normals=[];
      const key=(f,v)=>(f.part||'')+'|'+(f.color||'')+'|'+v.map(x=>x.toFixed(4)).join(',');
      for(const f of this.mesh){
        const a=f.v[0],b=f.v[1],c=f.v[2],u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
        let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
        const length=Math.hypot(...n)||1;n=n.map(x=>x/length);
        const center=f.v.reduce((p,v)=>p.map((x,i)=>x+v[i]/f.v.length),[0,0,0]);
        if(n[0]*center[0]+n[1]*(center[1]-.6)+n[2]*center[2]*.15<0)n=n.map(x=>-x);
        normals.push(n);
        for(const vertex of f.v){const k=key(f,vertex),old=sums.get(k)||[0,0,0];sums.set(k,old.map((x,i)=>x+n[i]));}
      }
      const vertices=[];
      this.mesh.forEach((f,fi)=>{
        const base=this.faceColor(f);
        const dimmed=this.highlightStatus&&(!f.part||this.states[f.part]!==this.highlightStatus);
        const vertex=(v,index)=>{
          const n=f.normals?.[index]||(f.edge?normals[fi]:sums.get(key(f,v))),len=Math.hypot(...n)||1;
          const highlight=f.part&&f.part===this.selected?.10:0;
          return [...v,...base.map(x=>Math.min(1,x+highlight)),...n.map(x=>x/len),dimmed?.05:f.glass?.95:f.color?.3:.65,dimmed?0:f.emissive?.85:0];
        };
        const first=vertex(f.v[0],0);
        for(let j=1;j<f.v.length-1;j++)vertices.push(...first,...vertex(f.v[j],j),...vertex(f.v[j+1],j+1));
      });
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);this.vertexCount=vertices.length/11;
    }
    drawGL(){
      const r=this.canvas.getBoundingClientRect(),w=r.width,h=r.height;if(!w||!h)return;
      const dpr=Math.min(devicePixelRatio||1,2),gl=this.gl;
      if(this.canvas.width!==Math.round(w*dpr)||this.canvas.height!==Math.round(h*dpr)){this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);}
      gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
      const sig=this.body+JSON.stringify(this.states)+this.selected+this.highlightStatus;
      if(sig!==this.gpuSignature){this.uploadGeometry();this.gpuSignature=sig;}
      gl.useProgram(this.program);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
      const l=this.locations;gl.enableVertexAttribArray(l.position);gl.vertexAttribPointer(l.position,3,gl.FLOAT,false,44,0);gl.enableVertexAttribArray(l.color);gl.vertexAttribPointer(l.color,3,gl.FLOAT,false,44,12);
      gl.enableVertexAttribArray(l.normal);gl.vertexAttribPointer(l.normal,3,gl.FLOAT,false,44,24);gl.enableVertexAttribArray(l.material);gl.vertexAttribPointer(l.material,2,gl.FLOAT,false,44,36);
      gl.uniform2f(l.size,w,h);gl.uniform3f(l.view,this.yaw,this.pitch,this.zoom);gl.drawArrays(gl.TRIANGLES,0,this.vertexCount);
      this.drawn=this.mesh.map(f=>({...f,points:f.v.map(v=>this.project(v,w,h))}));
    }
    draw(){if(this.gl){this.drawGL();return;}
      const rect=this.canvas.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
      const dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=w*dpr;this.canvas.height=h*dpr;
      const ctx=this.ctx;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      const g=ctx.createRadialGradient(w*.52,h*.40,5,w/2,h*.5,w*.65);g.addColorStop(0,'#2b4055');g.addColorStop(.6,'#182738');g.addColorStop(1,'#111b2a');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      // Soft contact shadow follows the same ground plane as the car.
      for(let ring=12;ring>=1;ring--){
        ctx.beginPath();for(let i=0;i<=64;i++){const a=i*Math.PI*2/64,p=this.project([Math.cos(a)*(.48+ring*.055),.025,Math.sin(a)*(1.6+ring*.075)],w,h);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);}ctx.closePath();ctx.fillStyle='#02081208';ctx.fill();
      }
      ctx.strokeStyle='#9cbad00a';ctx.lineWidth=.7;
      for(const radius of [2.5,2.7]){ctx.beginPath();for(let i=0;i<=80;i++){const a=i*Math.PI*2/80,p=this.project([Math.cos(a)*radius,.015,Math.sin(a)*radius],w,h);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);}ctx.stroke();}
      const faces=this.mesh.map(f=>({...f,points:f.v.map(v=>this.project(v,w,h))})).sort((a,b)=>b.points.reduce((s,p)=>s+p.z,0)/b.points.length-a.points.reduce((s,p)=>s+p.z,0)/a.points.length);
      this.drawn=[];
      for(const f of faces){
        const base=this.faceColor(f);
        const a=f.v[0],b=f.v[1],c=f.v[2];const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const len=Math.hypot(...n)||1;
        const highlighted=f.part && f.part===this.selected;
        const light=.60+.27*Math.abs(n[1]/len)+.14*Math.abs((n[0]*.5+n[1]*.65+n[2]*.45)/len);
        const specular=f.color||this.highlightStatus?0:9*Math.pow(Math.abs((n[1]*.95+n[2]*.24)/len),12);
        const rgb=base.map(x=>Math.min(255,Math.round(x*255*light+specular+(highlighted?24:0))));
        ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
        ctx.fillStyle=`rgb(${rgb.join(',')})`;ctx.fill();
        // Same-colour seams hide tessellation; only actual window surrounds have outlines.
        ctx.strokeStyle=f.edge?(highlighted?'#e8f6ff':'#172637'):ctx.fillStyle;ctx.lineWidth=f.edge?.8:.45;ctx.stroke();
        this.drawn.push(f);
      }
      ctx.fillStyle='#718299';ctx.font='10px system-ui';ctx.textAlign='left';ctx.fillText('3D · '+BODY_LABELS[this.body],14,h-14);
    }
    pick(e){
      const r=this.canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      // Perspective-correct depth test: a hidden panel can never win a click.
      let nearest=Infinity,hit=null;
      for(const f of this.drawn)for(let i=1;i<f.points.length-1;i++){
        const [a,b,c]=[f.points[0],f.points[i],f.points[i+1]];
        const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<1e-8)continue;
        const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/den;
        const v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/den,t=1-u-v;
        if(u<0||v<0||t<0)continue;
        const depth=1/(u/(7+a.z)+v/(7+b.z)+t/(7+c.z));
        if(depth<nearest){nearest=depth;hit=f;}
      }
      if(hit?.part){this.select(hit.part);this.onSelect(hit.part);}
    }
    destroy(){this.resize.disconnect();if(this.gl){this.gl.deleteBuffer(this.buffer);this.gl.deleteProgram(this.program);}}
  }
  globalThis.Kaporta3D={Viewer,buildModel,activeParts,BODY_LABELS};
})();
