(()=>{
 const byId=id=>document.getElementById(id)
 const isQuote=location.pathname.includes('/invoice-generator/')
 const isKo=()=>document.documentElement.lang==='ko'
 const sampleLink=()=>{
  const path=(isKo()?'/ko':'')+'/tools/'+(isQuote?'invoice-generator':'subtitle-checker')+'/'
  return location.origin+path+'?example=1&utm_source=share&utm_medium=referral&utm_campaign=video_tools'
 }
 byId('share-example').onclick=async()=>{
  const url=sampleLink()
  try{
   await navigator.clipboard.writeText(url)
   byId('share-status').textContent=isKo()?'예시 링크를 복사했습니다. 입력한 내용은 포함되지 않습니다.':'Example link copied. Your data stays private.'
  }catch{window.prompt(isKo()?'이 링크를 복사하세요.':'Copy this link',url)}
 }
 if(new URLSearchParams(location.search).get('example')==='1'){
  if(isQuote){
   byId('kind').value='1'
   document.querySelector('#app .actions button').click()
  }else byId('demo').click()
 }
})()
