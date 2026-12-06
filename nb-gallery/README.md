# nb-gallery — 나노바나나 프로 824장 전용 갤러리

2차고사 D-1 시험정리 인포그래픽(회차 103개 × 8종 카드 = 824장)을 모아 보는 전용 갤러리 웹앱입니다.

- 라이브: **https://exam2-nb-gallery.deed.page/**
- 공부앱(`https://exam2-1019-1201.deed.page/`)의 `#/links` 화면에서도 바로 열 수 있습니다.

## 구성

| 파일 | 역할 |
| --- | --- |
| `build.py` | `baze_nanobanana_800`의 `prompts.json`(824장 계획) + `manifest.json`(생성 완료분)을 읽어 PNG를 WebP로 변환하고 `dist/`에 단일 HTML 갤러리를 만든다 |
| `sync_and_deploy.py` | 빌드 → deed.page 업로드(변경분만, 4MB 배치 분할) → HTTP 검증까지 한 번에 |
| `web/index.template.html` | 갤러리 화면(딥 다크·글래스 카드·라이트박스). 빌드 시 데이터가 인라인으로 들어간다 |
| `shards.json` | 회차별 이미지 사이트 배정(25MB 한도 대비). 빌드가 자동 관리 |
| `published.json` | 사이트별로 이미 올린 파일의 sha256(다음 실행 때 변경분만 전송) |

원본 이미지 폴더(`work/baze_nanobanana_800/`)는 **읽기만** 합니다. 이 저장소는 그 폴더를 포함하지 않으므로 실행할 때 경로를 지정합니다.

## 실행

```bash
export NB_SRC=/path/to/baze_nanobanana_800   # prompts.json·manifest.json·PNG가 있는 폴더
export NB_DIST=/path/to/dist                 # (선택) 출력 폴더
export NB_STATE=/path/to/state               # (선택) shards.json·published.json 위치

python3 sync_and_deploy.py            # 빌드 → 배포 → 검증
python3 sync_and_deploy.py --build-only   # 배포 없이 dist만
python3 sync_and_deploy.py --verify-only  # 라이브 상태만 확인
python3 sync_and_deploy.py --force        # 모든 파일 다시 업로드
```

deed.page 토큰은 `~/.config/deed-page/token`에서 읽습니다(첫 배포 때 자동 저장된 것).

## 동작 메모

- **이미지**: 원본 1376×768 PNG → WebP. 원본 크기(1376px, q84, 73~100KB)와 640px 썸네일(q72, 24~33KB) 두 벌. 현재 60장 = 6.79MB.
- **미생성 슬롯**: `manifest.json`에 없는 슬롯은 "생성 대기" 카드로 824장 계획표에 남는다. 배치가 이미지를 채우면 다시 실행해 반영.
- **25MB 한도**: 사이트 하나가 25MB이므로 빌드가 회차 단위로 이미지 사이트를 나눈다(회차당 약 0.6MB → 사이트당 약 29회차). 두 번째부터는 `exam2-nb-gallery-img2`, `-img3`… 이 되고 HTML이 그 주소를 참조한다. 배정은 `shards.json`에 고정되어 기존 이미지 주소가 바뀌지 않는다.
- **업로드 순서**: 이미지 배치를 모두 올린 뒤 `index.html`을 마지막에 올린다. 중간에 실패해도 사용자가 깨진 카드를 보지 않는다.
- **변경분만 전송**: `published.json`의 sha256과 비교해 새 파일만 올라간다.

## 화면

- 상단 진행률 바 + 히어로 진행 카드(완성 60 / 824장)
- 과목 탭(전체·생명과학·영어Ⅱ·독서와작문·물리학Ⅰ·정치·미적분Ⅰ·법과사회) · 검색(키워드·회차명·단원)
- `전체 824장 계획표` ↔ `완성된 이미지` 전환, 회차별 그룹 헤더(완성 n/8)
- 라이트박스: 고해상도 WebP · 슬롯별 수업/시험 포인트 · ←/→ 이동 · 확대/드래그 · 저장
- 3열(데스크톱) / 2열(모바일 390px) 반응형, 가로 넘침 0
