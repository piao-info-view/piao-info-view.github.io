/* 木智利 / NODE.RELAY — independent cover; no shared renderer changes. */
(() => {
  'use strict';
  const els = [...document.querySelectorAll('.cover[data-cv="vultr-v2rayn"]')];
  if (!els.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const states = new Set();
  let raf = 0, last = 0;
  const orange = a => `rgba(48,136,143,${a})`;
  const white = a => `rgba(30,32,34,${a})`;
  const tau = Math.PI * 2;

  function polygon(g, points, fill, stroke, width = 1.5) {
    g.beginPath();
    points.forEach(([x,y], i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
    g.closePath();
    if (fill) { g.fillStyle=fill; g.fill(); }
    if (stroke) { g.strokeStyle=stroke; g.lineWidth=width; g.stroke(); }
  }
  function line(g, points, color, width=1.5) {
    g.strokeStyle=color; g.lineWidth=width; g.beginPath();
    points.forEach(([x,y],i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
    g.stroke();
  }
  function point(g,x,y,r,color) {
    g.fillStyle=color; g.fillRect(x-r,y-r,r*2,r*2);
  }
  function orbit(a) {
    const x=Math.cos(a)*355, y=Math.sin(a)*138, rotation=-.22;
    return [600+x*Math.cos(rotation)-y*Math.sin(rotation),
      414+x*Math.sin(rotation)+y*Math.cos(rotation)];
  }
  function arc(g,from,to,color) {
    const points=[];
    for(let i=0;i<=100;i++) points.push(orbit(from+(to-from)*i/100));
    line(g,points,color,1.7);
  }
  function tray(g,dy,t,index) {
    const A=[467,269+dy],B=[659,308+dy],C=[659,372+dy],D=[467,333+dy];
    const E=[546,224+dy],F=[738,263+dy],G=[738,327+dy];
    polygon(g,[A,E,F,B],'#ebedef',white(.32));
    polygon(g,[B,F,G,C],'#eff1f3',white(.35));
    polygon(g,[A,B,C,D],'#e9ebec',white(.7));
    // Dither on the top plane echoes the original site's fine point fields.
    for(let i=1;i<18;i++) for(let j=1;j<7;j++) {
      const u=i/18,v=j/7;
      point(g,A[0]+192*u+79*v,A[1]+39*u-45*v,.85,
        white(((i*7+j*11+index)%5===0)?.35:.12));
    }
    // Vent perforations follow the front panel's perspective.
    for(let i=0;i<17;i++) for(let j=0;j<4;j++) {
      const x=484+i*6.9,y=291+dy+i*1.4+j*7.4;
      point(g,x,y,.95,white(.32+(i%4===0?.16:0)));
    }
    const light=.62+.32*Math.sin(t*1.5-index*.9);
    point(g,635,335+dy,3.1,orange(light));
    line(g,[[630,350+dy],[641,352.2+dy]],white(.24),1.4);
    for(let i=0;i<7;i++) point(g,676+i*6.5,321+dy-i*3.7,.8,white(.2));
  }
  function lock(g,t) {
    const y=183+Math.sin(t*.75)*3;
    g.strokeStyle=orange(.95);g.lineWidth=2;
    g.beginPath();g.arc(602,y,31,0,tau);g.stroke();
    g.fillStyle=orange(.045);g.fill();
    g.beginPath();g.arc(602,y-4,8,Math.PI,0);g.stroke();
    g.strokeRect(590,y-4,24,19);
    point(g,602,y+5,1.8,orange(.95));
    line(g,[[602,y+7],[602,y+10]],orange(.95),1.5);
    g.setLineDash([2,7]);line(g,[[602,y+36],[602,239]],orange(.3));g.setLineDash([]);
  }
  const nodes=[[-2.50,'TYO',-22,-24],[.03,'SIN',27,-18],[2.00,'LAX',-23,38]];
  function node(g,a,label,dx,dy,t,idx) {
    const [x,y]=orbit(a), pulse=(Math.sin(t*1.15-idx*1.4)+1)/2;
    g.fillStyle='#f0f2f3';g.fillRect(x-10,y-10,20,20);
    g.strokeStyle=orange(.8);g.lineWidth=1.4;g.strokeRect(x-9,y-9,18,18);
    point(g,x,y,2.6,orange(.9));
    if(!reduced.matches) {
      g.strokeStyle=orange(.24*(1-pulse));
      g.strokeRect(x-10-pulse*10,y-10-pulse*10,20+pulse*20,20+pulse*20);
    }
    g.font='500 17px "Geist Mono",monospace';g.textAlign='center';
    g.fillStyle=white(.54);g.fillText(label,x+dx,y+dy);
  }
  function render(st,t) {
    const {g,w,h}=st;if(!w||!h)return;
    g.clearRect(0,0,w,h);
    const s=Math.min(w/900,h/600);
    g.save();g.translate(w/2,h/2);g.scale(s,s);g.translate(-600,-400);
    // Quiet registration marks make the composition feel like a technical plate.
    for(let y=183;y<=635;y+=23) for(let x=278;x<=930;x+=23) {
      if((x*13+y*7)%6<2) point(g,x,y,.65,white(.055));
    }
    g.setLineDash([2,9]);arc(g,-Math.PI,0,orange(.22));g.setLineDash([]);
    arc(g,-Math.PI,0,orange(.35));
    g.save();g.translate(0,Math.sin(t*.65)*3);
    tray(g,176,t,2);tray(g,88,t,1);tray(g,0,t,0);
    g.restore();
    arc(g,0,Math.PI,orange(.72));
    nodes.forEach((v,i)=>node(g,...v,t,i));
    if(!reduced.matches) {
      for(let i=0;i<3;i++) {
        const a=(t*.33+i*tau/3)%tau, [x,y]=orbit(a);
        point(g,x,y,2.2,orange(.95));
        const tail=[];for(let j=0;j<12;j++)tail.push(orbit(a-j*.012));
        line(g,tail,orange(.32),2.2);
      }
    }
    lock(g,t);
    g.textAlign='center';g.font='500 15px "Geist Mono",monospace';
    g.fillStyle=white(.38);g.fillText('VLESS / REALITY',600,645);
    line(g,[[566,663],[634,663]],orange(.37),1.4);
    g.restore();
    if(!st.ready){const fallback=st.el.querySelector('img');if(fallback)fallback.hidden=true;st.ready=true;}
  }
  function tick(now) {
    raf=0;
    if(document.hidden||reduced.matches)return;
    if(now-last<32){raf=requestAnimationFrame(tick);return;}
    last=now;
    states.forEach(st=>{if(st.visible)render(st,now/1000);});
    if([...states].some(st=>st.visible))raf=requestAnimationFrame(tick);
  }
  function kick(){if(!raf&&!document.hidden&&!reduced.matches&&[...states].some(st=>st.visible))raf=requestAnimationFrame(tick);}
  function setup(el) {
    const canvas=el.querySelector('canvas');if(!canvas)return;
    const g=canvas.getContext('2d');if(!g)return;
    const st={el,canvas,g,w:0,h:0,visible:false,ready:false};states.add(st);
    const resize=()=>{
      const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
      st.w=rect.width;st.h=rect.height;
      canvas.width=Math.round(st.w*dpr);canvas.height=Math.round(st.h*dpr);
      g.setTransform(dpr,0,0,dpr,0,0);render(st,4);kick();
    };
    new ResizeObserver(resize).observe(el);
    new IntersectionObserver(entries=>{
      st.visible=entries[0].isIntersecting;
      if(st.visible)render(st,reduced.matches?4:performance.now()/1000);
      kick();
    },{rootMargin:'60px'}).observe(el);
    resize();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0;}else kick();
  });
  reduced.addEventListener('change',()=>{
    if(reduced.matches&&raf){cancelAnimationFrame(raf);raf=0;}
    states.forEach(st=>render(st,4));kick();
  });
  const init=()=>els.forEach(setup);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(init);else init();
})();
