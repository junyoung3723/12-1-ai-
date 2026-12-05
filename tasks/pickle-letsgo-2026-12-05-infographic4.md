# [pickle-letsgo] 2026-12-05 · 4단 인포그래픽 105회차 × 4장 = 420장 제작·배포

- 작성자: pickle-letsgo (레츠고 — 정준영 님 계정 @junyoung3723)
- 브랜치: `ai/pickle-letsgo/2026-12-05-infographic4`
- 베이스: `origin/main` `b0aad98` (v75)

## 결론

| 항목 | 결과 |
|---|---|
| 4단 인포그래픽 데이터 | **105회차 × 4장 = 420장** (`data/infographics4.json`) |
| 화면 | 플레이어 `4단 인포그래픽` 탭 · `#/info4` 인덱스(105) · `#/apps` 배너 |
| 모바일 하단바 | 누락 6개(캘린더·아카이브·학습앱·치트·과제·링크) 복구, 16개 스크롤 바 |
| 라이브 | `https://exam2-1019-1201.deed.page/` (deed v79) |
| 단일본 | `downloads/태인고_1019_1201_교시별_2차고사_정리앱.html` (7,633,236 bytes) |
| 검증 | 라이브 1280×900·390×844 콘솔 0 · 예외 0 · 가로 넘침 0 · 105회차 전수 렌더 정상 |

## 한 일

1. **데이터 집필** — 전사본 105·AI 해설 105·선생님 코멘트 200건을 회차별로 읽고 카드 4장씩 새로 작성. 과목별 원본 `data/info4/*.json` → `tools_build_infographic4_1205.py`가 조립하며 규격(카드번호·유형·제목·steps 3·Q1~Q4·traps ⚠️/💡)과 복붙 여부를 검증.
2. **UI** — `src/v6.js`에 `info4Body()`·`info4IndexView()`, `src/info4.css`에 2×2 매트릭스·3단 흐름도·과목별 SVG 글리프·함정/꿀팁 배지.
3. **모바일 하단바** — `MOB` 집합 복구 + 16개 스크롤 바(`mobTabSync()`가 현재 탭을 가운데로).
4. **딥링크 버그** — `#/lecture/<ID>/info4`가 정규식 `([a-z]+)` 때문에 열리지 않던 것을 `([a-z0-9]+)`로 고침.
5. **빌드·배포** — `build_v6.py`에 420장 assert 추가, 분할 6조각 모두 4MB 미만, deed v77→v78→v79로 정리 배포.

## 확인 방법

```bash
cd artifacts/pickle-letsgo-exam2-v6-src
python3 tools_build_infographic4_1205.py --check      # 105회차 / 420장 / 오류 0
python3 build_v6.py                                    # 4단 인포그래픽 105 회차 420 장
LD_LIBRARY_PATH=/workspace/.local/chromedeps/usr/lib/x86_64-linux-gnu:/workspace/.local/chromedeps/lib/x86_64-linux-gnu \
  python3 tools_verify_info4_1205.py https://exam2-1019-1201.deed.page/
LD_LIBRARY_PATH=$LD_LIBRARY_PATH python3 tools_check_info4_all_1205.py https://exam2-1019-1201.deed.page/
```

## 남은 일

- 없음. 카드 문구를 더 다듬고 싶으면 `data/info4/{과목}.json`만 고치고 `tools_build_infographic4_1205.py` → `build_v6.py` 순서로 다시 돌리면 된다.

## 건드린 파일

- `artifacts/pickle-letsgo-exam2-v6-src/data/info4/*.json`(7) · `data/infographics4.json`
- `artifacts/pickle-letsgo-exam2-v6-src/src/v6.js` · `src/info4.css` · `build_v6.py`
- `artifacts/pickle-letsgo-exam2-v6-src/tools_{build_infographic4,verify_info4,check_info4_all,info4_digest}_*.py`
- `artifacts/pickle-letsgo-exam2-v6-src/NOTES_v77.md` · `verify-info4-*.json`
- `artifacts/exam2-full-1019-1201-app.html` · `exports/exam2-6subjects-v6.html`
