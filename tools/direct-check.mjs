// ENGINE=webkit|firefox, EXECUTABLE=설치된 브라우저 경로, LIVE=1(기본 인코더 없음), PC=1(자동 클릭 무시)
import { launch, URL0 } from './pw.mjs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { ENGINE='chrome', EXECUTABLE, LIVE, PC, DIR='wide', BASE=URL0, LONG } = process.env;
const dir = process.env.HOME + '/Library/VibeCoding/AgentTools/playwright/';
const mod = createRequire(dir + readdirSync(dir).filter(x=>!x.startsWith('.')).sort().pop() + '/node_modules/')('playwright-core');
const b = ENGINE==='chrome' ? await launch() : await mod[ENGINE].launch({ executablePath:EXECUTABLE });
const prefix = `.shots/direct/${ENGINE}-${DIR}-${LIVE?'live':'native'}-${PC?'PC':'touch'}`;
mkdirSync('.shots/direct',{recursive:true});
try {
  const p = await b.newPage({viewport:PC ? {width:1366,height:800} : {width:390,height:844},hasTouch:!PC,isMobile:!PC && ENGINE!=='firefox',acceptDownloads:true});
  const press = selector => p[PC ? 'click':'tap'](selector);
  p.setDefaultTimeout(120000); const errors = [];
  p.on('pageerror',e=>errors.push(e.message)); p.on('console',m=>{if (m.type()==='error') console.error(m.text().slice(0,250));});
  await p.addInitScript(live => {
    delete window.showSaveFilePicker;
    if (live) { delete window.VideoEncoder; delete window.AudioEncoder; }
    window.hits=[];
    addEventListener('click', e=>{if(e.target.download){ hits.push(e.isTrusted); if (!e.isTrusted) e.preventDefault(); }},true);
  },!!LIVE);
  await p.goto(`${BASE}${DIR}/#film`); await p.waitForFunction(()=>document.documentElement.dataset.ready);
  await press('#make'); await p.waitForFunction(()=>!stage.classList.contains('hero')&&!document.documentElement.classList.contains('enter'));
  if (!LONG) for (const id of ['camera','strip','darkroom','cuts','table','line','letter','finale']) { await press(`[data-id=${id}]`); await press('#skip'); }
  await p.selectOption('#size','720'); await press('#mp4');
  await p.waitForFunction(()=>transfer.open && (percentage.textContent || !mp4.disabled));
  await p.screenshot({path:prefix+'-render.png'});
  await p.waitForFunction(()=>!mp4.disabled,null,{timeout:360000});
  console.log(ENGINE,await p.innerText('#transfer'),await p.evaluate(()=>document.documentElement.dataset.mp4));
  await p.screenshot({path:prefix+'-ready.png'});
  assert(await p.isVisible('#transfer #direct'));
  if (LIVE) assert.match(await p.evaluate(()=>document.documentElement.dataset.mp4),/MediaRecorder/);
  const download = async () => {
    const [d] = await Promise.all([p.waitForEvent('download',{timeout:20000}),press('#direct')]);
    assert.match(d.suggestedFilename(),/\.mp4$/); const data = readFileSync(await d.path()); await d.delete(); return data;
  };
  const first = await download(); await press('#dismiss'); assert(first.equals(await download()));
  assert.deepEqual(await p.evaluate(()=>hits),PC ? [false,true,true] : [true,true]);
  const file = prefix+'.mp4'; writeFileSync(file,first);
  const args = ['-v','error','-i',file];
  const probe = JSON.parse(execFileSync('ffprobe',[...args,'-show_streams','-of','json']));
  const v=probe.streams.find(s=>s.codec_type==='video'), a=probe.streams.find(s=>s.codec_type==='audio');
  console.log('video', v.codec_name,v.width,v.height,v.duration,'audio',a.codec_name,a.duration,first.length,'bytes');
  const packets = JSON.parse(execFileSync('ffprobe',['-v','error','-show_packets','-show_entries','packet=stream_index,dts','-of','json',file],{maxBuffer:4e6})).packets;
  for (const track of [a,v]) {
    const times = packets.filter(p=>p.stream_index===track.index).map(p=>p.dts);
    assert(times.length>1 && times.slice(1).every((t,i)=>t>times[i]),'track DTS must increase');
  }
  // 호환 녹화는 가변 프레임이므로 검사용 출력도 입력 타임베이스를 유지한다.
  const decoded = execFileSync('ffmpeg',['-xerror','-v','error','-i',file,'-map','0:a:0','-ar','8000','-ac','1','-f','s16le','pipe:1','-map','0:v:0','-fps_mode','passthrough','-enc_time_base','demux','-f','null','-'],{maxBuffer:3e6});
  assert(decoded.some(x=>x>10)); assert(Math.abs(decoded.length/16000-(LONG ? DIR==='wide'?67.5:55:5))<1);
  assert.deepEqual(errors,[]); console.log('direct tap + byte-identical retry OK');
} finally { await b.close(); }
