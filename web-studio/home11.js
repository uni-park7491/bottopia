/* Keep the most used models one click away without a second catalogue. */
function shortcut11(kind) {
 if(!['image','video'].includes(kind))return '';
 const ids=kind==='video'?['seedance-2.6','magi-2.5','happywan-prime','kling-4.5-preview']:['seedream-5.5','nano-banana-3','nano-banana-2.1'];
 const list=ids.map(id=>catalog7.find(m=>m.id===id)).filter(Boolean);
 return `<div class="short11"><small>${t('모델로 시작','Start with a model')}</small>${list.map(m=>btn('nine:pick~'+m.id,shelf.mark(m)+'<span>'+esc(m.name)+'</span>'+ico('ArrowUpRight',14),'bt-option')).join('')}</div>`
}
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||pop.open||e.altKey||e.shiftKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
 if(e.key==='/'&&route!=='canvas'){e.preventDefault();front9.act('find')}
 if(route==='home'&&['ArrowRight','ArrowLeft'].includes(e.key)&&e.target.closest('.ten-hero')){
   const k=+$('.ten-hero').dataset.feature;
   e.preventDefault();cinema10.action('slide-'+((k+(e.key==='ArrowRight'?1:2))%3));$('.ten-dot[aria-pressed=true]').focus({preventScroll:true});
 }
})
function anchorPanel11(){
 const note=document.getElementById('ten-note');
 const s=document.body.style;
 if(!note||route!=='studio'){s.removeProperty('--remaining-note');return}
 s.setProperty('--remaining-note',Math.max(0,note.offsetHeight-window.scrollY)+'px');
}
window.addEventListener('scroll',anchorPanel11,{passive:true});
window.addEventListener('resize',anchorPanel11);
new MutationObserver(anchorPanel11).observe(document.body,{childList:true});

function samples11(kind){
 if(!['image','video'].includes(kind))return '';
 const examples=kind==='image'?[['55',t('인물 사진','Portrait')],['111',t('시네마틱','Cinematic')],['37',t('캐릭터','Character')]]:[['night',t('애니메이션','Animation')],['city',t('미래 도시','Sci-fi')],['sky',t('판타지','Fantasy')]];
 return '<div class="menu11-refs">'+examples.map(([id,caption])=>btn('reuse:'+id,'<img alt="" src="'+(get(id).poster||get(id).src)+'"><span>'+caption+'</span>','bt-option','','aria-label="'+caption+t(' 예시로 시작',' sample')+'"')).join('')+'</div>';
}
// Arrow keys move through the visible tool, work and model matches.
pop.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||!['ArrowUp','ArrowDown','Home','End'].includes(e.key)||!e.target.matches('.h9-result'))return;
 const items=$$('.h9-matches .h9-result',pop),i=items.indexOf(e.target);
 if(i<0)return;
 e.preventDefault();
 if(e.key==='ArrowUp'&&!i){$('.h9-search input',pop)?.focus();return}
 const j=e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowUp'?i-1:Math.min(items.length-1,i+1);
 items[j]?.focus()
})
