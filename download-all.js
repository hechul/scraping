const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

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
  const baseDir = path.join(__dirname, 'all-images');
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir);
  }

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  const categoryUrl = 'https://goodforpet.co.kr/product/list.html?cate_no=24';
  
  console.log('='.repeat(60));
  console.log('제품 목록 수집 중...');
  console.log('='.repeat(60));

  await page.goto(categoryUrl);
  await page.waitForTimeout(3000);

  await page.evaluate(async () => {
    for (let i = 0; i < 5; i++) {
      window.scrollBy(0, 1000);
      await new Promise(r => setTimeout(r, 500));
    }
  });
  await page.waitForTimeout(2000);

  const productUrls = await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('.prdList li a, .prdList .thumbnail a, .prdList .name a'));
    const urls = links
      .map(a => a.href)
      .filter(href => href.includes('/product/') && !href.includes('list.html') && !href.includes('search.html'));
    return [...new Set(urls)];
  });

  console.log(`\n총 ${productUrls.length}개 제품 발견!\n`);
  console.log('='.repeat(60));
  console.log('모든 이미지 자동 다운로드 시작!');
  console.log('='.repeat(60));

  for (let i = 0; i < productUrls.length; i++) {
    console.log(`\n[제품 ${i + 1}/${productUrls.length}]`);
    
    await page.goto(productUrls[i]);
    await page.waitForTimeout(3000);
    await page.waitForSelector('#prdDetail', { timeout: 5000 }).catch(() => {});

    const productName = await page.evaluate(() => {
      const el = document.querySelector('.headingArea h2, .product-name, h1');
      return el ? el.textContent.trim() : 'unknown';
    });
    const safeName = productName.replace(/[<>:"/\\|?*]/g, '').substring(0, 50);
    console.log(`제품명: ${safeName}`);

    const productDir = path.join(baseDir, safeName);
    if (!fs.existsSync(productDir)) {
      fs.mkdirSync(productDir);
    }

    const images = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('#prdDetail .cont img'))
        .map(img => {
          let src = img.getAttribute('ec-data-src') || img.src;
          if (src && src.startsWith('//')) {
            src = 'https:' + src;
          }
          return src;
        })
        .filter(src => src && src.startsWith('http'));
    });

    console.log(`상세 이미지: ${images.length}개`);

    if (images.length === 0) {
      console.log('→ 이미지 없음, 다음 제품으로...');
      continue;
    }

    let successCount = 0;
    for (let j = 0; j < images.length; j++) {
      const imgUrl = images[j];
      const ext = path.extname(imgUrl.split('?')[0]) || '.jpg';
      const fileName = `${j + 1}${ext}`;
      const savePath = path.join(productDir, fileName);

      process.stdout.write(`   이미지 ${j + 1}/${images.length} 다운로드 중... `);
      
      const success = await downloadImage(page, imgUrl, savePath);
      if (success) {
        console.log('✓');
        successCount++;
      }
    }

    console.log(`→ 완료: ${successCount}/${images.length}개 저장`);
    await page.waitForTimeout(500);
  }

  console.log('\n' + '='.repeat(60));
  console.log('모든 제품 다운로드 완료!');
  console.log(`저장 위치: ${baseDir}`);
  console.log('='.repeat(60));

  await browser.close();
}

main().catch(console.error);
