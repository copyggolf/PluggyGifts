import {api,configured} from './analytics.js?v=40';
import {games,catchModes} from './game-config.js?v=40';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=n=>Number(n||0).toLocaleString('th-TH');
const label=r=>(games.find(g=>g.id===r.game)?.name||r.game)+' · '+(catchModes[r.mode]?.name||'ปกติ');
const snapshots=new Map();
const rpc=(name,args={},ms=10000)=>{let timer;return Promise.race([api('/rest/v1/rpc/'+name,args),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),ms)})]).finally(()=>clearTimeout(timer))};
const metricFields=[['visits','ผู้เยี่ยมชม','ครั้ง'],['players','ผู้เล่นทั้งหมด','คน'],['couponRecipients','เล่นจบเกม รับคูปองส่วนลด','คน'],['playing','เล่นอยู่ตอนนี้','คน']];
let metricSnapshot=null,metricRequest=null,metricTime=0;
export function mountHeroStats(root){
 if(!root)return()=>{};
 let alive=true;
 root.innerHTML=metricFields.map(([key,label,unit])=>`<div class="hero-metric"><dt>${label}</dt><dd><strong data-metric="${key}">—</strong><span>${unit}</span></dd></div>`).join('');
 const paint=s=>{if(!alive||!s)return;for(const [key] of metricFields)root.querySelector('[data-metric="'+key+'"]').textContent=num(s[key]);root.dataset.statsStatus='ready'};
 const refresh=async()=>{if(!alive||!configured)return;try{
  if(metricSnapshot&&Date.now()-metricTime<12000){paint(metricSnapshot);return}
  if(!metricRequest){metricRequest=rpc('pluggy_home_stats',{},8000).then(s=>{if(!s||metricFields.some(([key])=>!Number.isSafeInteger(Number(s[key]))||s[key]===null||s[key]===undefined||Number(s[key])<0))throw Error('Invalid stats');metricSnapshot=s;metricTime=Date.now();return s}).finally(()=>{metricRequest=null})}
  paint(await metricRequest)
 }catch{if(alive)root.dataset.statsStatus=metricSnapshot?'stale':'unavailable'}};
 paint(metricSnapshot);refresh();const timer=setInterval(()=>{if(!document.hidden)refresh()},20000);
 const onVisible=()=>{if(!document.hidden)refresh()};document.addEventListener('visibilitychange',onVisible);window.addEventListener('online',refresh);
 return()=>{alive=false;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);window.removeEventListener('online',refresh)}
}
export function mountPerformance(root,analytics,{run=null,result=false}={}){
 let live=true,busy=false,again=false,expanded=false,requestId=0,game='',page=0,query='',fullData=null,fullBusy=false;
 const identity=analytics.visitor||'guest';let last=snapshots.get(identity)||null;
 const row=(x,mine=false)=>`<li class="rank-row ${mine||x.mine?'is-me':''}"><span class="rank-number">${num(x.position)}</span><div class="rank-person"><b>${esc(x.nickname)}${mine||x.mine?' <small>คุณ</small>':''}</b><span>${esc(label(x))}${x.edited?' · ผู้ดูแลแก้ไข':''}</span></div><strong>${num(x.score)}<small>คะแนน</small></strong></li>`;
 function render(r){if(!live||expanded)return;if(result){root.innerHTML=`<div class="rank-result"><h3>Top Performance</h3>${r.run?`<h3>รอบนี้เทียบอันดับรวม <b>#${num(r.run.position)}</b></h3>`:''}${r.mine?`<p>อันดับของคุณ <b>#${num(r.mine.position)}</b> · คะแนนดีที่สุด ${num(r.mine.score)}</p>`:`<p>${analytics.queue?.length?'กำลังบันทึกคะแนน…':'รอบนี้ไม่มีคะแนนในตารางอันดับปัจจุบัน'}</p>`}<small>${num(r.participants)} อันดับ</small></div>`;return}
 root.innerHTML=`<div class="performance-head"><h2>Top Performance</h2><span class="rank-count">${num(r.participants)} อันดับ</span></div>${r.top.length?`<ol class="rank-list">${r.top.map(x=>row(x)).join('')}${r.mine&&r.mine.position>10?`<li class="rank-divider" aria-hidden="true">···</li>${row(r.mine,true)}`:''}</ol>`:'<div class="rank-empty">มาเป็นคนแรกของตารางนี้!</div>'}<button type="button" class="secondary rank-more" data-rank-expand>ดูอันดับทั้งหมด <span aria-hidden="true">›</span></button><p class="rank-load-status" role="status"></p>`;
 }
 function openFull(){
  expanded=true;game='';page=0;query='';fullData=null;
  root.innerHTML=`<div class="performance-head"><h2>Top Performance</h2><span class="rank-count" data-rank-total>${last?num(last.participants)+' อันดับ':'— อันดับ'}</span></div><div class="rank-controls"><label class="rank-game-label">จัดอันดับตามเกม<select data-rank-game><option value="">อันดับรวมทุกเกม</option>${games.map(g=>`<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select></label><form class="rank-search"><label>ค้นหาชื่อผู้เล่น<input type="search" maxlength="30" placeholder="ชื่อเล่น" autocomplete="off"></label><button class="secondary" type="submit">ค้นหา</button></form></div><p class="rank-scope" data-rank-scope>คะแนนดีที่สุดของผู้เล่นแต่ละคนในรอบการแข่งขันปัจจุบัน</p><div data-rank-content aria-busy="true"><p role="status">กำลังโหลดอันดับ…</p></div><div class="rank-pages" hidden><button type="button" class="secondary" data-rank-prev aria-label="หน้าก่อนหน้า">‹ ก่อนหน้า</button><span data-rank-page></span><button type="button" class="secondary" data-rank-next aria-label="หน้าถัดไป">ถัดไป ›</button></div><button type="button" class="secondary rank-more" data-rank-collapse>กลับไปที่ Top 10 ↑</button><p class="rank-load-status" role="status" data-rank-status></p>`;
  root.querySelector('[data-rank-game]').onchange=e=>{game=e.target.value;page=0;loadFull()};
  root.querySelector('.rank-search').onsubmit=e=>{e.preventDefault();query=e.currentTarget.querySelector('input').value.trim();page=0;loadFull()};
  loadFull();
 }
 async function loadFull(){
  if(!live||!expanded)return;const ticket=++requestId;fullBusy=true;
  const content=root.querySelector('[data-rank-content]'),status=root.querySelector('[data-rank-status]'),pages=root.querySelector('.rank-pages');
  content.setAttribute('aria-busy','true');pages.hidden=true;status.textContent='กำลังโหลดอันดับ…';content.innerHTML='<p class="rank-empty">กำลังโหลดอันดับ…</p>';
  root.querySelector('[data-rank-scope]').textContent=game?'คะแนนสูงสุดที่ทำได้จริงในเกมนี้ · ไม่รวมการปรับคะแนนอันดับรวม':'คะแนนดีที่สุดของผู้เล่นแต่ละคนในรอบการแข่งขันปัจจุบัน';
  try{
   if(!configured)throw Error();
   const r=await rpc('pluggy_public_rank_page',{p_game:game||null,p_page:page,p_search:query,p_visit:analytics.visit,p_secret:analytics.secret});
   if(!live||!expanded||ticket!==requestId)return;
   if(!r||!Array.isArray(r.rows)||!Number.isFinite(+r.participants)||!Number.isFinite(+r.matches)||!Number.isFinite(+r.page)||!Number.isFinite(+r.pageSize)||+r.pageSize<1)throw Error('Invalid ranks');
   fullData=r;page=+r.page;const totalPages=Math.max(1,Math.ceil(+r.matches/+r.pageSize));
   root.querySelector('[data-rank-total]').textContent=num(r.participants)+' อันดับ';
   content.innerHTML=r.rows.length?`<ol class="rank-list">${r.rows.map(x=>row(x)).join('')}</ol>`:`<div class="rank-empty">${query?'ไม่พบชื่อผู้เล่นที่ค้นหา':'ยังไม่มีอันดับในเกมนี้'}</div>`;
   root.querySelector('[data-rank-page]').textContent=`หน้า ${num(page+1)} / ${num(totalPages)}`;
   root.querySelector('[data-rank-prev]').disabled=page<=0;root.querySelector('[data-rank-next]').disabled=page>=totalPages-1;pages.hidden=totalPages<=1;
   status.textContent=query?'พบ '+num(r.matches)+' อันดับจากการค้นหา':'';
  }catch{
   if(!live||!expanded||ticket!==requestId)return;
   fullData=null;content.innerHTML='<div class="rank-empty">โหลดอันดับไม่สำเร็จ <button class="secondary rank-retry" data-rank-full-retry>ลองอีกครั้ง</button></div>';status.textContent='';
  }finally{if(live&&expanded&&ticket===requestId){fullBusy=false;content.setAttribute('aria-busy','false')}}
 }
 const onClick=e=>{const button=e.target.closest('button');if(!button||!root.contains(button))return;if(button.hasAttribute('data-rank-expand')){openFull();root.querySelector('[data-rank-game]')?.focus({preventScroll:true});root.scrollIntoView({behavior:'smooth',block:'start'})}else if(button.hasAttribute('data-rank-collapse')){expanded=false;requestId++;fullBusy=false;fullData=null;if(last)render(last);else refresh();root.querySelector('[data-rank-expand]')?.focus({preventScroll:true});root.scrollIntoView({behavior:'smooth',block:'start'})}else if(button.hasAttribute('data-rank-prev')&&!fullBusy&&page>0){page--;loadFull();root.scrollIntoView({behavior:'smooth',block:'start'})}else if(button.hasAttribute('data-rank-next')&&!fullBusy&&fullData&&page+1<Math.ceil(fullData.matches/fullData.pageSize)){page++;loadFull();root.scrollIntoView({behavior:'smooth',block:'start'})}else if(button.hasAttribute('data-rank-full-retry'))loadFull();};
 root.addEventListener('click',onClick);
 if(last&&!result)render(last);else root.innerHTML='<div class="performance-head"><h2>Top Performance</h2></div><p role="status">กำลังโหลดอันดับ…</p>';
 async function refresh(){if(!live||expanded)return;if(busy){again=true;return}busy=true;try{if(!configured)throw Error();const r=await rpc('pluggy_performance',{p_visit:analytics.visit,p_secret:analytics.secret,p_run:run});if(!live)return;if(!r||!Array.isArray(r.top))throw Error();last=r;snapshots.set(identity,{...r,run:null});render(r)}catch{if(!live||expanded)return;if(!last)root.innerHTML='<div class="performance-head"><h2>Top Performance</h2></div><p role="status">โหลดอันดับไม่สำเร็จ</p><button class="secondary" data-rank-retry>ลองอีกครั้ง</button>';else{const status=root.querySelector('.rank-load-status');if(status)status.textContent='กำลังแสดงข้อมูลล่าสุดที่โหลดได้'}root.querySelector('[data-rank-retry]')?.addEventListener('click',refresh)}finally{busy=false;if(again&&live){again=false;refresh()}}}
 const onSync=()=>refresh(),onVisible=()=>{if(!document.hidden)refresh()};window.addEventListener('pluggy-score-synced',onSync);window.addEventListener('online',onSync);document.addEventListener('visibilitychange',onVisible);refresh();const timer=setInterval(()=>{if(!document.hidden)refresh()},15000);return()=>{live=false;requestId++;again=false;clearInterval(timer);root.removeEventListener('click',onClick);window.removeEventListener('pluggy-score-synced',onSync);window.removeEventListener('online',onSync);document.removeEventListener('visibilitychange',onVisible)};
}
