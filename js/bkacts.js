// 관리자: 사업단 자체 실적 (사업단이 연 세미나·워크숍·심포지엄 등 행사)
// 교수 실적과 같은 items 컬렉션에 prof='_bk', cat='bkact' 로 저장한다 (교수 화면·취합 표에는 나오지 않음)
const BK_PROF='_bk';
const BK_KINDS=['초청세미나','해외석학 초빙세미나','런치세미나','워크숍·심포지엄','학생 교류','교학간담회','기타 행사'];
S.bkEdit=null; // null | 'new' | 항목 id
const bkItems=()=>S.data.items.filter(i=>i.cat==='bkact');
// 사업 차년도: 1차년도 2020.9–2021.2, 이후 매년 3월–다음 해 2월
function bkYear(d){const m=String(d||'').match(/^(\d{4})\.(\d{2})/);if(!m)return 0;return +m[1]-2020+(+m[2]>=3?1:0)}
function bkPanel(){
  const L=bkItems().slice().sort((a,b)=>String(b.f.date||'').localeCompare(String(a.f.date||'')));
  const ys=[...new Set(L.map(i=>bkYear(i.f.date)))].sort((a,b)=>b-a);
  const sum=ys.length?`<div class="tablebox"><table><thead><tr><th>차년도</th>${BK_KINDS.map(k=>`<th>${k}</th>`).join('')}<th>합계</th><th>참석 인원</th></tr></thead><tbody>${ys.map(y=>{const a=L.filter(i=>bkYear(i.f.date)===y);
    return `<tr><td>${y?y+'차년도':'날짜 없음'}</td>${BK_KINDS.map(k=>`<td class="num">${a.filter(i=>i.f.kind===k).length||''}</td>`).join('')}<td class="num"><b>${a.length}</b></td><td class="num">${a.reduce((s,i)=>s+(+i.f.n||0),0).toLocaleString()}</td></tr>`}).join('')}</tbody></table></div>`:'';
  const row=i=>S.bkEdit===i.id?`<tr><td colspan="7" style="white-space:normal">${bkForm(i)}</td></tr>`:`<tr><td class="num">${esc(i.f.date||'—')}</td><td>${esc(i.f.kind||'')}</td><td style="white-space:normal;min-width:280px">${esc(i.f.title||'')}${i.f.note?`<div class="msg">${esc(i.f.note)}</div>`:''}</td><td style="white-space:normal;min-width:180px">${esc(i.f.speaker||'')}</td><td>${esc(i.f.host||'')}</td><td class="num">${esc(i.f.n||'')}</td>
    <td style="white-space:nowrap"><button class="btn sm" data-bkedit="${i.id}">수정</button><button class="btn ghost sm" data-bkdel="${i.id}">삭제</button></td></tr>`;
  return `<div class="panel" style="margin-top:18px"><div class="head"><div><h2 style="font-size:17px">사업단 자체 실적</h2><span class="msg">사업단이 연 초청·해외석학 세미나, 워크숍·심포지엄, 학생 교류, 간담회 같은 행사예요. 교수님 화면에는 보이지 않아요.</span></div>
      ${S.bkEdit==='new'?'':'<button class="btn primary" data-act="bkadd">+ 추가</button>'}</div>
    ${S.bkEdit==='new'?bkForm():''}
    ${sum}
    ${L.length?ys.map((y,n)=>{const a=L.filter(i=>bkYear(i.f.date)===y), k='bk'+y; // 차년도마다 접기 (처음엔 최근 차년도만 펼침, 수정 중인 차년도는 펼침)
      const open=a.some(i=>i.id===S.bkEdit)||(S.fold[k]===undefined?n===0:S.fold[k]);
      return `<details class="fold" data-fold="${k}" style="margin-top:12px" ${open?'open':''}><summary><span class="caret" aria-hidden="true"></span>${y?y+'차년도':'날짜 없음'} <span class="msg">${a.length}건</span></summary>
      <div class="tablebox"><table><thead><tr><th>날짜</th><th>구분</th><th>행사명 · 연제</th><th>강연자 (소속)</th><th>초청 교수</th><th>참석</th><th></th></tr></thead><tbody>${a.map(row).join('')}</tbody></table></div></details>`}).join(''):'<p class="msg" style="margin-top:12px">아직 없어요. <b>+ 추가</b>로 넣거나 아래에서 행사 자료 엑셀을 가져오세요.</p>'}
    <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">행사 자료 엑셀 가져오기</summary>
      <p class="msg">사무국의 <b>행사 자료(2020.9~).xlsx</b>처럼 차년도별 시트에 <b>초청세미나 · 해외석학초빙세미나 · 런치세미나 · 행사</b> 표가 있는 파일을 고르세요. 같은 날짜·같은 행사명이 이미 있으면 건너뛰어서 여러 번 눌러도 중복되지 않아요. 연번 없이 이어진 줄(강연자가 여럿인 행사)은 앞 행사에 합쳐요.</p>
      <div class="export"><input type="file" id="bk-file" accept=".xlsx,.xls" style="max-width:320px"><button class="btn" data-act="bkimport">가져오기</button><span class="msg" id="bk-msg"></span></div></details></div>`;
}
function bkForm(i){
  const f=(i||{}).f||{}, inp=(k,l,ph,full,type)=>`<label class="${full?'full':''}"><span>${l.replace(/ \*$/,'')}${/ \*$/.test(l)?' <span class="req">*</span>':''}</span><input name="${k}" type="${type||'text'}" value="${esc(f[k]||'')}" placeholder="${ph?'예: '+esc(ph):''}"></label>`;
  return `<form class="edit" id="bk-form" data-id="${i?i.id:''}" novalidate>
    <label><span>구분 <span class="req">*</span></span><select name="kind"><option value="">선택</option>${f.kind&&!BK_KINDS.includes(f.kind)?`<option selected>${esc(f.kind)}</option>`:''}${BK_KINDS.map(k=>`<option ${k===f.kind?'selected':''}>${k}</option>`).join('')}</select></label>
    ${inp('date','날짜 *','2026.12.11')}
    ${inp('title','행사명 · 연제 *','2026 교육연구단 학술워크숍',1)}
    ${inp('speaker','강연자 (소속)','홍길동 교수(○○대학교)',1)}
    ${inp('host','초청 교수','')}
    ${inp('n','참석 인원','35','', 'number')}
    ${inp('note','비고','',1)}
    <div class="bar"><span class="msg err" id="bk-err"></span><button type="button" class="btn" data-act="bkcancel">취소</button><button class="btn primary" type="submit">저장</button></div></form>`;
}
function bkDate(v){ // 2026.12.11 / 2026-12-11 / 261211 → 2026.12.11
  const s=String(v??'').trim();let m=s.match(/^(\d{4})\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})/);if(m)return `${m[1]}.${m[2].padStart(2,'0')}.${m[3].padStart(2,'0')}`;
  m=s.match(/^(\d{2})(\d{2})(\d{2})(?!\d)/);if(m)return `20${m[1]}.${m[2]}.${m[3]}`;return null}
async function bkSave(form){
  const el=form.elements, f={}; ['kind','date','title','speaker','host','n','note'].forEach(k=>f[k]=(el[k].value||'').trim());
  const miss=[!f.kind&&'구분',!f.date&&'날짜',!f.title&&'행사명'].filter(Boolean);
  if(f.date){const d=bkDate(f.date);if(d)f.date=d;else miss.push('날짜 형식 (2026.12.11)')}
  if(miss.length){$('#bk-err').textContent='확인 필요: '+miss.join(', ');return}
  try{
    if(form.dataset.id){const it=S.data.items.find(x=>x.id===form.dataset.id);await db.doc('items/'+it.id).update({f,updatedAt:TS()});it.f=f}
    else{const x={prof:BK_PROF,cat:'bkact',pre:0,f,memo:'',rv:{s:'none',c:''},updatedAt:TS()};const ref=await db.collection('items').add(x);S.data.items.push(Object.assign({id:ref.id},x))}
    S.bkEdit=null; toast('저장했어요');
  }catch(e){fail(e);return}
  render();
}
async function bkDel(id){
  const it=S.data.items.find(x=>x.id===id); if(!it||!confirm(`'${it.f.title}'을(를) 삭제할까요?`)) return;
  try{await db.doc('items/'+id).delete();S.data.items=S.data.items.filter(x=>x.id!==id);toast('삭제했어요')}catch(e){fail(e)} render();
}
// 행사 자료 엑셀: 시트마다 "n차년도 ○○(기간)" 제목 줄 → 머리글(연번·날짜·…) → 자료 줄
function bkParse(wb){
  const out=[];
  wb.SheetNames.forEach(sn=>{
    let sec=null, cur=null;
    XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:'',raw:true}).forEach(r=>{
      const c=r.map(v=>String(v??'').trim()), i0=c.findIndex(v=>v!==''); if(i0<0) return;
      if(c[i0]==='연번'){sec&&(sec.col=i0);return}
      const tt=c[i0]; if(/차년도/.test(tt)&&c.slice(i0+1).every(v=>!v)){
        sec={col:i0,kind:/해외석학/.test(tt)?'해외석학 초빙세미나':/런치/.test(tt)?'런치세미나':/초청/.test(tt)?'초청세미나':'행사'};cur=null;return}
      if(!sec) return;
      const k=sec.col, no=c[k], dt=c[k+1], host=c[k+2], d3=c[k+3], d4=c[k+4], n=c[k+5];
      if(!no&&!dt){ // 강연자가 여럿인 행사의 이어지는 줄
        if(cur){if(d3)cur.sp.push(d3);if(d4)cur.tp.push(d4)} return}
      const date=bkDate(dt), paren=(dt.match(/\(([\s\S]*?)\)/)||[])[1];
      cur={sec,date,host,paren:paren&&paren.replace(/\s+/g,' ').trim(),sp:d3?[d3]:[],tp:d4?[d4]:[],n,src:sn};out.push(cur);
    });
  });
  return out.filter(x=>x.date).map(x=>{
    let kind=x.sec.kind, title, speaker='';
    if(kind==='행사'){
      if(x.tp.length){title=[x.paren,...x.tp].filter(Boolean).join(' / ');speaker=x.sp.join(' / ')} // 강연이 있는 심포지엄·학회
      else title=[x.paren,...x.sp].filter(Boolean).join(' / ');
      kind=/교류/.test(title)?'학생 교류':/간담회/.test(title)?'교학간담회':/워크[샵숍]|심포지|학회/.test(title)?'워크숍·심포지엄':'기타 행사';
    }else{title=x.tp.join(' / ');speaker=x.sp.join(' / ')}
    const num=/^\d+$/.test(x.n)?x.n:'';
    return {kind,date:x.date,title:title.replace(/\s+/g,' ').trim(),speaker:speaker.replace(/\s+/g,' ').trim(),host:x.host,n:num,note:x.n&&!num?x.n:''};
  }).filter(f=>f.title);
}
async function bkImport(){
  const file=$('#bk-file').files[0], msg=$('#bk-msg'); if(!file){msg.textContent='파일을 먼저 고르세요.';return}
  if(!window.XLSX){toast('엑셀 도구를 불러오지 못했어요');return}
  try{
    const list=bkParse(XLSX.read(await file.arrayBuffer(),{type:'array'}));
    if(!list.length){msg.textContent='가져올 행사를 찾지 못했어요. 시트 모양을 확인해 주세요.';return}
    await loadAll(); // 최신 자료 기준으로 중복 확인
    const key=f=>f.date+'|'+String(f.title).replace(/\s/g,'').toLowerCase(), have=new Set(bkItems().map(i=>key(i.f)));
    const add=list.filter(f=>{const k=key(f);if(have.has(k))return false;have.add(k);return true});
    if(!add.length){render();$('#bk-msg').textContent=`${list.length}건 모두 이미 있어요.`;return}
    if(!confirm(`행사 ${add.length}건을 추가할까요? (이미 있는 ${list.length-add.length}건은 건너뜀)`)) {render();return}
    const docs=add.map(f=>[db.collection('items').doc(),{prof:BK_PROF,cat:'bkact',pre:1,f,memo:'행사 자료 엑셀에서 가져옴',rv:{s:'none',c:''},updatedAt:TS()}]);
    for(let k=0;k<docs.length;k+=400){const b=db.batch();docs.slice(k,k+400).forEach(([r,x])=>b.set(r,x));await b.commit()}
    S.data.items.push(...docs.map(([r,x])=>Object.assign({id:r.id},x)));
    const odd=add.filter(f=>bkYear(f.date)>new Date().getFullYear()-2020+1);
    render(); $('#bk-msg').textContent=`${add.length}건을 추가했어요.`+(list.length-add.length?` 이미 있던 ${list.length-add.length}건은 건너뛰었어요.`:'')+(odd.length?` 날짜가 앞으로의 차년도로 잡힌 행사가 ${odd.length}건 있어요 (${odd.map(f=>f.date).join(', ')}). 날짜를 확인해 주세요.`:'');
  }catch(e){fail(e)}
}
// 엑셀 내려받기에 넣을 시트
function bkRows(){
  return [['차년도','날짜','구분','행사명 · 연제','강연자 (소속)','초청 교수','참석 인원','비고'],
    ...bkItems().filter(inRange).sort((a,b)=>String(a.f.date).localeCompare(String(b.f.date))).map(i=>{const f=i.f,y=bkYear(f.date);return [y?y+'차년도':'',f.date,f.kind,f.title,f.speaker,f.host,f.n?+f.n:'',f.note]})];
}
