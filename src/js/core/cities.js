// A single daily itinerary, independent of puzzle order and game RNG.
// Each group visits six regions before returning to any one of them.
import { makeRng } from './rng.js';

const regions = [
  [['Seoul', '서울', 37.6, 127], ['Tokyo', '도쿄', 35.7, 139.7], ['Beijing', '베이징', 39.9, 116.4], ['Bangkok', '방콕', 13.8, 100.5]],
  [['Cairo', '카이로', 30, 31.2], ['Nairobi', '나이로비', -1.3, 36.8], ['Dakar', '다카르', 14.7, -17.4], ['Cape Town', '케이프타운', -33.9, 18.4]],
  [['Lima', '리마', -12, -77], ['Bogotá', '보고타', 4.7, -74], ['Buenos Aires', '부에노스아이레스', -34.6, -58.4], ['São Paulo', '상파울루', -23.6, -46.6]],
  [['Perth', '퍼스', -32, 115.9], ['Sydney', '시드니', -33.9, 151.2], ['Auckland', '오클랜드', -36.9, 174.8], ['Darwin', '다윈', -12.5, 130.8]],
  [['Madrid', '마드리드', 40.4, -3.7], ['Helsinki', '헬싱키', 60.2, 24.9], ['London', '런던', 51.5, -0.1], ['Athens', '아테네', 38, 23.7]],
  [['Vancouver', '밴쿠버', 49.3, -123.1], ['New York', '뉴욕', 40.7, -74], ['Mexico City', '멕시코시티', 19.4, -99.1], ['Chicago', '시카고', 41.9, -87.6]],
];

export function itinerary(date, locale) {
  const rng = makeRng('cities|' + date);
  const groups = regions.map(group => rng.shuffle([...group]));
  return groups[0].flatMap((_, i) => rng.shuffle(groups.map(group => group[i])))
    .map(([name, ko, lat, lon]) => ({ id: name, name: locale === 'ko' ? ko : name, lat, lon }));
}
