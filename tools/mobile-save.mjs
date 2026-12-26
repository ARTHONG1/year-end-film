// 실제 터치 이벤트와 브라우저 다운로드를 쓴다. 공유 시트, 화면 잠금, 구형 API는 모의 환경이다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launch, URL0 } from './pw.mjs';
const b = await launch();
try {
  for (const dir of ['wide','tall']) {
    const p = await b.newPage({ viewport: { width:320, height:568 }, deviceScaleFactor:2, hasTouch:true, isMobile:true });
    p.setDefaultTimeout(90000);
    const errors = []; p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => {
      delete window.showSaveFilePicker; delete AbortSignal.prototype.throwIfAborted;
      window.downloads = [];
      addEventListener('click',e => { if (e.target.download) { downloads.push(e.isTrusted); if (!e.isTrusted) e.preventDefault(); } },true);
      window.shares = []; window.locks = 0;
      Object.defineProperties(navigator, {
        wakeLock:{value:{async request() { locks++; return Object.assign(new EventTarget(),{async release(){locks--;}}); }}},
        canShare:{value:({files}) => files.length === 1},
        share:{value:async ({files:[f]}) => { shares.push([f.name,f.size,navigator.userActivation.isActive]); if (shares.length === 1) throw new DOMException('cancel','AbortError'); }}
      });
    });
    await p.goto(`${process.env.BASE || URL0}${dir}/#popup`);
    await p.waitForFunction(() => document.documentElement.dataset.ready);
    await p.tap('#make'); await p.waitForFunction(() => !stage.classList.contains('hero') && !document.documentElement.classList.contains('enter'));
    for (const [width,height] of [[320,568],[390,844],[844,390],[390,390]]) {
      await p.setViewportSize({width,height});
      assert.deepEqual(await p.evaluate(() => [document.documentElement.scrollWidth, ...['mp4','html','size'].map(id => document.getElementById(id).offsetHeight >= 44)]),[width,true,true,true]);
      await p.tap('#f_name'); await p.fill('#f_name','터치반'); assert.equal(await p.inputValue('#size'),'720');
      await p.tap('#look'); await p.tap('#looksNo');
    }
    await p.setViewportSize({width:320,height:568});
    const jpeg = await p.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 300;
      const g = c.getContext('2d'); g.fillStyle = '#d68c56'; g.fillRect(0,0,c.width,c.height);
      window.createImageBitmap = () => new Promise((_,reject) => { window.unblock = () => reject(new Error('fallback')); });
      return c.toDataURL('image/jpeg').split(',')[1];
    });
    await p.setInputFiles('#files',{name:'class.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg,'base64')});
    await p.waitForFunction(() => !!window.unblock);
    assert(await p.evaluate(() => html.disabled && mp4.disabled && look.disabled && f_name.disabled));
    await p.evaluate(() => unblock()); await p.waitForFunction(() => !html.disabled && note.textContent.includes('1장'));
    const save = async selector => {
      const [d] = await Promise.all([p.waitForEvent('download'),p.tap(selector)]);
      const bytes = readFileSync(await d.path()); await d.delete(); return [d.suggestedFilename(),bytes];
    };
    await p.tap('#html'); const [name, data] = await save('#direct');
    const state = JSON.parse(data.toString().split('<script id="deck" type="application/json">')[1].split('</script>')[0]);
    assert.equal(state.text.name,'터치반'); assert.equal(state.photos.length,1); assert.match(state.photos[0].src,/^data:image\/jpeg/);
    const share = p.getByRole('button',{name:'공유 · 파일에 저장'});
    await share.tap(); await p.waitForFunction(() => note.textContent.includes('공유를 취소'));
    await share.tap(); assert.deepEqual(await p.evaluate(() => shares),Array(2).fill([name,data.length,true]));
    await p.tap('#dismiss'); await p.fill('#f_name','다시편집'); const [second, copied] = await save('#direct');
    assert.equal(second,name); assert(data.equals(copied));
    await p.getByRole('button',{name:'파일 확인했어요'}).tap(); assert.match(await p.innerText('#note'),/아직 저장되지/);
    await p.tap('#mp4'); assert(await p.isVisible('#transfer[open]'));
    await p.waitForFunction(() => /[1-9]%/.test(percentage.textContent) && details.textContent.includes('남음'));
    for (const [width,height] of [[320,568],[844,390],[390,390]]) {
      await p.setViewportSize({width,height}); await p.evaluate(() => scrollTo(0,document.body.scrollHeight));
      assert(await p.evaluate(() => [phase,meter,percentage,details,document.querySelector('#stop')].every(el => {
        const r = el.getBoundingClientRect(); return r.height && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
      })));
    }
    await p.evaluate(() => window.scrollTo(0,document.body.scrollHeight));
    assert(await p.evaluate(() => { const el = document.querySelector('#stop'),r = el.getBoundingClientRect(); return locks === 1 && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2) === el; }));
    await p.tap('#stop'); await p.waitForFunction(() => !mp4.disabled && locks === 0); assert.match(await p.innerText('#note'),/취소/);
    await p.evaluate(() => { delete window.VideoEncoder; delete window.MediaRecorder; }); await p.tap('#mp4');
    await p.waitForFunction(() => !mp4.disabled && note.classList.contains('bad')); assert.match(await p.innerText('#note'),/HTML/);
    await p.getByText('편집본을 HTML로 저장',{exact:true}).tap(); const [,backup] = await save('#direct'); assert.deepEqual(await p.evaluate(()=>downloads), [true,true,true]); assert(backup.toString().includes('다시편집')); assert.deepEqual(errors,[]);
    console.log(dir, 'touch, layout, delayed import, fallback decoder, share, retry, cancel, wake lock, unsupported MP4 → HTML OK'); await p.close();
  }
} finally { await b.close(); }
