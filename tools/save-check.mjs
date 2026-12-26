// npm run dev 후 node tools/save-check.mjs. Chrome, ffprobe, ffmpeg, python3 필요.
import { launch, URL0 } from './pw.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { BASE = URL0, ONLY = 'film,chalk,popup,train,space', SIZE = '720', DIR = 'wide,tall', FORMATS = 'html,pptx,mp4' } = process.env;
const touch = process.env.TOUCH !== '0', root = `.shots/saves/${new URL(BASE).hostname}-${touch ? 'mobile' : 'desktop'}-${SIZE}`;
mkdirSync(root, { recursive: true });
const run = (cmd, args) => execFileSync(cmd, args, { maxBuffer: 32e6 });
function video(file, tall) {
  const streams = JSON.parse(run('ffprobe', ['-v','error','-show_streams','-of','json',file])).streams;
  const v = streams.find(s => s.codec_type === 'video'), a = streams.find(s => s.codec_type === 'audio');
  const length = tall ? 55 : 67.5, dimensions = [+SIZE * 16 / 9, +SIZE];
  assert.deepEqual([v.width,v.height], tall ? dimensions.reverse() : dimensions);
  assert.equal(v.avg_frame_rate, '24/1'); assert.equal(+v.nb_frames, length * 24);
  for (const s of [v,a]) assert(Math.abs(+s.duration - length) < .09, JSON.stringify(s));
  const decode = ['-v','error','-xerror','-i',file];
  const pcm = run('ffmpeg', [...decode,'-map','0:a:0','-ac','1','-ar','8000','-f','s16le','-']);
  assert(Math.abs(pcm.length / 16000 - length) < .1);
  for (let i = 0; i + 32000 <= pcm.length; i += 32000) {
    let peak = 0; for (let j = i; j < i + 32000; j += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(j)));
    assert(peak > 32, `silent at ${i/16000}s`);
  }
  const px = 64 * 36, raw = run('ffmpeg', [...decode,'-map','0:v:0','-vf','scale=64:36','-pix_fmt','gray','-fps_mode','passthrough','-f','rawvideo','-']);
  assert.equal(raw.length, px * length * 24);
  let black = 0, frozen = 0;
  for (let i = 0; i < raw.length; i += px) {
    const frame = raw.subarray(i, i + px);
    black = frame.some(v => v > 15) ? 0 : black + 1;
    frozen = i && frame.equals(raw.subarray(i - px, i)) ? frozen + 1 : 0;
    assert(black < 24 && frozen < 48, `black/frozen at ${i / px / 24}s`);
  }
  const samples = (tall ? [2,7,13,18,23,30,35,42,49] : [4,10,17,24,32,39,45,53,62]).map(t => raw.subarray(t*24*px,(t*24+1)*px));
  for (const f of samples) assert(Math.max(...f) - Math.min(...f) > 10, 'empty scene');
  assert.equal(new Set(samples.map(f => f.toString('base64'))).size, 9);
  console.log(file, v.codec_name, a.codec_name, v.nb_frames, 'frames', a.duration, 'audio sec', (statSync(file).size/1e6).toFixed(1),'MB');
  return samples[1].toString('base64');
}
function slides(file) {
  const lines = run('python3',['tools/ppt-check.py',file]).toString().trim().split('\n');
  assert.equal(lines.length, 10); assert.match(lines[0], /손상 파일 None .*중복 이름 0/);
  for (const line of lines.slice(1)) assert.match(line, /중복ID 0 끊긴 연결 0 화면 밖 0/, line);
  assert(lines.some(s => s.includes('검증반'))); console.log(file, '9 slides OK');
}
const b = await launch();
try {
  for (const dir of DIR.split(',')) {
    const tall = dir === 'tall', titles = new Set(), errs = [];
    const c = await b.newContext(touch ? { viewport:{width:390,height:844}, deviceScaleFactor:3, isMobile:true, hasTouch:true } : {viewport:{width:1440,height:900}});
    await c.addInitScript(() => { delete window.showSaveFilePicker;
      window.taps = []; window.phases = new Set();
      addEventListener('click', e => { if (e.target.download) { taps.push(e.isTrusted); if (!e.isTrusted && navigator.maxTouchPoints) e.preventDefault(); } }, true);
      addEventListener('DOMContentLoaded', () => new MutationObserver(() => phases.add(phase.textContent)).observe(phase,{childList:true})); });
    const open = async url => {
      const p = await c.newPage(); p.setDefaultTimeout(120000);
      p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0,200)); });
      await p.goto(url); await p.waitForFunction(() => document.documentElement.dataset.ready);
      await p[touch ? 'tap' : 'click']('#make'); await p.waitForFunction(() => !stage.classList.contains('hero') && !document.documentElement.classList.contains('enter'));
      return p;
    };
    const p = await open(`${BASE}${dir}/#film`), press = s => p[touch ? 'tap' : 'click'](s);
    assert.equal(await p.inputValue('#size'), touch ? '720' : '1080'); await p.selectOption('#size', SIZE);
    const photos = await p.evaluate(() => ['#d79443','#527aaa','#a84d52'].map((color,i) => {
      const canvas = document.createElement('canvas'); canvas.width = 920; canvas.height = 640;
      const g = canvas.getContext('2d'); g.fillStyle = color; g.fillRect(0,0,920,640); g.fillStyle = 'white'; g.font = '180px sans-serif'; g.fillText(`CLASS ${i}`,80,360);
      return canvas.toDataURL('image/jpeg').split(',')[1];
    }));
    await p.setInputFiles('#files',photos.map((src,i) => ({name:`${i}.jpg`,mimeType:'image/jpeg',buffer:Buffer.from(src,'base64')})));
    await p.waitForFunction(() => !html.disabled && note.textContent.includes('3장'));
    await p.fill('#f_name','검증반'); await press('[data-id=letter]'); await p.fill('#f_message','우리 반의 한 해 <기억>'); await press('[data-id=title]');
    for (const id of ONLY.split(',')) {
      if (await p.getAttribute('#themes [aria-pressed=true]', 'data-theme') !== id) {
        await press('#look'); await press(`#themes2 [data-theme=${id}]`);
        await p.waitForFunction(() => !look.disabled && !stage.classList.contains('turn'));
      }
      assert.equal(await p.getAttribute('#themes [aria-pressed=true]', 'data-theme'),id);
      assert.equal(await p.inputValue('#f_name'),'검증반');
      for (const ext of FORMATS.split(',')) {
        if (tall && ext === 'pptx') continue;
        const f = `${root}/${dir}-${id}.${ext}`;
        await p.evaluate(() => { phases.clear(); taps.length = 0; });
        const download = touch ? null : p.waitForEvent('download',{timeout:1200000});
        await press(ext === 'pptx' ? '#ppt' : `#${ext}`);
        await p.waitForFunction(() => !html.disabled, null, {timeout:1200000});
        assert(!await p.locator('#note.bad').count(), `${f}: ${await p.innerText('#note')}`);
        if (ext === 'mp4' || touch) {
          assert(await p.locator('#transfer[open] #direct').isVisible());
          assert.equal(await p.innerText('#percentage'),'100%');
          if (ext === 'mp4') assert(await p.evaluate(() => phases.has('영상을 만들고 있어요')));
        }
        const d = touch ? (await Promise.all([p.waitForEvent('download'),press('#direct')]))[0] : await download;
        assert.deepEqual(await p.evaluate(() => taps), [touch]);
        if (ext === 'mp4' || touch) await press('#dismiss');
        await d.saveAs(f); await d.delete();
        if (ext === 'mp4') { const sample = video(f,tall); assert(!titles.has(sample), 'duplicate theme'); titles.add(sample); }
        if (ext === 'pptx') slides(f);
        if (ext === 'html') {
          const state = JSON.parse(readFileSync(f,'utf8').split('<script id="deck" type="application/json">')[1].split('</script>')[0]);
          assert.equal(state.theme,id); assert.equal(state.text.message,'우리 반의 한 해 <기억>'); assert.equal(state.photos.filter(x => x.src).length,3);
          const q = await open(pathToFileURL(f).href);
          assert.equal(await q.inputValue('#f_name'),'검증반'); assert.equal(await q.getAttribute('#themes [aria-pressed=true]','data-theme'),id);
          await q.close(); console.log(f,'reopened');
        }
        assert.deepEqual(errs,[]);
      }
    }
    await c.close();
  }
} finally { await b.close(); }
