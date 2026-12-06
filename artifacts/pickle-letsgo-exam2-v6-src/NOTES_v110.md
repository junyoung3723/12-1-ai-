# v110 — 나노바나나 프로 실사 인포그래픽 52장 · 손필기 6장 전용 화면 (2026-12-06)

| 항목 | 값 |
|---|---|
| 베이스 | `origin/main` `5e1d548` (PR #145 머지 · v113 + 갤러리 · deed v116) |
| 앱 표기 | **v110** · 라이브 deed **v119** |
| 라이브 | https://exam2-1019-1201.deed.page/ |
| 그림 저장소(신규) | https://exam2-nb-img.deed.page/ (deed v3 · 69파일 · 5.4MB) |
| 단일본 | `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html` **14,097,264 bytes** · sha256 `7bed574c115f…` |
| 직전 단일본 | `…_pre_v110.html` 12,222,653 bytes |

## 1. 나노바나나 프로 실사 인포그래픽 (8단 카드)
- 원본 `work/baze_nanobanana_800/manifest.json`(읽기 전용) → `tools_v110_images_1206.py`가
  `data/nanobanana.json` + `deploy/exam2_full/nb_site/nb/{회차}_{카드}.webp`(q85, 장당 60~115KB)를 만든다.
- 실행 시점 생성분 **68장 / 10회차** → 앱에 있는 회차만 붙여 **52장 / 8회차** 반영:
  `bz1104kor`·`bz1109kor`·`h20261008p6bio`·`h20261019kor`·`h20261103p3kor`·`tr1106p3`(각 8장 이상) · `h20261019eng`(1장) 등.
- 생성됐지만 앱에서 못 쓰는 16장: `h20261021p1phys`·`h20261021p2kor` — v109에서 **묵음(비시험범위)** 처리된 회차라 앱 목록에 없다.
- 화면(`v6.js` `if8Nb`/`if8Visual`): 카드에 `c['nb']`가 있으면 실사 그림 1장을 먼저 크게,
  `onerror`면 그 그림을 지우고 기존 3D 그림 2장(fig1·fig2)을 그대로 보여 준다(미완성 슬롯 폴백).
- 호스팅: 단일본·분할본 모두 `window.NB_IMG_BASE = https://exam2-nb-img.deed.page/` + `nb/…webp`.
  그림이 824장까지 늘면 사이트를 더 나눠야 한다(현재 5.4MB / 25MB).

## 2. 3D 그림 배분표 버그 수정 (v109까지 404)
- `info8_split_map()`이 회차 35개씩 계산해 배분했는데, 앱 회차(100)와 그림 사이트(112)의 목록이 달라
  **t1117p1·t1116p3~p5·h20261109p3pol 등 7회차 × 16장 = 112장이 다른 사이트를 가리켜 404**였다.
- `data/info8_split.json`(배포된 `img_sites/split_map.json`의 앱 회차 부분)을 정본으로 읽도록 바꿔 해결.
  v110 분산 = 32 / 28 / 40회차.

## 3. 손필기 6장 (`#/handwrite`)
- `downloads/baze_handwrite_1~6.png` → `data/handwrite/hw1~6.webp`(q88, 총 1.3MB) → `const HW`(단일본은 base64, 분할본은 `hw/*.webp`).
- 1~4 독서와작문(타자에 대한 상상력·안테나를 안으로도·로봇 마음과 윤리·아이히만과 악의 평범성), 5~6 물리학Ⅰ(축전기·자성체·전류의 자기작용·전자기 유도 / 에너지 준위·에너지띠·반도체).
- 화면: 과목별 큰 카드 + 확대 보기(＋/－·맞춤·끌기·←→·더블클릭 2배·ESC·휠) + 인쇄·PDF(장마다 페이지 나눔).
- 진입점: 상단 메뉴·모바일 하단바 「손필기」, 홈 **D-1 카드 바로 아래 6장 띠**(`#hwHome`), D-1 실전 센터 상단 띠(`#d1xHw`).

## 4. 검증 (`tools_verify_v110_1206.py`, 라이브)
- 1280×900 / 390×844: **콘솔 오류 0 · 예외 0 · 4xx 0 · 27개 라우트 가로 넘침 0px**.
- 손필기: 카드 6 · 원본 1451px 로드 6/6 · 라이트박스 열림/확대 150%/다음 장 2·6/ESC 닫힘 · 홈 6 · D-1 6.
- 실사 그림: h20261019kor 카드 8장 모두 실사 모드, 폴백 숨김 / 실사 없는 회차(h20261019p3pol)는 3D 그림 16장 그대로.
- v109 회귀: 20기능·교과서 7·강의 영상 7(88~102초)·묵음 15·가림막 7모드·5등급 6행·카운트다운 4단위·한 페이지 6보기·마인드맵 5노드·인포 해설·상단 바 static·신호 306 전부 통과.
- 그림 URL 전수 HEAD 200(반영 시점 68장 중 공개분).
- 결과 JSON `artifacts/pickle-letsgo-exam2-v6-src/verify-v110-1206.json` · 스크린샷 `downloads/exam2_v110_*`.

## 5. 재현
```
cd work-12-1-ai && git fetch --depth 1 origin main && git reset --hard <이 PR 머지 커밋>
cd artifacts/pickle-letsgo-exam2-v6-src
python3 tools_v110_images_1206.py            # nb/hw 이미지·데이터 갱신(원본 폴더는 읽기만)
python3 build_v6.py
SPLIT_VER=20261206v110 OUT_DIR=/workspace/deploy/exam2_full/site_v110 python3 tools_split_deploy.py
python3 tools_publish_large_1206.py /workspace/deploy/exam2_full/nb_site --slug exam2-nb-img --client pickle-letsgo
python3 tools_publish_large_1206.py /workspace/deploy/exam2_full/site_v110 --slug exam2-1019-1201 --client pickle-letsgo
LD_LIBRARY_PATH=… python3 tools_verify_v110_1206.py --live https://exam2-1019-1201.deed.page/ --shot-dir /workspace/downloads --shot-name exam2_v110
```

## 6. 남은 일
- 배치가 계속 도는 나노바나나 824장: `tools_v110_images_1206.py` 재실행 → `nb_site` 재배포 → `build_v6.py`만 다시 돌리면 새 회차 카드가 자동으로 실사 모드가 된다.
- 그림이 25MB를 넘으면 `exam2-nb-img-2` 같은 사이트를 추가하고 `NB_IMG_BASE`/회차 맵을 나눠야 한다.
- 묵음 회차(법과사회·지구과학 병합 등)의 생성분은 앱에 붙지 않는다 — 필요하면 묵음 보관함(#/muted)에도 그림을 붙이는 후속 작업.
