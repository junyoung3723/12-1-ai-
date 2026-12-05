# [pickle-letsgo] 학습앱 인포그래픽 4카드 데이터·뷰어 (2026-12-05)

- refs #61
- 범위: main 내장 학습앱 105개 중 100개 × 4카드 = 400장 (법과사회 5개 제외, 지구과학 단독 앱 없음)
- 카드 유형 순서: concept → process(3단계) → matrix(Q1~Q4) → trap_check(⚠️ 2개 이상, 💡)
- 시험 순서: 독서와작문 22 / 물리학Ⅰ 15 / 정치 16 / 영어Ⅱ 19 / 생명과학Ⅰ 13 / 미적분Ⅰ 15
- 검증: 데이터 스키마 전부 통과, 중복 0, 금지어 0, 앱 목록 대조 누락 0, 뷰어 390/1280px 콘솔 0·넘침 0·axe 0
- 원본 정정(카드에 반영, note 기록): bz1201pol 위헌법률심판 제청 주체, m1202p2bio 트로코포라 분류, bz1103pol 정부 법률안 제출
- 원본 미사용: h20261008p6bio 땀 분비 서술, bzh1103calc 3차함수 극값 개수
- 개인정보: v6-src/data/raw.json masking 기록의 급우 실명 목록을 건수 서술로 교체
- 메인 앱 연결은 후속 PR (PR #77 충돌 회피)
- 머지·배포 없음

## 후속 커밋 — 400장 이미지 렌더 + 학습앱 설명 연결

- 렌더: `artifacts/pickle-letsgo-infographics-2026-12-05/render_images.py` (HTML/SVG 템플릿 → Playwright Chromium → WebP q80, AI 이미지 생성 없음), 1080×1350(4:5)
- 산출: `img/{kor,phys,pol,eng,bio,calc}/{source_app_id}_{1-4}.webp` 400장 + `img/manifest.json`(앱 → 4경로·alt) + `render-report.json`(카드별 넘침 검사)
- 연결: 플레이어 AI 해설(설명) 탭 맨 위 `설명 그림 4장` 줄 — `src/v6.js` `infoImgStrip()` · `src/infoimg.css` · `build_v6.py`의 `const INFOIMG`(상대경로) · `tools_split_deploy.py`가 `infoimg/`로 복사·경로 치환
- 검증: `tools_verify_infoimg_1205.py --split <site>` → `verify-infoimg-1205.json`
- 머지·배포 없음
