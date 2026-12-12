// Original pixel sprites. Offsets are relative to the landmark's base on the skyline.
// The geometry is identical before and after sunset lighting, even for the reflections.
export const sites = {
  Seoul: ['N Seoul Tower', 'N서울타워', 'hill'],
  Tokyo: ['Tokyo Tower', '도쿄 타워', 'metro'],
  Beijing: ['Temple of Heaven', '천단', 'park'],
  Bangkok: ['Wat Arun', '왓 아룬', 'river'],
  Cairo: ['Cairo Tower', '카이로 타워', 'desert'],
  Nairobi: ['KICC', '케냐타 국제컨벤션센터', 'park'],
  Dakar: ['Les Mamelles Lighthouse', '마멜 등대', 'hill'],
  'Cape Town': ['Table Mountain', '테이블 마운틴', 'coast'],
  Lima: ['Cathedral of Lima', '리마 대성당', 'park'],
  'Bogotá': ['Monserrate', '몬세라테 성당', 'hill'],
  'Buenos Aires': ['Obelisco', '오벨리스코', 'metro'],
  'São Paulo': ['MASP', '상파울루 미술관', 'metro'],
  Perth: ['The Bell Tower', '벨 타워', 'river'],
  Sydney: ['Sydney Opera House', '시드니 오페라 하우스', 'coast'],
  Auckland: ['Sky Tower', '스카이 타워', 'coast'],
  Darwin: ['Darwin Wharf', '다윈 부두', 'coast'],
  Madrid: ['Puerta de Alcalá', '알칼라 문', 'park'],
  Helsinki: ['Helsinki Cathedral', '헬싱키 대성당', 'river'],
  London: ['Elizabeth Tower', '엘리자베스 타워', 'river'],
  Athens: ['Parthenon', '파르테논 신전', 'hill'],
  Vancouver: ['Canada Place', '캐나다 플레이스', 'coast'],
  'New York': ['Statue of Liberty', '자유의 여신상', 'coast'],
  'Mexico City': ['Ángel de la Independencia', '독립기념탑', 'metro'],
  Chicago: ['Willis Tower', '윌리스 타워', 'metro'],
};

export function landmark(id, { rect, line, poly, disk }, lit) {
  const ink = '#0b1932', deep = '#162b48', blue = '#345379', rim = '#708da7';
  const face = lit ? '#edbf86' : '#819ab0', white = lit ? '#fff2c9' : '#aec2cd';
  const gold = lit ? '#ffbc51' : '#395371', beam = lit ? '#fff3a6' : deep;
  const red = lit ? '#ff7451' : '#a94d50', green = lit ? '#63dcca' : '#488196';
  // Centre-aligned masonry, cornices and window rows.
  const band = (y, half, h, color, x = 0) => rect(x - half, y, 2 * half + 1, h, color);
  function block(x, y, w, h, color = face) {
    rect(x, y, w, h, color);
    rect(x, y, Math.ceil(w / 4), h, blue);
    rect(x + w - 1, y, 1, h, white);
    rect(x, y, w, 1, white);
  }
  function windows(x, y, count, step, height = 3, color = gold) {
    for (let i = 0; i < count; i++) rect(x + i * step, y, step - 1, height, color);
  }
  function spire(x, y, h) {
    rect(x, y - h, 1, h, white);
    for (let i = 0; i < h; i += 4) rect(x, y - h + i, 1, 2, red);
    band(y - h, 1, 1, '#ff655c', x);
  }
  function dome(x, y, r) {
    disk(x, y, r, green);
    rect(x - r, y, r * 2 + 1, r + 1, deep);
    rect(x + 1, y - r + 1, 2, r - 1, white);
    band(y, r + 1, 2, gold, x);
    rect(x, y - r - 6, 1, 6, face);
    rect(x - 1, y - r - 5, 3, 1, face);
  }
  function portico(y, w, n) {
    band(y, w, 2 - y, deep);
    for (let i = 0; i < n; i++) {
      const x = Math.round(-w + i * (w * 2 - 3) / (n - 1));
      block(x, y, 4, -y);
      rect(x - 1, y, 6, 2, gold);
      rect(x - 1, -3, 6, 2, face);
    }
    poly([-w-4,y,0,y-11,w+4,y], white);
    poly([-w+1,y,0,y-8,w-1,y], blue);
    band(y - 1, w + 3, 2, face);
    band(y + 1, w + 2, 1, gold);
    band(-1, w + 4, 2, white);
  }
  switch (id) {
    case 'Seoul':
    case 'Auckland': {
      const seoul = id === 'Seoul';
      const y = seoul ? -37 : -49;
      poly([-4,0,-1,y,2,y,4,0], face);
      rect(0, y, 2, -y, white);
      poly([-9,y+3,9,y+3,2,y+10,-2,y+10], blue);
      band(y + 5, 7, 1, gold);
      band(y - 5, 8, 10, deep);
      for (const dy of [-4, 0]) windows(-7, y + dy, 5, 3, 3, beam);
      band(y - 6, 9, 1, white);
      band(y + 4, 9, 1, face);
      band(y - 9, 5, 3, gold);
      band(y - 12, 2, 3, rim);
      spire(0, y - 12, seoul ? 13 : 12);
      if (seoul) {
        for (const s of [-1, 1]) line(17, -14, 17 + s * 3, 0, rim);
        rect(15, -6, 5, 1, red);
        spire(17, -13, 3);
      } else band(-19, 5, 3, blue);
      break;
    }
    case 'Tokyo':
      for (const s of [-1, 1]) {
        const pts = [[1,-54],[4,-33],[7,-18],[12,-7],[18,0]];
        for (let i = 1; i < pts.length; i++) {
          const [a,b] = pts[i-1], [x,y] = pts[i];
          for (let j = 0; j <= 3; j++) line(s*(a-j), b, s*(x-j), y, j === 1 ? gold : red);
          line(s*a,b,-s*x,y,red);
        }
        line(s*13,-4,0,-10,gold);
      }
      for (const y of [-47,-26,-12]) band(y, y === -47 ? 3 : y === -26 ? 9 : 10, 2, white);
      band(-24, 8, 3, gold);
      spire(0,-54,15);
      break;
    case 'Beijing':
      for (let i = 0; i < 3; i++) {
        const w = 31 - i * 6, y = -14 - i * 11;
        band(y, w-7, 12, red);
        windows(8-w,y+2,(w-7)/3,6,7,beam);
        poly([-w-2,y-3,-w+5,y-2,0,y-13,w-5,y-2,w+2,y-3,w-4,y+2,4-w,y+2], ink);
        for (let j = -2; j <= 2; j++) line(0,y-11,j*(w-6)/2,y,blue);
        band(y, w, 1, gold);
        for (const s of [-1,1]) line(s*w,y,s*(w+3),y-3,white);
      }
      disk(0,-50,2,face);
      band(-3,30,4,white);
      break;
    case 'Bangkok':
      for (const x of [-27,27,-15,15,0]) {
        const h = x ? 37-Math.abs(x)/2 : 57;
        for (let j = 0; j < h; j++) {
          const w = Math.floor((1-j/h)**1.6 * (x ? 9 : 15)) + 1;
          band(-j,w,1,j%6 < 2 ? blue : face,x);
          band(-j,Math.floor(w/3),1,j%4 ? gold : white,x);
        }
        spire(x,-h,6);
      }
      break;
    case 'Cairo':
      band(-54,5,54,face);
      for (let y = -51; y < 0; y += 7) for (const s of [-1,1]) {
        line(s*5,y,0,y+4,deep);
        line(0,y+4,s*5,y+7,deep);
      }
      band(-57,8,6,blue);
      windows(-7,-56,5,3,3,beam);
      band(-58,7,1,gold);
      spire(0,-58,10);
      break;
    case 'Nairobi':
      band(-43,11,43,face);
      for (let i = -40; i < 0; i += 4) {
        band(i,11,2,deep);
        windows(-9,i,5,4,1,gold);
      }
      band(-49,15,4,blue);
      band(-48,14,1,beam);
      band(-44,12,2,rim);
      band(-51,8,2,face);
      spire(0,-51,7);
      poly([11,0,25,-18,39,0],face);
      for (let i = 13; i <= 36; i+=4) line(i,0,25,-18,blue);
      break;
    case 'Dakar':
      poly([-9,0,-5,-31,5,-31,9,0],white);
      poly([-9,0,-5,-31,-2,-31,-4,0],rim);
      for (const y of [-25,-16,-7]) band(y,1,4,deep);
      band(-32,9,3,red);
      band(-41,5,9,ink);
      windows(-4,-40,3,3,6,beam);
      poly([-8,-42,0,-48,8,-42],red);
      if (lit) poly([-5,-37,-77,-49,-77,-29],'#ffeb9429');
      break;
    case 'Cape Town':
      poly([-62,0,-45,-26,-34,-29,-28,-42,16,-42,27,-38,38,-17,46,-21,62,0],rim);
      poly([-59,0,-31,-24,-25,-39,18,-39,27,-34,47,0],blue);
      for (let j = -24; j < 22; j += 5) line(j,-37,j-7,-16+(j%4),deep);
      poly([-60,0,-28,-12,3,-19,29,-14,61,0],deep);
      for (let i = 0; i < 12; i++) windows(i*6-36,-4-(i*7)%9,3,2,1,gold);
      line(-32,-41,-54,-5,ink);
      rect(-45,-22,5,4,face);
      break;
    case 'Lima':
    case 'Bogotá':
      block(-19,-24,39,25);
      for (const x of [-19,19]) {
        block(x-6,-32,13,33);
        block(x-5,-40,11,9);
        if (id === 'Lima') dome(x,-42,5);
        else poly([x-6,-40,x,-55,x+6,-40],white);
        rect(x-2,-37,5,6,deep);
        band(-31,7,2,gold,x);
        rect(x-1,-22,3,6,beam);
      }
      portico(-17,10,4);
      break;
    case 'Buenos Aires':
      poly([-6,0,-4,-46,0,-53,4,-46,6,0],white);
      poly([0,0,0,-53,4,-46,6,0],face);
      rect(-2,-45,2,3,deep);
      band(-2,8,3,gold);
      break;
    case 'São Paulo':
      rect(-36,-27,72,16,blue);
      for (const y of [-26,-21,-16]) windows(-35,y,18,4,3,lit ? '#89e1e1' : deep);
      band(-11,36,2,white);
      for (const x of [-31,31]) band(-34,2,36,red,x);
      band(-34,33,4,red);
      band(-30,31,1,gold);
      break;
    case 'Perth':
      poly([-13,0,-1,-56,5,0],green);
      poly([14,0,2,-40,0,0],face);
      for (let i=0; i<5; i++) line(-12+i*3,0,0,-56+i*5,blue);
      band(-16,7,2,beam);
      spire(0,-56,10);
      break;
    case 'Sydney':
    case 'Vancouver':
      if (id === 'Sydney') {
        for (const [x,y,w] of [[-3,-28,30],[-21,-39,35],[-36,-27,25],[17,-23,-24],[34,-17,-23]]) {
          poly([x,y,x+w*.52,y*.87,x+w*.85,y*.6,x+w,-5,x+w*.35,-5],white);
          poly([x,y,x+w*.62,y*.59,x+w*.74,-5,x+w*.35,-5],rim);
          line(x,y,x+w*.35,-5,face);
        }
      } else {
        for (let x = 24; x >= -32; x -= 14) {
          poly([x,-6,x+4,-32,x+11,-17,x+20,-6],white);
          poly([x,-6,x+4,-32,x+6,-6],green);
        }
      }
      band(-7,37,8,deep);
      windows(-35,-6,18,4,4,beam);
      band(-2,40,3,face);
      break;
    case 'Darwin':
      for (const x of [-26,-6,14]) {
        block(x-10,-14,21,14);
        poly([x-12,-14,x,-23,x+12,-14],red);
        windows(x-7,-11,4,4,7,beam);
      }
      rect(31,-37,2,37,face);
      line(32,-35,14,-21,face);
      line(32,-35,42,-22,face);
      band(-1,40,3,gold);
      break;
    case 'Madrid':
      block(-35,-25,71,26);
      block(-12,-32,25,9);
      for (const x of [-26,-13,0,13,26]) {
        if (Math.abs(x)<26) disk(x,-13,5,deep);
        rect(x-5,-13,11,14,deep);
        rect(x-5,-13,1,14,gold);
        band(-27,2,3,face,x);
        disk(x,-30,2,face);
      }
      band(-24,36,2,gold);
      band(-34,10,2,white);
      break;
    case 'Helsinki':
      for (const x of [-21,21,0]) {
        const y = x ? -26 : -42;
        block(x-7,y,15,-y);
        windows(x-5,y+3,3,4,6,beam);
        dome(x,y-1,x ? 6 : 10);
      }
      portico(-19,17,6);
      break;
    case 'London':
      block(-10,-44,21,45);
      for (const x of [-7,-3,1,5]) rect(x,-22,2,22,blue);
      for (const y of [-44,-25,-8]) band(y,11,2,gold);
      disk(0,-34,8,ink);
      disk(0,-34,7,lit ? beam : white);
      line(0,-34,-4,-37,ink);
      line(0,-34,3,-39,ink);
      band(-51,8,7,blue);
      windows(-7,-50,5,3,5,gold);
      poly([-11,-51,0,-66,11,-51],green);
      poly([-11,-51,0,-66,0,-51],deep);
      spire(0,-65,5);
      break;
    case 'Athens':
      portico(-20,26,8);
      band(1,32,2,face);
      break;
    case 'New York':
      block(-12,-14,25,15,rim);
      band(-17,13,4,face);
      poly([-9,-17,-4,-42,4,-42,11,-17],green);
      poly([-8,-17,3,-38,0,-17],blue);
      poly([-5,-35,-14,-51,-11,-53,2,-40],green);
      rect(-13,-57,2,7,face);
      band(-57,3,2,green,-12);
      disk(-12,-60,3,gold);
      rect(-12,-65,2,5,beam);
      disk(0,-46,4,green);
      for (let i=-3;i<=3;i++) line(0,-47,i*3,-56+Math.abs(i)*3,green);
      band(-48,5,1,white);
      rect(6,-38,5,9,face);
      break;
    case 'Mexico City':
      block(-3,-40,7,40);
      band(-41,6,3,face);
      band(-6,9,6,blue);
      band(-3,12,3,white);
      for (const s of [-1,1]) poly([0,-47,s*14,-57,s*11,-49,0,-44],face);
      band(-52,1,12,gold);
      disk(0,-54,2,white);
      break;
    case 'Chicago':
      for (const [x,y] of [[-14,-34],[-7,-53],[1,-53],[8,-42],[15,-26]]) {
        rect(x,y,8,-y,ink);
        rect(x,y,1,-y,rim);
        for (let j=y+2;j<0;j+=3) windows(x+2,j,3,2,1,j%4 ? gold : blue);
      }
      for (const x of [-5,6]) spire(x,-53,15);
      break;
    default: throw new Error('Unknown landmark: ' + id);
  }
}
