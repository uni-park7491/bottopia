export const adTypes={
 general:{label:'일반',subject:'광고 주제',detail:'보조 문구',card:'광고 포스터',cta:'자세히 보기',link:'연결 주소'},
 product:{label:'상품',subject:'상품명',detail:'가격 또는 주요 특징',card:'상품컷',cta:'상품 보러 가기',link:'상품 페이지 주소'},
 service:{label:'서비스',subject:'서비스명',detail:'상담 시간 또는 비용',card:'서비스 안내',cta:'상담 예약하기',link:'상담·예약 주소'},
 food:{label:'음식',subject:'메뉴명',detail:'메뉴판 가격',card:'메뉴판',cta:'테이블 예약하기',link:'주문·예약 주소'},
 event:{label:'행사',subject:'행사명',detail:'일정 또는 장소',card:'행사 포스터',cta:'참가 신청하기',link:'참가 신청 주소'}
}
export const typeOfAd=value=>Object.hasOwn(adTypes,value)?value:'general'
export function blankAd(type){
 return {type:typeOfAd(type),brand:'',product:'',area:'',budget:'',start:'',end:'',price:'',cta:'',lines:['','',''],round:0,zoom:100,x:50,y:50,format:'feed',platform:'meta',url:'',cap:'',rows:[{},{},{}],day:'',picked:null,checks:[],history:[],custom:false}
}
export function practiceAd(){
 return {...blankAd('food'),practice:true,brand:'저녁 골목',product:'숯불 양꼬치',price:'10꼬치  15,000원',cta:'저녁 자리 예약하기',lines:sampleHooks('숯불 양꼬치'),cap:10000}
}
// A supplied preset selects the editor controls. Existing copy, results and settings remain intact.
export function openAd(data,preset){
 const v={...blankAd(),...structuredClone(data||{})}
 v.type=typeOfAd(Object.hasOwn(adTypes,preset)?preset:v.type)
 for(const key of ['brand','product','area','start','end','price','cta','url','day'])if(typeof v[key]!=='string')v[key]=''
 v.lines=Array.from({length:3},(_,i)=>typeof v.lines?.[i]==='string'?v.lines[i]:'')
 if(!Array.isArray(v.rows)||v.rows.length!==3||v.rows.some(x=>!x||typeof x!=='object'))v.rows=[{},{},{}]
 for(const key of ['checks','history'])if(!Array.isArray(v[key]))v[key]=[]
 if(!['meta','tiktok','google'].includes(v.platform))v.platform='meta'
 if(!['feed','story'].includes(v.format))v.format='feed'
 if(!Number.isSafeInteger(v.round)||v.round<0)v.round=0
 for(const key of ['zoom','x','y']){
  if(!Number.isFinite(v[key]))v[key]=blankAd()[key]
  v[key]=Math.max(key==='zoom'?100:0,Math.min(key==='zoom'?250:100,v[key]))
 }
 delete v.practice
 return v
}
// Each template uses only the supplied subject, never an invented benefit or price.
export function hooks(product,round=0,type='general'){
 const p=String(product||'').trim().slice(0,24)
 if(!p)return ['','','']
 const variants={
  general:[[p,'오늘의 소식, '+p,p+' 한눈에 보기'],[p+' 이야기','눈길이 머무는 '+p,p+' 더 알아보기'],['지금 만나는 '+p,p+' 미리 보기',p+', 어디서 볼까?']],
  product:[[p+' 한눈에 보기',p+', 나에게 맞을까?',p+' 자세히 보기'],[p+' 사용법','오늘의 발견, '+p,p+' 고르는 법'],[p+' 첫인상',p+' 살펴보기','직접 보고 고르는 '+p]],
  service:[[p+' 상담 안내',p+', 어떻게 시작할까?',p+' 이용 방법'],[p+' 예약 전 확인',p+' 비용 알아보기',p+' 진행 순서'],['궁금했던 '+p,p+' 상담하기',p+', 나에게 맞을까?']],
  food:[['오늘은 '+p,p+' 어때요?',p+' 한 입부터'],['먼저 한 입, '+p,'같이 먹는 '+p,p+' 맛보러 가요'],['생각나는 그 맛, '+p,p+' 맛있게 먹는 법',p+', 오늘 먹을까?']],
  event:[[p+' 초대장',p+' 일정 확인하기',p+' 참가 안내'],[p+' 미리 보기',p+', 함께 갈까요?',p+' 신청 방법'],['이번엔 '+p,p+' 현장 안내',p+' 자세히 보기']]
 }
 return variants[typeOfAd(type)][round%3]
}
export function sampleHooks(product,round=0){
 if(product!=='양꼬치'&&product!=='숯불 양꼬치')return hooks(product,round)
 return [['오늘 저녁, 양꼬치 어때요?', '숯불 위에서 딱 한 번 더', '첫 꼬치는 쯔란 없이'],
 ['퇴근길에 양꼬치 한 판', '숯불 향부터 한입', '둘이 오면 몇 꼬치 먹어요?'],
 ['오늘 모임은 양꼬치집에서', '돌아가는 꼬치, 익어가는 밤', '쯔란파 vs 소금파']][round%3]
}
export function plusDays(date,days){
 const d=new Date(date+'T00:00:00Z')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||isNaN(+d)||d.toISOString().slice(0,10)!==date)throw Error('날짜를 확인해 주세요.')
 d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)
}
export function review(rows,cap,minimum=3){
 if(rows.length!==3||!Number.isSafeInteger(cap)||cap<1||!Number.isInteger(minimum)||minimum<1)return {status:'invalid'}
 const data=rows.map(({views,clicks,paid,cost},i)=>({i,views,clicks,paid,cost,ctr:views>0?clicks/views:null,cpa:paid>0?cost/paid:null}))
 if(data.some(r=>[r.views,r.clicks,r.paid,r.cost].some(n=>!Number.isSafeInteger(n)||n<0||n>1e10)||r.views<r.clicks||r.clicks<r.paid))return {status:'invalid'}
 const total=data.reduce((sum,r)=>sum+r.cost,0)
 if(data.some(r=>r.views<500||r.cost<1))return {status:'collect',total,data}
 const candidate=data.filter(r=>r.paid>=minimum&&r.cpa<=cap).sort((a,b)=>a.cpa-b.cpa)
 const [best,second]=candidate
 if(!best)return {status:'hold',total,data}
 if(second&&second.cpa<best.cpa*1.1)return {status:'close',total,data}
 return {status:'candidate',index:best.i,total,data}
}
export function channelLink(address,platform,round,letter,ratio){
 let link
 try{link=new URL(address)}catch{throw Error('https로 시작하는 연결 주소를 입력하세요.')}
 if(link.protocol!=='https:'||link.username||link.password||!['meta','tiktok','google'].includes(platform))throw Error('https로 시작하는 연결 주소를 입력하세요.')
 for(const [key,v] of Object.entries({source:platform,medium:'paid',campaign:'cycle_'+round,content:letter+'_'+ratio}))link.searchParams.set('utm_'+key,v)
 return link.href
}

export function differentHeadlines(lines){
 return Array.isArray(lines)&&lines.length===3&&lines.every(l=>typeof l==='string'&&l.trim())&&new Set(lines.map(l=>l.trim())).size===3
}
