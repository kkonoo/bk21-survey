// 화면 그리기: 탭·메뉴, 교수 안내 화면, 담당 교수 목록
/* ===== 렌더 ===== */
function render(){
  if(!S.role) return;
  const seg=$('#seg');
  const labels={prof:'내 실적',rev:'담당 교수 검토',admin:'관리자',recap:'학과 결산',board:'건의사항'};
  const roles=(isAdmin()?Array.from(new Set([...S.roles.filter(r=>r!=='admin'),'rev'])):S.roles).concat(S.data.recap?['recap']:[],['board'],isAdmin()?['admin']:[]);
  seg.hidden=roles.length<2;
  seg.innerHTML=roles.map(r=>`<button data-role="${r}" aria-pressed="${r===S.role}">${labels[r]}</button>`).join('');
  const who=$('#who');
  let sel='';
  if(S.role==='rev'&&isAdmin()) sel=`<select id="me-rev" aria-label="담당 교수 선택"><option value="">담당 교수 선택</option>${S.data.reviewers.map(r=>`<option value="${r.id}" ${r.id===S.me.rev?'selected':''}>${esc(r.name)}</option>`).join('')}</select>`;
  who.innerHTML=`${sel}<span>${esc(S.name)}</span><button class="btn round" data-act="refresh" aria-label="새로고침" title="새로고침">↻</button><button class="btn round" data-act="theme" aria-label="${curTheme()==='dark'?'라이트 모드로 바꾸기':'다크 모드로 바꾸기'}" title="${curTheme()==='dark'?'라이트 모드':'다크 모드'}">${curTheme()==='dark'?ICON.sun:ICON.moon}</button>`;
  const app=$('#app');
  if(S.busy){app.innerHTML='<div class="empty">불러오는 중…</div>';return}
  if(S.role==='recap'){app.innerHTML=recapView();return}
  if(S.role==='board'){app.innerHTML=boardView();return}
  if(S.role==='prof'){ if(!prof(S.me.prof)){app.innerHTML='<div class="empty">교수 정보를 찾지 못했어요. BK 사무국에 알려 주세요.</div>';return} app.innerHTML=profView(S.me.prof,'prof'); }
  else if(S.role==='rev') app.innerHTML=S.open?backBar()+profView(S.open,'rev'):revHome();
  else app.innerHTML=S.open?backBar()+profView(S.open,'admin'):adminHome();
}
// 선 아이콘 (글자색을 따라감)
const svgI=d=>`<svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON={sun:svgI('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),moon:svgI('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>')};
const curTheme=()=>document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
const backBar=()=>`<button class="btn ghost back" data-act="back">← 목록으로</button>`;

function navHTML(p,mode){
  const done=p.done||{};
  return `<nav class="cats" aria-label="입력 항목">
    <button data-cat="home" aria-current="${S.cat==='home'}"><span class="dot ${CATS.every(c=>done[c.key])?'done':''}"></span><span>${mode==='prof'?'안내':'요약'}</span><span></span></button>
    ${CATS.map(c=>{const it=itemsOf(p.id,c.key);const fx=it.some(i=>i.rv.s==='fix');
      return `<button data-cat="${c.key}" aria-current="${S.cat===c.key}"><span class="dot ${fx?'fix':done[c.key]?'done':''}"></span><span>${c.name}</span><span class="count">${it.length}</span></button>`}).join('')}
    ${mode!=='rev'?`<button data-cat="hex" class="promo-nav" aria-current="${S.cat==='hex'}"><span></span><span>실적 육각형</span><span></span></button>`:''}
    ${promoOK(p,mode)?`<button data-cat="promo" class="promo-nav" aria-current="${S.cat==='promo'}"><span></span><span>승진 실적 (참고)</span><span></span></button>`:''}
  </nav>`;
}
function profView(pid,mode){const p=prof(pid);if(!p)return '<div class="empty">교수 정보를 불러오지 못했어요.</div>';return `<div class="layout">${navHTML(p,mode)}<section>${S.cat==='home'||(S.cat==='promo'&&!promoOK(p,mode))||(S.cat==='hex'&&mode==='rev')?homePanel(p,mode):S.cat==='promo'?promoPanel(p):S.cat==='hex'?hexPanel(p):catPanel(p,CAT[S.cat],mode)}</section></div>`}

// 신임교수: 국내 최초 임용일 2024.3(2024년 1학기) 이후 (5단계 기본계획 시안 기준), 단 부교수 이상(기금교수 부교수·교수대우 포함)은 신임 아님. 의과학과 겸임·BK 참여일로 붙은 예전 신임 표시는 쓰지 않음
const isNew=p=>!!p.hired&&p.hired>='2024-03'&&!/^\(?(부교수|교수)/.test((p.rank||'').replace(/^기금교수/,''));
// 안내 화면 맨 위 공지 (새 공지는 맨 앞에 넣기). 마감일이 들어가서 그릴 때마다 만듦
const NOTICES=()=>[`<b>마감(${esc(S.data.deadline)})까지 실적 내용은 꼭 다 채워 주세요.</b> 증빙 첨부는 마감 뒤에 해도 돼요.`,PRIVACY_NOTE+' 사진이면 가리고 찍거나, PDF면 가린 뒤 다시 저장해서 올려 주세요. 이미 올린 파일에 가리지 않은 정보가 있으면 BK 사무국에 알려 주세요 (카드에서 ×로 지워도 드라이브 휴지통에 30일 동안 남아요).'];
// 마감일 글자(2026.12.20 · 2026-12-20 · 12월 20일)에서 남은 날 수. 읽을 수 없으면 null
function daysLeft(){
  const s=String(S.data.deadline||''), now=new Date(); let r,y,m,d;
  if((r=s.match(/(\d{4})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/))) [,y,m,d]=r;
  else if((r=s.match(/(\d{1,2})\s*[.\/월]\s*(\d{1,2})/))){y=now.getFullYear();[,m,d]=r}
  else return null;
  return Math.round((new Date(+y,m-1,+d)-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/864e5);
}
// 요약 숫자 칸: 마감 남은 날 (마감일을 못 읽으면 마감일 글자 그대로)
function ddayTile(){const n=daysLeft();return `<div><b class="due-n">${n==null?esc(S.data.deadline):n>0?'D-'+n:n===0?'D-day':'마감 지남'}</b><span>${n==null?'마감':'마감 '+esc(S.data.deadline)}</span></div>`}
function homePanel(p,mode){
  const st=stats(p), fixes=itemsOf(p.id).filter(i=>i.rv.s==='fix'&&CAT[i.cat]);
  const ed=mode!=='rev', ro=mode==='rev'?'disabled':'';
  const cell=(lab,html,id)=>`<div class="pf-cell">${id?`<label for="${id}">${lab}</label>`:`<span class="pf-l">${lab}</span>`}${html}</div>`;
  const inp=(k,ph,cls)=>ed?`<input id="pf-${k}" ${cls?`class="${cls}" inputmode="numeric"`:''} value="${esc(p[k]||'')}" data-pf="${k}" placeholder="${ph}" autocomplete="off">`:`<span class="${cls||''}">${esc(p[k]||'—')}</span>`;
  const info=`<div class="pf">
      ${cell('영문 이름',inp('ename','예: Gildong Hong'),ed&&'pf-ename')}
      ${cell('세부전공',inp('major','예: 분자생리학'),ed&&'pf-major')}
      ${cell('기초/임상',ed?`<select id="pf-type" data-pf="type">${['기초','임상'].map(t=>`<option ${t===p.type?'selected':''}>${t}</option>`).join('')}</select>`:`<span>${esc(p.type||'—')}</span>`,ed&&'pf-type')}
      ${cell('직급',ed?`<select id="pf-rank" data-pf="rank"><option value="">직급 선택</option>${RANKS.map(r=>`<option ${r===p.rank?'selected':''}>${r}</option>`).join('')}</select>`:`<span>${esc(p.rank||'—')}</span>`,ed&&'pf-rank')}
      ${cell('연구자등록번호',inp('rid','8자리 숫자','mono'),ed&&'pf-rid')}
      ${cell('Scopus Author ID',inp('scopus','11자리 숫자','mono')+(mode==='admin'&&svOf(p)?`<span class="msg">SciVal ${svText(svOf(p))}</span>`:''),ed&&'pf-scopus')}
      ${cell(`국내 최초 임용일${isNew(p)?' <span class="chip pre">신임</span>':''}`,`<input id="pf-hired" type="date" value="${esc(p.hired||'')}" data-pf="hired" ${ro}>`,'pf-hired')}
      ${cell('지도학생',`<span><b>${itemsOf(p.id,'roster').filter(i=>isCurStu(i.f)).length}명</b> <span class="msg">재학생 + 등록한 수료생 (기한 안)</span></span>`)}
      ${cell('담당 교수',`<span><b>${p.rev&&revName(p.rev)===p.name?'본인':esc(revName(p.rev))}</b></span>`)}
    </div>
    ${mode==='prof'?`<p class="msg">사업단에 등록된 정보예요. 틀린 곳은 바로 고쳐 주세요. Scopus Author ID는 scopus.com 저자 화면 주소의 <span class="mono">authorId=</span> 뒤 숫자예요.</p>`:''}`;
  const steps=mode==='prof'
    ? `<h3>입력 순서</h3>
       <ol class="steps"><li>왼쪽 맨 위 <b>지도학생 및 연구원 명단</b>에 졸업생·박사후연구원을 먼저 추가해 주세요. 논문의 학생 주저자를 이 명단에서 고릅니다.</li>
       <li>왼쪽 항목을 하나씩 열어 <b>미리 채워진 실적</b>을 확인하고 틀린 것을 고쳐 주세요.</li>
       <li>빠진 실적은 <b>+ 추가</b>로 넣어 주세요. 논문은 DOI만 넣으면 자동으로 채워집니다.</li>
       <li>항목마다 아래의 <b>이 항목 확인 완료</b>를 눌러 주세요. 해당 실적이 없어도 눌러 주시면 됩니다.</li></ol>
       <p class="msg">입력한 내용은 바로 저장됩니다. 여러 번 나눠서 하셔도 돼요.</p>`
    : `<p class="msg">왼쪽에서 항목을 열어 건별로 확인하거나 수정 요청을 남기세요.</p>`;
  return `<div class="notice"><b>공지사항</b><ul>${NOTICES().map(n=>`<li>${n}</li>`).join('')}</ul></div>
  <div class="panel home">
    <h2>${mode==='prof'?`${esc(p.name)} 교수님, 실적 확인을 부탁드립니다`:`${esc(p.name)} 교수 · 검토 요약`}</h2>
    <div class="kpis">
      <div><b>${st.done} / ${CATS.length}</b><span>확인 끝난 항목</span></div>
      <div><b class="${fixes.length?'warn':''}">${fixes.length}건</b><span>수정 요청</span></div>
      <div><b>${st.n}건</b><span>입력한 실적</span></div>
      ${ddayTile()}
    </div>
    <div class="prog"><i style="width:${st.done/CATS.length*100}%"></i></div>
    <h3>${mode==='prof'?'내 정보':'교수 정보'}</h3>${info}
    <h3>먼저 고칠 것${fixes.length?` ${fixes.length}건`:''}</h3>
    ${fixes.length?`<div class="items">${fixes.map(i=>`<div class="item fix"><div><div class="t">${esc(CAT[i.cat].title(i.f))}</div><div class="meta"><span>${CAT[i.cat].name}</span></div></div><div class="acts"><button class="btn sm" data-goto="${i.cat}">열기</button></div><div class="note">의견: ${esc(i.rv.c)}</div></div>`).join('')}</div>`
      :`<p class="msg">수정 요청이 없어요.</p>`}
  </div>
  <div class="panel" style="margin-bottom:16px">${steps}</div>${qPanel(p,'home',mode)}`;
}

// 담당 교수 검토 첫 화면: 맡은 교수님들의 검토 전 실적을 한 목록에 (확인·수정 요청을 바로)
S.more=new Set(); // 검토 목록에서 전부 펼친 교수 id
const INBOX_N=10;
function inboxItem(i){
  const c=CAT[i.cat], meta=c.meta(i.f).filter(Boolean).slice(0,3).map(m=>`<span class="${/^DOI/.test(m)?'mono':''}">${esc(m)}</span>`).join('');
  return `<div class="item"><div style="min-width:0"><div class="t">${esc(c.title(i.f)||'(제목 없음)')}</div><div class="meta"><span>${c.name}</span>${meta}</div></div>
    <div class="review"><button class="btn sm ok" data-rv="ok" data-id="${i.id}">확인</button><input id="c-${i.id}" placeholder="수정 요청 내용" aria-label="수정 요청 내용"><button class="btn sm warn" data-rv="fix" data-id="${i.id}">수정 요청</button></div></div>`;
}
function revHome(){
  if(!S.me.rev) return '<div class="empty">위에서 담당 교수를 고르세요.</div>';
  const mine=S.data.profs.filter(p=>p.rev===S.me.rev);
  const order=Object.fromEntries(CATS.map((c,k)=>[c.key,k]));
  const wait=p=>itemsOf(p.id).filter(i=>CAT[i.cat]&&i.rv.s!=='ok'&&i.rv.s!=='fix').sort((a,b)=>order[a.cat]-order[b.cat]);
  const groups=mine.map(p=>[p,wait(p)]).filter(g=>g[1].length), total=groups.reduce((a,g)=>a+g[1].length,0);
  const inbox=groups.map(([p,w])=>{const all=S.more.has(p.id);return `<div class="panel inbox">
    <div class="head"><h3>${esc(p.name)} <span class="msg">${w.length}건</span></h3><button class="btn sm" data-open="${p.id}">교수님 화면 열기</button></div>
    <div class="items">${(all?w:w.slice(0,INBOX_N)).map(inboxItem).join('')}</div>
    ${w.length>INBOX_N?`<button class="btn ghost sm more" data-more="${p.id}">${all?'접기':`${w.length-INBOX_N}건 더 보기`}</button>`:''}</div>`}).join('');
  return `<div class="head"><h2>확인을 기다리는 실적 ${total}건</h2><span class="due">마감 ${esc(S.data.deadline)}</span></div>
  <p class="msg" style="margin:-8px 0 16px">${mine.map(p=>esc(p.name)).join(', ')} 교수님 담당 · 수정 요청은 내용을 적고 누르면 교수님 화면에 보여요</p>
  ${inbox||'<div class="empty" style="margin-bottom:16px">확인을 기다리는 실적이 없어요.</div>'}
  <div class="head" style="margin-top:28px"><h2 style="font-size:17px">담당 교수님 ${mine.length}분</h2></div>
  <div class="cards">${mine.map(p=>{const st=stats(p);return `<button class="pcard" data-open="${p.id}">
    <span class="n">${esc(p.name)} <span class="msg">${esc(p.type)}${p.rank?' · '+esc(p.rank):''}</span></span>
    <div class="prog"><i style="width:${st.done/CATS.length*100}%"></i></div>
    <span class="msg">확인 완료 ${st.done}/${CATS.length} · 실적 ${st.n}건 · 최근 수정 ${esc(p.updated||'—')}</span>
    <span class="s"><span class="chip ok">검토 확인 ${st.ok}</span>${st.fix?`<span class="chip fix">수정 요청 ${st.fix}</span>`:''}<span class="chip">검토 전 ${st.n-st.ok-st.fix}</span>${st.qw?`<span class="chip rep">답변 대기 ${st.qw}</span>`:''}</span>
  </button>`}).join('')||'<div class="empty">담당 교수님이 없어요.</div>'}</div>`;
}
