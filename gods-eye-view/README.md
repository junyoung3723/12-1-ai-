# 🌍 God's Eye View — 실시간 3D 지구 HUD

오픈소스 [God's Eye View](https://github.com/bilawalsidhu/gods-eye-view) 에서 영감을 받아 만든 **경량 3D 지구본 웹앱**입니다.
외부 라이브러리·CDN 없이 자체 WebGL 로 지구본을 그리고, **API 키가 필요 없는 무료 공개 데이터 3종**만 실시간으로 표시합니다.

- 라이브: https://junyoung3723.github.io/12-1-ai-/gods-eye-view/
- 모바일 세로(390×844) 우선, 데스크톱 호환

## 기능

| 구분 | 내용 |
|---|---|
| 3D 지구본 | 손가락 드래그 회전(관성), 두 손가락 핀치·휠·버튼 줌, 도시 선택 시 회전·확대 애니메이션 |
| 지형 | 실제 세계 해안선 마스크(`assets/landmask.png`, Natural Earth 1:50m → world-atlas TopoJSON에서 굽음), 15° 위·경도 격자, 대기 림 글로우, 실제 태양 직하점 기반 주·야 톤 |
| 지진 | USGS 최근 24시간 M2.5+ 피드 — 마커 크기·색 = 규모, 탭하면 규모·깊이·시각·좌표·USGS 원문 링크 카드 |
| ISS | wheretheiss.at 실시간 위치 — 8초마다 갱신, **실제 수신한 위치만** 궤적으로 연결(120점). 실패 시 "오프라인 · 재시도 중"으로 정직하게 표시하고 가짜 외삽 없음 |
| 날씨 | Open-Meteo 현재 날씨 — 정읍(시 중심 좌표 35.5699, 126.8560)·서울·도쿄·샌디에이고·뉴욕 |
| 질의 | 텍스트 검색 + 음성(Web Speech API `ko-KR`, 미지원 브라우저 안내) — "정읍", "도쿄 날씨", "지진", "가장 큰 지진", "ISS", "FLIR", "야간모드", "초기화" 등 |
| 센서 모드 | `NORMAL` / `FLIR`(열화상) / `NVG`(야간투시) / `CRT`(브라운관) / `NOIR`(흑백 전술) |
| 레이어 | 지진 / ISS / 거점 / 격자 / HUD(탐지 박스·조준 프레임) |
| MCP 가이드 | 원본 저장소·공식 사이트·MCP 설치 문서 링크, LG 그램(Windows/WSL)용 복사 버튼 명령어 |

## 데이터 출처 (모두 무료 · API 키 없음 · CORS 허용)

- USGS — <https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson> (5분 갱신)
- wheretheiss.at — <https://api.wheretheiss.at/v1/satellites/25544> (8초 갱신, 요청 1건/초 제한 준수)
- Open-Meteo — <https://api.open-meteo.com/v1/forecast> (10분 갱신, 5개 도시 한 번에)
- 해안선 마스크 — [world-atlas](https://github.com/topojson/world-atlas) `land-50m.json` (Natural Earth, 퍼블릭 도메인) 을 빌드 시점에 래스터화

수신 실패 시 해당 상태 칩이 `오프라인/재시도 중`으로 바뀌며, 데이터를 있는 척하지 않습니다.

## 로컬 실행

정적 파일뿐입니다. 폴더를 아무 정적 서버로 열면 됩니다.

```sh
cd gods-eye-view
python3 -m http.server 8080
# http://localhost:8080
```

## 파일

```
gods-eye-view/
├─ index.html          구조
├─ style.css           HUD 스타일 · 센서 모드 오버레이
├─ app.js              WebGL 지구본 · 데이터 · 질의 · UI (외부 의존성 0)
├─ assets/landmask.png 대륙 마스크 텍스처 2048×1024 (134 KB)
└─ README.md
```

## 프라이버시

- API 키·토큰·비밀번호 없음
- 개인정보(실명·전화번호·집 주소) 미포함 — "정읍"은 시 중심 일반 좌표만 사용
- 외부 스크립트 없음(CSP: `default-src 'self'`, 연결은 위 3개 API 도메인만 허용)
