// 관리자 화면: 진행 현황, 링크·권한, 사업단 실적(bkacts.js), 교수 추가, 담당 배정, 엑셀, 명단 가져오기
S.fold={}; // 관리자 화면의 접는 칸 (data-fold 이름 → 펼침 여부)
const fold=k=>`data-fold="${k}" ${S.fold[k]?'open':''}`;
function adminHome(){
  const P=S.data.profs;
  if(!P.length) return `<div class="panel"><div class="head"><h2>시작하기</h2></div><p class="msg">아직 자료가 없어요. 아래에서 <b>초기 데이터(seed.json)</b>를 가져오세요. 교수님별 개인 링크도 함께 만들어져요.</p></div>${seedPanel()}${linkPanel()}${setupPanels()}`;
  const rows=P.map(p=>{const st=stats(p);return `<tr class="click" data-open="${p.id}">
    <td>${esc(p.name)}</td><td>${esc(p.type)}</td><td class="num">${itemsOf(p.id,'roster').filter(i=>isCurStu(i.f)).length}</td>
    <td><select data-assign="${p.id}" aria-label="${esc(p.name)} 담당 교수"><option value="">미배정</option>${S.data.reviewers.map(r=>`<option value="${r.id}" ${r.id===p.rev?'selected':''}>${esc(r.name)}</option>`).join('')}</select></td>
    <td><span class="pbar"><span class="prog"><i style="width:${st.done/CATS.length*100}%"></i></span><span class="num">${st.done}/${CATS.length}</span></span></td><td class="num">${st.n}</td><td class="num">${st.fix}</td><td class="num">${st.qw}</td><td class="num">${esc(p.updated||'—')}</td>
    <td><button class="btn ghost sm" data-delprof="${p.id}">삭제</button></td></tr>`}).join('');
  const tot=P.reduce((a,p)=>a+stats(p).done,0), all=P.length*CATS.length, wait=P.reduce((a,p)=>{const s=stats(p);return a+s.n-s.ok-s.fix},0);
  const T=S.adminTab||'prog';
  const tabs=[['prog','진행 현황'],['people','교수·권한'],['bk','사업단 실적'],['out','취합·분석'],['data','자료·설정']];
  const sub=`<div class="seg sub" role="group" aria-label="관리자 화면">${tabs.map(t=>`<button data-admtab="${t[0]}" aria-pressed="${t[0]===T}">${t[1]}</button>`).join('')}</div>`;
  if(T==='people') return sub+`<div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">교수 추가</h2></div>
    <p class="msg">추가하면 그 교수님의 개인 링크도 함께 만들어져요. 담당 교수는 진행 현황 표에서 나중에 바꿀 수 있어요.</p>
    <div class="export"><input id="np-name" placeholder="이름" style="max-width:120px" aria-label="교수 이름">
      <select id="np-type" aria-label="기초/임상"><option>기초</option><option>임상</option></select>
      <select id="np-rank" aria-label="직급"><option value="">직급</option>${RANKS.map(r=>`<option>${r}</option>`).join('')}</select>
      <input id="np-rid" placeholder="연구자등록번호" style="max-width:150px" aria-label="연구자등록번호">
      <select id="np-rev" aria-label="담당 교수"><option value="">담당 교수 미배정</option>${S.data.reviewers.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>
      <button class="btn primary" data-act="addprof">추가</button></div></div>
  ${linkPanel()}
  <div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">담당 교수</h2></div>
    <p class="msg">담당 교수 권한을 주면 그 교수님 개인 링크에 "담당 교수 검토" 화면이 생겨요. 권한을 해제하면 맡던 교수님들은 미배정이 되니, 진행 현황 표에서 다시 배정해 주세요.</p>
    <div class="tablebox"><table><thead><tr><th>이름</th><th>맡은 교수</th><th></th></tr></thead><tbody>${S.data.reviewers.map(r=>`<tr><td>${esc(r.name)}</td><td class="num">${P.filter(p=>p.rev===r.id).length}명</td><td><button class="btn ghost sm" data-revoke="${r.id}">권한 해제</button></td></tr>`).join('')||'<tr><td colspan="3">없음</td></tr>'}</tbody></table></div>
    <div class="export" style="margin-top:12px"><select id="gr-prof" aria-label="담당 교수 권한을 줄 교수"><option value="">교수 선택</option>${P.filter(p=>!S.data.reviewers.some(r=>r.name===p.name)).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
      <button class="btn" data-act="grantrev">담당 교수 권한 주기</button></div>
    <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">담당 교수 일괄 배정</summary>
      <p class="msg">한 줄에 한 분씩 <b>담당 교수: 교수, 교수, …</b> 로 적고 적용을 누르세요. 적힌 교수님만 바뀌고, 나머지는 그대로예요.</p>
      <textarea id="ba-text" placeholder="김○○: 홍길동, 김철수, 이영희&#10;박○○: 최민수, 정수진" style="min-height:150px"></textarea>
      <div class="export"><button class="btn primary" data-act="bulkassign">적용</button><span class="msg" id="ba-msg"></span></div></details>
    <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">국내 최초 임용일 일괄 입력 (비어 있는 교수 ${P.filter(p=>!p.hired).length}명)</summary>
      <p class="msg">신임 교수는 <b>국내 최초 임용일</b>이 2017.3 이후인 조교수예요. 부교수 이상은 신임이 아니에요 (의과학과 겸임일·BK 참여일은 쓰지 않아요). 엑셀에서 <b>이름</b>과 <b>임용일</b> 두 칸을 복사해 붙여 넣거나, 한 줄에 한 분씩 <b>이름 2013-03-01</b> 로 적고 적용을 누르세요. 2013.3.1, 20130301도 돼요. 적힌 교수님만 바뀌어요.</p>
      ${P.some(p=>!p.hired)?`<p class="msg">비어 있는 교수: ${P.filter(p=>!p.hired).map(p=>esc(p.name)).join(', ')}</p>`:''}
      <textarea id="bh-text" placeholder="홍길동	2013-03-01&#10;김철수	2019.9.1" style="min-height:150px"></textarea>
      <div class="export"><button class="btn primary" data-act="bulkhired">적용</button><span class="msg" id="bh-msg"></span></div></details></div>`;
  if(T==='out') return sub+`<div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">취합</h2></div>
    <p class="msg">엑셀 파일은 항목별 시트로 나뉘어 내려받아집니다 (맨 끝에 사업단 자체 실적 시트). 표 복사는 한 항목을 엑셀에 바로 붙여 넣을 때 쓰세요.</p>
    <div class="export"><span class="msg">기간</span><input type="month" id="rg-from" value="${esc(S.range.from)}" style="width:auto" aria-label="시작 월"><span>~</span><input type="month" id="rg-to" value="${esc(S.range.to)}" style="width:auto" aria-label="끝 월">
      <span class="msg">비우면 전체. 논문은 게재연월, 연구비는 수행기간이 겹치는 과제, 명단은 그 기간에 재학·재직한 사람이 들어가요. 날짜가 비어 있는 항목은 늘 포함돼요.</span></div>
    <div class="export"><button class="btn primary" data-act="xlsx">엑셀 파일 내려받기</button>
    <select id="exp-cat" aria-label="복사할 항목">${CATS.map(c=>`<option value="${c.key}" ${c.key===S.exportCat?'selected':''}>${c.name}</option>`).join('')}</select>
    <button class="btn" data-act="copy">표 복사</button></div>
    ${S.tsv?`<textarea class="tsv" id="tsv" readonly>${esc(S.tsv)}</textarea>`:''}
  </div>${formTablePanel()}${simPanel()}
  <div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">실적 육각형 · 학과 결산</h2></div>
    <p class="msg">담당 교수가 <b>확인</b>한 실적만으로 ① 실적 육각형의 학과 기준(6개 축별 10·25·50·75·90% 값)과 ② 학과 결산(연도·학기별 건수와 상위 실적)을 만들어 게시합니다. 결산은 <b>교수 이름 없이</b> 모든 링크의 <b>학과 결산</b> 탭에 보이고, 논문 제목 등은 그대로 나와요. 학기 말 검토가 끝난 뒤 눌러 주세요. 마지막 게시: <b>${esc((S.data.bench||{}).at||'없음')}</b></p>
    <div class="export"><button class="btn primary" data-act="publish">집계 게시</button></div></div>`;
  if(T==='bk') return sub+bkPanel();
  if(T==='data') return sub+setupPanels();
  return sub+`<div class="head"><h2>전체 진행 현황</h2></div>
  <div class="kpis">
    <div><b>${P.length}명</b><span>참여 교수</span></div>
    <div><b>${Math.round(tot/all*100)}%</b><span>항목 확인 완료 ${tot} / ${all}</span></div>
    <div><b>${wait}건</b><span>담당 교수 확인 대기</span></div>
    ${ddayTile()}
  </div>
  <details class="fold" data-fold="prog" ${S.fold.prog===false?'':'open'}><summary><span class="caret" aria-hidden="true"></span>교수별 현황 표 (${P.length}명)</summary>
  <div class="tablebox"><table><thead><tr><th>교수</th><th>기초/임상</th><th title="재학생 + 등록하고 인정 기한 안인 수료생">대학원생</th><th>담당 교수</th><th>확인 완료</th><th>실적</th><th>수정 요청</th><th>질문 대기</th><th>최근 수정</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></details>
  
  ${adminQPanel()}`;
}
function linkPanel(){
  return `<div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">개인 링크 · 관리자 권한</h2></div>
    <p class="msg">링크를 가진 사람은 누구나 그 교수님 자료를 입력·수정할 수 있어요. 해당 교수님(과 입력을 맡은 학생)에게만 보내 주세요.</p>
    <p class="msg">관리자 권한은 <b>여러 명</b>에게 줄 수 있어요. 권한을 바꾸고 싶으면 <b>링크 목록 보기</b>를 눌러서 바꿔 주세요.</p>
    <div class="export"><button class="btn primary" data-act="links">${S.links?'링크 목록 접기':'링크 목록 보기'}</button>${S.links?'<button class="btn" data-act="copylinks">전체 복사 (이름·링크)</button>':''}</div>
    ${S.links?`<div class="tablebox" style="margin-top:10px"><table><thead><tr><th>이름</th><th>권한</th><th>링크</th><th></th></tr></thead><tbody>${S.links.map(l=>`<tr><td>${esc(l.name)}</td><td>${esc(roleText(l))}</td><td class="mono" style="user-select:all;word-break:break-all">${esc(linkOf(l.id))}</td><td><button class="btn ghost sm" data-copy="${esc(linkOf(l.id))}">복사</button>${l.id===S.key?'<span class="msg">지금 쓰는 링크</span>':`<button class="btn ghost sm" data-admin="${l.id}" data-on="${l.admin?'':'1'}">${l.admin?'관리자 해제':'관리자 권한 주기'}</button><button class="btn ghost sm" data-delkey="${l.id}">삭제</button>`}</td></tr>`).join('')}</tbody></table></div>`:''}
    <div class="export" style="margin-top:12px"><input id="nk-name" placeholder="이름 (예: BK 사무국 ○○○)" style="max-width:220px" aria-label="새 링크 이름">
      <select id="nk-role" aria-label="새 링크 권한"><option value="admin">관리자 (전체 보기·취합·링크 관리)</option>${S.data.profs.map(p=>`<option value="${p.id}">${esc(p.name)} 교수님 대신 입력</option>`).join('')}</select>
      <button class="btn" data-act="newkey">링크 만들기</button></div></div>`;
}
const seedPanel=()=>`  <div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">초기 데이터 가져오기</h2></div>
    <p class="msg">seed.json 을 고르면 교수·담당 교수 명단·실적이 저장됩니다. <b>같은 번호의 자료를 덮어쓰니</b> 처음 한 번만 쓰세요.</p>
    <div class="export"><input type="file" id="seed-file" accept=".json,application/json" style="max-width:320px"><button class="btn" data-act="seed">가져오기</button><span class="msg" id="seed-msg"></span></div></div>`;
// 석사를 마치고 박사로 온 학생이 석사 줄·박사 줄 두 줄이면 박사 줄 하나로 합침: 같은 교수 명단에서 이름이 같은 졸업한 석사 줄 1개와 박사(석박통합 제외) 줄 1개
function mergePairs(){const nm=s=>String(s||'').replace(/\s|\(.*?\)/g,''),out=[];
  S.data.profs.forEach(p=>{const R=itemsOf(p.id,'roster'),by={};R.forEach(i=>{(by[nm(i.f.name)]=by[nm(i.f.name)]||[]).push(i)});
    Object.values(by).forEach(a=>{const ms=a.filter(i=>i.f.degree==='석사'),phd=a.filter(i=>i.f.degree==='박사');
      if(ms.length===1&&phd.length===1&&(ms[0].f.status==='졸업'||ms[0].f.grad))out.push({p,ms:ms[0],phd:phd[0]})})});
  return out}
// 박사(석박통합) 줄과 이름이 같은 박사후연구원 줄이 있으면 박사 줄 진로 이력에 그 포닥을 한 줄 넣음 (모든 교수 명단에서 찾음, 동명이인은 나중에 직접 고침)
const pdLine=(pd,d)=>({y:String(pd.f.admit||d.f.grad||''),k:'취업',o:`경북대학교 박사후연구원 (${(prof(pd.prof)||{}).name||''} 교수 연구실)`});
function pdPairs(){const nm=s=>String(s||'').replace(/\s|\(.*?\)/g,''),R=S.data.items.filter(i=>i.cat==='roster'),out=[];
  R.filter(i=>i.f.degree==='박사후연구원').forEach(pd=>{
    R.filter(d=>['박사','석박통합'].includes(d.f.degree)&&nm(d.f.name)===nm(pd.f.name)).forEach(d=>{const line=pdLine(pd,d);
      if(chistOf(d.f).some(x=>/박사후|포닥|연수연구원/.test(x.o||'')&&(!line.y||!x.y||ymOf(x.y)===ymOf(line.y))))return; // 이미 적혀 있음
      out.push({d,pd,line})})});
  return out}
async function pdRun(){const L=S.pdPlan||[];if(!L.length)return;let done=0;
  try{for(const {d,line} of L){const f=Object.assign({},d.f),ch=[...chistOf(f),line].sort((a,b)=>ymOf(a.y)-ymOf(b.y)),last=ch[ch.length-1];
    f.chist=ch;f.ckind=last.k||'';f.career=last.o||'';await db.doc('items/'+d.id).update({f,updatedAt:TS()});d.f=f;done++}}catch(e){fail(e)}
  S.pdPlan=null;render();toast(`${done}명의 진로에 박사후연구원을 넣었어요`,5000)}
function mergePanel(){const L=S.mergePlan,Q=S.pdPlan;
  return `<div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">석사·박사 두 줄 합치기 · 포닥 진로</h2></div>
    <p class="msg">석사를 마치고 박사로 온 학생이 명단에 석사 줄·박사 줄로 나뉘어 있으면 <b>박사 줄 하나</b>로 합쳐요. 같은 교수 명단에서 <b>이름이 같은</b> 졸업한 석사 줄 1개와 박사 줄 1개만 찾아요. 석사 학번·석사 졸업 연월을 박사 줄로 옮기고, 진로 이력은 두 줄 것을 모두 남기고, 박사 줄의 빈 칸(외국인·의학 계열·BK 참여 이력·대표 진로 사례)은 석사 줄 값으로 채운 뒤 <b>석사 줄은 지워요</b>.</p>
    <div class="export"><button class="btn" data-act="mergefind">합칠 학생 찾기</button>${L&&L.length?`<button class="btn primary" data-act="mergerun">${L.length}명 합치기</button>`:''}<span class="msg" id="merge-msg">${L&&!L.length?'합칠 학생이 없어요.':''}</span></div>
    ${L&&L.length?`<div class="tablebox" style="margin-top:10px"><table><thead><tr><th>교수</th><th>이름</th><th>석사 줄</th><th>박사 줄</th></tr></thead><tbody>${L.map(x=>`<tr><td>${esc(x.p.name)}</td><td>${esc(x.phd.f.name)}</td><td>${esc([x.ms.f.sid,x.ms.f.status,x.ms.f.grad&&'졸업 '+x.ms.f.grad].filter(Boolean).join(' · '))}</td><td>${esc([x.phd.f.sid,x.phd.f.status,x.phd.f.admit&&'입학 '+x.phd.f.admit].filter(Boolean).join(' · '))}</td></tr>`).join('')}</tbody></table></div>`:''}
    <p class="msg" style="margin-top:14px">박사 졸업 뒤 박사후연구원이 된 학생은 포닥 줄을 따로 두고, <b>박사 줄 진로 이력</b>에 "임용 연월 · 취업 · 경북대학교 박사후연구원 (○○○ 교수 연구실)"을 한 줄 넣어요. 모든 교수 명단에서 <b>이름이 같은</b> 박사·석박통합 줄과 박사후연구원 줄을 찾고, 이미 박사후연구원 진로가 적혀 있으면 건너뛰어요. 동명이인이 섞이면 그 학생 진로에서 직접 지워 주세요.</p>
    <div class="export"><button class="btn" data-act="pdfind">포닥 진로 넣을 학생 찾기</button>${Q&&Q.length?`<button class="btn primary" data-act="pdrun">${Q.length}명 진로에 넣기</button>`:''}<span class="msg">${Q&&!Q.length?'넣을 학생이 없어요.':''}</span></div>
    ${Q&&Q.length?`<div class="tablebox" style="margin-top:10px"><table><thead><tr><th>이름</th><th>박사 줄 (교수)</th><th>넣을 진로</th></tr></thead><tbody>${Q.map(x=>`<tr><td>${esc(x.d.f.name)}</td><td>${esc([(prof(x.d.prof)||{}).name,x.d.f.degree,x.d.f.grad&&'졸업 '+x.d.f.grad].filter(Boolean).join(' · '))}</td><td>${esc([x.line.y||'시점 없음',x.line.o].join(' · '))}</td></tr>`).join('')}</tbody></table></div>`:''}</div>`}
async function mergeRun(){const L=S.mergePlan||[];if(!L.length)return;
  if(!confirm(`${L.length}명의 석사 줄을 박사 줄로 합치고 석사 줄을 지울까요?\n되돌릴 수 없어요.`))return;
  let done=0;
  try{for(const {ms,phd} of L){const a=ms.f,f=Object.assign({},phd.f),blank=k=>!String(f[k]||'').trim();
    if(blank('sid_ms'))f.sid_ms=a.sid||'';if(blank('grad_ms'))f.grad_ms=a.grad||'';
    const seen=new Set(),ch=[...chistOf(a),...chistOf(f)].filter(x=>{const k=[x.y,x.k,x.o].join('|');if(seen.has(k))return false;seen.add(k);return true}).sort((x,y)=>ymOf(x.y)-ymOf(y.y));
    if(ch.length){f.chist=ch;const last=ch[ch.length-1];f.ckind=last.k||'';f.career=last.o||''}
    ['foreign','med','crep','cdesc'].forEach(k=>{if(blank(k)&&a[k])f[k]=a[k]});
    if(f.bkever!=='예'&&(a.bkever==='예'||a.bk==='예'))f.bkever='예';
    const memo=[phd.memo,ms.memo,`석사 줄 합침 (${a.sid||'학번 없음'}${a.grad?', '+a.grad+' 졸업':''})`].filter(Boolean).join(' · ');
    const wb=db.batch();wb.update(db.doc('items/'+phd.id),{f,memo,updatedAt:TS()});wb.delete(db.doc('items/'+ms.id));await wb.commit(); // 두 줄을 한 번에 (반만 바뀌지 않게)
    phd.f=f;phd.memo=memo;S.data.items=S.data.items.filter(x=>x.id!==ms.id);done++}
  }catch(e){fail(e)}
  S.mergePlan=null;render();toast(`${done}명을 한 줄로 합쳤어요`,5000)}
function suryoPanel(){const c=suryoCfg(),box=(k,l)=>`<label class="msg">${l} <input id="sr-${k}" type="number" min="0" value="${esc(c[k])}" style="width:70px" aria-label="${l} 인정 학기"> 학기</label>`;
  return `<div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">수료생 인정 기한</h2></div>
    <p class="msg">수료생은 <b>수료후연구생으로 등록</b>하고 이 기한 안일 때만 대학원생 수(교수별 현황·시뮬레이션·실적 육각형)에 들어가요. 5단계 공고에서 기한을 확인하면 넣어 주세요. 비워 두면 등록만 보고 기한은 따지지 않아요. 참고로 4단계 운영 지침은 <b>입학 후</b> 석사 2년(4학기)·박사 4년(8학기)·석박통합 6년(12학기)이었어요.</p>
    <div class="export"><select id="sr-basis" style="width:auto" aria-label="기한을 세는 기준"><option value="수료" ${c.basis!=='입학'?'selected':''}>수료 연월부터 셈</option><option value="입학" ${c.basis==='입학'?'selected':''}>입학 연월부터 셈</option></select>
      ${box('ms','석사')}${box('phd','박사')}${box('int','석박통합')}<button class="btn" data-act="suryo">저장</button></div>
    <p class="msg">학기는 3–8월이 1학기, 9–2월이 2학기예요. 수료 연월부터 세면 수료 다음 학기가 1학기째, 입학 연월부터 세면 입학 학기가 1학기째예요.</p></div>`}
function setupPanels(){
  return `<div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">마감일</h2></div>
    <div class="export"><input id="deadline" value="${esc(S.data.deadline)}" style="max-width:240px" aria-label="마감일"><button class="btn" data-act="deadline">저장</button></div></div>
  <div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">증빙 파일 저장소 (구글 드라이브)</h2></div>
    <p class="msg">Apps Script 웹 앱 주소를 넣으면 실적마다 <b>증빙 첨부</b> 버튼이 생기고, 파일은 드라이브 <b>BK21_증빙/교수명/항목</b> 폴더에 저장돼요.</p>
    <div class="export"><input id="upurl" value="${esc(S.data.uploadUrl)}" placeholder="https://script.google.com/macros/s/…/exec" aria-label="업로드 주소"><button class="btn" data-act="upurl">저장</button></div></div>
  <div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">JCR 자료 (IF · 상위 %)</h2></div>
    <p class="msg"><b>표준 형식 CSV</b>(연도·저널명·ISSN·eISSN·IF·상위%·분야)만 올릴 수 있어요. JCR 원본은 폴더의 <span class="mono">JCR/jcr_convert.py</span>로 먼저 변환하세요(<span class="mono">JCR/표준</span>에 저장됨). 올리면 논문 자동 채우기 때 <b>출판 당시 JCR</b>(7월 이후 출판은 전년도, 1–6월은 전전년도)과 <b>기준 연도 JCR</b>(신청용, 예: 올해 기준) 두 가지 IF·상위 %가 들어가요. 여러 파일을 한꺼번에 올려도 되고, 같은 저널은 가장 좋은 상위 %를 씁니다. 저장된 연도: <b>${S.data.jcrYears.length?S.data.jcrYears.slice().sort().join(', '):'없음'}</b></p>
    <div class="export"><input type="file" id="jcr-file" accept=".xlsx,.xls,.csv" multiple style="max-width:300px"><button class="btn" data-act="jcrup">올리기</button>
      </div>
    <div class="export"><span class="msg">기준 연도 JCR</span><select id="jcr-base" style="width:auto" aria-label="기준 연도 JCR"><option value="">선택</option>${S.data.jcrYears.slice().sort().reverse().map(y=>`<option ${String(y)===String(S.data.jcrBase)?'selected':''}>${y}</option>`).join('')}</select>
      <button class="btn" data-act="jcrfill">논문 IF·JCR 채우기</button></div><p class="msg" id="jcr-msg"></p></div>
  ${svPanel()}
  ${suryoPanel()}
  ${mergePanel()}
  <div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">지도학생 명단 추가</h2></div>
    <p class="msg">학생 명단 json(예: roster4.json)을 고르면 <b>지도학생 명단에 없는 학생만 새로 추가</b>합니다. 같은 교수님 명단에 같은 이름이 이미 있으면 건너뛰고, 기존 자료는 고치지 않아요. 여러 번 눌러도 중복되지 않습니다.</p>
    <div class="export"><input type="file" id="roster-file" accept=".json,application/json" style="max-width:320px"><button class="btn" data-act="rosteradd">추가</button><span class="msg" id="roster-msg"></span></div></div>
  <div class="panel" style="margin-top:18px"><div class="head"><h2 style="font-size:17px">보완 자료 가져오기</h2></div>
    <p class="msg">학과·산단 자료로 만든 보완 json(예: patch_20261207.json)을 고르면 <b>지금 자료와 맞춰 빈칸만 채우고 없는 것만 추가</b>해요. 졸업자 명단은 명단의 학생(학번 또는 이름·과정이 같은 학생)에 <b>학번·졸업 연월</b>을 채우고 상태를 <b>졸업</b>으로 바꿔요. 이미 적힌 졸업 연월이 다르면 고치지 않고 참고에만 남겨요. 강의는 같은 학기·같은 교과목명이 없을 때만 넣어요. 사업단 자료(예: patch_20261209.json)는 졸업생의 <b>빈 진로 칸</b>, <b>빈 학번·BK 참여 이력</b>을 채우고, 국제학회 발표는 같은 학생·같은 달 실적이 없을 때만 지도학생 실적에 넣어요. 여러 번 눌러도 중복되지 않습니다.</p>
    <div class="export"><input type="file" id="patch-file" accept=".json,application/json" style="max-width:320px"><button class="btn" data-act="patch">가져오기</button><span class="msg" id="patch-msg"></span></div></div>`;
}

/* ===== 엑셀 ===== */
function rangeYM(){const f=ymOf(S.range.from),t=ymOf(S.range.to);return {f:f||0,t:t||999912}}
function inRange(i){
  if(!S.range.from&&!S.range.to) return true;
  const {f,t}=rangeYM(), inYM=k=>{if(!k)return true;if(k%100===0){const y=k/100;return y>=Math.floor(f/100)&&y<=Math.floor(t/100)}return k>=f&&k<=t};
  if(i.cat==='grant'){const a=ymOf(i.f.start),b=ymOf(i.f.end)||999912;if(!a)return true;return a<=t&&b>=f}
  if(i.cat==='roster'){const a=ymOf(i.f.admit),b=ymOf(i.f.grad);return (!a||a<=t)&&(!b||b>=f)}
  return inYM(dkey(i));
}
function catRows(ck){
  const c=CAT[ck];
  const cols=c.fields.flatMap(f=>f.t==='chist'?[{l:f.l,get:chistText}]:f.t==='years'?YEARS.map(y=>({l:y+' 입금액',get:x=>(x[f.k]||{})[y]||''})):[{l:f.l,get:x=>Array.isArray(x[f.k])?x[f.k].join(', '):(x[f.k]??'')}]);
  const head=['교수','기초/임상',...cols.map(x=>x.l),'1차조사','참고','검토','검토 의견','증빙'];
  const rows=S.data.items.filter(i=>i.cat===ck&&inRange(i)).map(i=>{const p=prof(i.prof)||{};return [p.name,p.type,...cols.map(x=>x.get(i.f)),i.pre?'예':'',i.memo||'',{ok:'확인',fix:'수정 요청',none:'검토 전'}[i.rv.s],i.rv.c||'',(i.files||[]).map(x=>x.url).join(' ')]})
    .sort((a,b)=>String(a[0]).localeCompare(String(b[0]),'ko'));
  if(ck==='collab') S.data.profs.forEach(p=>intlAuto(p.id).filter(a=>inRange({cat:'collab',f:{year:a.year}})).forEach(a=>rows.push([p.name,p.type,a.output,a.partner,a.inst,a.year,'',a.src+'에서 자동','','',''])));
  return [head,...rows];
}
function exportXlsx(){
  if(!window.XLSX){toast('엑셀 도구를 불러오지 못했어요');return}
  const wb=XLSX.utils.book_new();
  const ph=[['교수','영문 이름','세부전공','기초/임상','직급','연구자등록번호','국내 최초 임용일','기금교수','담당 교수','확인 완료','실적 건수','수정 요청','최근 수정']]
    .concat(S.data.profs.map(p=>{const st=stats(p);return [p.name,p.ename||'',p.major||'',p.type,p.rank||'',p.rid||'',p.hired||'',/^기금교수/.test(p.rank||'')?'예':(p.rank?'아니오':''),revName(p.rev),st.done+'/'+CATS.length,st.n,st.fix,p.updated||'']}));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(ph),'교수 현황');
  CATS.forEach(c=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(catRows(c.key)),c.name.replace(/[\\/?*\[\]:]/g,'·').slice(0,31)));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(bkRows()),'사업단 자체 실적');
  const d=new Date(), rg=(S.range.from||S.range.to)?`_${(S.range.from||'처음').replace('-','')}-${(S.range.to||'현재').replace('-','')}`:'';XLSX.writeFile(wb,`BK21_실적조사${rg}_${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}.xlsx`);
}

/* ===== 개인 링크 ===== */
const linkOf=k=>BASE_URL+'?k='+k;
function roleText(l){const r=[];if(l.admin)r.push('관리자');if(l.prof)r.push('교수'+((prof(l.prof)||{}).name&&(prof(l.prof).name!==l.name)?' ('+prof(l.prof).name+' 대리)':''));if(l.rev)r.push('담당 교수');return r.join(' · ')||'—'}
function newToken(){const a=new Uint8Array(16);crypto.getRandomValues(a);return btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function loadLinks(){try{const q=await db.collection('keys').get();S.links=q.docs.map(docOf).sort((a,b)=>a.name.localeCompare(b.name,'ko'))}catch(e){fail(e)}render()}
async function setAdmin(id,on){
  const l=(S.links||[]).find(x=>x.id===id); if(!l||id===S.key) return;
  const only=!l.prof&&!l.rev; // 관리자 전용 링크는 권한을 빼면 쓸 데가 없으니 링크를 지운다
  if(!on&&!confirm(only?`${l.name} 님의 관리자 링크를 삭제할까요?\n이 링크로는 더 이상 들어올 수 없어요.`:`${l.name} 님 링크에서 관리자 권한을 뺄까요?\n링크는 그대로 쓸 수 있고 관리자 화면만 사라져요.`)) return;
  try{
    if(on) await db.doc('keys/'+id).update({admin:true});
    else if(only) await db.doc('keys/'+id).delete();
    else await db.doc('keys/'+id).update({admin:firebase.firestore.FieldValue.delete()});
    await loadLinks(); toast(on?l.name+' 님께 관리자 권한을 드렸어요':l.name+' 님의 관리자 권한을 해제했어요');
  }catch(e){fail(e)}
}
async function delKey(id){
  const l=(S.links||[]).find(x=>x.id===id); if(!l||id===S.key) return;
  if(l.rev){toast('담당 교수 권한이 있는 링크예요. 먼저 담당 교수 칸에서 권한을 해제해 주세요',4500);return}
  const only=l.prof&&S.links.filter(x=>x.prof===l.prof).length<=1;
  if(!confirm(`'${l.name}' 링크를 삭제할까요?\n이 링크로는 더 이상 들어올 수 없어요.`+(only?`\n\n${(prof(l.prof)||{}).name||''} 교수님 링크가 이것 하나뿐이에요. 지우면 교수님이 들어올 수 없어요 (실적 자료는 그대로 남아요).`:''))) return;
  try{await db.doc('keys/'+id).delete();await loadLinks();toast('링크를 삭제했어요')}catch(e){fail(e)}
}
async function newKey(){
  const name=$('#nk-name').value.trim(), r=$('#nk-role').value; if(!name){toast('이름을 넣어 주세요');$('#nk-name').focus();return}
  const t=newToken(), x=r==='admin'?{name,admin:true}:{name,prof:r};
  try{await db.doc('keys/'+t).set(x);await loadLinks();toast('링크를 만들었어요')}catch(e){fail(e)}
}

/* ===== 교수 추가·삭제 ===== */
async function addProf(){
  const name=$('#np-name').value.trim(); if(!name){toast('이름을 넣어 주세요');$('#np-name').focus();return}
  if(S.data.profs.some(p=>p.name===name)&&!confirm(name+' 교수님이 이미 있어요. 그래도 추가할까요?')) return;
  const ref=db.collection('profs').doc(), t=newToken();
  const p={name,type:$('#np-type').value,rank:$('#np-rank').value,rid:$('#np-rid').value.trim(),hired:'',fund:'',rev:$('#np-rev').value,done:{},updated:''};
  try{const b=db.batch();b.set(ref,p);b.set(db.doc('keys/'+t),{name,prof:ref.id});await b.commit();
    putProf(Object.assign({id:ref.id},p)); if(S.links) await loadLinks();
    render(); toast(name+' 교수님을 추가했어요. 개인 링크는 "링크 목록 보기"에 있어요');
  }catch(e){fail(e)}
}
async function delProf(pid){
  const p=prof(pid); if(!p) return; const n=itemsOf(pid).length;
  if(!confirm(`${p.name} 교수님을 삭제할까요?\n입력된 실적 ${n}건과 개인 링크도 함께 지워지고, 되돌릴 수 없어요.`)) return;
  try{
    const [it,ks,qs]=await Promise.all([db.collection('items').where('prof','==',pid).get(),db.collection('keys').where('prof','==',pid).get(),safe(db.collection('qna').where('prof','==',pid))]);
    // 관리자·담당 교수 링크는 지우지 않고 교수 연결만 뗀다
    const ops=[...it.docs.map(d=>[d.ref]),...qs.docs.map(d=>[d.ref]),...ks.docs.map(d=>{const x=d.data();return x.admin||x.rev?[d.ref,{prof:firebase.firestore.FieldValue.delete()}]:[d.ref]}),[db.doc('profs/'+pid)]];
    for(let k=0;k<ops.length;k+=400){const b=db.batch();ops.slice(k,k+400).forEach(([r,u])=>u?b.update(r,u):b.delete(r));await b.commit()}
    S.data.profs=S.data.profs.filter(x=>x.id!==pid); S.data.items=S.data.items.filter(x=>x.prof!==pid); S.data.qna=S.data.qna.filter(x=>x.prof!==pid);
    if(S.links) await loadLinks();
    render(); toast(p.name+' 교수님을 삭제했어요');
  }catch(e){fail(e)}
}

/* ===== 담당 교수 권한 ===== */
async function grantRev(){
  const pid=$('#gr-prof').value, p=prof(pid); if(!p){toast('교수님을 골라 주세요');return}
  const n=Math.max(-1,...S.data.reviewers.map(r=>+String(r.id).replace(/\D/g,'')||0))+1, rid='r'+n;
  try{
    const ks=(await db.collection('keys').where('prof','==',pid).get()).docs.filter(d=>d.data().name===p.name);
    const b=db.batch(); b.set(db.doc('reviewers/'+rid),{name:p.name,major:''});
    if(ks.length) ks.forEach(d=>b.update(d.ref,{rev:rid})); else b.set(db.doc('keys/'+newToken()),{name:p.name,prof:pid,rev:rid});
    await b.commit(); S.data.reviewers.push({id:rid,name:p.name,major:''}); if(S.links) await loadLinks();
    render(); toast(p.name+' 교수님께 담당 교수 권한을 드렸어요');
  }catch(e){fail(e)}
}
async function revokeRev(rid){
  const r=S.data.reviewers.find(x=>x.id===rid); if(!r) return;
  const n=S.data.profs.filter(p=>p.rev===rid).length;
  if(!confirm(`${r.name} 교수님의 담당 교수 권한을 해제할까요?`+(n?`\n맡고 있던 교수님 ${n}명은 미배정이 됩니다.`:''))) return;
  try{
    const [ks,ps]=await Promise.all([db.collection('keys').where('rev','==',rid).get(),db.collection('profs').where('rev','==',rid).get()]);
    const b=db.batch(); b.delete(db.doc('reviewers/'+rid));
    ks.docs.forEach(d=>b.update(d.ref,{rev:firebase.firestore.FieldValue.delete()}));
    ps.docs.forEach(d=>b.update(d.ref,{rev:''}));
    await b.commit();
    S.data.reviewers=S.data.reviewers.filter(x=>x.id!==rid); S.data.profs.forEach(p=>{if(p.rev===rid)p.rev=''}); if(S.links) await loadLinks();
    render(); toast(r.name+' 교수님의 담당 교수 권한을 해제했어요');
  }catch(e){fail(e)}
}

/* ===== 담당 교수 일괄 배정 ===== */
async function bulkAssign(){
  const msg=$('#ba-msg'), lines=$('#ba-text').value.split('\n').map(x=>x.trim()).filter(Boolean);
  const upd=[], miss=[], badRev=[], seen=new Set();
  lines.forEach(l=>{const m=l.match(/^([^:：]+)[:：](.*)$/);if(!m)return;
    const rn=m[1].replace(/\(.*?\)/g,'').trim(), r=S.data.reviewers.find(x=>x.name===rn); if(!r){badRev.push(rn);return}
    m[2].split(/[,，、\s]+/).map(x=>x.trim()).filter(Boolean).forEach(n=>{const p=S.data.profs.find(x=>x.name===n);if(!p){miss.push(n);return}seen.add(p.id);if(p.rev!==r.id)upd.push([p,r])})});
  if(badRev.length){msg.textContent='담당 교수 목록에 없는 이름: '+badRev.join(', ')+' — 먼저 권한을 주세요';msg.className='msg err';return}
  if(!upd.length){msg.textContent='바뀌는 배정이 없어요.'+(miss.length?' 명단에 없는 이름: '+miss.join(', '):'');msg.className='msg';return}
  if(!confirm(`${upd.length}명의 담당 교수를 바꿀까요?`+(miss.length?`\n교수 명단에 없는 이름(건너뜀): ${miss.join(', ')}`:''))) return;
  try{const b=db.batch();upd.forEach(([p,r])=>b.update(db.doc('profs/'+p.id),{rev:r.id}));await b.commit();upd.forEach(([p,r])=>p.rev=r.id);
    const rest=S.data.profs.filter(p=>!seen.has(p.id)&&!S.data.reviewers.some(r=>r.name===p.name)).map(p=>p.name);
    render(); const m2=$('#ba-msg'); m2.closest('details').open=true;
    m2.textContent=`${upd.length}명 바꿨어요.`+(miss.length?` 명단에 없는 이름: ${miss.join(', ')}.`:'')+(rest.length?` 표에 없어 그대로 둔 교수: ${rest.join(', ')}`:'');
  }catch(e){fail(e)}
}

/* ===== 국내 최초 임용일 일괄 입력: 한 줄에 "이름 날짜" ===== */
async function bulkHired(){
  const lines=$('#bh-text').value.split('\n').map(x=>x.trim()).filter(Boolean), upd=[], miss=[], bad=[];
  lines.forEach(l=>{const m=l.match(/^(.+?)[\s:：,]+(\d{4})[.\-\/년\s]*(\d{1,2})[.\-\/월\s]*(\d{1,2})?[.일\s]*$/)||l.match(/^(.+?)[\s:：,]+(\d{4})(\d{2})(\d{2})$/);
    if(!m){bad.push(l);return}
    const n=m[1].replace(/\s*교수(님)?$/,'').trim(), mo=+m[3], d=+(m[4]||1);
    if(mo<1||mo>12||d<1||d>31){bad.push(l);return}
    const v=`${m[2]}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`, p=S.data.profs.find(x=>x.name===n);
    if(!p){miss.push(n);return} if(p.hired!==v) upd.push([p,v])});
  const msg=$('#bh-msg'), note=(miss.length?` 명단에 없는 이름: ${miss.join(', ')}.`:'')+(bad.length?` 읽지 못한 줄: ${bad.join(' / ')}`:'');
  if(!upd.length){msg.textContent='바뀌는 임용일이 없어요.'+note;msg.className='msg';return}
  if(!confirm(`${upd.length}명의 국내 최초 임용일을 바꿀까요?\n`+upd.map(([p,v])=>`${p.name}: ${p.hired||'(비어 있음)'} → ${v}`).join('\n')+(note?'\n'+note:''))) return;
  try{const b=db.batch();upd.forEach(([p,v])=>b.update(db.doc('profs/'+p.id),{hired:v}));await b.commit();upd.forEach(([p,v])=>p.hired=v);
    render(); const m2=$('#bh-msg'); m2.closest('details').open=true; m2.textContent=`${upd.length}명 바꿨어요.`+note;
  }catch(e){fail(e)}
}

async function rosterAdd(){
  const f=$('#roster-file').files[0], msg=$('#roster-msg'); if(!f){msg.textContent='파일을 먼저 고르세요.';return}
  try{
    const d=JSON.parse(await f.text());
    // 이름 비교: 한글만 / 영문만 따로 떼어 하나라도 같으면 같은 학생 (외국인 이름 표기 차이 대응)
    const keys=(pid,v)=>{const s=String(v||''),h=s.replace(/[^가-힣]/g,''),l=s.replace(/[^A-Za-z]/g,'').toLowerCase();return [h&&pid+'|h|'+h,l&&pid+'|l|'+l].filter(Boolean)};
    await loadAll(); // 최신 명단 기준으로 중복 확인
    const have=new Set(S.data.items.filter(i=>i.cat==='roster').flatMap(i=>keys(i.prof,i.f.name)));
    const add=[],skip=[],noProf=[], pidOf=v=>prof(v)?v:(S.data.profs.find(p=>p.name===v)||{}).id; // 교수는 번호 대신 이름으로 적어도 됨
    let copied=0;
    (d.students||[]).map(x0=>{const x=Object.assign({},x0,{prof:pidOf(x0.prof)});
      // copyFrom: 공동지도 교수 명단에 같은 이름의 학생이 있으면 그 정보(학번·입학 연월 등)를 그대로 가져옴
      const src=x0.copyFrom&&x0.f&&S.data.items.find(i=>i.cat==='roster'&&i.prof===pidOf(x0.copyFrom)&&i.f.name===x0.f.name);
      if(src){x.f=Object.assign({},x0.f,src.f);x.memo=[src.memo,x0.memo].filter(Boolean).join(' · ');copied++}
      return x}).forEach(x=>{const k=keys(x.prof,x.f&&x.f.name);
      if(!prof(x.prof)||!k.length)noProf.push(x); else if(k.some(z=>have.has(z)))skip.push(x); else{k.forEach(z=>have.add(z));add.push(x)}});
    if(!add.length){msg.textContent=`추가할 학생이 없어요 (이미 있음 ${skip.length}명).`;return}
    if(!confirm(`${add.length}명을 새로 추가합니다.${copied?` (공동지도 교수 명단에서 정보를 가져온 학생 ${copied}명)`:''} 이미 있는 ${skip.length}명은 건너뜁니다.${noProf.length?` 교수 정보가 없는 ${noProf.length}건도 건너뜁니다.`:''} 계속할까요?`))return;
    msg.textContent='저장 중…';
    for(let k=0;k<add.length;k+=400){const b=db.batch();
      add.slice(k,k+400).forEach(x=>b.set(db.collection('items').doc(),{prof:x.prof,cat:'roster',pre:1,f:x.f,memo:x.memo||'',rv:{s:'none',c:''},updatedAt:TS()}));
      await b.commit(); msg.textContent=`저장 중… ${Math.min(k+400,add.length)} / ${add.length}`}
    msg.textContent=`${add.length}명 추가, ${skip.length}명은 이미 있어 건너뛰었어요.`; await refresh();
  }catch(e){console.error(e);msg.textContent='추가하지 못했어요: '+(e.message||e)}
}
// 보완 자료: 교수는 이름으로 찾고, 그 순간의 자료와 비교해 빈칸만 채우고 없는 것만 추가한다 (다시 눌러도 그대로)
async function patchImport(){
  const f=$('#patch-file').files[0], msg=$('#patch-msg'); if(!f){msg.textContent='파일을 먼저 고르세요.';return}
  try{
    const d=JSON.parse(await f.text()); if(d.kind!=='patch'){msg.textContent='보완 자료 파일이 아니에요.';return}
    await loadAll(); // 오늘 고친 것까지 보고 비교
    const pidOf=n=>(S.data.profs.find(p=>p.name===n)||{}).id, miss=new Set();
    const nm=s=>String(s||'').replace(/\s|\(.*?\)/g,''), ko=s=>/[가-힣]/.test(s);
    // 같은 학생: 같은 과정이고, 학번이 같으면서 이름도 같거나(명단 이름이 영문이면 통과) 학번이 비었고 이름이 같음
    const same=(i,r)=>{const sid=String(i.f.sid||'').trim(),n=nm(i.f.name);if(i.f.degree!==r.degree)return false;return sid===r.sid?(n===nm(r.name)||!ko(n)):(!sid&&n===nm(r.name))};
    const ups=new Map(), add=[], n={sid:0,grad:0,status:0,diff:0,stu:0,lec:0,had:0,ck:0,chad:0,bk:0,bsid:0,sadd:0,shad:0}, lost={career:[],bk:[],stu:[]};
    (d.roster||[]).forEach(r=>{const pid=pidOf(r.prof); if(!pid){miss.add(r.prof);return}
      const note=`졸업자 명단: ${r.grad} ${r.degree} 졸업 (${r.sid})`;
      // 석사를 마치고 박사로 온 학생은 한 줄이라, 석사 졸업 기록은 그 줄의 석사 학번으로 찾아 석사 졸업 연월만 채움
      const msHit=r.degree==='석사'?itemsOf(pid,'roster').filter(i=>i.f.degree!=='석사'&&String(i.f.sid_ms||'').trim()===r.sid):[];
      msHit.forEach(i=>{const x=ups.get(i.id)||{f:Object.assign({},i.f),memo:i.memo||''};if(!String(x.f.grad_ms||'').trim()){x.f.grad_ms=r.grad;n.grad++;if(!x.memo.includes(note))x.memo=[x.memo,note].filter(Boolean).join(' · ');ups.set(i.id,x)}});
      if(msHit.length)return;
      const hit=itemsOf(pid,'roster').filter(i=>same(i,r));
      if(!hit.length&&r.add&&!add.some(x=>x.prof===pid&&x.f.sid===r.sid&&x.f.degree===r.degree)){n.stu++;
        add.push({prof:pid,cat:'roster',pre:1,f:{name:r.name,sid:r.sid,degree:r.degree,status:'졸업',bk:'아니오',grad:r.grad},memo:note+' · 지금 이 연구실 연구원이라 졸업생으로도 추가'})}
      hit.forEach(i=>{const x=ups.get(i.id)||{f:Object.assign({},i.f),memo:i.memo||''}, g=String(x.f.grad||'').trim();let ch=0;
        if(!String(x.f.sid||'').trim()){x.f.sid=r.sid;n.sid++;ch=1}
        if(!g){x.f.grad=r.grad;n.grad++;ch=1} else if((/^\d{6}/.test(g)?+g.slice(0,6):ymOf(g))!==ymOf(r.grad)&&!x.memo.includes(note)){n.diff++;ch=1} // 202508 · 2025. 8 · 2025.08.31 은 같은 달
        if(x.f.status!=='졸업'){x.f.status='졸업';n.status++;ch=1}
        if(ch&&!x.memo.includes(note)) x.memo=[x.memo,note].filter(Boolean).join(' · ');
        if(ch) ups.set(i.id,x)})});
    const tn=t=>String(t||'').split(',').map(x=>x.trim().replace(/^(\d{4})-0?([12])$/,'$1-$2')), cn=s=>String(s||'').replace(/[\s()（）·\-]/g,'').toLowerCase();
    (d.lec||[]).forEach(l=>{const pid=pidOf(l.prof); if(!pid){miss.add(l.prof);return}
      const has=i=>tn(i.f.term).includes(l.f.term)&&cn(i.f.course)===cn(l.f.course);
      if(itemsOf(pid,'lec').some(has)||add.some(x=>x.prof===pid&&x.cat==='lec'&&has(x))){n.had++;return}
      n.lec++; add.push({prof:pid,cat:'lec',pre:1,f:Object.assign({},l.f),memo:l.memo||''})});
    // 사업단 자료(취창업·BK 인건비·국제학회): 학생은 학번이 같거나, 학번이 비었고 이름·과정이 같은 학생 (석박통합은 석사·박사 어느 쪽과도 맞음). 지도교수는 여러 명일 수 있음
    const pidsOf=v=>[].concat(v||[]).map(x=>{const p=pidOf(x);if(!p)miss.add(x);return p}).filter(Boolean);
    const degOk=(i,degs)=>degs.includes(i.f.degree)||i.f.degree==='석박통합';
    const stuOf=(pids,r,degs)=>pids.flatMap(p=>itemsOf(p,'roster')).filter(i=>{const sid=String(cur(i).f.sid||'').trim();if(r.sid&&String(cur(i).f.sid_ms||'').trim()===r.sid)return true;return sid?sid===r.sid:nm(i.f.name)===nm(r.name)&&degOk(i,degs)});
    const cur=i=>ups.get(i.id)||{f:Object.assign({},i.f),memo:i.memo||''}, put=(i,x,note)=>{if(!x.memo.includes(note))x.memo=[x.memo,note].filter(Boolean).join(' · ');ups.set(i.id,x)};
    // 진로: 졸업·수료 학생의 빈 진로 칸만 채움. 이미 적힌 진로는 그대로. 석사 졸업 후 박사에 진학한 학생은 자료에 박사 학번으로 두 줄이 있어 과정까지 맞춰 보고, 나중 졸업부터 채움
    (d.career||[]).slice().sort((a,b)=>ymOf(b.grad)-ymOf(a.grad)).forEach(r=>{const hit=stuOf(pidsOf(r.prof),r,[r.degree]).filter(i=>degOk(i,[r.degree])&&['졸업','수료'].includes(cur(i).f.status)); if(!hit.length){lost.career.push(r.name);return}
      hit.forEach(i=>{const x=cur(i); if(x.f.ckind&&(x.f.ckind!==r.ckind||!r.career||String(x.f.career||'').trim())){n.chad++;return}
        x.f.ckind=r.ckind; if(r.career&&!String(x.f.career||'').trim())x.f.career=r.career; n.ck++;
        put(i,x,`취창업 자료: ${r.grad} ${r.degree} 졸업 · ${r.ckind}${r.career?' · '+r.career:''}`)})});
    // BK 참여 이력: 빈 학번(한 명만 찾았을 때)과 빈 참여 이력 칸을 채움. '아니오'로 적힌 이력은 그대로
    (d.bk||[]).forEach(r=>{const hit=stuOf(pidsOf(r.prof),r,r.degrees); if(!hit.length){lost.bk.push(r.name);return}
      hit.forEach(i=>{const x=cur(i);let ch=0;
        if(r.sid&&!String(x.f.sid||'').trim()&&hit.length===1){x.f.sid=r.sid;n.bsid++;ch=1}
        if(!x.f.bkever){x.f.bkever='예';n.bk++;ch=1}
        if(ch)put(i,x,`BK 인건비 자료: ${r.terms}`)})});
    // 지도학생 실적: 같은 학생·구분·연월의 실적이 없을 때만 추가. 학생 이름은 명단에 적힌 대로 넣음 (명단에서 고르는 칸이라)
    (d.stu||[]).forEach(s=>{const who=stuOf(pidsOf(s.prof),s,s.degrees)[0]; if(!who){lost.stu.push(s.name);return}
      const f=Object.assign({student:who.f.name},s.f), has=i=>nm(i.f.student)===nm(f.student)&&i.f.kind===f.kind&&ymOf(i.f.date)===ymOf(f.date);
      if(itemsOf(who.prof,'stu').some(has)||add.some(x=>x.prof===who.prof&&x.cat==='stu'&&has(x)&&x.f.title===f.title)){n.shad++;return}
      n.sadd++; add.push({prof:who.prof,cat:'stu',pre:1,f,memo:s.memo||''})});
    const names=a=>{const u=[...new Set(a)];return u.length?` · 명단에서 못 찾음 ${u.length}명 (${u.slice(0,8).join(', ')}${u.length>8?' 외':''})`:''};
    const extra=(d.career||d.bk||d.stu)?`\n진로: ${n.ck}명 채움 (이미 적혀 있음 ${n.chad})${names(lost.career)}\nBK 참여 이력: ${n.bk}명 표시 · 학번 ${n.bsid}명 채움${names(lost.bk)}\n지도학생 실적: ${n.sadd}건 추가 (이미 있음 ${n.shad})${names(lost.stu)}`:'';
    if(!ups.size&&!add.length){msg.textContent=`바꿀 것이 없어요 (이미 들어간 강의 ${n.had}건).${extra}`;return}
    if(!confirm(`지도학생 명단: ${ups.size}명 보완 (학번 ${n.sid} · 졸업 연월 ${n.grad} · 상태를 졸업으로 ${n.status} · 졸업 연월이 달라 참고에만 남김 ${n.diff}), 졸업생 ${n.stu}명 추가\n대학원 강의: ${n.lec}건 추가 (이미 있는 ${n.had}건은 건너뜀)${extra}${miss.size?`\n명단에 없는 교수(건너뜀): ${[...miss].join(', ')}`:''}\n\n계속할까요?`))return;
    const ops=[...[...ups].map(([id,x])=>b=>b.update(db.doc('items/'+id),{f:x.f,memo:x.memo,updatedAt:TS()})),...add.map(x=>b=>b.set(db.collection('items').doc(),Object.assign(x,{rv:{s:'none',c:''},updatedAt:TS()})))];
    for(let k=0;k<ops.length;k+=400){const b=db.batch();ops.slice(k,k+400).forEach(op=>op(b));await b.commit();msg.textContent=`저장 중… ${Math.min(k+400,ops.length)} / ${ops.length}`}
    const done=`학생 ${ups.size}명 보완, 졸업생 ${n.stu}명·강의 ${n.lec}건·학생 실적 ${n.sadd}건 추가했어요.`; msg.textContent=done; await refresh(); toast(done,8000); // 새로 그리면 위 문구가 지워져서
  }catch(e){console.error(e);msg.textContent='가져오지 못했어요: '+(e.message||e)}
}
async function seedImport(){
  const f=$('#seed-file').files[0], msg=$('#seed-msg'); if(!f){msg.textContent='파일을 먼저 고르세요.';return}
  try{
    const d=JSON.parse(await f.text()); msg.textContent='저장 중…';
    const ops=[];
    (d.reviewers||[]).forEach(r=>{const {id,...x}=r;ops.push(['reviewers/'+id,x])});
    (d.profs||[]).forEach(p=>{const {id,...x}=p;ops.push(['profs/'+id,x])});
    (d.items||[]).forEach(i=>{const {id,...x}=i;ops.push(['items/'+id,x])});
    (d.keys||[]).forEach(k=>{const {id,...x}=k;ops.push(['keys/'+id,x])});
    ops.push(['config/app',{deadline:d.deadline||'추후 공지'}]);
    for(let k=0;k<ops.length;k+=400){const b=db.batch();ops.slice(k,k+400).forEach(([path,x])=>b.set(db.doc(path),x,{merge:true}));await b.commit();msg.textContent=`저장 중… ${Math.min(k+400,ops.length)} / ${ops.length}`}
    msg.textContent=`${ops.length}건 저장했어요.`; await refresh();
  }catch(e){console.error(e);msg.textContent='가져오지 못했어요: '+(e.message||e)}
}
