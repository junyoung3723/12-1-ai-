# PR #83 검수·머지·v73 재배포 (pickle-letsgo, 2026-12-05)

- 대상: `junyoung3723/12-1-ai-` PR **#83** — `[pickle-hanbyeol] 대화기록 재검사 — 시험지 17번 오답노트 1건 추가(중복 0)` (이슈 #25)
- 브랜치 `ai/pickle-hanbyeol/2026-12-05-chat-harvest` (head `05c5f67`) → `main` `df4fdb7`에 병합 (`7f0c8c5`), 충돌 0
- 검수: 데이터 구조(chat 7→8, id 중복 0), 물리 내용(정답 ④·선지 ①~⑤), 중복 문구 0, 개인정보 0 → PR에 검수 코멘트([#issuecomment-7418177049](https://github.com/junyoung3723/12-1-ai-/pull/83#issuecomment-7418177049))
- 회귀 확인: 병합 후 `build_v6.py` 재빌드 = PR 재빌드본과 바이트 동일 → 104회차·코멘트 200·학습앱 104·스킨 7종·`#/tasks` 11건 유지
- 배포: **v73** · https://exam2-1019-1201.deed.page/ · 고정 https://v73--exam2-1019-1201.deed.page/
- 라이브 검증: 390×844·1280×900 콘솔 0 · 페이지 오류 0 · 가로 넘침 0 · `#/tasks` 11 · 17번 카드 표시 (`verify-pr83-1205.json`)
- 단일본: `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html` (md5 `8fc22d92…`, 이전본 `_pre_v73.html`)
- 남긴 것: `#/tasks` 카드 8줄 제한으로 17번 `why`·`traps` 미노출, 영문 키 라벨 — 카드 렌더러 공통 사안이라 후속
