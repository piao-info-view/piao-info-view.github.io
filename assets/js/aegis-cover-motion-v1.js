/* Aegis / Claude IP audit — decorative motion, no network or system access. */
(() => {
  'use strict';
  const elements = [...document.querySelectorAll('[data-aegis-cover]')];
  if (!elements.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const states = [];
  let raf = 0, previous = 0;
  const orange = a => `rgba(255,155,87,${a})`;
  const white = a => `rgba(239,230,215,${a})`;
  const tau = Math.PI * 2;
  const shield = [[0,-168],[128,-120],[128,-1],[117,55],[88,105],[43,150],[0,178],[-43,150],[-88,105],[-117,55],[-128,-1],[-128,-120],[0,-168]];

  function line(g, points, stroke, width = 1) {
    g.beginPath();points.forEach((p,i) => i ? g.lineTo(...p) : g.moveTo(...p));
    g.strokeStyle = stroke;g.lineWidth = width;g.stroke();
  }
  function text(g, value, x, y, color = white(.6), size = 12, align = 'left') {
    g.font = `${size}px ui-monospace,Consolas,monospace`;g.fillStyle = color;
    g.textAlign = align;g.fillText(value,x,y);
  }
  function box(g,x,y,w,h,alpha=.22) {
    g.fillStyle='#101011';g.fillRect(x,y,w,h);g.strokeStyle=orange(alpha);g.lineWidth=1;g.strokeRect(x,y,w,h);
  }
  function render(s,t) {
    if (!s.w || !s.h) return;
    const g=s.g;g.setTransform(s.dpr,0,0,s.dpr,0,0);g.clearRect(0,0,s.w,s.h);
    const scale=Math.min(s.w/960,s.h/640);
    g.save();g.translate(s.w/2,s.h/2);g.scale(scale,scale);g.translate(-480,-320);
    g.fillStyle='#0d0d0f';g.fillRect(0,0,960,640);
    for(let x=0;x<=960;x+=48)line(g,[[x,0],[x,640]],white(.035));
    for(let y=0;y<=640;y+=48)line(g,[[0,y],[960,y]],white(.035));
    text(g,'AEGIS / CLAUDE.IP',42,48,orange(.88),14);
    text(g,'LOCAL AUDIT',918,48,white(.4),11,'right');
    const yaw=Math.sin(t*.55)*.18+s.mx*.08, pitch=Math.sin(t*.42)*.045+s.my*.035;
    function project(x,y,z=0){const xx=x*Math.cos(yaw)+z*Math.sin(yaw),zz=-x*Math.sin(yaw)+z*Math.cos(yaw),yy=y*Math.cos(pitch)-zz*Math.sin(pitch),k=800/(800-zz);return[480+xx*k,304+yy*k];}

    // Separate depth planes keep the shield dimensional as it turns.
    for(let i=3;i>0;i--)line(g,shield.map(([x,y])=>project(x,y,-i*11)),orange(.07+i*.018));
    const front=shield.map(([x,y])=>project(x,y));
    g.beginPath();front.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();
    const gradient=g.createLinearGradient(0,140,0,500);gradient.addColorStop(0,orange(.11));gradient.addColorStop(1,orange(.01));g.fillStyle=gradient;g.fill();g.strokeStyle=orange(.74);g.stroke();
    line(g,shield.map(([x,y])=>project(x*.84,y*.86)),orange(.23));
    g.save();g.beginPath();front.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.clip();
    const scan=148+((t*.19)%1)*330;
    const scanGradient=g.createLinearGradient(0,scan-25,0,scan+3);scanGradient.addColorStop(0,orange(0));scanGradient.addColorStop(1,orange(.19));g.fillStyle=scanGradient;g.fillRect(320,scan-25,320,28);
    line(g,[[326,scan],[634,scan]],orange(.66));
    for(let i=0;i<7;i++)line(g,[[365+i*38,149],[365+i*38,471]],orange(.035));
    g.restore();

    // Orbit ticks and scan markers are illustrative, never a live test result.
    for(let i=0;i<48;i++){
      const angle=i*tau/48+t*.12,a=.1+.3*Math.pow((Math.sin(t*1.2-i*.23)+1)/2,3);
      line(g,[[480+69*Math.cos(angle),304+69*Math.sin(angle)],[480+76*Math.cos(angle),304+76*Math.sin(angle)]],orange(a),i%4?1:2);
    }
    line(g,[[453,302],[474,323],[514,280]],orange(.94),4);
    text(g,'AUDIT',480,356,white(.7),11,'center');

    const nodes=[{x:119,y:207,w:152,h:64,label:'LOCAL IPv4',small:'6 READ SURFACES',to:project(-128,-82)},
      {x:689,y:207,w:152,h:64,label:'CLAUDE.EXE',small:'PATH / VERSION',to:project(128,-82)},
      {x:119,y:380,w:152,h:64,label:'RULE SCOPE',small:'APP / ADAPTERS',to:project(-115,72)},
      {x:689,y:380,w:152,h:64,label:'LOCAL REPORT',small:'REDACTED JSON',to:project(115,72)}];
    nodes.forEach((n,i)=>{
      const isLeft=n.x<480,from=[isLeft?n.x+n.w:n.x,n.y+n.h/2],to=n.to;
      line(g,[from,[isLeft?305:655,from[1]],to],orange(.23));
      const phase=(t*.26+i*.21)%1,px=from[0]+(to[0]-from[0])*phase,py=from[1]+(to[1]-from[1])*phase;
      g.fillStyle=orange(.95);g.fillRect(px-2,py-2,4,4);
      const pulse=.22+.18*(Math.sin(t*1.1+i)+1)/2;box(g,n.x,n.y,n.w,n.h,pulse);
      text(g,n.label,n.x+14,n.y+26,white(.86),13);text(g,n.small,n.x+14,n.y+46,orange(.61),9);
    });
    const stages=['READ SURFACES','CHECK RULE SCOPE','WRITE EVIDENCE'];
    for(let i=0;i<3;i++){
      const active=Math.floor(t/2.5)%3===i;const x=254+i*154;
      g.fillStyle=active?orange(.88):white(.18);g.fillRect(x,542,118,2);
      text(g,stages[i],x+59,565,active?orange(.86):white(.35),9,'center');
    }
    text(g,'INSPECT / VERIFY / REPORT',42,608,white(.44),10);
    text(g,'SKILL 1.0.0 · SCHEMATIC',918,608,orange(.51),10,'right');
    g.restore();
    s.el.dataset.aegisMotion='ready';s.el.dataset.aegisFrames=String(++s.frames);
    if(s.image&&!s.image.hidden)s.image.hidden=true;
  }
  function needsFrames(){return !document.hidden&&!reduced.matches&&states.some(s=>s.visible&&s.w&&s.h);}
  function loop(now){raf=0;if(!needsFrames())return;if(now-previous>=32){previous=now;for(const s of states)if(s.visible)render(s,now/1000);}raf=requestAnimationFrame(loop);}
  function schedule(){if(needsFrames()&&!raf)raf=requestAnimationFrame(loop);else if(!needsFrames()&&raf){cancelAnimationFrame(raf);raf=0;}}
  for(const el of elements){
    const canvas=el.querySelector('canvas');if(!canvas)continue;
    const g=canvas.getContext('2d');if(!g)continue;
    const s={el,canvas,g,image:el.querySelector('img'),w:0,h:0,dpr:1,mx:0,my:0,visible:false,frames:0};states.push(s);
    function resize(){const r=el.getBoundingClientRect();s.w=r.width;s.h=r.height;s.dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(s.w*s.dpr));canvas.height=Math.max(1,Math.round(s.h*s.dpr));render(s,reduced.matches?2.8:performance.now()/1000);schedule();}
    new ResizeObserver(resize).observe(el);
    new IntersectionObserver(entries=>{s.visible=entries[0].isIntersecting;schedule();},{rootMargin:'80px'}).observe(el);
    el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();s.mx=(e.clientX-r.left)/r.width-.5;s.my=(e.clientY-r.top)/r.height-.5;},{passive:true});
    el.addEventListener('pointerleave',()=>{s.mx=s.my=0;},{passive:true});resize();
  }
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',()=>{for(const s of states)render(s,2.8);schedule();});
})();
