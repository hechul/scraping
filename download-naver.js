const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const CONFIG = {
  storeId: 'jh-bio',
  baseUrl: 'https://smartstore.naver.com',
  saveDir: 'all-images',
  scrollCount: 3,
  scrollDelay: 2000,
  pageDelay: 7000,
  minDelay: 20000,          // 제품 간 최소 20초
  maxDelay: 40000,          // 제품 간 최대 40초
  maxProducts: 9999,        // 제한 없음 (전체)
  breakAfter: 3,            // 3개마다 휴식
  breakTime: 120000         // 휴식 2분
};

function askQuestion(query) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise(resolve => rl.question(query, ans => {
    rl.close();
    resolve(ans);
  }));
}

function randomDelay(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 사람처럼 마우스 움직이기
async function humanMouseMove(page) {
  const viewport = page.viewportSize();
  const movements = randomDelay(2, 5);

  for (let i = 0; i < movements; i++) {
    const x = randomDelay(100, viewport.width - 100);
    const y = randomDelay(100, viewport.height - 100);

    await page.mouse.move(x, y, {
      steps: randomDelay(10, 25)
    });
    await page.waitForTimeout(randomDelay(100, 400));
  }
}

// 사람처럼 스크롤하기
async function humanScroll(page, times) {
  for (let i = 0; i < times; i++) {
    const scrollAmount = randomDelay(200, 600);
    const direction = Math.random() > 0.15 ? 1 : -1;  // 15% 확률로 위로

    await page.mouse.wheel(0, scrollAmount * direction);

    const readTime = randomDelay(800, 2500);
    await page.waitForTimeout(readTime);

    // 가끔 마우스도 움직임
    if (Math.random() > 0.6) {
      await humanMouseMove(page);
    }

    // 가끔 더 오래 멈춤 (읽는 것처럼)
    if (Math.random() > 0.8) {
      await page.waitForTimeout(randomDelay(2000, 4000));
    }
  }
}

async function checkSecurityPage(page) {
  const pageStatus = await page.evaluate(() => {
    const text = document.body.innerText;
    return {
      isSecurity: text.includes('보안 확인') ||
                  text.includes('자동 입력 방지') ||
                  document.querySelector('#captcha') !== null ||
                  window.location.href.includes('captcha'),
      isRateLimit: text.includes('접속이 많') ||
                   text.includes('잠시 후') ||
                   text.includes('새로고침') && text.includes('이전')
    };
  });

  if (pageStatus.isRateLimit) {
    console.log('\n' + '🚫 '.repeat(20));
    console.log('⚠️  접속 제한 감지! 2분간 대기합니다...');
    console.log('🚫 '.repeat(20) + '\n');

    await page.waitForTimeout(120000); // 2분 대기
    console.log('✓ 대기 완료, 다시 시도합니다...\n');
    return true;
  }

  if (pageStatus.isSecurity) {
    console.log('\n' + '⚠️ '.repeat(30));
    console.log('🛑 네이버 보안 확인이 감지되었습니다!');
    console.log('📝 브라우저 창에서 보안 확인을 완료해주세요.');
    console.log('✅ 완료 후 아무 키나 눌러 계속 진행하세요.');
    console.log('⚠️ '.repeat(30) + '\n');

    await askQuestion('완료했으면 Enter를 눌러주세요...');

    await page.waitForTimeout(2000);
    console.log('✓ 크롤링 재개합니다...\n');
    return true;
  }

  return false;
}

async function downloadImage(page, url, savePath) {
  try {
    const response = await page.request.get(url);
    const buffer = await response.body();
    fs.writeFileSync(savePath, buffer);
    return true;
  } catch (error) {
    console.log(`   ❌ 다운로드 실패: ${error.message}`);
    return false;
  }
}

async function main() {
  const baseDir = path.join(__dirname, CONFIG.saveDir);
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir);
  }

  const browser = await chromium.launch({ 
    headless: false,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--disable-dev-shm-usage',
      '--no-sandbox'
    ]
  });
  
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul'
  });
  
  const page = await context.newPage();
  
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => false,
    });
  });

  const storeUrl = `${CONFIG.baseUrl}/${CONFIG.storeId}`;
  
  console.log('='.repeat(60));
  console.log('네이버 스마트스토어 크롤링 시작');
  console.log(`스토어: ${storeUrl}`);
  console.log('='.repeat(60));

  await page.goto(storeUrl);
  await page.waitForTimeout(CONFIG.pageDelay);
  
  await checkSecurityPage(page);

  console.log('\n전체 상품 버튼 찾는 중...');
  
  try {
    await page.click('text=전체상품');
    await page.waitForTimeout(3000);
  } catch (e) {
    console.log('→ 전체상품 버튼을 찾지 못했습니다.');
    console.log('→ 현재 페이지에서 상품을 수집합니다.\n');
  }

  console.log('페이지 스크롤 중...');
  await page.evaluate(async (config) => {
    for (let i = 0; i < config.scrollCount; i++) {
      const scrollAmount = Math.floor(Math.random() * 300) + 700;
      window.scrollBy(0, scrollAmount);
      await new Promise(r => setTimeout(r, config.scrollDelay));
    }
  }, { scrollCount: CONFIG.scrollCount, scrollDelay: CONFIG.scrollDelay });

  await page.waitForTimeout(3000);

  console.log('상품 링크 수집 중...');
  const productUrls = await page.evaluate((baseUrl) => {
    const links = Array.from(document.querySelectorAll('a[href*="/products/"]'));
    
    const urls = links
      .map(a => {
        const href = a.href;
        if (href.includes('/products/') && !href.includes('#')) {
          return href.split('?')[0];
        }
        return null;
      })
      .filter(url => url !== null);
    
    return [...new Set(urls)];
  }, CONFIG.baseUrl);

  console.log(`\n총 ${productUrls.length}개 제품 발견!`);
  console.log(`예상 소요 시간: 약 ${Math.ceil(productUrls.length * 5.5 / 60)}분`);
  
  if (productUrls.length === 0) {
    console.log('\n❌ 제품을 찾지 못했습니다.');
    console.log('→ 페이지 구조를 확인해주세요.');
    console.log('→ CSS 선택자를 수정해야 할 수 있습니다.');
    await browser.close();
    return;
  }

  console.log('\n='.repeat(60));
  console.log('모든 이미지 자동 다운로드 시작!');
  console.log('='.repeat(60));

  for (let i = 0; i < productUrls.length; i++) {
    console.log(`\n[제품 ${i + 1}/${productUrls.length}]`);
    
    if (i > 0 && i % CONFIG.breakAfter === 0) {
      console.log('\n' + '☕'.repeat(20));
      console.log(`😴 ${CONFIG.breakTime/1000}초 휴식 중... (${CONFIG.breakAfter}개마다 휴식)`);
      console.log('   봇 감지 방지를 위한 대기 시간입니다.');
      console.log('☕'.repeat(20) + '\n');
      await page.waitForTimeout(CONFIG.breakTime);
      console.log('✓ 휴식 완료! 크롤링 재개합니다.\n');
    }
    
    try {
      const delay = randomDelay(CONFIG.minDelay, CONFIG.maxDelay);
      console.log(`→ ${(delay/1000).toFixed(1)}초 대기 중...`);
      await page.waitForTimeout(delay);
      
      await page.goto(productUrls[i]);
      await page.waitForTimeout(CONFIG.pageDelay);
      
      await checkSecurityPage(page);

      const productName = await page.evaluate(() => {
        const selectors = [
          '#content h2',
          '#content h3',
          '#MAIN_CONTENT_ROOT_ID h2',
          '#MAIN_CONTENT_ROOT_ID h3',
          '.prod_name',
          '.product_title',
          'h2',
          'h3',
          '.title'
        ];
        
        for (const selector of selectors) {
          const el = document.querySelector(selector);
          if (el && el.textContent.trim()) {
            return el.textContent.trim();
          }
        }
        return 'unknown';
      });

      const safeName = productName.replace(/[<>:"/\\|?*]/g, '').substring(0, 50);
      console.log(`제품명: ${safeName}`);

      const productDir = path.join(baseDir, safeName);
      
      if (fs.existsSync(productDir)) {
        const existingFiles = fs.readdirSync(productDir).filter(f => /\.(jpg|jpeg|png|gif|webp)$/i.test(f));
        if (existingFiles.length > 0) {
          console.log(`→ ⏭️  이미 다운로드됨 (${existingFiles.length}개 이미지), 건너뛰기`);
          continue;
        }
      }
      
      if (!fs.existsSync(productDir)) {
        fs.mkdirSync(productDir);
      }

      // 상세정보 탭 클릭
      await page.evaluate(async () => {
        await new Promise(r => setTimeout(r, Math.random() * 1000 + 500));

        const allElements = document.querySelectorAll('[role="tab"], button, .tab, a');
        for (const el of allElements) {
          if (el.textContent.includes('상세정보')) {
            el.click();
            await new Promise(r => setTimeout(r, 2000));
            break;
          }
        }
      });

      await page.waitForTimeout(2000);

      
      for (let s = 0; s < 15; s++) {
        await page.mouse.wheel(0, 600);
        await page.waitForTimeout(300);
      }
      await page.waitForTimeout(1000);

      const images = await page.evaluate(() => {
        
        const imgSelectors = [
          '.se-module-image-link img',    
          '.se-image-resource',            
          '.se-main-container img',
          '#content img'
        ];

        let imgElements = [];
        for (const selector of imgSelectors) {
          const elements = Array.from(document.querySelectorAll(selector));
          if (elements.length > 0) {
            imgElements = elements;
            break;
          }
        }

        return imgElements
          .map(img => {
            // data-src를 우선 사용 (lazy loading 대응)
            let src = img.getAttribute('data-src') ||
                      img.getAttribute('data-lazy-src') ||
                      img.getAttribute('data-original');

            // data-src가 없으면 src 사용 (단, base64는 제외)
            if (!src && img.src && !img.src.startsWith('data:')) {
              src = img.src;
            }

            if (!src) return null;

            if (src.startsWith('//')) {
              src = 'https:' + src;
            }

            // 네이버 상품 이미지만 필터링
            if (src.startsWith('http') && src.includes('phinf.pstatic.net')) {
              return src.split('?')[0];
            }

            return null;
          })
          .filter(src => src !== null);
      });

      const uniqueImages = [...new Set(images)];
      console.log(`상세 이미지: ${uniqueImages.length}개`);

      if (uniqueImages.length === 0) {
        console.log('→ 이미지 없음, 다음 제품으로...');
        continue;
      }

      let successCount = 0;
      for (let j = 0; j < uniqueImages.length; j++) {
        const imgUrl = uniqueImages[j];
        const ext = path.extname(imgUrl.split('?')[0]) || '.jpg';
        const fileName = `${j + 1}${ext}`;
        const savePath = path.join(productDir, fileName);

        const success = await downloadImage(page, imgUrl, savePath);
        if (success) {
          process.stdout.write(`   ✓ ${j + 1}/${uniqueImages.length} `);
          successCount++;
        }
        
        if (j < uniqueImages.length - 1) {
          await page.waitForTimeout(randomDelay(500, 1500));
        }
      }
      
      console.log(`\n→ 완료: ${successCount}/${uniqueImages.length}개 저장`);
      
    } catch (error) {
      console.log(`→ ❌ 오류 발생: ${error.message}`);
      console.log('→ 다음 제품으로 진행...');
    }
    
    await page.waitForTimeout(1000);
  }

  console.log('\n' + '='.repeat(60));
  console.log('모든 제품 다운로드 완료!');
  console.log(`저장 위치: ${baseDir}`);
  console.log('='.repeat(60));

  await browser.close();
}

main().catch(console.error);
