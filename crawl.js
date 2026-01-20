const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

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

async function downloadImage(page, url, savePath) {
  const response = await page.request.get(url);
  const buffer = await response.body();
  fs.writeFileSync(savePath, buffer);
}

async function main() {
  const saveDir = path.join(__dirname, 'ingredients');

  if (!fs.existsSync(saveDir)) {
    fs.mkdirSync(saveDir);
  }

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  const categoryUrl = 'https://goodforpet.co.kr/product/list.html?cate_no=24';

  console.log('='.repeat(50));
  console.log('제품 목록 수집 중...');
  console.log('카테고리:', categoryUrl);
  console.log('='.repeat(50));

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

  console.log(`\n총 ${productUrls.length}개 제품 발견!`);

  if (productUrls.length === 0) {
    console.log('제품을 찾지 못했습니다. 종료합니다.');
    await browser.close();
    return;
  }

  console.log('\n크롤링 시작합니다...');
  console.log('='.repeat(50));
  console.log('굿포펫 성분표 크롤러 시작!');
  console.log('='.repeat(50));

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
    console.log('제품명:', safeName);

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

    console.log(`상세 이미지 수: ${images.length}개`);

    if (images.length === 0) {
      console.log('→ 상세 이미지가 없습니다. 다음 제품으로...');
      continue;
    }

    const startIndex = Math.floor(images.length / 2);
    console.log(`→ ${startIndex + 1}번째 이미지부터 확인합니다.`);

    let saved = false;

    for (let j = startIndex; j < images.length; j++) {
      const imgUrl = images[j];

      console.log(`\n[이미지 ${j + 1}/${images.length}]`);
      console.log('URL:', imgUrl.substring(0, 70) + '...');

      await page.goto(imgUrl);
      await page.waitForTimeout(1000);

      const answer = await askQuestion('이 이미지를 저장할까요? (y/n/q=종료): ');

      if (answer.toLowerCase() === 'y') {
        const ext = path.extname(imgUrl).split('?')[0] || '.jpg';
        const fileName = `${safeName}${ext}`;
        const savePath = path.join(saveDir, fileName);

        await downloadImage(page, imgUrl, savePath);
        console.log(`✓ 저장 완료: ${fileName}`);

        saved = true;
        break;

      } else if (answer.toLowerCase() === 'q') {
        console.log('크롤링 종료!');
        await browser.close();
        return;
      }
    }

    if (!saved) {
      console.log('→ 성분표를 찾지 못했습니다.');
    }

    await page.waitForTimeout(500);
  }

  console.log('\n' + '='.repeat(50));
  console.log('모든 제품 크롤링 완료!');
  console.log(`저장 위치: ${saveDir}`);
  console.log('='.repeat(50));

  await browser.close();
}

main().catch(console.error);
