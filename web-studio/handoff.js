/* Bridge the local v15 editor to the authenticated canvas. Never submit a job.
   Only the fields in app/tools/canvas/draft.ts may cross this boundary. */
;(() => {
  const compatibleModels = {
    image: [
      ['seedream-5-5','Seedream 5.5',['1K','1.5K','2K'],5,5000],
      ['seedream-5-pro','Seedream 5.0 Pro',['1K','2K'],4,5000],
      ['nano-banana-2-1','Nano Banana 2.1',['1K','2K','4K'],1,20000]
    ],
    video: [['seedance-2-5','Seedance 2.5',['720p','1080p'],1,5000]]
  };
  const styles = document.createElement('style');
  styles.textContent = `
    .s10 .s10-caption{flex-wrap:wrap}
    .s10 .s10-caption .studio-open-member,.s10 .s10-work .studio-open-member{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:7px 11px;background:#202d42;color:#a7ccff;font-size:13px;line-height:1.35;font-weight:600;white-space:nowrap;border-radius:8px;flex-shrink:0}
    .s10 .s10-caption .studio-open-member:hover,.s10 .s10-work .studio-open-member:hover{background:#2b3e5b;color:white}
    .s10 .s10-work .studio-open-member{width:100%;min-height:40px}
    #pop.studio-transfer{width:min(440px,94vw);max-height:90dvh}
    #pop.studio-transfer .mbody{font-size:14px;word-break:keep-all}
    #pop.studio-transfer .mbody p{font-size:13px;line-height:1.55;margin:8px 0 13px}
    #pop.studio-transfer label{display:block;color:#dce1eb;margin:14px 0 4px}
    #pop.studio-transfer select{display:block;width:100%;margin-top:7px;padding:12px 14px;background:#101114;color:white;border-radius:9px;border:1px solid #393b42;font-size:15px}
    #pop.studio-transfer label:has(input){display:flex;align-items:center;gap:8px}
    #pop.studio-transfer input{width:16px;height:16px;accent-color:#83b1ff}
    #pop.studio-transfer .transfer-spec{background:#121316;padding:12px 13px;border-radius:9px;color:#c8ddff;line-height:1.6}
    #pop.studio-transfer .transfer-error{color:#ffab9f}
    #pop.studio-transfer .transfer-go{padding:13px 15px;background:#88b9ff;color:#071526;border-radius:10px;font-size:15px;font-weight:650;width:100%}
    #pop.studio-transfer .transfer-go:disabled{filter:grayscale(1);opacity:.5}
    @media(max-width:760px){.s10 .s10-caption .studio-open-member{font-size:12px;margin-left:auto;min-height:32px}}
  `;
  document.head.append(styles);

  function transfer(){
    const field = app.querySelector('.s10 [data-w="prompt"]');
    const prompt = field?.value ?? work.prompt;
    if (!prompt.trim()) {
      field?.focus();
      toast(t('장면을 입력하거나 예시를 적용해 주세요.','Write a prompt or apply an example.'));
      return;
    }
    const video = work.mode === 'video';
    const kind = video ? 'video' : 'image';
    const choices = compatibleModels[kind];
    const from = String(work.model);
    const preferred = choices.find(m => m[1] === from) || choices[0];
    const original = [from,work.ratio,work.resolution,video ? work.duration+'s' : ''].filter(Boolean).join(' · ');
    const camera = video ? moves().find(([key])=>key===work.camera)?.[1] : '';
    modal(t('생성 도구로 열기','Open creation tools'), `
      <p>${t('현재 시안','Current draft')}　${esc(original)}</p>
      <label>${t('회원 캔버스 모델','Canvas model')}
        <select id="transfer-model">${opts(choices.map(([id,label])=>[id,label]),preferred[0])}</select>
      </label>
      ${camera ? '<label><input id="transfer-camera" type="checkbox">'+esc(t('프롬프트에 카메라 움직임 추가','Append camera motion to prompt')+' · '+camera)+'</label>' : ''}
      <p class="transfer-spec" aria-live="polite"></p>
      <p>${t('프롬프트와 위 설정만 이 탭에 20분간 보관합니다. 참고 파일은 캔버스에서 직접 추가해 주세요. 로그인 후 새 캔버스로 가져오며 생성은 직접 시작합니다.','Only the prompt and settings above are kept in this tab for 20 minutes. Attach references in Canvas. Import into a new canvas after sign-in and start generation yourself.')}</p>
      <p role="alert" class="transfer-error"></p>
      <button type="button" class="transfer-go">${t('확인하고 이동','Confirm and continue')}</button>
    `, 'studio-transfer');
    const pick = $('#transfer-model',pop), motion = $('#transfer-camera',pop), go = $('.transfer-go',pop);
    const refresh = () => {
      const [modelId,label,sizes,min,max] = choices.find(m=>m[0]===pick.value);
      const resolution = sizes.includes(work.resolution) ? work.resolution : video ? '720p' : '2K';
      const allowed = ['16:9','9:16','1:1','4:3','3:4'];
      if (video || modelId !== 'seedream-5-pro') allowed.push('21:9');
      if (modelId === 'nano-banana-2-1') allowed.push('4:5');
      const aspectRatio = allowed.includes(work.ratio) ? work.ratio : work.ratio==='4:5' ? '3:4' : '16:9';
      const durationSeconds = video ? Math.max(4,Math.min(30,Math.round(Number(work.duration)||5))) : 5;
      const text = motion?.checked ? prompt+'\n'+t('카메라 · ','Camera · ')+camera : prompt;
      const generateAudio = video && work.requestAudio===true;
      const draft = { kind, modelId, text, aspectRatio, resolution, durationSeconds, generateAudio };
      const summary = [label,aspectRatio,resolution,video ? durationSeconds+'s' : '',generateAudio?t('오디오','Audio'):''].filter(Boolean).join(' · ');
      const changed = label!==from||work.ratio!==aspectRatio||work.resolution!==resolution||(video&&durationSeconds!==work.duration);
      $('.transfer-spec',pop).textContent = (changed?t('호환 설정으로 변경　','Adjusted to fit Canvas　'):t('전달할 설정　','Canvas settings　')) + summary;
      const valid = text.trim().length>=min && text.length<=max;
      go.disabled = !valid;
      $('.transfer-error',pop).textContent = valid ? '' : t('프롬프트를 '+min+'~'+max.toLocaleString('en-US')+'자로 맞춰 주세요.','Use '+min+'–'+max+' characters.');
      return draft;
    };
    refresh();
    pick.onchange=refresh;
    if (motion) motion.onchange=refresh;
    go.onclick=()=>{
      const draft = refresh();
      if (go.disabled) return;
      try {
        sessionStorage.setItem('bottopia.studio.canvas-import.v1', JSON.stringify({ draft, expires:Date.now()+20*60*1000 }));
      } catch {
        $('.transfer-error',pop).textContent = t('탭 저장 공간을 사용할 수 없습니다. 브라우저 설정을 확인해 주세요.','Enable browser session storage to continue.');
        return;
      }
      go.disabled = true;
      location.assign('/tools?tab=canvas');
    };
  }
  function attach(){
    for (const parent of app.querySelectorAll('.s10 .s10-caption, .s10 .s10-work .s10-tools')){
      if(parent.querySelector('.studio-open-member')) continue;
      const button=document.createElement('button');
      button.type='button';button.className='studio-open-member';
      button.innerHTML=t('생성 도구로 열기','Open creation tools')+ico('ArrowUpRight',15);
      button.onclick=transfer;
      button.setAttribute('aria-haspopup','dialog');
      parent.append(button);
    }
  }
  // v15 redraws the entire editor on mode, language and model changes.
  new MutationObserver(attach).observe(app,{childList:true});
  attach();
})();
