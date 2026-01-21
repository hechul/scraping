# 굿포펫 상품 이미지 크롤러

웹 스크래핑을 통해 굿포펫 쇼핑몰의 제품 이미지를 자동으로 수집하는 도구입니다.

## 📋 필수 요구사항

- **Node.js** 설치 필요
- **npm** (Node.js와 함께 설치됨)

## 🚀 설치 방법

```bash
# 저장소 클론
git clone https://github.com/hechul/scraping.git
cd scraping

# 패키지 설치
npm install
```

## 📦 포함된 파일

| 파일명 | 설명 |
|--------|------|
| `crawl.js` | 수동 선택 방식 크롤러 (이미지를 보고 저장 여부 선택) |
| `download-all.js` | 자동 다운로드 (모든 상세 이미지를 제품별 폴더에 저장) |
| `filter-images.js` | 이미지 필터링 (저장된 이미지를 보고 삭제 여부 선택) |

## 💡 사용 방법

### 방법 1: 수동 선택 (권장)

실시간으로 이미지를 확인하며 저장할 이미지를 선택합니다.

```bash
node crawl.js
```

**동작 과정:**
1. 제품 목록 페이지 접속
2. 각 제품의 상세 페이지 순회
3. 상세 이미지를 브라우저에 표시
4. 사용자 입력 대기:
   - `y` = 저장
   - `n` = 건너뛰기
   - `q` = 종료

**저장 위치:** `ingredients/` 폴더

---

### 방법 2: 자동 다운로드 + 필터링

모든 이미지를 먼저 다운로드한 후, 나중에 선별합니다.

#### 1단계: 모든 이미지 다운로드
```bash
node download-all.js
```

- 모든 제품의 상세 이미지를 자동으로 다운로드
- 제품별 폴더에 저장
- 사용자 입력 없이 자동 실행

**저장 위치:** `all-images/제품명/` 폴더

#### 2단계: 필요 없는 이미지 삭제
```bash
node filter-images.js
```

- 저장된 이미지를 하나씩 브라우저에 표시
- 사용자 입력:
   - `y` = 삭제
   - `n` = 유지
   - `q` = 종료

---

## ⚙️ 설정

### 크롤링 대상 변경

`crawl.js`, `download-all.js` 파일에서 URL 수정:

```javascript
const categoryUrl = 'https://goodforpet.co.kr/product/list.html?cate_no=24';
```

### 딜레이 시간 조정

- **페이지 로드 후**: `3000ms` (3초)
- **이미지 표시 후**: `1000ms` (1초)
- **스크롤 간격**: `500ms` (0.5초)

```javascript
await page.waitForTimeout(3000);  // 밀리초 단위
```

---

## 📂 폴더 구조

```
scraping/
├── crawl.js              # 수동 선택 크롤러
├── download-all.js       # 자동 다운로드
├── filter-images.js      # 이미지 필터링
├── package.json          # 프로젝트 정보
├── package-lock.json     # 의존성 잠금
├── ingredients/          # crawl.js 저장 위치
└── all-images/           # download-all.js 저장 위치
    ├── 제품A/
    │   ├── 1.jpg
    │   └── 2.jpg
    └── 제품B/
        └── 1.jpg
```

---

## 🛠️ 기술 스택

- **Playwright**: 브라우저 자동화
- **Node.js**: JavaScript 런타임
- **fs**: 파일 시스템
- **readline**: 사용자 입력

---

## 📝 주의사항

- 브라우저가 자동으로 실행됩니다 (`headless: false`)
- 인터넷 연결이 필요합니다
- 대량 크롤링 시 서버 부하를 고려하세요
- 저작권 및 이용 약관을 준수하세요

---

## 🐛 문제 해결

### playwright 설치 오류
```bash
npx playwright install chromium
```

### 이미지가 안 보여요
- 브라우저 창이 최소화되어 있는지 확인
- `headless: false` 설정 확인

### 제품을 찾지 못해요
- URL이 올바른지 확인
- 페이지 구조가 변경되었을 수 있음 (CSS 선택자 수정 필요)

---

## 📄 라이선스

개인 학습용 프로젝트입니다.
