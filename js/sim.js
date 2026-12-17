// 참여 교수 시뮬레이션 (관리자 취합·분석 탭): 고른 지표 순으로 줄 세워 위에서 N명까지 참여시킬 때의 1인당 실적
/* ===== 참여 교수 시뮬레이션 ===== */
// 논문은 기간 안에 게재된 것 전체 (담당 교수 확인 여부와 관계없이). 참여 교수끼리 함께 쓴 논문·공동지도 학생은 한 번만 센다
S.sim={n:0,who:'all',met:'paper',ppl:'stu',ifk:'',from:'2021-01',to:'',pick:new Set(),miss:[]};
// 대상: 전체 / 시니어(신임 아님)만 / 신임만 / 붙여 넣은 명단 [값, 이름]
const SIM_WHO=[['all','전체'],['senior','시니어만'],['new','신임만'],['pick','명단으로']];
// 인원 지표로 셀 사람: 대학원생 / 연구원 / 둘 다
const SIM_PPL=[['stu','학생','대학원생'],['res','연구원','연구원'],['all','학생+연구원','대학원생+연구원']];
// 장학금 월 단가(만 원): 5단계 시안의 '27 지역 단가가 기본값. 관리자가 바꿔 저장 (config/app stip)
const stipCfg=()=>Object.assign({ms:115,sr:165,phd:195},S.data.stip||{});
// 장학금 단가를 매길 과정: 수료생과 박사 5학기·석박통합 9학기부터는 박사수료, 석박통합 8학기까지는 석사. 입학 연월이 없으면 과정대로
function stipCls(f){
  if(f.status==='수료')return f.degree==='석사'?'ms':'sr';
  const a=ymOf(f.admit),d=new Date(),sem=a?semIdx(d.getFullYear()*100+d.getMonth()+1)-semIdx(a)+1:0;
  if(f.degree==='박사')return sem>=5?'sr':'phd';
  if(f.degree==='석박통합')return sem>=9?'sr':'ms';
  return 'ms';
}
const simPpl=(s,q)=>S.sim.ppl==='res'?q:S.sim.ppl==='all'?s+q:s;
// 임상교수: 연구 실적(논문·IF·연구비·FWCI)은 빼고 학생·연구원만 셈. 연구 실적 1인당 값은 임상이 아닌 참여 교수 수(nr)로 나눔
const noClin=f=>(r,y)=>r.clin?null:f(r,y);
// 지표: [키, 이름, 단위, 소수 자리, 교수 한 명의 값(줄 세우기), 1위부터 n명까지 참여할 때의 1인당 값]
const SIM_MET=[
  ['paper','1인당 논문','편/년',2,noClin((r,y)=>r.P.length/y),(c,y)=>c.nr?c.np/c.nr/y:null],
  ['ifs','1인당 IF 합','/년',1,noClin((r,y)=>r.ifs/y),(c,y)=>c.nr?c.ifs/c.nr/y:null],
  ['ifper','편당 IF','',2,noClin(r=>r.P.length?r.ifs/r.P.length:null),c=>c.np?c.ifs/c.np:null],
  ['stu','1인당 대학원생','명',2,r=>simPpl(r.R.length,r.Q.length),c=>simPpl(c.ns,c.nq)/c.n],
  ['grant','1인당 연구비','백만원/년',0,noClin((r,y)=>r.gr/1000/y),(c,y)=>c.nr?c.gr/1000/c.nr/y:null],
  ['fwci','FWCI 평균','',2,noClin(r=>r.fw),c=>c.fwn?c.fws/c.fwn:null]];
const simName=x=>x[0]==='stu'?'1인당 '+(SIM_PPL.find(p=>p[0]===S.sim.ppl)||SIM_PPL[0])[2]:x[1];
const thisMonth=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const simFmt=(v,d)=>v===null||!isFinite(v)?'—':(Math.round(v*10**d)/10**d).toLocaleString(undefined,{minimumFractionDigits:d,maximumFractionDigits:d});
const simMet=()=>SIM_MET.find(x=>x[0]===S.sim.met)||SIM_MET[0];
function simYears(){const f=ymOf(S.sim.from),t=ymOf(S.sim.to);return Math.max(1,(Math.floor(t/100)-Math.floor(f/100))*12+t%100-f%100+1)/12}
function simRows(){
  const m=S.sim, f=ymOf(m.from), t=ymOf(m.to), ik=m.ifk==='pub'?'if':'if_cur', y=simYears(), M=simMet();
  const inP=k=>!k||(k%100?k>=f&&k<=t:k/100>=Math.floor(f/100)&&k/100<=Math.floor(t/100)); // 게재연월이 없으면 포함, 연도만 있으면 연도로 비교 (취합과 같은 규칙)
  const yf=Math.floor(f/100), yt=Math.floor(t/100); // 연구비: 기간에 든 해의 경북대 입금액(천원)
  const nk=s=>String(s||'').toLowerCase().replace(/[^0-9a-z가-힣]/g,'');
  const rows=S.data.profs.filter(p=>m.who==='senior'?!isNew(p):m.who==='new'?isNew(p):true).map(p=>{
    const P=itemsOf(p.id,'paper').filter(i=>inP(dkey(i))).map(i=>{const v=parseFloat(i.f[ik]);const w=parseFloat(i.f.fwci);return {k:nk(i.f.doi)||nk(i.f.title)||i.id,v:v>0?v:0,miss:!(v>0),w:isNaN(w)?null:w}});
    const R=itemsOf(p.id,'roster').filter(i=>isCurStu(i.f)).map(i=>({k:nk(i.f.sid)||nk(i.f.name)+i.f.degree,ms:i.f.degree==='석사',sc:stipCls(i.f)}));
    const Q=itemsOf(p.id,'roster').filter(i=>i.f.status==='계약 중'&&degGroup(i.f.degree)==='연구원').map(i=>({k:nk(i.f.name)+i.f.degree})); // 연구원: 지금 계약 중인 박사후연구원·연구교수·석사·학사연구원
    const gr=itemsOf(p.id,'grant').reduce((s,i)=>s+Object.entries(i.f.paid||{}).reduce((a,[yr,v])=>a+(+yr>=yf&&+yr<=yt?parseFloat(String(v).replace(/,/g,''))||0:0),0),0);
    const W=P.filter(x=>x.w!==null);return {p,P,R,Q,gr,clin:p.type==='임상',ifs:P.reduce((s,x)=>s+x.v,0),nw:isNew(p),fund:/^기금교수/.test(p.rank||''),fw:W.length?W.reduce((s,x)=>s+x.w,0)/W.length:null};
  });
  rows.forEach(r=>r.val=M[4](r,y));
  const pk=r=>m.who==='pick'&&m.pick.has(r.p.id)?1:0; // 명단으로: 명단에 든 교수를 위로
  rows.sort((a,b)=>pk(b)-pk(a)||(b.val??-1)-(a.val??-1)||b.ifs-a.ifs||a.p.name.localeCompare(b.p.name,'ko'));
  // 1위부터 k명까지 참여할 때의 누적값
  const sp=new Set(), ss=new Set(), sq=new Set(), c={nr:0,ifs:0,miss:0,ms:0,phd:0,kms:0,ksr:0,kphd:0,basic:0,clin:0,nw:0,fund:0,fws:0,fwn:0,gr:0};
  rows.forEach((r,k)=>{
    if(!r.clin){c.nr++;r.P.forEach(x=>{if(sp.has(x.k))return;sp.add(x.k);c.ifs+=x.v;if(x.miss)c.miss++;if(x.w!==null){c.fws+=x.w;c.fwn++}});c.gr+=r.gr}
    r.R.forEach(x=>{if(ss.has(x.k))return;ss.add(x.k);c[x.ms?'ms':'phd']++;c['k'+x.sc]++});
    r.Q.forEach(x=>sq.add(x.k));
    if(r.p.type==='기초')c.basic++;else if(r.p.type==='임상')c.clin++;
    if(r.nw)c.nw++; if(r.fund)c.fund++;
    r.cum=Object.assign({n:k+1,np:sp.size,ns:ss.size,nq:sq.size},c);
  });
  return rows;
}
// 맨 위 문장: {대상} X명 중 N명을 참여시킬 때 총 대학원생 수 (지표 값은 아래 카드에)
function simHead(){
  const N=S.sim.n, c=S.simRows[N-1].cum, who=(SIM_WHO.find(w=>w[0]===S.sim.who)||SIM_WHO[0])[1];
  return `${S.sim.who==='pick'?'명단':who+' '+S.simRows.length+'명 중'} ${N}명을 참여시킬 때 총 대학원생 ${c.ns}명 (석사 ${c.ms} · 박사·통합 ${c.phd}) · 연구원 ${c.nq}명`;
}
// 장학금: 지금 N명의 지도학생 전원에게 월 단가로 12개월 줄 때의 연 총액, 그리고 그 70%
const stipWon=v=>{v=Math.round(v);const e=Math.floor(v/10000),m=v%10000;return (e?e+'억 ':'')+(m||!e?m.toLocaleString()+'만 ':'')+'원'};
function simStip(){
  const c=S.simRows[S.sim.n-1].cum, r=stipCfg(), t=(c.kms*(+r.ms||0)+c.ksr*(+r.sr||0)+c.kphd*(+r.phd||0))*12;
  return `지도학생 ${c.ns}명 전원에게 주려면 연 <b>${stipWon(t)}</b> (석사 ${c.kms}명 · 박사수료 ${c.ksr}명 · 박사 ${c.kphd}명) · 이공계 상한인 지도학생 70%만 주면 연 <b>${stipWon(t*.7)}</b>`;
}
function stipBox(){const r=stipCfg(),box=(k,l)=>`<label class="msg">${l} <input id="st-${k}" type="number" min="0" value="${esc(r[k])}" style="width:80px" aria-label="${l} 월 장학금 (만 원)"> 만 원</label>`;
  return `<div class="stip"><h3 style="margin:0 0 8px;font-size:16px">장학금</h3>
    <div class="export" style="margin-top:0"><span class="msg">월 단가</span>${box('ms','석사')}${box('sr','박사수료')}${box('phd','박사')}<button class="btn" data-act="stip">저장</button></div>
    <p class="sim-stip" id="sim-stip">${simStip()}</p>
    <p class="msg">기본값은 5단계 시안의 '27 지역 단가예요. 단가는 12개월로 곱해요. 수료생, 박사 5학기·석박통합 9학기부터는 박사수료 단가, 석박통합 8학기까지는 석사 단가로 세요 (학기는 입학 연월부터, 입학 연월이 없으면 과정대로). 70%는 전체 금액에 0.7을 곱한 값이에요.</p></div>`}
// 지표 카드 6개: 누르면 그 지표로 줄 세우기와 그래프가 바뀜
function simCards(){
  const c=S.simRows[S.sim.n-1].cum, y=simYears();
  return SIM_MET.map(x=>`<button class="simcard" data-simmet="${x[0]}" aria-pressed="${x[0]===S.sim.met}"><b>${simFmt(x[5](c,y),x[3])}</b><span>${simName(x)}${x[2]?' ('+x[2]+')':''}</span></button>`).join('');
}
// 카드 아래 한 줄: 지금 N명의 구성
function simExtra(){
  const N=S.sim.n, c=S.simRows[N-1].cum, M=S.data.profs.length; // 참여율 모수는 대상과 관계없이 등록 교수 전체
  const nh=S.simRows.slice(0,N).filter(r=>!r.p.hired).length; // 임용일이 없어 시니어로 센 교수
  return `기초 ${c.basic} · 임상 ${c.clin}${c.clin?' (연구 실적 제외, 학생·연구원만 셈)':''} · 신임 ${c.nw} · 기금교수 ${c.fund} · 논문 ${c.np}편 · 참여율 70%를 맞출 의과학과 모수 ${Math.floor(N*10/7)}명 이하 (등록 교수 ${M}명이면 ${Math.round(N/M*100)}%)${nh?` · 국내 최초 임용일이 비어 있어 시니어로 센 교수 ${nh}명`:''}${c.miss?` · IF가 비어 있는 논문 ${c.miss}편은 0으로 셈`:''}`;
}
function simTable(){
  const N=S.sim.n, y=simYears();
  return `<div class="tablebox"><table><thead><tr><th class="num">순위</th><th>교수</th><th>구분</th><th>직급</th>${SIM_MET.map(x=>`<th class="num${x[0]===S.sim.met?' on':''}">${x[0]==='fwci'?'FWCI':x[0]==='ifper'?'편당 IF':simName(x).replace('1인당 ','')+(x[2]?' ('+x[2]+')':'')}</th>`).join('')}</tr></thead><tbody>
    ${S.simRows.map((r,k)=>`<tr class="click${k>=N?' out':''}${k===N-1?' cut':''}" ${S.sim.who==='pick'?`data-simpick="${r.p.id}" title="${esc(r.p.name)} 교수 ${k<N?'빼기':'넣기'}"`:`data-simn="${k+1}" title="${esc(r.p.name)} 교수까지 참여"`}><td class="num">${k+1}</td><td>${esc(r.p.name)}${k>=N?' (제외)':''}${r.nw?' <span class="chip pre">신임</span>':''}</td><td>${esc(r.p.type||'')}</td><td>${esc(r.p.rank||'')}</td>
      ${SIM_MET.map(x=>`<td class="num"${r.clin&&x[0]!=='stu'?' title="임상교수 실적은 빼고 계산해요"':''}>${simFmt(x[4](r,y),x[0]==='grant'?0:x[0]==='stu'?0:x[3])}</td>`).join('')}</tr>`).join('')}
  </tbody></table></div>`;
}
// 고른 지표가 참여 교수 수(n)에 따라 어떻게 바뀌는지 (지금 N에 세로선과 점)
const SCH={W:900,H:240,L:44,R:12,T:12,B:24};
const schX=n=>{const M=S.simRows.length;return SCH.L+(M>1?(n-1)/(M-1):.5)*(SCH.W-SCH.L-SCH.R)};
function niceTicks(a,b){
  if(!(b>a)){a=a>0?a*.8:0;b=(b||1)*1.2}
  const raw=(b-a)/3, e=10**Math.floor(Math.log10(raw)), m=raw/e, st=(m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*e, t=[];
  for(let v=Math.floor(a/st)*st;v<=Math.ceil(b/st)*st+st/2;v+=st)t.push(+v.toFixed(10));
  return t;
}
function simChart(){
  const R=S.simRows, M=R.length, N=S.sim.n, y=simYears(), Mt=simMet(), {W,H,T,B,L}=SCH, f1=v=>v.toLocaleString(undefined,{maximumFractionDigits:2});
  const v=R.map(r=>Mt[5](r.cum,y)), ok=v.filter(x=>x!==null&&isFinite(x)); if(!ok.length) return '<div class="empty">이 지표의 값이 아직 없어요.</div>';
  const xs=[1,2,5,10,20,50].find(s=>M/s<=8)||100, xt=[1,...Array.from({length:Math.floor(M/xs)},(_,k)=>(k+1)*xs).filter(n=>n>1&&n<=M)];
  const tk=niceTicks(Math.min(...ok),Math.max(...ok)), lo=tk[0], hi=tk[tk.length-1], Y=x=>T+(1-(x-lo)/(hi-lo))*(H-T-B);
  let d0='', gap=true; v.forEach((x,k)=>{if(x===null||!isFinite(x)){gap=true;return}d0+=(gap?'M':'L')+schX(k+1).toFixed(1)+','+Y(x).toFixed(1);gap=false});
  const cur=v[N-1];
  return `<figure class="sch"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="참여 교수 수에 따른 ${simName(Mt)}: 지금 ${N}명에서 ${simFmt(cur,Mt[3])}">
    ${tk.map(t=>`<line class="g" x1="${L}" x2="${W-SCH.R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}"/><text class="t" x="${L-6}" y="${(Y(t)+3.5).toFixed(1)}" text-anchor="end">${f1(t)}</text>`).join('')}
    ${xt.map(n=>`<text class="t" x="${schX(n).toFixed(1)}" y="${H-6}" text-anchor="middle">${n}명</text>`).join('')}
    <line class="sel" x1="${schX(N).toFixed(1)}" x2="${schX(N).toFixed(1)}" y1="${T}" y2="${H-B}"/>
    <path class="ln" d="${d0}"/>
    ${cur===null||!isFinite(cur)?'':`<circle class="dot" r="5" cx="${schX(N).toFixed(1)}" cy="${Y(cur).toFixed(1)}"/>`}</svg></figure>`;
}
function simNAt(svg,e){const r=svg.getBoundingClientRect(), x=(e.clientX-r.left)/r.width*SCH.W, M=S.simRows.length;return Math.min(M,Math.max(1,Math.round((x-SCH.L)/(SCH.W-SCH.L-SCH.R)*(M-1))+1))}
// 막대·그래프·표에서 N만 바뀔 때: 입력 막대는 그대로 두고 나머지만 다시 그림
function simUpdate(){$('#sim-n').value=S.sim.n;$('#sim-nv').textContent=S.sim.n+'명';$('#sim-head').textContent=simHead();$('#sim-cards').innerHTML=simCards();$('#sim-extra').textContent=simExtra();$('#sim-stip').innerHTML=simStip();$('#sim-chart').innerHTML=simChart();$('#sim-tbl').innerHTML=simTable()}
function simPanel(){
  const m=S.sim; if(!S.data.profs.length) return '';
  if(!m.ifk)m.ifk=S.data.jcrBase?'cur':'pub'; if(!m.from)m.from='2021-01'; if(!m.to)m.to=thisMonth();
  S.simRows=simRows(); const M=S.simRows.length, P=m.who==='pick'; m.n=P?S.simRows.filter(r=>m.pick.has(r.p.id)).length:Math.min(M,Math.max(1,m.n||M));
  const opt=(k,v,l)=>`<option value="${v}" ${v===m[k]?'selected':''}>${l}</option>`;
  const top=`<div class="head" style="align-items:center"><h2 style="font-size:17px">참여 교수 시뮬레이션</h2>
      <div class="seg" role="group" aria-label="대상">${SIM_WHO.map(([v,l])=>`<button data-simwho="${v}" aria-pressed="${v===m.who}">${l}</button>`).join('')}</div></div>
    <div class="export" style="margin-top:0"><label class="msg" for="sim-ifk">IF</label><select id="sim-ifk">${opt('ifk','cur','기준 연도 JCR'+(S.data.jcrBase?' ('+esc(S.data.jcrBase)+')':''))}${opt('ifk','pub','출판 당시 JCR')}</select>
      <span class="msg">인원</span><div class="seg" role="group" aria-label="인원 지표로 셀 사람">${SIM_PPL.map(([v,l])=>`<button data-simppl="${v}" aria-pressed="${v===m.ppl}">${l}</button>`).join('')}</div>
      <span class="msg">실적 기간</span><input type="month" id="sim-from" value="${esc(m.from)}" style="width:auto" aria-label="실적 기간 시작 월"><span>~</span><input type="month" id="sim-to" value="${esc(m.to)}" style="width:auto" aria-label="실적 기간 끝 월"></div>`;
  const pickBox=P?`<div class="pickbox"><label class="msg" for="sim-picktext">참여시킬 교수 명단</label><textarea id="sim-picktext" placeholder="예: 홍길동, 김철수&#10;이름을 줄이나 쉼표로 나눠 붙여 넣어 주세요">${esc(S.simRows.filter(r=>m.pick.has(r.p.id)).map(r=>r.p.name).join(', '))}</textarea>
      <div class="export" style="margin-top:8px"><button class="btn primary" data-act="simpick">명단 적용</button><span class="msg">아래 순위표에서 줄을 눌러 넣고 뺄 수도 있어요.</span>${m.miss.length?`<span class="msg err">못 찾은 이름: ${esc(m.miss.join(', '))}</span>`:''}</div></div>`:'';
  if(!M) return `<div class="panel sim" style="margin-top:18px">${top}<div class="empty" style="margin-top:16px">해당하는 교수가 없어요.</div></div>`;
  if(P&&!m.n) return `<div class="panel sim" style="margin-top:18px">${top}${pickBox}<div class="empty" style="margin-top:16px">명단에 교수를 넣으면 계산해요.</div><h3 style="margin:22px 0 10px;font-size:16px">교수 목록</h3><div id="sim-tbl">${simTable()}</div></div>`;
  return `<div class="panel sim" style="margin-top:18px">${top}
    ${pickBox}<h3 class="sim-head" id="sim-head">${simHead()}</h3>
    <p class="msg">${P?'명단에 든 교수만 참여시킬 때의 값이에요. 카드를 누르면 그 지표로 순위표와 그래프가 바뀌어요.':'고른 지표 순으로 위에서부터 참여시킬 때의 값이에요. 카드를 누르면 그 지표로 줄 세우기와 그래프가 바뀌어요.'}</p>
    <div class="simcards" id="sim-cards">${simCards()}</div>
    ${P?'':`<div class="slide"><label for="sim-n">참여 교수</label><input type="range" id="sim-n" min="1" max="${M}" value="${m.n}"><b id="sim-nv">${m.n}명</b><span class="msg">/ ${M}명</span></div>`}
    <p class="msg" id="sim-extra">${simExtra()}</p>
    ${stipBox()}
    ${P?'':`<div id="sim-chart" style="margin-top:12px">${simChart()}</div>`}
    <h3 style="margin:22px 0 10px;font-size:16px">실적 순위</h3>
    <div id="sim-tbl">${simTable()}</div>
    <p class="msg" style="margin-top:12px">${P?'줄을 누르면 그 교수를 명단에 넣거나 빼요.':'줄을 누르면 그 교수까지 참여하는 것으로 바뀌어요.'} 계산 규칙: <b>논문</b> 기간 안에 게재된 논문 전체 (담당 교수 확인 여부와 관계없이 지금 입력된 것, 게재연월이 비어 있으면 포함). 참여 교수끼리 함께 쓴 논문은 DOI(없으면 제목)로 한 번만 세요 · <b>IF 합</b> 고른 JCR의 IF를 더한 값, 비어 있으면 0 · <b>연구비</b> 기간에 든 해의 연도별 입금액(경북대 입금 기준) 합, 천원을 백만원으로 바꿈 · <b>편당 IF</b> IF 합 ÷ 논문 수 (논문 한 편의 평균 IF) · <b>/년</b> 실적 기간(${simFmt(simYears(),1)}년)으로 나눈 값 · <b>대학원생</b> 지금 재학 중이거나, 수료후연구생으로 등록하고 인정 기한 안인 석사·박사·석박통합 과정생, 공동지도 학생은 한 번만 · <b>연구원</b> 지금 계약 중인 박사후연구원·연구교수·석사·학사연구원 (위 '인원'에서 학생 / 연구원 / 학생+연구원 중 골라 1인당 인원을 봐요) · <b>임상교수</b> 논문·IF·연구비·FWCI는 빼고 학생·연구원만 세요. 1인당 논문·IF 합·연구비는 임상이 아닌 참여 교수 수로 나누고, 1인당 인원은 참여 교수 전체 수로 나눠요. 실적 지표로 줄 세우면 임상교수는 맨 아래로 가요 · <b>FWCI 평균</b> 기간 안 논문 중 FWCI가 있는 논문의 평균 · <b>신임</b> 국내 최초 임용일 2024.3 이후이면서 조교수 (부교수 이상은 임용일과 관계없이 시니어, 직급이 비어 있으면 임용일로만 봄) · <b>시니어</b> 신임이 아닌 교수 (임용일이 비어 있으면 시니어로 셈) · <b>명단으로</b> 붙여 넣은 이름과 등록된 교수 이름이 똑같아야 들어가요 ('교수', '교수님'은 떼고 맞춤) · <b>70%를 맞출 모수</b> 참여 교수 수 ÷ 0.7 (내림).</p></div>`;
}
// 명단 적용: 붙여 넣은 이름을 등록된 교수와 맞춤 (같은 이름이 둘이면 둘 다 들어감)
function simPickApply(){
  const names=$('#sim-picktext').value.split(/[\s,;\/·]+/).map(x=>x.replace(/교수님?$/,'').trim()).filter(Boolean);
  const ids=new Set(), miss=[];
  names.forEach(n=>{const ps=S.data.profs.filter(p=>p.name===n);if(ps.length)ps.forEach(p=>ids.add(p.id));else if(!miss.includes(n))miss.push(n)});
  S.sim.pick=ids; S.sim.miss=miss; render();
  toast(`${ids.size}명을 명단에 넣었어요`+(miss.length?` · 못 찾은 이름 ${miss.length}개`:''));
}
