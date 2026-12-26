// npm run build && npm run dev 이후 node tools/class-check.mjs. 실제 앱에서 문구와 구버전 복원을 확인한다.
import assert from 'node:assert/strict';
import { launch, URL0 } from './pw.mjs';
import { CLASS, example, filmText } from '../src/classroom.js';
import { tracks } from '../src/themes/list.js';
import { readFileSync } from 'node:fs';
assert.equal(filmText({...example,date:'2027-01-18'}).year,'2026');
assert.equal(filmText({...example,date:'2027-03-01'}).next,'2028');
const root=process.env.PAGE||URL0, b=await launch(), errors=[];
try {
  for(const ratio of ['wide','tall']) {
    const p=await b.newPage({viewport:{width:1366,height:900}});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    p.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(root).origin)errors.push(r.url());});
    const ready=()=>p.waitForFunction(()=>document.documentElement.dataset.ready==='1');
    const enter=async()=>{await p.click('#make'); await p.waitForFunction(()=>!document.querySelector('#stage').classList.contains('hero'));};
    await p.goto(`${root}${ratio}/#chalk`); await ready();
    assert.deepEqual(JSON.parse(await p.textContent('#deck')).photos.map(p=>p.code),CLASS);
    assert.match(await p.textContent('#trackTitle'),new RegExp(tracks.chalk));
    await enter();
    for(const [id,keys] of Object.entries({title:['name','school','big'],letter:['message','from'],finale:['end']})) {
      await p.click(`[data-id=${id}]`);
      for(const key of keys) assert.equal(await p.inputValue('#f_'+key),example[key]);
    }
    console.log(ratio,'학급 예시 12장, 제목·학교·편지·서명·인사 및 곡명 확인');
    if(!process.env.PAGE) {
      const legacy={theme:'film',photos:Array.from({length:12},(_,i)=>({code:String(i+1).padStart(2,'0')})),text:{...example,name:'직접 쓴 이름',school:'',message:'내가 쓴 편지'}};
      const html=readFileSync(`${ratio}/index.html`,'utf8').replace(/(<script id="deck" type="application\/json">).*?(<\/script>)/,`$1${JSON.stringify(legacy)}$2`);
      await p.goto('about:blank'); await p.setContent(html);await ready(); await enter();
      assert.equal(await p.inputValue('#f_name'),legacy.text.name); assert.equal(await p.inputValue('#f_school'),'');
      await p.click('[data-id=letter]');assert.equal(await p.inputValue('#f_message'),legacy.text.message);
      console.log(ratio,'이전 그림 ID 12개 및 빈 값·사용자 편지 보존');
    }
    await p.close();
  }
  assert.deepEqual(errors,[]);
} finally { await b.close(); }
