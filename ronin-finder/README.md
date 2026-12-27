# RONIN FINDER — DJI 로닌 전국 최저가 35건

- 라이브: https://junyoung3723.github.io/12-1-ai-/ronin-finder/
- 기준 시각: **2026-12-27 11:40 ~ 12:20 KST** (당근마켓 · 번개장터 · 중고나라 전수조사)
- 구성: 정상 작품 29건 + 고장·수리용·부품용·경미 하자 6건 = **35건** (대표 사진 35장)

## 기능

- 상단 요약: 총 35건(정상 29 · 고장/하자 6), 대표 최저가 5종(`SC 4만` · `RS3 Mini 10만` · `RS3 18만` · `RS4 Mini 23만` · `RS4 콤보 35만`)
- 추천 TOP 3 하이라이트 → 탭하면 상세 모달
- 그룹 탭: 전체 / 정상 작동 / 고장·하자 / 추천 TOP 3
- 모델 칩: Ronin-SC/S · RSC 2/RS 2 · RS 3 Mini · RS 3/Pro · RS 4 Mini/4/Pro · Ronin-M
- 추가 필터: `안전결제만` · `사진 있음` · `관심` · 검색(지역·제목·판매자·모델) · 정렬(낮은 가격순·높은 가격순·추천순)
- 카드: 최적화 사진, 가격, 모델·상태·플랫폼 배지, 지역·결제, 구성품 요약, 주의점 배지, `원문 보기 ↗`
- 상세 모달: 크게 보기(라이트박스), 판매자·매너온도·조회/관심/채팅, 상태 메모, 구성품, 주의점, 이중게시, **구매 전 질문 복붙 버튼**
- 관심 표시: `localStorage`(`roninFinder.favs.v1`) 저장 — 새로고침해도 유지
- 기종별 시세 요약 표(접기/펼치기): 건수 · 최저가 · 정상 최저 · 평균
- 외부 CDN·라이브러리 0개(순수 HTML/CSS/JS + NanumSquare woff2)

## 파일

| 파일 | 설명 |
|---|---|
| `index.html` | 화면 골격·CSP·모달/라이트박스 마크업 |
| `style.css` | 다크 글래스 시네마틱 UI (모바일 390×844 우선, 760px↑ 반응형) |
| `app.js` | 필터·정렬·검색·관심(localStorage)·모달·라이트박스·질문 복사 |
| `data.js` | 35건 데이터(`window.RONIN_DATA`) + 시세·추천 메타 |
| `photos/ronin-01.jpg` … `ronin-35.jpg` | 대표 사진 35장 (max width 720px, JPEG q82) |
| `fonts/NanumSquare{R,B,EB}.woff2` | `cu-store-3d/fonts`에서 복사한 나눔스퀘어 |

## 데이터 갱신

```bash
python3 tmp/ronin_finder_build.py   # downloads/ronin_search/listings.json + photos/ → data.js, photos/
```

- 원본: `downloads/ronin_search/listings.json` (id, group, model, title, price, platform, region, seller, condition, status_note, components, safe_pay, url, photo …)
- 파생: `family`(모델 칩), `cautions`(주의점 배지), `pick`/`pickReason`(TOP 3), `question`(구매 전 질문), `score`(추천순)
- 개인정보·API 키·토큰 없음. 매물 URL은 원문 공개 주소만 사용.

작성: `pickle-letsgo` · 2026-12-27
