// 신청서 표 미리 보기 (관리자 취합·분석 탭): 담당 교수가 '확인'한 실적만 신청서 서식 순서로
// 열 정의는 아래 FORM_TABLES 한곳에만 있어요. 5단계 서식이 나오면 여기 열 이름과 순서만 고치면 돼요.
// 각 열: [열 이름, (실적 f, 교수 p, 실적 i) => 값]
const FT_YN=v=>v==='예'?'O':'';
const FORM_TABLES=[
  {id:'3-1',name:'표 3-1 연구비 수주 실적',cat:'grant',cols:[
    ['참여교수',(f,p)=>p.name],['과제명',f=>f.title],['주관부처 / 발주 기관',f=>f.ministry],['사업명',f=>f.program],['구분',f=>f.gtype],['본인 역할',f=>f.grole],
    ['연구기간',f=>[f.start,f.end].filter(Boolean).join(' ~ ')],['총 연구비 (천원)',f=>f.total],
    ...YEARS.map(y=>[y+'년 입금액 (천원)',f=>(f.paid||{})[y]||''])]},
  {id:'3-2',name:'표 3-2 · 3-3 참여교수 연구업적 (논문)',cat:'paper',cols:[
    ['참여교수',(f,p)=>p.name],['논문 제목',f=>f.title],['학술지명',f=>f.journal],['게재연월',f=>f.ym],['권(호)',f=>f.vol],['쪽',f=>f.pages],['DOI',f=>f.doi],
    ['저자 구분',f=>f.role],['총 저자 수',f=>f.nauth],['주저자 수',f=>f.nmain],['지도학생 주저자',f=>Array.isArray(f.student)?f.student.join(', '):f.student],
    ['IF',f=>f.if],['JCR 상위 %',f=>f.jcr],['국제 공동',f=>FT_YN(f.intl)]]},
  {id:'3-4',name:'표 3-4 특허 · 기술이전 · 창업 · 저서',cat:'ip',cols:[
    ['참여교수',(f,p)=>p.name],['구분',f=>f.kind],['명칭',f=>f.title],['등록 국가',f=>f.country],['등록번호 / ISBN',f=>f.number],['등록·계약·출판일',f=>f.date],
    ['등록 명의',f=>f.holder],['발명자 · 저자',f=>f.inventors],['기술이전액 (천원)',f=>f.amount]]},
  {id:'3-6',name:'표 3-6 국제공동연구',cat:'collab',auto:true,cols:[
    ['참여교수',(f,p)=>p.name],['성과',f=>f.output],['국외 공동연구자',f=>f.partner],['국가 / 소속기관',f=>f.inst],['연도',f=>f.year],['출처',f=>f.src||'국제공동연구']]},
  {id:'2-4',name:'표 2-4 · 2-6 참여대학원생 실적',cat:'stu',cols:[
    ['참여교수',(f,p)=>p.name],['학생',f=>Array.isArray(f.student)?f.student.join(', '):f.student],['구분',f=>f.kind],['일자',f=>f.date],['내용',f=>f.title],['비고',f=>f.note]]},
];
S.formTab=S.formTab||'3-2';
// 표의 줄: 확인(rv ok)된 실적만, 취합 칸의 기간을 따름. 국제공동연구는 확인된 논문·특허의 '국외 공동' 실적도 함께
function formRows(t){
  const ok=i=>i.rv&&i.rv.s==='ok'&&inRange(i), byProf=(a,b)=>String(a.p.name).localeCompare(String(b.p.name),'ko')||dkey(b.i)-dkey(a.i);
  let list=S.data.items.filter(i=>i.cat===t.cat&&ok(i)).map(i=>({i,p:prof(i.prof)||{},f:i.f}));
  if(t.auto) S.data.items.filter(i=>(i.cat==='paper'||i.cat==='ip')&&i.f.intl==='예'&&ok(i)).forEach(i=>{const f=i.f;
    list.push({i,p:prof(i.prof)||{},f:{output:i.cat==='paper'?[f.title,f.journal&&(f.journal+(f.ym?' ('+f.ym+')':'')),f.doi&&('DOI '+f.doi)].filter(Boolean).join('. '):[f.kind,f.title,f.country,f.number].filter(Boolean).join(' · '),
      partner:f.partner||'',inst:f.pinst||'',year:String(i.cat==='paper'?f.ym||'':f.date||'').slice(0,4),src:i.cat==='paper'?'논문':'특허 등'}})});
  return list.sort(byProf).map((r,k)=>[k+1,...t.cols.map(c=>c[1](r.f,r.p,r.i)??'')]);
}
function formTablePanel(){
  const t=FORM_TABLES.find(x=>x.id===S.formTab)||FORM_TABLES[1], rows=formRows(t), head=['연번',...t.cols.map(c=>c[0])], wide=head.map(h=>/제목|과제명|명칭|성과|내용/.test(h));
  return `<div class="panel" style="margin-top:18px"><div class="head" style="align-items:center"><div><h2 style="font-size:17px">신청서 표 미리 보기</h2>
      <span class="msg">담당 교수가 확인한 실적만 4단계 신청서 서식 순서로 모아요. 기간은 위 취합 칸의 기간을 따라요.</span></div>
      <div class="export" style="margin-top:0"><select id="form-tab" aria-label="표 고르기">${FORM_TABLES.map(x=>`<option value="${x.id}" ${x.id===t.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
      <button class="btn" data-act="formcopy" ${rows.length?'':'disabled'}>표 복사</button></div></div>
    <p class="msg" style="margin:0 0 10px">확인된 ${rows.length}건</p>
    ${rows.length?`<div class="tablebox formtable"><table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((v,k)=>`<td class="${k===0?'num':wide[k]?'wide':''}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      :'<div class="empty">이 기간에 담당 교수가 확인한 실적이 없어요.</div>'}</div>`;
}
async function formCopy(){
  const t=FORM_TABLES.find(x=>x.id===S.formTab), rows=[['연번',...t.cols.map(c=>c[0])],...formRows(t)];
  const tsv=rows.map(r=>r.map(v=>String(v??'').replace(/[\t\n]/g,' ')).join('\t')).join('\n');
  try{await navigator.clipboard.writeText(tsv);toast('복사했어요. 한글이나 엑셀 표에 붙여 넣으세요')}catch(_){toast('복사하지 못했어요. 엑셀 파일 내려받기를 써 주세요')}
}
