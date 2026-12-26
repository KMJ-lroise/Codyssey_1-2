# Frame 하늘섬 기록장

[사이트 열기](https://frame-sky-island.littlealbatross16.chatgpt.site/) · [로그인 없이 체험하기](https://frame-sky-island.littlealbatross16.chatgpt.site/?demo=1) · [GitHub 저장소](https://github.com/KMJ-lroise/Codyssey_1-2)

도서관에는 감상평을, 시네마에는 제작 과정을 남깁니다. 천문대에서는 포트폴리오로 고른 작품을 모아 볼 수 있어요. 전시용으로 고르는 일과 인터넷에 공개하는 일은 따로 설정합니다.

## 과제 평가 근거

| 평가 항목 | 확인할 내용 | 구현과 실행 자료 |
| --- | --- | --- |
| **5** | 배포 URL에서 CRUD 실행 | [작성](docs/demo/02-created.png) · [목록](docs/demo/03-list.png) · [조회](docs/demo/04-read.png) · [수정](docs/demo/05-updated.png) · [삭제](docs/demo/06-deleted.png) · [삭제 후 재조회](docs/demo/07-absent.png) |
| **15** | [라우팅 → 렌더링](#routing) | [main.jsx](src/main.jsx)에서 경로 매칭 → [Archive.jsx](src/pages/Archive.jsx)에서 화면 선택 → [Shelf.jsx](src/pages/Shelf.jsx)에서 상세 표시 |
| **16** | [Supabase 선택 이유와 연동 난점](#supabase) | [인증 처리](src/lib/emailProof.js) · [데이터와 파일 저장](src/lib/store.js) · [DB 권한 정책](supabase/schema.sql) |
| 1 | [경로 21개와 404](#routes) | [map.js](src/lib/map.js)의 pages 20개와 홈, 마지막 와일드카드 |
| 2 | [CRUD 화면별 책임](#crud) | [Editor](src/pages/Editor.jsx)와 [Shelf](src/pages/Shelf.jsx) |
| 3, 9, 13 | [공통 알림과 비동기 상태별 화면](#notice) | [Notice](src/components/Fields.jsx) 사용 위치와 재시도 과정 |
| 4 | [폼 검증, 오류, 제출 중 상태](#forms) | [Register](src/components/Register.jsx)와 [Editor](src/pages/Editor.jsx)의 submit |
| 6, 10, 12 | [커스텀 훅과 useEffect 실행 조건](#hooks) | [useRecords](src/hooks/useRecords.js)의 조회, 정렬, 정리, 재시도 |
| 7, 8, 11 | [폴더 구분, 공통 UI, props와 state](#structure) | [Editor](src/pages/Editor.jsx)와 자식 [Field](src/components/Fields.jsx) |
| 14 | [상태 변경과 다시 그려지는 UI](#render) | 검색, 상세 열기, 작업 버전 선택, 폼 입력 |

<a id="crud"></a>

## 배포 URL에서 CRUD 실행 증빙

[배포된 감상 목록 열기](https://frame-sky-island.littlealbatross16.chatgpt.site/?demo=1#/reviews?view=list) · [단계별 실제 주소](docs/demo/steps.json)

아래 사진은 배포 주소를 새 브라우저에서 열어 직접 입력한 **체험 모드** 결과입니다. `?demo=1`은 현재 브라우저의 IndexedDB에 저장합니다. 이 사진으로 확인한 범위는 화면 이동, 저장, 새로고침과 삭제입니다. Supabase 원격 저장은 [계정으로 점검하는 방법](#로그인과-실제-저장소-점검)에 따로 정리했습니다.

| 단계 | 화면에서 확인한 결과 | 실제 화면을 누르면 확대됩니다 |
| --- | --- | --- |
| 작성 · Editor | [입력 화면](docs/demo/01-form.png)에서 ‘구름 위의 마지막 열차’를 저장하자 상세 화면으로 이동했어요. | [![저장 직후](docs/demo/02-created.png)](docs/demo/02-created.png) |
| 조회 · Shelf | [새로고침한 목록](docs/demo/03-list.png)에서 작품을 누르고 표지를 열어 첫 감상평과 별점 4점을 확인했어요. | [![첫 감상평](docs/demo/04-read.png)](docs/demo/04-read.png) |
| 수정 · Editor → Shelf | 같은 작품에 ‘두 번째 감상’을 덧붙였어요. 다시 열었을 때 주소의 기록 번호가 같고 감상평도 바뀌었어요. | [![수정 후 다시 불러온 상세](docs/demo/05-updated.png)](docs/demo/05-updated.png) |
| 삭제 · Shelf | 삭제를 확인한 뒤 목록을 새로고침했어요. [이전 상세 주소](docs/demo/07-absent.png)에서도 작품을 찾지 못했어요. | [![삭제 후 빈 목록](docs/demo/06-deleted.png)](docs/demo/06-deleted.png) |

### 한 기록의 생성부터 삭제까지

이번 실행의 기록 번호는 `c6c52f49-9c70-4be9-b6c1-9ba564539467`입니다. [실행 로그](docs/demo/steps.json)에서 02·04·05·07의 주소를 비교할 수 있습니다. 다른 브라우저에서는 새 기록을 작성해 아래 과정을 재현할 수 있습니다.

| 작업 | 화면과 담당 함수 | 확인 기준 |
| --- | --- | --- |
| 등록 C | `/reviews/new`의 Editor.submit → store.save | 새 번호를 가진 상세 주소로 이동하고 저장 안내가 뜬다. |
| 목록 R | `/reviews?view=list`의 Records → Shelf | 새로고침 후에도 목록에 작품 한 건이 남는다. |
| 상세 R | `/reviews/:id`의 Shelf | 표지를 열면 “열차가 구름 사이로 사라질 때 창문에 남은 빛이 기억에 남았다.”가 보인다. |
| 수정 U | `/reviews/:id/edit`의 Editor.submit → store.save | 번호는 유지되고 새로고침 후 “다시 보니 마지막 장면의 기차 소리가 첫 장면과 이어진다.”가 보인다. |
| 삭제 D | 상세의 Shelf.remove → 확인창 → store.remove | 확인 후 목록 0건, 이전 상세 주소에서 “작품을 찾을 수 없습니다.”가 보인다. |

[Playwright 재현 코드](tests/deployed_crud.py)는 새 브라우저에서 직접 만든 체험 기록만 삭제합니다. 아래 명령을 저장소 루트에서 실행하면 검사를 통과한 뒤 `docs/demo/`의 캡처 7장과 로그를 새 결과로 교체합니다. 실행마다 기록 번호가 달라집니다.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/deployed_crud.py
```

<a id="routing"></a>

## 라우팅 → 렌더링 흐름

예를 들어 `#/reviews/new`에서 저장하면 `nav`가 상세 주소로 이동합니다. `useLocation()`이 새 `pathname`을 전달하면 App이 다시 렌더링됩니다. React Router가 `/reviews/:id`에 매칭한 뒤 Archive가 Records를 렌더링합니다. Records는 `useParams()`로 읽은 번호를 Shelf의 `selected`로 넘깁니다. 처음에는 로딩 안내가 보이고, 조회가 끝나면 `useRecords`의 상태 변경으로 Records가 다시 렌더링되어 해당 작품의 표지가 나타납니다. 이 과정에서 브라우저가 HTML을 다시 요청할 필요는 없습니다.

### 경로와 검색 옵션을 구별하는 방법

[main.jsx](src/main.jsx)는 배포 설정 `VITE_HASH=true`일 때 주소의 `#` 뒤를 읽는 HashRouter를 사용합니다. 로컬에서 이 설정을 비워 두면 BrowserRouter가 주소 경로를 읽어요. 예를 들어 `#/reviews?view=list`에서 경로인 `pathname`은 `/reviews`이고 목록을 열라는 옵션인 `search`는 `?view=list`입니다.

1. 도서관에서 큰 책을 누르면 [Interior](src/components/Interior.jsx)의 링크가 `/reviews/new`로 이동합니다. React Router가 일치하는 경로를 찾아요. `<Routes key={pathname}>`에서 경로가 달라지면 이전 화면을 내리고 새 화면을 만듭니다. 위쪽 메뉴와 로그인 정보는 Routes 밖에 있어 그대로 유지됩니다.
2. [Archive](src/pages/Archive.jsx)가 계정을 확인합니다. 로그인이 필요하면 Login이 뜨고, 작성할 수 있으면 Records가 경로 끝의 `/new`를 보고 [Editor](src/pages/Editor.jsx)를 엽니다. `/reviews/:id/edit`에서는 주소의 번호로 한 건을 읽어 기존 내용을 채워요.
3. 저장을 누르면 Editor가 입력을 검사하고 `store.save`의 답을 기다립니다. 성공하면 `nav`가 작성 주소를 `/reviews/기록번호`로 바꿔요. Records가 다시 자료를 읽고 [Shelf](src/pages/Shelf.jsx)가 번호에 맞는 작품과 저장 완료 안내를 그립니다. 상세 화면은 앞뒤 작품 이동을 위해 목록에서 해당 번호를 찾습니다.
4. 전체 목록을 누르면 `/reviews?view=list`가 열립니다. 같은 `/reviews`라도 옵션이 없으면 Room이 도서관을 보여줘요. 옵션만 바뀔 때는 Archive가 `search`를 다시 읽어 화면을 고릅니다. 삭제는 상세 화면의 Shelf가 확인창을 띄우고 `store.remove` 성공 후 목록으로 돌아갑니다.

<a id="routes"></a>

### 주소 목록과 404

[map.js](src/lib/map.js)의 `pages`에 20개, 홈 1개로 **정상 경로는 21개**입니다. 마지막 `*`까지 Route 선언은 22개입니다. `:id`는 기록 번호, `:username`은 공개 계정 식별자, `:token`은 링크에 든 초대 또는 열람 값이에요.

| 하는 일 | 경로 |
| --- | --- |
| 하늘섬 지도 | `/` |
| 감상 공간·작성·상세·수정 | `/reviews`, `/reviews/new`, `/reviews/:id`, `/reviews/:id/edit` |
| 영상 공간·작성·상세·수정 | `/projects`, `/projects/new`, `/projects/:id`, `/projects/:id/edit` |
| 천문대·개인 미리보기·공개 목록·공개 상세 | `/portfolio`, `/portfolio/preview/:id`, `/portfolio/:username`, `/portfolio/:username/:id` |
| 달력·내 계정·로그인·가입·관리 | `/calendar`, `/profile`, `/login`, `/signup`, `/admin` |
| 열람 초대·작품 공유·가입 초대 | `/invite/:token`, `/share/:token`, `/signup/:token` |
| 등록되지 않은 주소 | `*` → [Destination](src/pages/Destination.jsx)의 [404 화면 예시](https://frame-sky-island.littlealbatross16.chatgpt.site/#/unknown-page) |

<a id="structure"></a>

### 입력값과 화면을 누가 관리하나요?

- **pages**는 한 화면의 결정을 맡습니다. Editor는 제목과 감상평을 `draft`에 기억합니다. 제목을 바꾸면 자식 Field가 `onChange`로 알리고 부모 Editor가 `put`으로 draft를 갱신합니다. 새 값이 다시 `value`라는 prop으로 내려와요. 바뀌는 기억이 state, 부모가 전달하는 값과 함수가 props입니다.
- **components**는 여러 곳에서 같은 방식으로 쓰는 부분을 나눴습니다. [Fields.jsx](src/components/Fields.jsx)의 Field는 입력, Notice는 안내, Cover는 표지, FileLink는 첨부 링크를 맡아요. [Collection.jsx](src/components/Collection.jsx)의 CollectionHeading은 개수, Tile은 작품 한 칸, Score는 별점, Screening은 영상 상영을 맡습니다. 반면 영상 버전 편집은 [Studio](src/pages/Studio.jsx)에 두고 감상 입력과 분리했습니다.
- **hooks**는 화면이 달라도 같은 순서로 처리하는 일을 모읍니다. [useAccount](src/hooks/useAccount.js)는 로그인 변화와 회원 역할을 확인하고 [useMailLimit](src/hooks/useMailLimit.js)은 다음 인증 요청까지 남은 시간을 셉니다. [useSettings](src/hooks/useSettings.js)는 테마와 소리를 관리해 Context로 공유합니다.
- **lib**의 [store.js](src/lib/store.js)는 자료를 읽고 쓰는 방법을 맡습니다. 각 페이지가 저장소마다 다른 명령을 직접 다루지 않아도 됩니다.

<a id="forms"></a>

### 폼 검증과 제출 상태

[Register.jsx](src/components/Register.jsx)의 회원가입 폼에서 확인할 수 있는 세 단계입니다.

1. `submit`은 이미 `busy`이면 중복 요청을 중단합니다. 이름과 닉네임에서 앞뒤 공백을 제거한 후 하나라도 비면 `say("이름과 닉네임을 입력해 주세요.")`로 안내합니다.
2. 입력 검사를 통과하면 `set(true)`가 제출 버튼을 잠그고 문구를 ‘저장 중…’으로 바꿉니다. 인증 이메일과 아이디 사용 가능 여부를 확인한 뒤 비밀번호와 회원 정보를 저장합니다.
3. 중복 아이디나 연결 오류는 `msg`를 통해 `role="alert"`에 표시합니다. 성공하면 `done()`을 호출합니다. 요청이 끝나면 `finally`의 `set(false)`가 실행됩니다.

**감상 작성 폼**에서도 같은 원칙을 적용합니다. Editor의 submit은 제목·내용이 공백뿐이거나 날짜가 없으면 “제목, 날짜와 내용을 모두 입력해 주세요.”를 표시하고 저장을 멈춥니다. 공개 종료일이 시작일보다 늦은지도 검사합니다. 통과하면 `wait(true)`로 `busy`를 켜서 입력과 저장 버튼을 잠그고 “처리 중…”을 보여 줘요. 충돌이나 저장 실패는 Notice로 알리고 `wait(false)`로 다시 입력할 수 있게 합니다. 성공하면 위의 상세 화면으로 이동합니다.

<a id="hooks"></a>

### useRecords의 책임과 useEffect 의존성

[useRecords](src/hooks/useRecords.js)는 요청 시작부터 결과 정렬과 재시도까지 맡아요. 실제 코드에서 실행 조건과 정리 부분만 추리면 다음과 같습니다.

```js
useEffect(() => {
  let active = true;
  update({ loading: true });
  // store.list(kind, uid, id)의 결과를 active일 때만 반영합니다.
  return () => { active = false; };
}, [kind, uid, id, count]);
```

처음 화면을 그린 뒤 한 번 실행합니다. 이후 기록 종류(kind), 사용자(uid), 조회 번호(id), 재시도 횟수(count) 중 하나가 달라지면 다시 실행해요. 재시도 버튼이 reload를 부르면 count가 1 늘어납니다. 화면을 떠났을 때 늦게 도착한 답은 무시합니다.

<a id="notice"></a>

### Notice 사용 위치와 비동기 화면

[Notice](src/components/Fields.jsx)는 일반 안내에 `role="status"`, 오류에 `role="alert"`를 씁니다. `retry`를 전달할 때만 ‘다시 시도’ 버튼을 표시합니다. 목록 화면에서는 `loading` → 로딩 안내, `error` → 오류와 재시도, 성공한 빈 배열 → 빈 목록 안내, 성공한 기록 배열 → CollectionHeading과 Tile 순으로 각 조건에 맞게 분기합니다.

| Notice를 쓰는 곳 | 사용자에게 보이는 변화 |
| --- | --- |
| Archive · Records와 Room | Records는 로딩 중에 안내를 띄우고 실패하면 다시 시도 버튼을 보여 줍니다. Room은 배경을 유지하며 실패를 알립니다. 성공하면 Records가 Editor, Calendar 또는 Shelf를 엽니다. |
| Shelf | 빈 목록, 검색 결과 없음, 없는 작품, 저장 성공, 삭제 실패를 구별합니다. 자료가 있으면 Tile을 보여 줍니다. |
| Editor | 초안 충돌, 입력 오류, 저장 실패를 알립니다. |
| Studio | 첫 작업 노트 안내, 임시 저장 공간 부족, 작업 저장 오류를 알립니다. |
| [Access](src/pages/Access.jsx) | 계정 확인, 권한 부족, 유효하지 않은 초대, 재생 제한을 알립니다. |
| Collection · Screening | 영상 주소나 재생 권한을 확인해야 할 때 안내합니다. |

<a id="render"></a>

### 상태 변경과 렌더링 결과

| 사용자의 동작 | 상태가 바뀌는 코드 | 다시 그려지는 부분 |
| --- | --- | --- |
| 검색어 입력 | [Shelf](src/pages/Shelf.jsx)의 `set`이 `location.state.filter.q`를 교체 | `useMemo`가 `[rows, filter]`를 기준으로 거른 목록에 맞춰 CollectionHeading의 개수와 Tile이 달라진다. |
| 포스터 클릭 | [Shelf](src/pages/Shelf.jsx)의 `open(!opened)` | `opened`가 참이면 상세 본문이 나타난다. 개인 기록에서는 수정·삭제 버튼도 보인다. |
| 편집 버전 선택 | [Studio](src/pages/Studio.jsx)의 `move(tab, e.id)`가 `select(k)`로 `key` 변경 | `current`가 달라져 해당 버전의 작업 노트와 버전별 댓글이 바뀐다. |
| 제목 입력 | [Editor](src/pages/Editor.jsx)의 `put` → `change(next)` | 새 `draft.title`이 자식 Field의 `value`로 전달된다. |

<a id="supabase"></a>

## Supabase 선택 이유와 연동 난점

### 선택 기준

한 사람이 여러 기록을 만들고 한 작품에 여러 사람이 댓글을 달아요. PostgreSQL은 기록 번호로 이 관계를 연결할 수 있습니다. Supabase를 선택하면 로그인(Auth)으로 받은 사용자 번호를 기록의 주인과 비교하고, 큰 영상은 파일 보관함(Storage)에 따로 둘 수 있습니다. React에서는 같은 도구로 로그인과 저장 결과를 받아 화면을 갱신할 수 있어요.

이 프로젝트에서 중요한 조건은 개인 기록과 협업 기록을 같은 데이터베이스에서 관리하면서 소유자와 초대받은 사람에게 서로 다른 권한을 적용하는 것입니다. [store.list](src/lib/store.js)는 `records`에서 소유자와 종류로 조회 범위를 좁히고, 데이터베이스의 RLS 정책이 사용자별 접근을 검사합니다. 체험 모드에서는 같은 화면이 IndexedDB를 사용하므로 계정 간 권한 검증은 별도로 진행합니다.

### Auth·Postgres·Storage 연동 중 겪은 문제와 해결

- **이메일 인증** — 인증 메일에 숫자 대신 링크가 오고, 링크가 사용자 컴퓨터의 `localhost:3000`으로 돌아가 연결이 끊겼습니다. 배포 주소를 인증 설정에 등록하고, 메일 양식에 따라 링크와 번호를 처리합니다. 이미 사용한 링크는 다시 쓸 수 없어 재요청 대기 시간을 표시하고, 비밀번호를 설정한 회원은 비밀번호로 다시 로그인할 수 있게 했습니다.
- **저장 권한** — 화면에서 버튼만 숨기면 다른 사람이 주소를 직접 열 수 있어요. [schema.sql](supabase/schema.sql)의 행별 접근 규칙(RLS)이 기록 주인과 쓰기 권한을 확인합니다. 수정할 때는 기존 버전 번호인 revision도 비교해 다른 창에서 고친 내용을 덮어쓰지 않도록 합니다.
- **파일 연결** — 비공개 파일 주소를 그대로 저장하면 권한과 만료 문제가 생깁니다. `media`에 파일을 넣고 기록에는 보관 경로를 남깁니다. 열 때 `store.resolve`가 300초 동안 유효한 주소를 받습니다. 기록과 파일은 따로 삭제되므로 첨부파일까지 지울 때 다른 기록도 쓰는 파일을 제외하고, 정리에 실패하면 따로 안내합니다.

## 내 컴퓨터에서 실행하기

Node.js 22.12 이상을 설치하고 압축을 푼 폴더에서 터미널을 엽니다. 터미널은 컴퓨터에 짧은 주문을 적어 주는 창입니다. 아래 명령을 한 줄씩 입력하고 Enter를 누르세요.

| 명령 | 하는 일 | 성공 신호 |
| --- | --- | --- |
| npm ci | 필요한 도구를 정해진 버전으로 준비해요 | added … packages |
| npm run dev | 연습용 사이트를 켜요 | Local 옆 주소를 열면 섬이 보여요 |
| npm test | 연습용 데이터베이스로 권한을 검사해요 | PASS |
| npm run build | 인터넷에 올릴 파일을 묶어요 | built in … 과 dist 폴더 |
| npm run preview | 묶은 결과를 확인해요 | Local 주소가 보여요 |

실행 중인 서버를 멈출 때는 Ctrl+C를 누르세요. 다른 명령을 쓰려면 새 터미널을 열어도 됩니다.

## 해 보기

1. 도서관에서 큰 책을 누르고 이름과 감상평을 써서 저장해요. 포스터를 누르면 본문과 수정, 삭제 버튼이 나타나요.
2. 시네마에서 영사기를 눌러 프로젝트를 만들고 편집 탭에서 노트를 추가하세요. 미완료 수정 목록은 다음 편집으로 이어져요. 영상은 파일, 유튜브, Vimeo 또는 브라우저가 재생하는 HTTPS 동영상 주소를 사용해요. 다른 사이트의 재생 허용 여부에 따라 제한될 수 있어요.
3. 댓글에 2:05를 쓰고 저장한 뒤 시간을 눌러 보세요. 해당 버전의 125초 지점으로 이동해요. 다른 버전의 댓글까지 보려면 프로젝트 전체 댓글을 누르세요.
4. 캘린더에서 날짜별 두 종류의 기록 수를 확인하세요. 시간 테마는 기기 시간 기준으로 새벽 04시, 낮 08시, 노을 16시 30분, 밤 20시에 바뀝니다.

## 저장과 계정

설정이 비어 있으면 현재 브라우저의 IndexedDB에만 저장합니다. 사이트 데이터 삭제 시 사라지며 같은 브라우저를 쓰는 사람은 볼 수 있어요. 기밀 자료를 올리지 마세요. 서버 연결 시 기존 체험 기록은 자동으로 옮겨지지 않습니다.

새 Supabase 프로젝트에서 다음 순서로 준비합니다.

1. SQL Editor에서 supabase 폴더의 schema.sql → access.sql → guard.sql → gallery.sql → version_feedback.sql 순서로 각각 한 번 실행합니다. 이미 설치한 프로젝트에서는 다시 실행하지 마세요.
2. 이메일 인증을 켜고 아래 예시를 실제 관리자 이메일로 바꾸어 SQL Editor에서 한 번 실행하세요. 이메일 주소는 GitHub에 올리지 않습니다.

~~~sql
insert into reframe_private.founder(email) values ('owner@example.com');
~~~

3. guard.sql이 초대장과 첫 관리자 이메일을 검사합니다. 별도의 Before User Created 훅을 켜지 마세요. Authentication에서 Site URL을 배포 주소로 설정하고 같은 주소를 Redirect URLs에 등록하세요. 이메일 템플릿 Confirm signup과 Magic Link에 {{ .Token }}을 넣으면 인증번호로 로그인할 수 있습니다. 외부 수신자에게 보내려면 SMTP를 설정합니다. 첫 관리자는 등록한 이메일로 로그인해 인증을 마쳐야 해요. 초대장에서도 같은 방식으로 링크 주소를 붙여 넣으세요.
4. .env.example을 .env로 복사합니다. VITE_SUPABASE_URL에 프로젝트 URL, VITE_SUPABASE_ANON_KEY에 브라우저용 publishable 또는 anon 키를 입력하세요. 관리자용 service_role 키는 사용하지 마세요. .env는 Git에서 제외됩니다. 서버를 다시 켜고 로그인하세요.
5. 관리자에서 열람용 또는 회원가입용 링크를 만듭니다. 지정 이메일 또는 먼저 인증과 입장을 완료한 이메일에 연결합니다. 회원은 승인 전에는 작성할 수 없어요. 공동 작업 권한에 더해 글쓴이가 작품에서 작업자를 지정해야 합니다. 버전 이름과 영상 공유는 노트별로 켜세요. 작업자는 원글을 바꿀 수 없습니다.
6. 배포 서비스에 같은 환경변수를 별도로 등록하고 VITE_HASH=true로 설정해 빌드합니다. npm run build 결과인 dist를 배포합니다. 주소에 #이 들어가면 페이지를 새로고침해도 홈으로 튕기지 않아요. 일반 주소를 쓰려면 VITE_HASH를 지우고 모든 화면 경로를 index.html로 연결하세요.

공개 범위는 기본 비공개입니다. 초대 공개는 유효한 초대가 있거나 열람 권한을 받은 회원에게 보여요. 전체 공개는 일반 방문자도 볼 수 있어요. 기간은 한국 시간이며 기한이 지나면 새 조회에서 숨깁니다. 별도로 지정된 공동 작업자는 계속 접근할 수 있어요. 표지와 업로드한 완성본은 기본 비공개입니다. 완성본은 프로젝트 수정에서 파일을 고른 뒤 항목 공개 범위도 정하세요. 이미 발급한 파일 주소는 최대 5분 더 유효할 수 있어요. 공개할 외부 영상의 공유 설정도 확인하세요.

방문 로그의 IP는 서버가 해당 헤더를 제공할 때만 기록됩니다. 관리자 화면은 최근 90일 기록만 조회하며 자동 삭제는 별도로 설정해야 합니다. 운영 전 보관 기간, 동의문, 파일 정리와 메일 발송을 검토하세요. 복사 제한은 실수 방지용이며 화면 캡처나 외부 영상 주소 재공유를 완전히 막을 수 없습니다. 파일은 글 삭제 후에도 저장소에 남을 수 있습니다.

## React가 하는 일

React 19, JavaScript, React Router, Vite, CSS, Three.js, Supabase Auth·Postgres·Storage, idb-keyval, react-youtube, Vimeo Player를 씁니다.

- npm test는 PGlite로 권한 규칙을 검사합니다. 실제 서버의 메일 발송과 파일 전송은 별도 검증이 필요합니다.

## 가입과 기존 회원 로그인

- 처음 가입하는 사람은 관리자에게 **회원가입용 초대 링크**를 받습니다. 링크를 직접 열면 이메일만 입력하면 됩니다. 로그인 화면에서 ‘가입하기’를 선택했다면 이메일과 관리자 초대 링크를 함께 입력합니다. 인증 메일을 요청한 뒤 받은 링크나 번호로 인증하고 가입 정보를 저장합니다. 관리자가 승인한 뒤 부여받은 권한을 사용할 수 있습니다.
- 기존 회원은 아이디와 비밀번호를 입력하거나 ‘이메일 인증으로 로그인 · 비밀번호 찾기’를 선택합니다. 이메일 로그인은 새 계정을 생성하지 않습니다. 비밀번호 변경은 마이페이지에서 합니다.
- ‘로그인없이 구경만 하기’는 체험 모드입니다. 연습 기록은 해당 브라우저에만 저장됩니다.
- 관리자의 열람용 초대는 ‘초대 공개 작품 전체’ 또는 ‘작품 한 개 지정’ 중에서 선택합니다. 개별 목록에는 본인이 초대 공개로 설정한 작품이 표시됩니다. ‘회원 승인’과 ‘방문 기록’을 펼쳐 내역을 확인합니다. 방문 기록은 일반 접속 통계가 아니라 열람 초대에 따른 입장 및 작품 조회 내역입니다.

## 로그인과 실제 저장소 점검

마이페이지에서 **내 저장소 점검 → 저장소 점검 시작**을 누르면 비공개 시험 기록과 작은 파일을 만들고 지웁니다. 마지막으로 같은 번호를 다시 조회해 0건인지 확인합니다. **개인정보 없이 점검 결과 저장**을 누르면 사이트 주소, 점검 시각, 확인한 단계와 오류가 담긴 텍스트 파일을 받을 수 있어요. 이메일, 사용자 번호, 파일 경로와 인증 정보는 넣지 않습니다.

1. [로그인 화면](https://frame-sky-island.littlealbatross16.chatgpt.site/#/login)에서 아이디 또는 이메일과 비밀번호로 로그인하세요. 비밀번호를 잊었다면 **이메일 인증으로 로그인**을 선택하고 이메일을 입력하세요. 최신 메일의 Confirm email address 또는 Log In을 우클릭해 링크 주소를 복사한 후 로그인 화면에 붙여 넣으세요. 숫자가 온 경우 인증번호를 입력해도 됩니다. 이 주소를 공유하지 마세요. 이미 받은 유효한 메일은 발송 요청 없이 사용할 수 있어요. 60초는 중복 요청 방지 시간입니다. Supabase 기본 메일 발송 한도는 프로젝트 전체에서 시간당 2통입니다. 한도 초과 시 새 메일이 발송되지 않으므로 화면에 표시된 예상 시각 이후 한 번만 요청하세요. 관리자와 승인된 회원은 로그인한 후 마이페이지에서 비밀번호를 설정해 다음부터 메일 없이 로그인할 수 있어요.
2. [마이페이지](https://frame-sky-island.littlealbatross16.chatgpt.site/#/profile)에서 계정 권한을 확인하세요. 관리자와 개인 기록 권한이 있는 회원에게 **내 저장소 점검**이 나타납니다.
3. **저장소 점검 시작**을 누르고 결과가 나올 때까지 기다리세요. 새 비공개 기록과 작은 시험 파일을 만들어 검사하고 시험 자료만 지웁니다. 브라우저를 닫거나 연결이 끊기면 시험 자료가 남을 수 있습니다.
4. npm test는 연습용 데이터베이스와 가짜 서버 응답을 써서 권한과 정리 동작을 확인합니다. 실제 계정의 점검 결과는 마이페이지에 표시됩니다.

## 공동 작업 확인하기

관리자에서 회원에게 공동 작업 권한을 승인한 뒤 글쓴이가 해당 작품에서 작업자를 지정합니다. 제작 노트에서 공유한 버전만 작업자가 볼 수 있습니다. 영상 공유를 해제하면 해당 버전의 의견도 작업자에게 숨겨집니다. 작성자에게는 의견 기록이 남습니다. 이미 받은 파일 주소는 최대 5분간 유효할 수 있습니다.

공동 작업 의견에서 버전별 처리 그래프와 전체 처리 그래프를 전환할 수 있습니다. 작성 중인 의견은 현재 화면에서 버전별로 분리됩니다. 화면을 떠나기 전에는 의견 등록을 눌러 주세요. 개인 메모는 작업자에게 표시되지 않습니다.

## 임시 글과 파일 관리

- 감상 기록과 영상 프로젝트의 편집 내용, 제작 노트 초안은 현재 탭에서만 임시 보관합니다. 새로고침하더라도 같은 화면에서 이어 쓸 수 있습니다. 다른 기기에 표시하려면 저장을 눌러야 합니다. 탭을 닫거나 로그아웃하면 초안이 사라질 수 있습니다.
- 다른 탭에서 같은 작품을 먼저 저장한 경우 덮어쓰기를 막습니다. 새로고침 후 원본과 초안을 비교하세요. 기록의 기본 입력 화면에서는 이전 본문만 가져올 수 있습니다.
- 삭제는 기록만 지웁니다. 첨부파일까지 삭제는 현재 기록에 연결된 표지·영상·문서 중 다른 저장된 기록에서 사용하지 않는 파일까지 정리합니다. 이전에 첨부를 해제한 파일이나 저장 전에 버린 초안의 파일은 남을 수 있습니다. 정리 실패 시 목록에 안내가 표시됩니다.

## 도서관과 천문대 이용 방법

- 표지 보기와 목록 보기를 전환할 수 있습니다. 검색하고 작품을 연 다음 전체 목록을 누르면 검색어와 정렬 조건을 유지합니다.
- 천문대의 개인 미리보기는 직접 고른 프로젝트 모음입니다. 공유할 완성본 파일이나 외부 주소가 있으면 그 영상을 먼저 보여 주고, 없으면 가장 최근에 추가한 재생 가능한 완성본 노트를 사용합니다. 이 선택만으로 다른 사람에게 작품이 공개되지는 않습니다.
- 캘린더는 감상 기록과 영상 기록을 구분합니다. 영상은 프로젝트를 시작한 날과 각 제작 노트를 기록한 날을 각각 집계합니다. 날짜를 선택한 후 노트 제목을 누르면 그 작업 단계와 버전으로 이동합니다.

### 아이디와 작성자 표시
기존 Supabase 설정 후 `supabase/identity.sql`을 한 번 적용합니다. 아이디 로그인은 `supabase functions deploy artist-login --no-verify-jwt`로 배포합니다. 이 함수는 로그인 전 호출되며 Supabase Auth로 비밀번호를 직접 확인합니다. 서비스 역할 키는 서버에서만 사용합니다.

신규 회원은 관리자가 발급한 회원가입 링크로 이메일을 인증합니다. 인증한 이메일을 그대로 쓰거나 3~32자의 별도 아이디를 정할 수 있습니다. 비밀번호는 12자 이상입니다. 이름은 접근 관리에 사용하고 게시물에는 닉네임을 표시합니다. 가입 후에는 관리자가 승인한 권한만 쓸 수 있습니다. 이메일 인증 직후 아이디, 이름, 닉네임, 비밀번호를 한 번에 등록합니다. 로그인 후 비밀번호는 마이페이지에서 변경합니다.

## 천문대에 작품 걸기

1. 내 영상 기록에서 작품을 열고 표지를 넣어요. **내 포트폴리오 미리보기에 추가**를 체크하면 로그인한 내 천문대에만 추가됩니다.
2. 다른 사람도 보게 하려면 **공개 범위와 기간**에서 게시물과 표지 이미지의 공개 범위를 각각 선택하세요. 전체 공개로 저장하면 상세 화면에서 공개 주소를 복사할 수 있어요. 초대 공개 작품은 관리자에게 받은 초대 권한이나 회원 열람 권한이 있어야 보여요.
3. 방문자는 메뉴의 **공개 작품**에서 볼 수 있는 기록만 확인해요. 크리스털은 한 번에 여섯 개씩 표시됩니다. 표지 공개를 허용하지 않으면 해당 자리가 투명해요. 사진을 누르면 상세 화면이 열립니다.
4. 다른 환경에 설치할 때는 마이페이지의 공개 페이지 주소에서 마지막 사용자 번호를 복사해 .env의 VITE_PUBLIC_ARTIST에 넣고 다시 빌드하세요. 이 값은 대표 전시 주소를 정합니다. 접근 권한은 Supabase가 확인합니다.
5. 기간은 한국 시간 기준으로 시작 시각부터 종료 시각 직전까지입니다. 기간이 끝나면 일반 방문자와 초대 방문자의 새 열람 요청이 거절됩니다. 이미 열어 둔 목록은 창으로 돌아오거나 30초마다 다시 확인해요. 기존에 발급한 파일 주소는 최대 5분간 유효할 수 있어요. 공동 작업 권한은 별도로 관리해 주세요.


## 공간 안에서 이동하기

- 도서관의 큰 책은 감상 기록 작성, 필름은 전체 감상 목록을 열어요. 사진을 등록한 기록 중 최근 12개의 표지가 필름에 들어갑니다.
- 수중 영화관의 영사기는 영상 기록 작성, 스크린은 영상 목록을 열어요. 표지가 여러 개면 5.8초마다 바뀝니다.
- 천문대에서는 사진이 든 크리스털을 눌러 상세 화면을 열어요. 아래 작품 이름을 누르면 목록이 열립니다.
- 이름 옆 뒤로가기 버튼은 이전 화면을 열어요. Frame 하늘섬 이름을 누르면 지도로 돌아와요. 섬을 선택할 때마다 입장 연출이 재생되며, 위쪽 별 모양 버튼을 끄면 바로 이동해요.
- 로그인 전에는 개인 기록을 쓰거나 읽으려 할 때 로그인 화면이 열립니다. 체험 모드는 해당 기기의 브라우저에만 저장됩니다.
