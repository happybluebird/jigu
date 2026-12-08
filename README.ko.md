# Jigu (지구) 한국어 안내

바로 해 보기: https://happybluebird.github.io/jigu/ko/ · [오늘의 퍼즐 인쇄](https://happybluebird.github.io/jigu/ko/print/)

전 세계가 같은 문제를 푸는 매일 로직 퍼즐 사이트입니다. 퍼즐 8종 × 3단계 = 하루 24문제. 글자를 쓰지 않아서 16개 언어 페이지가 같은 판을 공유합니다.

## 1. 배포 (약 5분)

1. GitHub에서 새 저장소를 만들고 이 폴더를 `main` 브랜치에 올립니다.

   ```bash
   git init -b main
   git add .
   git commit -m "Jigu 첫 배포"
   git remote add origin https://github.com/내아이디/저장소이름.git
   git push -u origin main
   ```

2. 저장소 **Settings → Pages → Source**를 **GitHub Actions**로 바꿉니다.
3. Actions 탭에서 *Deploy to GitHub Pages*가 끝나면 `https://내아이디.github.io/저장소이름/`에서 열립니다.

테스트 → 빌드 → 배포가 자동으로 돕니다. 사이트 주소도 워크플로가 빌드에 넘기므로 canonical, hreflang, sitemap.xml은 손댈 필요가 없습니다.

## 2. 내 도메인 연결

광고 네트워크 심사는 본인 소유 도메인이 있어야 통과합니다. `github.io` 주소로는 애드센스 승인이 나지 않습니다.

1. 도메인을 삽니다.
2. 도메인 DNS에 GitHub Pages 레코드를 넣습니다. 방법은 GitHub 문서 "Managing a custom domain for your GitHub Pages site"에 있습니다.
3. 저장소 **Settings → Pages → Custom domain**에 도메인을 적고 **Enforce HTTPS**를 켭니다.
4. 다음 배포부터 모든 링크가 새 도메인으로 나옵니다.

## 3. 설정 파일 하나로 끝내기

`site.config.mjs`만 고치면 됩니다. 값이 비어 있으면 그 기능은 꺼집니다. 빌드할 때 비어 있는 항목을 알려 줍니다.

| 항목 | 설명 |
| --- | --- |
| `epoch` | 1번 퍼즐이 나오는 날짜. 기본값 2026-12-01 |
| `repo` | 푸터에 "소스 코드", "번역 고치기" 링크 표시 |
| `contactEmail` | 스폰서 페이지에 표시. 해외 제안이 들어오는 주소 |
| `monetization.adsense` | 애드센스 승인 후 `client`와 슬롯 ID 입력 |
| `monetization.sponsor` | 직접 판매한 스폰서 1곳의 이름, 링크, 한 줄 문구 |
| `monetization.support` | 후원 링크. 첫 번째 링크가 "해결" 창에 표시 |
| `analytics` | 방문 통계. Cloudflare, Plausible, GoatCounter는 쿠키를 쓰지 않음 |
| `verification` | 구글, 빙, 네이버 서치 콘솔 인증 코드 |

## 4. 수익 경로 4가지

자세한 설정은 [docs/REVENUE.md](docs/REVENUE.md)에 있습니다.

| 경로 | 켜는 방법 | 시작 가능 시점 |
| --- | --- | --- |
| 후원 링크 | `support`에 GitHub Sponsors 등 주소 입력 | 계정 개설 직후 |
| 스폰서 직판 | `contactEmail` 입력. `/sponsor/` 페이지가 제안을 받음 | 배포 직후 |
| 디스플레이 광고 | 도메인 연결 → 애드센스 신청 → 승인 후 `adsense` 입력 | 심사 통과 후 |
| 게임 포털 | 포털별 SDK를 붙인 빌드를 따로 제출 | 포털 심사 통과 후 |

광고 슬롯은 보드에서 150px 이상 떨어진 위치에만 둡니다. 게임 화면 가까이 붙은 광고는 무효 클릭을 만들고 애드센스 정책에도 맞지 않습니다.

## 5. 오픈 전 체크리스트

- [ ] `npm test` 통과, `npm run dev`로 휴대폰 화면 확인
- [ ] `contactEmail`, `repo` 입력
- [ ] 도메인 연결, HTTPS 확인
- [ ] 구글 서치 콘솔과 네이버 서치어드바이저에 사이트 등록, `sitemap.xml` 제출
- [ ] 방문 통계 도구 1개 연결
- [ ] 후원 링크 1개 이상 입력
- [ ] `/privacy/` 문구 확인. 광고나 통계를 켜면 문구가 자동으로 바뀝니다. 법률 검토를 거친 문서는 아닙니다.
- [ ] 애드센스 신청

## 6. 운영

- 매일 할 일이 없습니다. 퍼즐은 날짜로 자동 생성됩니다.
- 퍼즐 생성 코드를 고치면 `src/js/game.js`의 `GEN` 숫자를 1 올립니다. 풀던 판이 중간에 바뀌는 일을 막습니다.
- 번역은 `src/locales/언어코드.json` 한 파일입니다. `npm test`가 빠진 문장을 잡습니다. 원어민 검수를 거치지 않은 언어가 있으니 GitHub에서 수정 제안을 받는 것을 권합니다.
