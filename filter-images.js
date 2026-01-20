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

async function main() {
  const baseDir = path.join(__dirname, 'all-images');

  if (!fs.existsSync(baseDir)) {
    console.log('❌ all-images 폴더가 없습니다!');
    console.log('먼저 download-all.js를 실행하세요.');
    return;
  }

  const productFolders = fs.readdirSync(baseDir).filter(item => {
    return fs.statSync(path.join(baseDir, item)).isDirectory();
  });

  if (productFolders.length === 0) {
    console.log('❌ 제품 폴더가 없습니다!');
    return;
  }

  console.log('='.repeat(60));
  console.log('이미지 필터링 시작!');
  console.log(`총 ${productFolders.length}개 제품 폴더`);
  console.log('='.repeat(60));

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  let totalDeleted = 0;
  let totalKept = 0;

  for (let i = 0; i < productFolders.length; i++) {
    const folderName = productFolders[i];
    const folderPath = path.join(baseDir, folderName);

    console.log(`\n[제품 폴더 ${i + 1}/${productFolders.length}]`);
    console.log(`폴더명: ${folderName}`);

    const imageFiles = fs.readdirSync(folderPath).filter(file => {
      return /\.(jpg|jpeg|png|gif|webp)$/i.test(file);
    });

    if (imageFiles.length === 0) {
      console.log('→ 이미지 없음, 다음 폴더로...');
      continue;
    }

    console.log(`이미지 개수: ${imageFiles.length}개\n`);

    for (let j = 0; j < imageFiles.length; j++) {
      const fileName = imageFiles[j];
      const filePath = path.join(folderPath, fileName);

      console.log(`[이미지 ${j + 1}/${imageFiles.length}] ${fileName}`);

      await page.goto('file:///' + filePath.replace(/\\/g, '/'));
      await page.waitForTimeout(500);

      const answer = await askQuestion('이 이미지를 삭제할까요? (y=삭제/n=유지/q=종료): ');

      if (answer.toLowerCase() === 'y') {
        fs.unlinkSync(filePath);
        console.log('   ✓ 삭제됨\n');
        totalDeleted++;
      } else if (answer.toLowerCase() === 'q') {
        console.log('\n종료합니다!');
        await browser.close();
        console.log(`\n통계: 삭제 ${totalDeleted}개 / 유지 ${totalKept}개`);
        return;
      } else {
        console.log('   ✓ 유지됨\n');
        totalKept++;
      }
    }

    const remainingFiles = fs.readdirSync(folderPath);
    if (remainingFiles.length === 0) {
      fs.rmdirSync(folderPath);
      console.log(`→ 빈 폴더 삭제: ${folderName}`);
    } else {
      console.log(`→ 완료: ${remainingFiles.length}개 이미지 유지됨`);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('모든 폴더 필터링 완료!');
  console.log(`삭제: ${totalDeleted}개 / 유지: ${totalKept}개`);
  console.log('='.repeat(60));

  await browser.close();
}

main().catch(console.error);
