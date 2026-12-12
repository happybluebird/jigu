// Small integer raster, enlarged by CSS. No downloaded art, timers or game RNG.
import { makeRng } from './rng.js';
import { sites, landmark } from './landmarks.js';
import { h } from './dom.js';

function pen(ctx, dx = 0, dy = 0) {
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(dx + Math.round(x), dy + Math.round(y), Math.round(w), Math.round(h));
  }
  function line(x, y, u, v, color) {
    const n = Math.ceil(Math.max(1, Math.abs(u - x), Math.abs(v - y)));
    for (let i = 0; i <= n; i++) rect(x + (u-x)*i/n, y + (v-y)*i/n, 1, 1, color);
  }
  function disk(x, y, r, color) {
    for (let i = -r; i <= r; i++) {
      const half = Math.round(Math.sqrt(r*r-i*i));
      rect(x-half,y+i,2*half+1,1,color);
    }
  }
  // Sprites use convex polygons. Trace the edges without antialiasing.
  function poly(points, color) {
    const spans = new Map();
    for (let i=0; i<points.length; i+=2) {
      const [x,y] = points.slice(i,i+2);
      const u = points[(i+2)%points.length], v = points[(i+3)%points.length];
      const n = Math.ceil(Math.max(1,Math.abs(u-x),Math.abs(v-y)));
      for (let j=0; j<=n; j++) {
        const row = Math.round(y+(v-y)*j/n), col = Math.round(x+(u-x)*j/n);
        const [a,b] = spans.get(row) || [col,col];
        spans.set(row,[Math.min(a,col),Math.max(b,col)]);
      }
    }
    for (const [y,[a,b]] of spans) rect(a,y,b-a+1,1,color);
  }
  return { rect, line, disk, poly };
}

export function paint(canvas, id, lit) {
  const [, , kind] = sites[id];
  const rng = makeRng('skyline|' + id);
  const w = canvas.width = 240, shore = 81;
  canvas.height = 104;
  const ctx = canvas.getContext('2d');
  const { rect, line, disk } = pen(ctx);
  const ink = '#091932', sea = '#153653';
  const horizon = kind === 'desert' ? '#d78469' : kind === 'coast' ? '#489bac' : '#747ca1';
  const sky = ctx.createLinearGradient(0,0,0,74);
  sky.addColorStop(0,'#0b1937');
  sky.addColorStop(.52,'#203f68');
  sky.addColorStop(1,horizon);
  rect(0,0,w,shore,sky);
  for (let i=0;i<70;i++) {
    const x=rng.int(w), y=rng.int(55);
    if ((x<116 && y<45) || (Math.abs(x-214)<11 && Math.abs(y-16)<11)) continue;
    rect(x,y,1,1,rng.pick(['#7595ba','#aeccdc','#ffe4a7']));
    if (i%13===0) {
      rect(x-1,y,3,1,'#92b4ca');
      rect(x,y-1,1,3,'#fff9e1');
    }
  }
  // Crescent cut out of a pixel disc.
  for (let i=-7;i<=7;i++) for (let j=-7;j<=7;j++) {
    if (i*i+j*j<=49 && (i+3)**2+(j+2)**2>42) rect(214+i,16+j,1,1,'#ffe9b4');
  }
  for (let i=0;i<9;i++) {
    const x=rng.int(w), y=39+rng.int(20);
    for (let k=0;k<6;k++) rect(x+rng.int(20),y-rng.int(4),6+rng.int(15),1,'#a8c9da24');
  }
  for (let layer=0;layer<2;layer++) {
    let y = 61+layer*7;
    for (let x=0;x<w;x+=2) {
      y = Math.max(48+layer*9,Math.min(69+layer*6,y+rng.int(3)-1));
      rect(x,y,2,shore-y,layer ? '#244264' : '#385a80');
    }
  }
  // Distant towers, then the nearer street with roofs, signs and lit windows.
  for (let layer=0;layer<2;layer++) {
    for (let x=-3;x<w;) {
      const width = 4+rng.int(9);
      const height = 5+rng.int((kind==='metro'?32:22)-layer*6);
      const y=shore-height;
      const wall=layer ? ink : '#193353';
      rect(x,y,width,height,wall);
      rect(x,y,2,height,layer ? '#183451' : '#2d4969');
      rect(x+2,y-2,width-4,2,wall);
      if (rng.int(4)===0) rect(x+3,y-5,1,5,wall);
      for (let j=y+2;j<shore-2;j+=3) for (let k=x+2;k<x+width-1;k+=3) {
        const chance=rng();
        if (chance<.44) rect(k,j,2,1,lit || chance<.095 ? (chance<.2?'#ffe2a2':'#ffaf55') : '#345779');
      }
      x+=width+rng.int(4);
    }
  }
  const hill = kind==='hill';
  const base = hill ? 67 : 78;
  if (hill) {
    for (let i=-66;i<=66;i++) {
      const y=base+Math.round(i*i/210)+rng.int(3)-1;
      if (y>=shore) continue;
      rect(166+i,y,1,shore-y,'#10253b');
      if (rng.int(4)===0) disk(166+i,y,1,'#10253b');
    }
  }
  if (hill || kind==='park') {
    for (let x=0;x<w;x+=3) {
      const y = 78-rng.int(4);
      if (Math.abs(x-166)<38) continue;
      disk(x,y,3,'#0d2438');
      disk(x+1,y-2,2,'#153048');
      rect(x,y,1,6,ink);
    }
  }
  landmark(id,pen(ctx,166,base),lit);
  rect(0,shore-2,w,3,ink);
  const water = ['river','coast'].includes(kind) || id==='Seoul';
  if (!water) {
    // A tree-lined night boulevard.
    rect(0,shore,w,24,'#101e35');
    rect(0,shore+5,w,2,'#233852');
    rect(0,shore+15,w,1,'#334458');
    for (let x=0;x<w;x+=17) rect(x,shore+10,8,1,lit ? '#ba9266' : '#435268');
    for (let x=0;x<w;x+=4) disk(x,101+rng.int(4),3+rng.int(4),ink);
  } else {
    rect(0,shore,w,24,sea);
    // Sample strips of the finished skyline to reflect the actual landmark.
    for (let j=0;j<22;j++) {
      ctx.globalAlpha=.5-j*.016;
      ctx.drawImage(canvas,0,shore-3-j*2,w,1,rng.int(7)-3,shore+j,w,1);
    }
    ctx.globalAlpha=1;
    for (let i=0;i<104;i++) rect(rng.int(w),83+rng.int(21),2+rng.int(7),1,rng.pick(['#215276','#0c2643','#4385a0']));
    if (kind!=='coast') {
      rect(0,84,w,3,ink);
      for (let x=6;x<w;x+=36) rect(x,86,4,5,ink);
    }
  }
  const floor = water && kind!=='coast' ? 84 : 81;
  rect(0,floor,w,1,lit?'#d99152':'#476183');
  for (let x=9;x<w;x+=24) {
    if (Math.abs(x-166)<32 && kind==='coast') continue;
    line(x,floor,x,floor-5,ink);
    if (lit) {
      disk(x,floor-6,4,'#ffb24325');
      disk(x,floor-6,2,'#ffc14670');
    }
    disk(x,floor-6,1,lit?'#fff3b5':'#7c9cb1');
    for (let i=0;i<6;i++) {
      const offset = rng.int(5), size = 2+rng.int(5);
      if (lit && water) rect(x-offset,89+i*2,size,1,i%2?'#eba85b':'#ffdd91');
    }
  }
}

// The displayed label is real selectable text. No text is baked into the art.
export function scene(city, locale, lit, reveal = false) {
  const canvas = () => h('canvas', { 'aria-hidden':'true' });
  const view = h('div', { class:'skyline', 'data-city':city.id });
  if (reveal && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const before = canvas();
    paint(before,city.id,false);
    view.append(before);
  }
  const art = canvas();
  paint(art,city.id,lit);
  const label = sites[city.id][locale==='ko' ? 1 : 0];
  view.append(art,h('div',{class:'sky-title', dir:'ltr'}, h('b',{},city.name),h('span',{},label)));
  return view;
}
