# 상품 이미지 크롤러

굿포펫 / 네이버 스마트스토어 상품 이미지를 자동으로 수집하는 도구입니다.

---

## 설치 방법

### 1. Node.js 설치

[Node.js 공식 사이트](https://nodejs.org/)에서 LTS 버전 다운로드 후 설치

설치 확인:
```bash
node -v
npm -v
```

### 2. 프로젝트 폴더로 이동

```bash
cd "C:\Users\희철\OneDrive\바탕 화면\scraping"
```

### 3. 패키지 설치

```bash
npm install
```

### 4. Playwright 브라우저 설치

```bash
npx playwright install chromium
```

---

## 파일 설명

| 파일명 | 설명 |
|--------|------|
| `download-naver.js` | 네이버 스마트스토어 크롤러 (로그인 지원) |
| `crawl.js` | 굿포펫 수동 선택 크롤러 |
| `download-all.js` | 굿포펫 자동 다운로드 |
| `filter-images.js` | 다운로드된 이미지 필터링 |

---

## 네이버 스마트스토어 크롤러 사용법

### 실행

```bash
node download-naver.js
```

### 실행 순서

1. 브라우저가 열리고 네이버 로그인 페이지로 이동
2. **직접 로그인** (자동 로그인 아님)
3. 로그인 완료 후 터미널에서 `Enter` 입력
4. 스토어로 이동하여 자동 크롤링 시작

### 설정 변경

`download-naver.js` 파일 상단의 `CONFIG` 수정:

```javascript
const CONFIG = {
  storeId: 'jh-bio',           // 스토어 ID (URL에서 확인)
  baseUrl: 'https://smartstore.naver.com',
  saveDir: 'all-images',       // 저장 폴더
  pageDelay: 7000,             // 페이지 로딩 대기 (ms)
  minDelay: 20000,             // 제품 간 최소 대기 (ms)
  maxDelay: 40000,             // 제품 간 최대 대기 (ms)
  breakAfter: 3,               // N개마다 휴식
  breakTime: 120000            // 휴식 시간 (ms)
};
```

**스토어 ID 확인 방법:**
```
https://smartstore.naver.com/jh-bio
                             ^^^^^^ 이 부분이 storeId
```

### 저장 위치

```
all-images/
├── 제품명A/
│   ├── 1.jpg
│   ├── 2.jpg
│   └── 3.jpg
├── 제품명B/
│   └── 1.jpg
└── ...
```

### 보안 인증 대응

- 크롤링 중 보안 인증(숫자 맞추기 등)이 뜨면 직접 해결
- 해결 후 터미널에서 `Enter` 입력하면 계속 진행
- 이미 다운로드한 제품은 자동으로 건너뜀 (재실행 가능)

---

## 굿포펫 크롤러 사용법

### 수동 선택 방식

```bash
node crawl.js
```

- 이미지를 보고 저장 여부 선택
- `y` = 저장, `n` = 건너뛰기, `q` = 종료
- 저장 위치: `ingredients/`

### 자동 다운로드

```bash
node download-all.js
```

- 모든 상세 이미지 자동 다운로드
- 저장 위치: `all-images/`

### 이미지 필터링

```bash
node filter-images.js
```

- 다운로드된 이미지를 보고 삭제 여부 선택
- `y` = 삭제, `n` = 유지, `q` = 종료

---

## 폴더 구조

```
scraping/
├── download-naver.js     # 네이버 스마트스토어 크롤러
├── crawl.js              # 굿포펫 수동 크롤러
├── download-all.js       # 굿포펫 자동 크롤러
├── filter-images.js      # 이미지 필터링
├── package.json
├── README.md
├── ingredients/          # crawl.js 저장 위치
└── all-images/           # 자동 다운로드 저장 위치
```

---

## 문제 해결

### Playwright 설치 오류

```bash
npx playwright install chromium --with-deps
```

### "제품을 찾지 못했습니다" 오류

- 스토어 ID가 올바른지 확인
- 해당 스토어에 상품이 있는지 확인
- 네이버 페이지 구조가 변경되었을 수 있음

### 보안 인증이 너무 자주 뜸

`CONFIG`에서 딜레이 값 증가:
```javascript
minDelay: 30000,    // 30초
maxDelay: 60000,    // 60초
breakAfter: 2,      // 2개마다 휴식
breakTime: 180000   // 3분 휴식
```

### 브라우저가 안 열림

```bash
npx playwright install chromium
```

---

## 주의사항

- 과도한 크롤링은 IP 차단될 수 있음
- 저작권 및 이용약관 준수
- 개인 학습/연구 목적으로만 사용
