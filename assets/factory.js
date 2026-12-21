(()=>{
'use strict'
const $=id=>document.getElementById(id), tool=document.body.dataset.tool, ko=document.documentElement.lang==='ko', t=(a,b)=>ko?b:a
if(tool==='home'){
 let group='-1'
 function filter(){
 let count=0
 document.querySelectorAll('.card').forEach(c=>{
 c.hidden=!(group==='-1'||group===c.dataset.group)||!c.textContent.toLowerCase().includes($('search').value.trim().toLowerCase())
 if(!c.hidden)count++})
 $('empty').hidden=count>0
 }
 $('search').oninput=filter
 document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
 group=b.dataset.filter;document.querySelectorAll('nav button').forEach(x=>x.setAttribute('aria-pressed',x===b));filter()})
 return
}
const app=$('app'),out=$('result'),err=$('error'),v=id=>$(id).value.trim()
function el(parent,tag,text='',cls=''){const x=document.createElement(tag);x.textContent=text;x.className=cls;parent.append(x);return x}
const hint=x=>el(app,'p',x),btn=(p,x,fn)=>{const b=el(p,'button',x);b.onclick=fn;return b}
let box=el(app,'div','','fields'),run,live=false
function field(id,name,value,type='number'){
 let p=el(type==='area'?app:box,'label',name)
 let e=el(p,type==='area'?'textarea':Array.isArray(type)?'select':'input')
 e.id=id
 if(type==='area') e.rows=5
 else if(Array.isArray(type))type.forEach((s,i)=>e.add(new Option(s,i)))
 else {e.type=type;if(type==='number')e.step='any'}
 e.value=value
}
const area=(id,label,s)=>field(id,label,s,'area'),txt=(id,label,s)=>field(id,label,s,'text')
function check(ok,msg=t('Check your input and try again.','입력값을 확인해 주세요.')){if(!ok)throw Error(msg)}
function num(s,min=-Infinity,max=Infinity){let n=Number(s);check(String(s).trim()&&Number.isFinite(n)&&n>=min&&n<=max);return n}
const n=(id,...r)=>num(v(id),...r),fmt=x=>{check(Number.isFinite(x));return x.toLocaleString(ko?'ko-KR':'en-US',{maximumFractionDigits:6})}
function save(data,name){const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function actions(){return el(out,'div','','actions')}
function result(s,ext='txt'){
 el(out,'pre',s||t('No entries','항목 없음'))
 const a=actions()
 btn(a,t('Copy','복사'),async e=>{try{await navigator.clipboard.writeText(s);e.target.textContent=t('Copied','복사 완료')}catch{err.textContent=t('Select the text to copy it.','텍스트를 선택해 복사하세요.')}})
 btn(a,t('Download','저장'),()=>save(s,tool+'.'+ext))
}
function table(rows){
 const tab=el(el(out,'div','','scroll'),'table')
 rows.forEach((r,i)=>{let tr=el(tab,'tr');r.forEach(c=>el(tr,i?'td':'th',c))})
 const a=actions()
 btn(a,'CSV',()=>save('\uFEFF'+Papa.unparse(rows,{escapeFormulae:true}),tool+'.csv'))
 btn(a,t('Print / PDF','인쇄 / PDF'),()=>window.print())
}
function parse(id){
 const r=Papa.parse(v(id),{delimiter:v(id).includes('\t')?'\t':',',skipEmptyLines:'greedy'})
 check(!r.errors.length&&r.data.length&&r.data.length<=5000&&r.data.every(x=>x.length===r.data[0].length),t('Use up to 5,000 rows with equal column counts.','열 개수를 맞춰 최대 5,000행까지 입력하세요.'))
 return r.data
}
const lines=id=>v(id).split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
function minutes(s){check(/^([01]\d|2[0-3]):[0-5]\d$/.test(s),t('Use HH:MM, e.g. 09:00','09:00 형식으로 입력하세요.'));return +s.slice(0,2)*60 + +s.slice(3)}
function shift(a,b,p){let d=(minutes(b)-minutes(a)+1440)%1440;check(d>0&&Number.isInteger(p)&&p>=0&&p<=d);return d-p}
function date(s){let d=new Date(s+'T00:00:00Z');check(Number.isFinite(+d)&&d.toISOString().slice(0,10)===s);return +d/86400000}
switch(tool){
case 'timesheet-calculator':
 field('rate',t('Hourly rate','시급'),ko?12000:20)
 area('a',t('ID, start, end, break minutes','사번, 출근, 퇴근, 휴게 분'),'A,09:00,18:00,60\nB,18:00,02:00,30')
 hint(t('Paste rows without headers. An earlier end means next day. Flat rate only, before taxes and extras.','제목 없이 붙여넣으세요. 퇴근이 빠르면 다음 날로 처리합니다. 수당과 세금은 제외한 단순 시급 계산입니다.'))
 run=()=>{
 let total=0,rate=n('rate',0)
 const rows=parse('a').map(r=>{check(r.length===4&&r[0].trim());let [id,a,b,p]=r.map(s=>s.trim()),m=shift(a,b,num(p,0));total+=m;return [id,a,b,m,fmt(m*rate/60)]})
 el(out,'h2',fmt(total/60)+t(' hours · ','시간 · ')+fmt(total*rate/60))
 table([t(['ID','Start','End','Minutes','Pay'],['사번','출근','퇴근','근무 분','금액']),...rows])}
 break
case 'timesheet-checker':
 hint(t('Date, ID, start, end. Paste Excel rows without headers. One shift per ID per day. Differences in minutes, before breaks.','날짜, 사번, 출근, 퇴근 순으로 제목 없이 붙여넣으세요. 하루 한 근무 기준이며 휴게 차감 전 차이를 분으로 표시합니다.'))
 area('a',t('Schedule','예정 근무표'),'2026-12-01,A,09:00,18:00\n2026-12-01,B,10:00,19:00')
 area('b',t('Actual','실제 기록'),'2026-12-01,A,09:12,18:12\n2026-12-01,C,10:00,17:00')
 run=()=>{
 const map=new Map()
 for(const key of ['a','b'])for(const row of parse(key)){
 let [day,id,a,b]=row.map(s=>s.trim());check(row.length===4&&id);date(day)
 let k=JSON.stringify([day,id]);if(!map.has(k))map.set(k,{day,id,a:[],b:[]})
 map.get(k)[key].push([a,b])}
 let rows=[]
 for(let {day,id,a,b} of map.values()){
 let problem=a.length>1||b.length>1?t('Duplicate','중복'):!a.length?t('Unscheduled','예정 외'):!b.length?t('Missing','누락'):''
 let ds='',de='',diff=''
 if(!problem)try{
 let duration=r=>shift(...r,0)
 diff=duration(b[0])-duration(a[0]);ds=minutes(b[0][0])-minutes(a[0][0]);de=ds+diff
 if(ds||de)problem=t('Changed','차이')
 }catch{problem=t('Check time','시각 확인')}
 if(problem)rows.push([day,id,problem,ds,de,diff])
 }
 el(out,'h2',rows.length+t(' to review','건 확인 필요'))
 table([t(['Date','ID','Issue','Δ Start','Δ End','Δ Total'],['날짜','사번','상태','출근 차이','퇴근 차이','총 차이']),...rows])}
 break
case 'invoice-generator':
 field('kind',t('Document','문서'),0,t(['Invoice','Quote'],['청구서','견적서']))
 txt('seller',t('From','공급자'),'Studio A');txt('buyer',t('To','받는 곳'),'Client B')
 txt('ref',t('Reference','문서번호'),'001');field('day',t('Date','작성일'),new Date().toISOString().slice(0,10),'date')
 txt('currency',t('Currency','통화'),ko?'KRW':'USD')
 area('a',t('Item, quantity, unit price (excluding tax)','품목, 수량, 단가 (세금 제외)'),ko?'촬영,2,300000\n편집,1,150000':'Filming,2,300\nEditing,1,150')
 run=()=>{
 let sum=0;date(v('day'));check(v('buyer')&&v('seller')&&v('currency'))
 el(out,'h2',$('kind').selectedOptions[0].text+' #'+v('ref'))
 el(out,'p',v('day')+' · '+v('seller')+' → '+v('buyer'))
 let rows=parse('a').map(r=>{check(r.length===3&&r[0].trim());let amount=Math.round(num(r[1],0)*num(r[2],0)*100);check(Number.isSafeInteger(sum+=amount));return [...r,fmt(amount/100)]})
 table([t(['Item','Qty','Price','Amount'],['품목','수량','단가','금액']),...rows,['','',v('currency'),fmt(sum/100)]])}
 break
case 'qr-code-generator':
case 'barcode-generator':{
 const qr=tool.startsWith('qr')
 area('a',qr?t('One link or text per line','한 줄에 주소 또는 문장 하나'):t('One ASCII code per line','한 줄에 영문·숫자 코드 하나'),qr?'https://ai-factory-hub.pages.dev/':'ITEM-001\nITEM-002')
 hint(t('Up to 100 labels. Test scan before printing.','최대 100개까지 생성합니다. 인쇄 전 스캔을 확인하세요.'))
 run=()=>{
 let items=lines('a');check(items.length&&items.length<=100)
 const a=actions(),grid=el(out,'div','','labels'),files={}
 items.forEach((s,i)=>{
 const canvas=document.createElement('canvas')
 if(qr){
 check(new TextEncoder().encode(s).length<=500)
 qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8']
 const q=qrcode(0,'M');q.addData(s);q.make()
 const w=q.getModuleCount(),m=8;canvas.width=canvas.height=(w+8)*m
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='black'
 for(let y=0;y<w;y++)for(let x=0;x<w;x++)if(q.isDark(y,x))ctx.fillRect((x+4)*m,(y+4)*m,m,m)
 }else{check(/^[ -~]{1,40}$/.test(s));JsBarcode(canvas,s,{format:'CODE128',margin:24,width:2})}
 let fig=el(grid,'figure'),img=el(fig,'img');img.alt=s;img.src=canvas.toDataURL()
 let name=String(i+1).padStart(3,'0')+'.png'
 files[name]=Uint8Array.from(atob(img.src.split(',')[1]),c=>c.charCodeAt(0))
 let link=el(fig,'a',qr?s:name);link.href=img.src;link.download=name
 })
 btn(a,'ZIP',()=>save(fflate.zipSync(files,{level:0}),tool+'.zip'))
 btn(a,t('Print / PDF','인쇄 / PDF'),()=>window.print())}
 break}
case 'percentage-calculator':
 field('a','A',20);field('b','B',80)
 run=()=>{let a=n('a'),b=n('b')
 result('A% × B = '+fmt(a*b/100)+'\nA ÷ B = '+(b?fmt(a/b*100)+'%':'—')+'\n'+t('Change','증감률')+' A → B = '+(a>0?fmt((b-a)/a*100)+'%':'—'))}
 break
case 'margin-calculator':
 field('a',t('Cost','원가'),6000);field('b',t('Sale price','판매가'),10000);field('c',t('Shipping cost','배송비'),1000);field('d',t('Fee %','수수료 %'),5)
 run=()=>{let cost=n('a',0)+n('c',0),price=n('b',0),r=1-n('d',0,100)/100;check(r>0&&price>0)
 let profit=price*r-cost;result(t('Profit ','이익 ')+fmt(profit)+'\n'+t('Margin ','마진율 ')+fmt(profit/price*100)+'%\n'+t('Break-even ','손익분기 판매가 ')+fmt(cost/r))}
 break
case 'discount-calculator':
 field('a',t('Price','정가'),10000);field('b',t('First %','첫 할인 %'),20);field('c',t('Second %','추가 할인 %'),10)
 run=()=>{let p=n('a',0),r=(1-n('b',0,100)/100)*(1-n('c',0,100)/100)
 result(t('Final ','결제 금액 ')+fmt(p*r)+'\n'+t('Saved ','할인 금액 ')+fmt(p*(1-r))+' ('+fmt(100*(1-r))+'%)')}
 break
case 'word-counter':
 area('a',t('Text','텍스트'),'');live=true
 run=()=>{let s=$('a').value;result(t('Characters ','공백 포함 ')+[...s].length+'\n'+t('Without whitespace ','공백 제외 ')+[...s.replace(/\s/g,'')].length+'\n'+t('Words ','어절 ')+s.split(/\s+/).filter(Boolean).length+'\nUTF-8 bytes '+new TextEncoder().encode(s).length)}
 break
case 'list-compare':
case 'remove-duplicates':
case 'text-sorter':{
 const compare=tool==='list-compare',sort=tool==='text-sorter'
 if(sort)field('order',t('Order','순서'),0,t(['Ascending','Descending'],['오름차순','내림차순']))
 area('a',t('List A','목록 A'),'A10\nA2\nA10\nB')
 if(compare)area('b',t('List B','목록 B'),'A2\nC')
 hint(t('Blank lines and outer spaces are ignored. Case sensitive.','빈 줄과 앞뒤 공백을 무시합니다. 대소문자를 구분합니다.'))
 run=()=>{
 const a=lines('a'),set=new Set(a),seen=new Set()
 function group(title,arr){el(out,'h2',title+' · '+arr.length);result(arr.join('\n'))}
 if(sort){const c=new Intl.Collator(ko?'ko':'en',{numeric:true});a.sort(c.compare);result((n('order')?a.reverse():a).join('\n'))}
 else if(compare){const b=new Set(lines('b'));group('A − B',[...set].filter(x=>!b.has(x)));group('B − A',[...b].filter(x=>!set.has(x)));group('A ∩ B',[...set].filter(x=>b.has(x)))}
 else{group(t('Unique','중복 제거'),[...set]);group(t('Repeated','반복 항목'),[...new Set(a.filter(x=>seen.has(x)||!seen.add(x)))])}}
 break}
case 'csv-to-json':
 area('a',t('CSV with headers','첫 줄은 열 제목'),'id,name\n001,Kim\n002,Lee')
 run=()=>{let [h,...rows]=parse('a');check(h.every(x=>x.trim())&&new Set(h).size===h.length)
 result(JSON.stringify(rows.map(r=>Object.fromEntries(h.map((x,i)=>[x,r[i]]))),null,2),'json')}
 break
case 'json-formatter':
 field('indent',t('Format','형식'),2,['Minify','1','2','3','4'])
 area('a','JSON','{"id":"001","list":[1,2]}')
 hint(t('Use strings for large IDs. Duplicate keys keep the last value.','긴 식별자는 문자열로 입력하세요. 중복 키는 마지막 값만 남습니다.'))
 run=()=>result(JSON.stringify(JSON.parse(v('a')),null,n('indent')),'json')
 break
case 'date-calculator':
 field('a',t('Start','시작일'),'2026-12-01','date');field('b',t('End','종료일'),'2026-12-31','date')
 run=()=>{let a=date(v('a')),d=date(v('b'))-a;check(d>=0);let w=Math.floor((d+1)/7)*5
 for(let i=0;i<(d+1)%7;i++)if(((a+3+i)%7+7)%7<5)w++
 result(t('Difference ','날짜 차이 ')+d+'\n'+t('Inclusive ','양 끝 포함 ')+(d+1)+'\n'+t('Mon–Fri inclusive ','월~금 양 끝 포함 ')+w)}
 break
case 'unit-price':
 for(let i of ['A','B']){field(i,i+t(' price',' 가격'),i==='A'?1500:2200);field(i+'q',i+t(' quantity',' 용량'),i==='A'?300:500)}
 run=()=>{let a=n('A',0)/n('Aq',0),b=n('B',0)/n('Bq',0);result('A = '+fmt(a)+'\nB = '+fmt(b)+'\n'+(a===b?'A = B':(a<b?'A':'B')+t(' costs less per unit',' 단위 가격이 더 저렴합니다')))}
 break
case 'utm-builder':
 txt('a','URL','https://ai-factory-hub.pages.dev/')
 for(let s of ['source','medium','campaign','term','content'])txt(s,'utm_'+s,({source:'newsletter',medium:'email',campaign:'launch'})[s]||'')
 run=()=>{let url=new URL(v('a'));check(/^https?:$/.test(url.protocol)&&v('source')&&v('medium')&&v('campaign'))
 for(let s of ['source','medium','campaign','term','content'])if(v(s))url.searchParams.set('utm_'+s,v(s))
 result(url.href)}
 break
case 'aspect-ratio':
 field('a',t('Width','너비'),1920);field('b',t('Height','높이'),1080);field('c',t('New width','새 너비'),1280)
 run=()=>{let a=n('a',1,1e7),b=n('b',1,1e7),c=n('c',1,1e7);check([a,b,c].every(Number.isInteger));let x=a,y=b;while(y)[x,y]=[y,x%y];result(a/x+' : '+b/x+'\n'+c+' × '+Math.round(c*b/a)+' px')}
 break
}
if(typeof Papa!=='undefined')app.querySelectorAll('textarea').forEach(x=>{
 const p=document.createElement('label');p.textContent=t('Load UTF-8 CSV or TSV','UTF-8 CSV 또는 TSV 불러오기')
 x.parentElement.after(p)
 const f=el(p,'input');f.type='file';f.accept='.csv,.tsv,.txt'
 f.onchange=async()=>{const file=f.files[0];if(!file)return
 if(file.size>2000000){err.textContent=t('Limit 2 MB','최대 2MB');return}
 try{x.value=await file.text();x.dispatchEvent(new Event('input',{bubbles:true}))}catch{err.textContent=t('Cannot read file','파일 읽기 실패')}}
})
function execute(){
 out.replaceChildren();out.hidden=true;err.textContent=''
 try{run();out.hidden=false}catch(e){err.textContent=e.message||String(e)}
}
const bar=el(app,'div','','actions')
btn(bar,t('Get results','결과 보기'),execute)
btn(bar,t('Clear','초기화'),()=>{app.querySelectorAll('input,textarea').forEach(x=>x.value='');out.hidden=true;out.replaceChildren();err.textContent=''})
app.oninput=()=>{out.hidden=true;err.textContent='';if(live)execute()}
btn(bar,t('Restore example','예시 복원'),()=>location.reload())
if(live)execute()
})()
