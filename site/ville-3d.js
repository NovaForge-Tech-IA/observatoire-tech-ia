"use strict";

(() => {
  const canvas = document.getElementById("city-3d");
  const svg = document.querySelector(".cityview > svg");
  const status = document.getElementById("city-view-status");
  const button3d = document.getElementById("city-view-3d");
  const button2d = document.getElementById("city-view-2d");
  if (!canvas || !svg || !status || !button3d || !button2d) return;

  const labels = {
    fr: { three: "Vue 3D", two: "Vue 2D", ready: "Ville 3D interactive : fais glisser pour tourner la vue.", fallback: "La 3D n'est pas disponible sur cet appareil. La vue 2D reste active.", twoActive: "Vue 2D isométrique active.", canvas: "Ville virtuelle en trois dimensions, vue isométrique." },
    en: { three: "3D view", two: "2D view", ready: "Interactive 3D city: drag to rotate the view.", fallback: "3D is unavailable on this device. The 2D view remains available.", twoActive: "Isometric 2D view active.", canvas: "Three-dimensional virtual city, isometric view." },
    es: { three: "Vista 3D", two: "Vista 2D", ready: "Ciudad 3D interactiva: arrastra para girar la vista.", fallback: "La vista 3D no está disponible en este dispositivo. La vista 2D sigue activa.", twoActive: "Vista isométrica 2D activa.", canvas: "Ciudad virtual tridimensional, vista isométrica." },
    de: { three: "3D-Ansicht", two: "2D-Ansicht", ready: "Interaktive 3D-Stadt: ziehen, um die Ansicht zu drehen.", fallback: "3D ist auf diesem Gerät nicht verfügbar. Die 2D-Ansicht bleibt aktiv.", twoActive: "Isometrische 2D-Ansicht aktiv.", canvas: "Virtuelle dreidimensionale Stadt in isometrischer Ansicht." },
    pt: { three: "Vista 3D", two: "Vista 2D", ready: "Cidade 3D interativa: arrasta para rodar a vista.", fallback: "A vista 3D não está disponível neste dispositivo. A vista 2D continua disponível.", twoActive: "Vista isométrica 2D ativa.", canvas: "Cidade virtual tridimensional, vista isométrica." },
    ar: { three: "عرض ثلاثي الأبعاد", two: "عرض ثنائي الأبعاد", ready: "مدينة ثلاثية الأبعاد تفاعلية: اسحب لتدوير العرض.", fallback: "العرض ثلاثي الأبعاد غير متاح على هذا الجهاز. يظل العرض ثنائي الأبعاد متاحاً.", twoActive: "العرض المتساوي القياس ثنائي الأبعاد نشط.", canvas: "مدينة افتراضية ثلاثية الأبعاد بمنظور متساوي القياس." },
    zh: { three: "3D 视图", two: "2D 视图", ready: "交互式 3D 城市：拖动以旋转视角。", fallback: "此设备不支持 3D 视图，仍可使用 2D 视图。", twoActive: "等距 2D 视图已启用。", canvas: "等距视角的三维虚拟城市。" }
  };
  const t = (key) => (labels[document.documentElement.lang] || labels.fr)[key] || labels.fr[key];
  function showFallback(){
    canvas.hidden=true;
    svg.hidden=false;
    button3d.disabled=true;
    button2d.disabled=true;
    button3d.textContent=t("three");
    button2d.textContent=t("two");
    status.textContent=t("fallback");
    const fallbackLanguageObserver=new MutationObserver(()=>{
      button3d.textContent=t("three");
      button2d.textContent=t("two");
      status.textContent=t("fallback");
    });
    fallbackLanguageObserver.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  }
  button3d.textContent = t("three");
  button2d.textContent = t("two");
  canvas.setAttribute("aria-label", t("canvas"));

  const gl = canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "low-power" });
  if (!gl) {
    showFallback();
    return;
  }

  const vertexSource = "attribute vec3 aPosition; attribute vec3 aColor; uniform mat4 uMatrix; varying vec3 vColor; void main(){ gl_Position=uMatrix*vec4(aPosition,1.0); vColor=aColor; }";
  const fragmentSource = "precision mediump float; varying vec3 vColor; void main(){ gl_FragColor=vec4(vColor,1.0); }";
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      throw new Error("shader_compile_failed");
    }
    return shader;
  }

  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("program_link_failed");
  } catch (_) {
    showFallback();
    return;
  }

  const vertices = [];
  const faceData = [
    [[0,0,1],[1,0,1],[1,1,1],[0,0,1],[1,1,1],[0,1,1]],
    [[1,0,0],[0,0,0],[0,1,0],[1,0,0],[0,1,0],[1,1,0]],
    [[0,0,0],[0,0,1],[0,1,1],[0,0,0],[0,1,1],[0,1,0]],
    [[1,0,1],[1,0,0],[1,1,0],[1,0,1],[1,1,0],[1,1,1]],
    [[0,1,1],[1,1,1],[1,1,0],[0,1,1],[1,1,0],[0,1,0]],
    [[0,0,0],[1,0,0],[1,0,1],[0,0,0],[1,0,1],[0,0,1]]
  ];
  const shades = [1.0,0.78,0.86,0.9,1.12,0.62];
  function box(x,y,z,w,h,d,color) {
    for (let face=0; face<6; face++) {
      for (const point of faceData[face]) {
        const px=x+(point[0]-.5)*w;
        const py=y+(point[1]-.5)*h;
        const pz=z+(point[2]-.5)*d;
        const shade=shades[face];
        vertices.push(px,py,pz,Math.min(1,color[0]*shade),Math.min(1,color[1]*shade),Math.min(1,color[2]*shade));
      }
    }
  }

  // Sol, axes routiers et quatre quartiers : géométrie volontairement simple pour les mobiles.
  box(0,-0.22,0,11,0.18,11,[0.65,0.78,0.68]);
  box(0,-0.105,0,1.05,0.025,11,[0.83,0.85,0.82]);
  box(0,-0.095,0,11,0.025,1.05,[0.83,0.85,0.82]);
  const districts = [
    {x:-2.65,z:-2.65,c:[0.54,0.68,0.59]},
    {x:2.65,z:-2.65,c:[0.72,0.66,0.51]},
    {x:-2.65,z:2.65,c:[0.46,0.68,0.51]},
    {x:2.65,z:2.65,c:[0.49,0.62,0.73]}
  ];
  districts.forEach((district,index) => {
    const offsets = index===0 ? [[-0.8,-0.7,0.8,1.8],[0.65,-0.55,0.85,1.25],[0.1,0.75,0.8,2.25]] :
      index===1 ? [[-0.7,-0.5,1.1,1.05],[0.7,0.4,1.2,1.55],[0.5,-0.75,0.8,0.8]] :
      index===2 ? [[-0.8,-0.65,0.8,0.7],[0.65,0.65,0.75,1.0]] :
      [[-0.65,-0.55,0.8,1.25],[0.65,0.55,0.9,1.0]];
    offsets.forEach(([ox,oz,width,height]) => {
      box(district.x+ox,height/2-0.08,district.z+oz,width,height,0.8,district.c);
      box(district.x+ox,height+0.02,district.z+oz,width+0.06,0.08,0.86,[0.84,0.88,0.84]);
    });
  });
  // Petits arbres géométriques dans le quartier vert.
  [[-3.8,2.3],[-2.8,3.8],[-1.6,2.7],[-3.4,4.0]].forEach(([x,z])=>{
    box(x,0.12,z,0.16,0.55,0.16,[0.43,0.31,0.2]);
    box(x,0.62,z,0.68,0.78,0.68,[0.22,0.48,0.31]);
  });

  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  const stride=6*4;
  const position=gl.getAttribLocation(program,"aPosition");
  const color=gl.getAttribLocation(program,"aColor");
  const matrixLocation=gl.getUniformLocation(program,"uMatrix");
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0.88,0.93,0.89,1);

  function normalize(v){const n=Math.hypot(v[0],v[1],v[2])||1;return v.map(x=>x/n);}
  function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
  function perspective(fov,aspect,near,far){
    const f=1/Math.tan(fov/2),nf=1/(near-far);
    return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);
  }
  function lookAt(eye,center,up){
    const z=normalize([eye[0]-center[0],eye[1]-center[1],eye[2]-center[2]]);
    const x=normalize(cross(up,z)),y=cross(z,x);
    return new Float32Array([
      x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,
      -dot(x,eye),-dot(y,eye),-dot(z,eye),1
    ]);
  }
  function multiply(a,b){
    const out=new Float32Array(16);
    for(let column=0;column<4;column++)for(let row=0;row<4;row++){
      out[column*4+row]=a[row]*b[column*4]+a[4+row]*b[column*4+1]+a[8+row]*b[column*4+2]+a[12+row]*b[column*4+3];
    }
    return out;
  }

  let angle=-0.42,dragging=false,lastX=0,lastFrame=0,frameId=0,visible=true;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function resize(){
    const rect=canvas.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio||1,1.5);
    const width=Math.max(1,Math.floor(rect.width*dpr)),height=Math.max(1,Math.floor(rect.height*dpr));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  }
  function scheduleDraw(){
    if(visible&&!canvas.hidden&&!frameId)frameId=requestAnimationFrame(draw);
  }
  function draw(time){
    frameId=0;
    if(!visible||canvas.hidden)return;
    if(time-lastFrame<33){frameId=requestAnimationFrame(draw);return;}
    const delta=lastFrame?Math.min((time-lastFrame)/1000,0.06):0;
    lastFrame=time;
    if(!dragging&&!reduced)angle+=delta*0.12;
    resize();
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position,3,gl.FLOAT,false,stride,0);
    gl.enableVertexAttribArray(color);
    gl.vertexAttribPointer(color,3,gl.FLOAT,false,stride,12);
    const projection=perspective(Math.PI/4,canvas.width/canvas.height,0.1,80);
    const view=lookAt([Math.sin(angle)*13,10,Math.cos(angle)*13],[0,0.4,0],[0,1,0]);
    gl.uniformMatrix4fv(matrixLocation,false,multiply(projection,view));
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/6);
    if(!reduced)frameId=requestAnimationFrame(draw);
  }
  function setView(mode){
    const use3d=mode==="3d";
    canvas.hidden=!use3d;
    svg.hidden=use3d;
    button3d.setAttribute("aria-pressed",String(use3d));
    button2d.setAttribute("aria-pressed",String(!use3d));
    status.textContent=use3d?t("ready"):t("twoActive");
    if(use3d){lastFrame=0;scheduleDraw();}
  }
  button3d.addEventListener("click",()=>setView("3d"));
  button2d.addEventListener("click",()=>setView("2d"));
  canvas.tabIndex=0;
  canvas.addEventListener("keydown",event=>{
    if(event.key==="ArrowLeft"||event.key==="ArrowRight"){
      event.preventDefault();
      angle+=(event.key==="ArrowLeft"?-1:1)*0.12;
      scheduleDraw();
    }
  });
  canvas.addEventListener("pointerdown",event=>{dragging=true;lastX=event.clientX;canvas.setPointerCapture(event.pointerId);});
  canvas.addEventListener("pointermove",event=>{if(!dragging)return;angle+=(event.clientX-lastX)*0.008;lastX=event.clientX;scheduleDraw();});
  function endDrag(){dragging=false;}
  canvas.addEventListener("pointerup",endDrag);
  canvas.addEventListener("pointercancel",endDrag);
  canvas.addEventListener("lostpointercapture",endDrag);
  document.addEventListener("visibilitychange",()=>{
    visible=!document.hidden;lastFrame=0;
    if(visible&&!canvas.hidden&&!frameId)frameId=requestAnimationFrame(draw);
    if(!visible&&frameId){cancelAnimationFrame(frameId);frameId=0;}
  });
  if("ResizeObserver" in window)new ResizeObserver(()=>{if(!canvas.hidden){resize();scheduleDraw();}}).observe(canvas);
  window.addEventListener("resize",()=>{if(!canvas.hidden){resize();scheduleDraw();}});
  canvas.addEventListener("webglcontextlost",event=>{
    event.preventDefault();
    if(frameId)cancelAnimationFrame(frameId);
    frameId=0;
    canvas.hidden=true;svg.hidden=false;
    button3d.disabled=true;
    button3d.setAttribute("aria-pressed","false");
    button2d.setAttribute("aria-pressed","true");
    status.textContent=t("fallback");
  });
  const refreshLanguage=()=>{
    button3d.textContent=t("three");
    button2d.textContent=t("two");
    canvas.setAttribute("aria-label",t("canvas"));
    status.textContent=button3d.disabled?t("fallback"):(canvas.hidden?t("twoActive"):t("ready"));
  };
  window.addEventListener("languagechange",refreshLanguage);
  const languageObserver=new MutationObserver(refreshLanguage);
  languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  button3d.disabled=false;
  button2d.disabled=false;
  setView("3d");
})();
