# TradeFlow Frontend

TradeFlow 암호화폐 자동매매 서비스의 프런트엔드입니다. 첫 화면(`/`)은 초록색 캐릭터와 스크롤 애니메이션으로 구성한 소개 페이지이며, 기존 시세·대시보드 홈페이지는 `/home`에서 확인할 수 있습니다.

React + TypeScript + Vite를 사용합니다. 회원가입·로그인·내 정보 조회·토큰 갱신·로그아웃·Upbit 설정과 실제 잔고 조회는 백엔드 API에 연결되어 있으며, 시세·전략·거래 화면은 샘플 데이터 단계입니다.

## 실행

Node.js와 npm이 필요합니다. 이번 구현은 Node.js `26.4.0`, npm `11.17.0`에서 확인했습니다.

```bash
# 프런트엔드 저장소로 이동하고 잠금 파일 기준으로 의존성을 설치합니다.
cd /Users/mac/Dev/TradeFlow/tradeflow-frontend
npm ci

# 개발 서버를 실행합니다. 이미 사용 중인 포트라면 다른 포트로 자동 변경하지 않습니다.
npm run dev
```

브라우저에서 <http://127.0.0.1:5173/>을 엽니다.

첫 화면에서 말풍선이 떨어지고 쌓인 뒤, 스크롤하면 캐릭터 중심으로 모입니다. 마지막에는 캐릭터가 몸을 숙였다가 튀어 오르며 인사합니다. 역스크롤로 장면을 되돌릴 수 있고, 모션 감소 설정에서는 완성된 캐릭터와 소개 문구를 바로 표시합니다. 로그인 버튼은 실제 로그인 폼을 엽니다.

장면 구성은 `src/components/landing/Landing.tsx`, 스타일은 `Landing.css`, 물리·스크롤 계산은 `src/lib/landingScene.ts`에 있습니다. 최초 낙하·충돌에는 Matter.js를 사용하고, 모이는 구간은 스크롤 진행률에 따라 위치·회전·크기를 직접 계산합니다. 이미지 원본은 `src/assets/mascot.png`, `src/assets/logo.png`를 사용합니다.

| 명령                | 역할                                          |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Vite 개발 서버와 빠른 새로고침                |
| `npm run typecheck` | TypeScript 타입 검사                          |
| `npm test`          | 인증 상태·API 요청 자동 테스트                |
| `npm run build`     | 타입 검사 후 `dist/`에 배포용 정적 파일 생성  |
| `npm run preview`   | 빌드 결과를 <http://127.0.0.1:4173/>에서 확인 |

## 구현 범위

1. **헤더:** 로고, 6개 메뉴의 hover·클릭 드롭다운, 로그인·회원가입, 모바일 메뉴
2. **히어로:** 서비스 소개, 시작 버튼, HTML·CSS·SVG 기반 대시보드와 코인 비주얼
3. **시장:** 4개 순위 카드, 각 5개 종목, 현재가·등락률·SVG Sparkline
4. **기능과 현황:** 자동 전략 실행·모니터링·리스크 관리 소개, 샘플 서비스 지표
5. **전략과 CTA:** 전략 3개 소개, 상세보기 모달, 시작하기 배너
6. **인증:** 회원가입·로그인, 로그인 후 홈 이동·닉네임 표시, 새로고침 복원, 자동 갱신·로그아웃
7. **미리보기 인터랙션:** 샘플 시세 검색, 대시보드 상태 표시 토글

인증은 kind의 PostgreSQL·Identity 배포를 사용합니다. 편하게 실행하려면 `tradeflow-infra`에서 `make dev`, 종료는 `make clean`을 사용합니다. 포트 전달과 Vite만 백그라운드에서 관리하며 DB·Pod는 유지합니다. 직접 실행하려면 아래 명령을 별도 터미널에서 유지한 뒤 `npm run dev`로 프런트를 실행합니다.

```bash
kubectl --context kind-tradeflow-local -n tradeflow port-forward service/identity 8000:8000
```

Vite는 `/auth`를 `http://127.0.0.1:8000`, `/assets/live`를 `http://127.0.0.1:8001`로 전달합니다. 잔고 조회를 직접 실행할 때는 별도 터미널에서 Asset의 service/asset-live 8001:8000 port-forward도 유지합니다. 브라우저는 `http://localhost:5173` 또는 `http://127.0.0.1:5173` 중 하나를 일관되게 사용합니다. 포트 전달이 종료되거나 API Pod 교체로 끊기면 위 명령을 다시 실행합니다. 운영에서는 `/auth`를 Identity로 전달하는 별도 배포 라우팅이 필요합니다.

Access Token은 메모리에만 두고 localStorage·sessionStorage에 저장하지 않습니다. Refresh Token은 HttpOnly 쿠키이며 JavaScript로 읽지 않습니다. 새로고침 시 쿠키로 한 번 갱신하고, 실행 중에는 Access Token 만료 30초 전에 갱신합니다. 쿠키 변경 요청은 순서대로 실행하며, 같은 시점의 갱신은 하나로 합칩니다. 지원 브라우저는 Web Locks로 탭 사이의 쿠키 교체도 직렬화합니다.

로그아웃 시 늦게 도착한 갱신 응답은 무시합니다. 서버의 로그아웃이 실패하면 실패 메시지와 재시도를 표시합니다. 아이디·닉네임 중복, 잘못된 비밀번호와 서버 연결 실패도 화면에 안내합니다. 설정의 키 등록/상태 조회와 실전 잔고 조회도 연결했습니다. 주문·전략 실행과 시장 카드의 실시간 연결은 아직 없습니다.

## Upbit 설정·실전 잔고

/home/settings는 실제 키를 입력받아 서버에서 검증·암호화 등록하고 등록 상태를 조회합니다. 등록 원문은 다시 표시하거나 브라우저 저장소에 보관하지 않습니다. 연결 해제는 서버 조건 조회 미연결로 사유와 함께 비활성화돼 있습니다.

/home/balances는 로그인한 본인의 실제 거래소 잔고를 표시하며 진입/버튼 새로고침으로 HTTP 조회합니다. WebSocket 잔고 스트림이 아닙니다. 키 미연결·조회 실패·빈 계좌를 구분하고 금액 문자열을 숫자 변환 없이 표시합니다. 계정 변경/로그아웃 시 기존 잔고를 제거하고 늦은 응답을 무효화합니다.

관련 코드는 src/components/settings/Settings.tsx, src/components/balances/Balances.tsx, src/lib/assetApi.ts에 있습니다. 사용자가 실제 키 등록·Upbit 잔고 대조·키보드/버튼 새로고침·로그아웃을 확인했습니다. 시장 카드/전략 소개는 샘플이며 Strategy 수집 API와 아직 연결하지 않았습니다.

전역 정책·구현 현황은 [tradeflow-docs](https://github.com/tradeflowdev/tradeflow-docs)를 따릅니다.

## 소스 구조

```text
src/
├── main.tsx                     # React 앱 시작과 전역 CSS
├── App.tsx                      # 소개 페이지와 기존 /home 구분
├── assets/                      # mascot.png·logo.png 원본 이미지
├── lib/
│   ├── landingScene.ts          # 낙하·충돌·스크롤 장면 계산
│   ├── authValidation.ts        # 인증 입력 검증
│   ├── identityApi.ts           # 인증 HTTP 요청
│   ├── authSession.ts           # 토큰·로그인 상태와 갱신 순서 관리
│   └── navigation.ts            # 새로고침 없는 홈 이동
├── data/
│   └── home.ts                  # 샘플 데이터·타입·가격 표시 함수
├── components/
│   ├── auth/                    # 로그인 상태 공유·입력 폼·헤더 표시
│   ├── landing/
│   │   └── Landing.tsx          # 초록색 스크롤 소개와 시작 버튼
│   ├── layout/
│   │   ├── Header.tsx           # 메뉴·모바일 내비게이션
│   │   └── Footer.tsx           # 서비스 안내와 푸터
│   ├── home/
│   │   ├── Hero.tsx             # 소개와 실제 HTML 대시보드
│   │   ├── Markets.tsx          # 4개 시세 카드
│   │   ├── Overview.tsx         # 기능·샘플 지표
│   │   ├── Strategies.tsx       # 전략 소개
│   │   └── StartBanner.tsx      # 하단 시작하기 배너
│   └── ui/
│       ├── Logo.tsx             # 공통 로고
│       ├── CoinIcon.tsx         # CSS·SVG 코인 심볼
│       ├── Sparkline.tsx        # 재사용 가능한 SVG 그래프
│       └── PreviewDialog.tsx    # 상세·검색·폼 미리보기
└── styles/
    └── global.css               # 색상·너비·버튼 등 공통 스타일
```

영역별 CSS는 해당 컴포넌트 옆에 있습니다. React·React DOM·Lucide·Matter.js와 Vite·TypeScript 개발 도구를 사용합니다. 별도 차트 라이브러리와 UI 프레임워크는 사용하지 않습니다.

## 데이터와 시각 표현

- `src/data/home.ts`의 시세와 차트는 고정된 샘플입니다. 실제 현재가나 시장 순위를 의미하지 않습니다.
- 시세의 상승은 녹색, 하락은 적색으로 구분합니다.
- 서비스 현황 숫자도 UI용 예시이며 실제 운영 지표가 아닙니다.
- 전략의 검증된 수익률을 임의로 표시하지 않고, 성과는 **집계 전**으로 표시합니다.
- 히어로는 이미지 파일이 아니라 실제 HTML·CSS·SVG로 렌더링합니다.
- 백엔드 연결 시 화면용 타입에 맞춰 조회 계층을 추가할 수 있도록 데이터와 컴포넌트를 분리했습니다.

## 반응형과 접근성

- 시세 카드는 화면 너비에 따라 4열 → 2열 → 1열로 변경됩니다.
- 작은 화면에서는 헤더 메뉴를 접고, 히어로 소개 다음에 대시보드를 배치합니다.
- 키보드 포커스 표시, 본문 바로가기, 폼 레이블과 표 제목을 제공합니다.
- 모달은 브라우저의 `dialog` 요소를 사용해 포커스를 제한하고 Escape로 닫습니다.
- 모션 감소 설정을 사용하면 이동·전환 효과를 줄입니다.
- 의미 있는 코드 블록에는 학습을 위한 한국어 주석을 작성합니다.

## 확인 방법

`npm run build`로 타입 검사와 빌드를, `npm test`로 인증 요청·중복 갱신 방지·로그아웃 중 늦은 응답 무시 등을 확인합니다. 사용자가 브라우저에서 회원가입·중복 오류·잘못된 비밀번호·로그인·홈 이동·새로고침 복원·로그아웃을 확인했습니다. 이후 화면 검증은 사용자가 직접 진행하며, 모바일 추가 검증은 보류합니다.
