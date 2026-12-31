(() => {
  'use strict';

  const paths = {
    folder: 'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',
    duplicate: 'M8 8h12v12H8zM16 5V3H3v13h2',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    upload: 'M4 15v5h16v-5M12 16V3m-6 6 6-6 6 6',
    refresh: 'M20 9A8 8 0 1 0 20 15M20 3v6h-6',
    add: 'M12 5v14M5 12h14',
    sub: 'M5 12h14',
    down: 'm7 10 5 5 5-5',
    open: 'M5 12h14m-6-6 6 6-6 6',
    check: 'm5 12 4.5 4.5L19 7',
    close: 'M6 6l12 12M6 18 18 6',
    undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v2',
    redo: 'm15 5 5 5-5 5m5-5H10a6 6 0 0 0-6 6v2',
    fit: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M9 9h6v6H9z',
    cursor: 'm4 3 16 10-7 1-4 7z',
    hand: 'M6 12V6a1.8 1.8 0 0 1 3.6 0v5-7a1.8 1.8 0 0 1 3.6 0v7-5a1.8 1.8 0 0 1 3.6 0v6-3a1.8 1.8 0 0 1 3.6 0v5a7.5 7.5 0 0 1-7.5 7.5c-3 0-5-1.3-6.4-3L2 12.3c-.7-1.5 1-3.2 2.6-2z',
    help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5.1 2.1C13 12.2 12 12 12 14m0 3v.1',
    image: 'M5 3.5h14A1.5 1.5 0 0 1 20.5 5v14a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5zM4 17l4-4 3 3 5-6 4 5M10 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
    video: 'M4 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM16 10l6-4v12l-6-4',
    prompt: 'M4 8V5h16v3M12 5v14m-4 0h8',
    out: 'M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6M11 13l9-9m-6 0h6v6',
    remove: 'M4 6h16M9 6V3h6v3M6 6l1 14h10l1-14m-8 4v6m4-6v6',
    unplug: 'm9 15 6-6M5 5 3 3m6 1V2M4 9H2m17 10 2 2m-6-1v2m5-7h2M11 6l1.5-1.5A5 5 0 0 1 19.5 12L18 13m-5 5-1.5 1.5A5 5 0 0 1 4.5 12L6 11',
    rename: 'M4 20h4L21 7l-4-4L4 16v4Zm10-14 4 4',
    dots: 'M5 12h.1M12 12h.1M19 12h.1M6 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0m7 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0m7 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
    arrange: 'M3 4h6v6H3zM15 4h6v6h-6zM9 15h6v6H9zM6 10v2.5h12V10m-6 2.5V15',
    horizontal: 'M2 3h6v7H2zM2 14h6v7H2zM16 7h6v10h-6zM8 6h4v12H8m4-6h4',
    vertical: 'M3 2h7v6H3zM14 2h7v6h-7zM7 16h10v6H7zM6 8v4h12V8m-6 4v4',
    marquee: 'M3 7V3h4m3 0h4m3 0h4v4m0 3v4m0 3v4h-4m-3 0h-4m-3 0H3v-4m0-3v-4',
    copy: 'M8 8h13v13H8zM4 16H3V3h13v1',
    paste: 'M8 5H5a1 1 0 0 0-1 1v14h16V6a1 1 0 0 0-1-1h-3M8 3h8v4H8zM9 13h6m-3-3v6',
    link: 'M10 14l4-4M8 10l-2 2a4 4 0 1 0 6 6l2-2m-4-8 2-2a4 4 0 1 1 6 6l-2 2',
    swap: 'M4 8h16l-4-4m4 12H4l4 4'
  };
  const icon = key => '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + paths[key] + '"/></svg>';
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const types = ['ref', 'prompt', 'out'];
  const icons = {ref: 'image', prompt: 'prompt', out: 'out'};
  const cleanups = new WeakMap();
  // Local projects store only graph data and media IDs. Uploaded files stay in Studio's library.
  const memory = new Map();
  let draft, clipboard;
  const uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,10);
  const styles = ['clean','bold','editorial'], ratios = ['4:5','9:16','1:1','16:9','4:3','3:4','21:9'];

  function mount(container, config = {}) {
    cleanups.get(container)?.();
    const en = config.lang === 'en';
    const t = (ko, english) => en ? english : ko;
    const labels = {
      ref: t('레퍼런스', 'Reference'), prompt: t('장면 설정', 'Scene'),
      out: t('작품 미리보기', 'Preview'),
      image: t('이미지', 'Image'), video: t('영상', 'Video'),
      choose: t('소재 교체', 'Change media'),
      remove: t('노드 삭제', 'Delete node'), unplug: t('연결 해제', 'Disconnect'),
      empty: t('스튜디오에 먼저 자료를 추가해 주세요.', 'Add media in Studio first.'),
      add: t('노드 추가', 'Add node'), help: t('캔버스 사용법', 'Canvas controls'),
      arrange: t('캔버스 정리','Organize canvas'),
      horizontal: t('가로 정렬','Arrange horizontally'), vertical: t('세로 정렬','Arrange vertically'),
      rename: t('이름 바꾸기','Rename'), duplicate:t('복제','Duplicate'), paste:t('붙여넣기','Paste'),
      context: t('노드 메뉴','Node menu'), focus:t('선택 영역 보기','Zoom to selection'),
      all: t('전체 선택','Select all'), select:t('선택','Select'),
      send: t('스튜디오에서 열기', 'Open in Studio')
    };
    // Production media are emitted as fingerprinted URLs. Only accept exact
    // entries in the build manifest, alongside local uploads and inline previews.
    const assets = (config.assets || []).filter(a => a && typeof a.src === 'string' && (
      /^(?:data:(?:image|video)\/|blob:)/i.test(a.src) ||
      (Object.hasOwn(raw, a.id) && a.src === raw[a.id] && a.src.startsWith('/boto/'))
    ));
    const library = new Map(assets.map(a => [a.id, a]));
    const defaultId = library.has(config.selectedId) ? config.selectedId : (library.has('27') ? '27' : assets[0]?.id || '');
    const templates = [
      ['27',t('판타지 일러스트','Fantasy art'),t('달빛 정원','Moon Garden'),'16:9',
        t('붉은 사과를 든 인물 너머로 달이 떠오르고, 바람에 꽃잎이 흩날립니다.','A moon rises behind a figure holding a red apple. Petals drift in the breeze.')],
      ['sky',t('시네마틱 영상','Cinematic video'),t('구름 위의 성','Above the Clouds'),'16:9',
        t('황금빛 구름 사이로 나타난 성의 입구를 향해 천천히 다가갑니다.','Glide slowly toward the castle gates through sunlit clouds.')],
      ['111',t('도시 사진','City photography'),t('비 오는 서울','Rain in Seoul'),'9:16',
        t('비가 그친 서울의 골목에서 젖은 바닥에 비친 푸른 네온을 담습니다.','Frame the blue neon reflected in a Seoul alley after the rain.')],
      ['37',t('캐릭터 디자인','Character design'),t('작은 휴식','Little Break'),'1:1',
        t('부드러운 조명 아래 귀마개를 쓴 작은 동물의 보송한 털을 표현합니다.','Soft studio light reveals the fine fur of a little animal in earmuffs.')]
    ].filter(([id]) => library.has(id));
    const seconds = value => clamp(Math.round(Number(value) || 5),1,60);
    const layouts = [t('기본','Simple'),t('볼드','Bold'),t('매거진','Editorial')];
    const untitled = t('새 프로젝트','Untitled project');
    const projectMenu = t('프로젝트','Projects'), startMenu = t('템플릿','Templates');
    const saveLabel = t('지금 저장','Save now');
    const initialText = String(config.prompt || '');
    // Keep studio controls on the individual output, even for shared source nodes.
    const studioDefaults = {camera:'push',look:'original',zoom:1,focusX:50,focusY:50,requestAudio:false};
    function validStudioField(key,value) {
      if(key==='camera')return moves().some(([k])=>k===value);
      if(key==='look')return looks().some(([k])=>k===value);
      if(key==='requestAudio')return typeof value==='boolean';
      return Number.isFinite(value) && (key==='zoom' ? value>=1 && value<=2 : value>=0 && value<=100);
    }
    const studioControls = value => Object.fromEntries(Object.entries(studioDefaults).map(([key,fallback])=>
      [key,validStudioField(key,value[key])?value[key]:fallback]));
    const incoming = Object.fromEntries(['mode','ratio','duration','style','title','brand','prompt','model','resolution',...Object.keys(studioDefaults)]
      .filter(k=>config[k]!==undefined).map(k=>[k,config[k]]));
    const workspace = config.sessionKey || container.id;
    const root = document.createElement('div');
    root.className = 'bgx';
    root.tabIndex = 0;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', t('노드 캔버스', 'Node canvas'));
    const button = (act, title, content, extra = '') =>
      `<button type="button" data-bgx="${act}" title="${title}" aria-label="${title}" ${extra}>${content}</button>`;
    const tool = (act, title) => button(act, title, icon(act));
    root.innerHTML = `
      <div class="bgx-world">
        <svg class="bgx-wires" width="1" height="1" aria-hidden="true"></svg>
        <div class="bgx-cards"></div>
      </div>
      <input data-bgx-file type="file" accept="image/png,image/jpeg,image/webp" hidden>
      <div class="bgx-top">
        <div class="bgx-tools bgx-project">
          ${button('projects',projectMenu,icon('folder')+icon('down'),'aria-expanded="false"')}
          <input maxlength="45" aria-label="${t('프로젝트 이름','Project name')}" placeholder="${untitled}">
          ${button('save',saveLabel,icon('check')+'<span></span>')}
        </div>
        <div class="bgx-tools">${button('templates',startMenu,icon('grid')+'<span>'+startMenu+'</span>','aria-expanded="false"')}</div>
        <div class="bgx-tools">${tool('undo', t('실행 취소', 'Undo'))}${tool('redo', t('다시 실행', 'Redo'))}</div>
      </div>
      <div class="bgx-bottom">
        <div class="bgx-tools bgx-view">
          ${tool('sub', t('축소', 'Zoom out'))}
          ${button('reset', t('원래 크기', 'Actual size'), '100%')}
          ${button('plus', t('확대', 'Zoom in'), icon('add'))}
          ${tool('fit', t('전체 보기', 'Fit to view'))}
          <i></i>${button('arrange',labels.arrange,icon('arrange')+'<span>'+labels.arrange+'</span>','aria-expanded="false"')}
        </div>
        <div class="bgx-tools bgx-edit">
          ${tool('cursor', labels.select+' (V)')}${tool('hand', t('이동', 'Pan')+' (H)')}
          ${tool('marquee',t('영역 선택','Box select')+' (M)')}
          <i></i>${button('add',labels.add,icon('add')+'<span>'+labels.add+'</span>','aria-expanded="false"')}
        </div>
        <div class="bgx-tips">
          <span>${t('우클릭으로 메뉴 열기','Right-click for options')}</span>
          <div class="bgx-tools">${button('help', labels.help, icon('help'), 'aria-expanded="false"')}</div>
        </div>
      </div>
      <div class="bgx-lasso" hidden></div>
      <div class="bgx-status" role="status" hidden></div>
      <div class="bgx-panel" hidden></div>`;
    container.append(root);
    const find = selector => root.querySelector(selector);
    const control = act => find(`[data-bgx="${act}"]`);
    const world = find('.bgx-world'), cards = find('.bgx-cards'), wires = find('.bgx-wires');
    const status = find('.bgx-status'), panel = find('.bgx-panel');
    const events = new AbortController();
    const listen = (el, type, fn, opts = {}) => el.addEventListener(type, fn, {...opts, signal: events.signal});
    const pointers = new Map();
    const undo = [], redo = [];
    const view = {x: 0, y: 0, z: 1};
    const compact = (w,h)=>w<900 && h>w*.95;
    let mobile = compact(root.clientWidth,root.clientHeight);
    let short = mobile&&root.clientHeight<704;
    let pristine = true, autoFit = true, hand = false, space = false;
    let selected = null, pending = null, drag = null, anchor = null, edit = null;
    let serial = 3, timer, handoff;
    let selection = new Set(), boxMode = false, menuAt = null, longTimer, viewTimer, touchMenuAt = 0;
    const lasso = find('.bgx-lasso');
    const cmd = /Mac|iPad|iPhone/.test(navigator.platform) ? '⌘' : 'Ctrl+';
    const nameOf = n => n.label || labels[n.type];
    const axis = n => n.axis || (mobile ? 'stack' : 'horizontal');
    const titleBox = find('.bgx-project input');
    const activeKey = 'bot7.graph.' + (workspace || 'main') + '.active', prefix = activeKey + '.';
    let projectId = uid(), revision = '', saveTimer, previewTimer;
    const readers = new Map();
    const baseline = (id = defaultId, preset = false) => {
      const presetData = templates.find(data => data[0] === id);
      const media=library.get(id);
      const custom = !preset && config.selectedId;
      const mode = !preset && ['image','video'].includes(config.mode) ? config.mode : media?.type==='video'?'video':'image';
      const ratio = !preset && ratios.includes(config.ratio) ? config.ratio : presetData?.[3] || '16:9';
      const duration = seconds((!preset && config.duration) || media?.duration || (media?.type==='video'?9:5));
      const style = !preset && styles.includes(config.style) ? config.style : 'clean';
      return [
        {key:1,type:'ref',id,x:0,y:0},
        {key:2,type:'prompt',text:String((!preset && config.title) || (!custom && presetData?.[2]) || '').slice(0,70),
          brand:String((!preset && config.brand) || '').slice(0,35),
          brief:custom?initialText:presetData?.[4] || '',x:0,y:short?120:mobile?175:306},
        {key:3,type:'out',ref:1,prompt:2,mode,style,ratio,duration,...(preset?studioDefaults:studioControls(config)),model:preset?null:config.model,resolution:preset?null:config.resolution,x:mobile?0:462,y:short?265:mobile?346:14}
      ];
    };
    let nodes = baseline();
    const currentName = () => titleBox.value.trim() || untitled;
    function stored(key) {
      try { return memory.get(key) ?? localStorage.getItem(key); }
      catch { return memory.get(key); }
    }
    function persist(key, text) {
      try { localStorage.setItem(key,text); memory.delete(key); return true; }
      catch { memory.set(key,text); return false; }
    }
    // Ignore damaged records without overwriting them or dereferencing bad wire endpoints.
    function read(id) {
      if (!id || !/^[a-z0-9-]{1,70}$/.test(id)) return;
      try {
        const p = JSON.parse(stored(prefix + id));
        if (p?.id !== id || typeof p.name !== 'string' || !Array.isArray(p.nodes) || p.nodes.length>64) return;
        const kinds = new Map(p.nodes.map(n => [n.key,n.type]));
        if (kinds.size!==p.nodes.length) return;
        for (const n of p.nodes) {
          if (!Number.isSafeInteger(n.key) || n.key<=0 || !types.includes(n.type) ||
            ![n.x,n.y].every(v=> Number.isFinite(v) && Math.abs(v)<1e7)) return;
          if (n.label!==undefined && (typeof n.label!=='string'||n.label.length>64)) delete n.label;
          if (!['horizontal','vertical'].includes(n.axis)) delete n.axis;
          if (n.type==='prompt' && (typeof n.text!=='string'||typeof (n.brand??'')!=='string'||!Prompt9.fits(n.brief??''))) return;
          if (n.type==='out' && (!['image','video'].includes(n.mode) || !styles.includes(n.style) || !ratios.includes(n.ratio) ||
            !['ref','prompt'].every(k=>!n[k] || kinds.get(n[k])===k))) return;
        }
        return p;
      } catch { return; }
    }
    function records() {
      const keys = new Set(memory.keys());
      try { for (const key of Object.keys(localStorage)) keys.add(key); } catch {}
      return [...keys].filter(k=>k.startsWith(prefix)).map(k=>read(k.slice(prefix.length))).filter(Boolean).sort((a,b)=>b.time-a.time);
    }
    function save() {
      clearTimeout(saveTimer);saveTimer=null;
      const other = read(projectId);
      if (revision && revision !== other?.revision) {
        // Never silently overwrite an edit or deletion from another tab.
        projectId = uid();
        titleBox.value = (currentName().slice(0,35)+t(' 복사본',' copy'));
        notice(t('다른 창에서 변경되어 복사본에 저장합니다.','Edited elsewhere. Saving a separate copy.'));
      }
      revision = uid();
      const p = {id:projectId,revision,name:currentName(),time:Date.now(),nodes,pristine,mobile,short,serial};
      const ok = persist(prefix+projectId,JSON.stringify(p));
      const active = persist(activeKey,projectId);
      saveView();
      const saved = ok && active;
      control('save').classList.toggle('bgx-volatile',!saved);
      control('save').querySelector('span').textContent = saved ? t('저장됨','Saved') : t('이 창만','Tab only');
      control('save').title = saved ? t('이 브라우저에 저장됨','Saved in this browser') : t('저장 공간 부족 또는 차단됨','Storage unavailable or full');
      return saved;
    }
    function dirty() {
      clearTimeout(saveTimer);
      control('save').querySelector('span').textContent = t('저장 중','Saving');
      saveTimer = setTimeout(save,300);
    }
    function applyRecord(p) {
      projectId=p.id; revision=p.revision || '';
      titleBox.value=p.name.slice(0,45);
      pristine=Boolean(p.pristine && p.nodes.length===3 && p.nodes.every((n,i)=>n.type===types[i]));
      // Preserve the dimensions for which custom positions were chosen.
      // Opening a compact project on a wide screen must not overlap its cards.
      mobile = !pristine && typeof p.mobile==='boolean' ? p.mobile : compact(root.clientWidth,root.clientHeight);
      short = !pristine && typeof p.mobile==='boolean' ? mobile&&!!p.short : mobile&&root.clientHeight<704;
      nodes=p.nodes;
      serial=Math.max(3,...nodes.map(n=>n.key));
      if (pristine) {
        const layout=baseline();
        nodes.forEach((n,i)=>Object.assign(n,{x:layout[i].x,y:layout[i].y}));
      }
      undo.length=redo.length=0;
      selected=null; selection.clear();
      hand=space=boxMode=false;
      autoFit=true;
    }
    function resetBaseline(items) {
      const layout=baseline();
      items.forEach((n,i)=>{n.x=layout[i].x;n.y=layout[i].y});
    }
    function openProject(p) {
      applyRecord(p);
      loadView(p);
      render(); toolState(); if(autoFit)fit();else camera(); save();
      if (nodes.some(n=>n.type==='ref'&&n.id&&!library.has(n.id)))
        notice(t('보관함에서 사라진 자료는 소재 교체로 다시 연결하세요.','Replace missing media to reconnect it.'));
    }
    function create(id) {
      const chosen = templates.find(x=>x[0]===id);
      const list=records();
      let name=chosen ? chosen[2] : untitled;
      const base=name;
      for (let i=2;list.some(p=>p.name===name);i++) name=base+' '+i;
      openProject({id:uid(),name,pristine:true,nodes:baseline(id || '',true)});
    }
    // View changes should not change project revision or interfere with other tabs.
    function saveView() {
      clearTimeout(viewTimer);
      if (!revision || events.signal.aborted) return;
      try {
        sessionStorage.setItem(prefix+projectId+'.view', JSON.stringify({
          revision, view, autoFit, selected, selection:[...selection], w:root.clientWidth, h:root.clientHeight
        }));
      } catch {}
    }
    function queueView(){clearTimeout(viewTimer);viewTimer=setTimeout(saveView,180)}
    function loadView(p) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(prefix+p.id+'.view'));
        if (!saved || saved.revision!==p.revision) return;
        selection = new Set(nodes.filter(n=>saved.selection.includes(n.key)).map(n=>n.key));
        selected = selection.has(saved.selected)?saved.selected:null;
        if (!saved.autoFit && saved.w>0 && saved.h>0 && compact(saved.w,saved.h)===mobile &&
            [saved.view.x,saved.view.y,saved.view.z].every(Number.isFinite) && saved.view.z>=.01 && saved.view.z<=2.5){
          autoFit=false;
          // The companion panel is mounted after the canvas. Restore the same
          // world point under the centre while its available width settles.
          view.z=saved.view.z;
          view.x=saved.view.x+(root.clientWidth-saved.w)/2;
          view.y=saved.view.y+(root.clientHeight-saved.h)/2;
        }
      } catch {}
    }
    const previous=read(stored(activeKey));
    const resumeDraft = previous && draft?.workspace===workspace && draft.id===previous.id && previous.revision===draft.revision &&
      (!config.selectedId || (draft.source===config.selectedId && (draft.handoff || draft.incoming?.prompt===initialText)) || draft.en!==en);
    if (previous && (!config.selectedId || resumeDraft)) {
      applyRecord(previous);
      loadView(previous);
      if(resumeDraft){selected=draft.selected; selection=new Set(draft.selection)}
      if (resumeDraft && draft.mobile===mobile) {
        undo.push(...draft.undo); redo.push(...draft.redo);
        serial=Math.max(serial,draft.serial);
        if (draft.width===root.clientWidth && draft.height===root.clientHeight) {
          autoFit=draft.autoFit;
          Object.assign(view,draft.view);
        }
      }
    } else {
      titleBox.value=(config.title || config.brand || templates.find(x=>x[0]===defaultId)?.[2] || library.get(defaultId)?.name || untitled).slice(0,45);
    }
    const node = key => nodes.find(n => n.key === key);
    const card = key => cards.querySelector(`[data-bgx-node="${key}"]`);
    const keyOf = el => Number(el.closest('[data-bgx-node]')?.dataset.bgxNode);
    const snapshot = () => nodes.map(n => ({...n}));
    const sourceText = (key, type) => {
      const source = node(key);
      if (!source) return t('연결 안 됨', 'Not connected');
      return type === 'ref'
        ? (library.get(source.id)?.name || t('자료 없음', 'No media'))
        : (source.brief?.trim() || source.text.trim() || t('비어 있음', 'Empty'));
    };
    function notice(text, duration = 2400) {
      clearTimeout(timer);
      status.textContent = text;
      status.hidden = !text;
      if (duration) timer = setTimeout(() => { status.hidden = true; }, duration);
    }
    function historyButtons() {
      control('undo').disabled = !undo.length;
      control('redo').disabled = !redo.length;
    }
    const checkpoint = (keepView=false) => ({
      nodes:snapshot(), pristine, selected, selection:[...selection], mobile,
      view: keepView ? {...view,autoFit} : null
    });
    function remember(keepView=false) {
      dirty();
      undo.push(checkpoint(keepView));
      if (undo.length > 60) undo.shift();
      redo.length = 0;
      historyButtons();
    }
    function restore(from, to) {
      if (!from.length) return;
      const state = from.pop();
      to.push(checkpoint(!!state.view));
      nodes = state.nodes;
      pristine = state.pristine;
      selected = state.selected; selection = new Set(state.selection);
      if(pristine&&mobile!==state.mobile) resetBaseline(nodes);
      dirty();
      render();
      if(state.view && mobile===state.mobile){
        const {x,y,z} = state.view;
        autoFit=state.view.autoFit;
        Object.assign(view,{x,y,z});camera();
      }else if(mobile!==state.mobile)fit();
    }
    function select(key, keys) {
      selection = new Set(keys || (key ? [key] : []));
      selected = selection.has(key) ? key : [...selection].at(-1) || null;
      queueView();
      queueMicrotask(()=>{if(!events.signal.aborted)config.onContext?.()});
      cards.querySelectorAll('.bgx-node').forEach(el => {
        el.classList.toggle('bgx-selected', selection.has(keyOf(el)));
      });
      root.classList.toggle('bgx-multi',selection.size>1);
      control('arrange').disabled = nodes.length < 2;
    }
    function selectAll() {select(selected, nodes.map(n=>n.key))}
    const chosen = () => nodes.filter(n=>selection.has(n.key));
    function media(asset, parent) {
      const video = asset.type === 'video';
      const el = document.createElement(video ? 'video' : 'img');
      if (video) {
        el.muted = true;
        el.playsInline = true;
        el.preload = 'metadata';
      } else {
        el.alt = '';
        el.loading = 'lazy';
      }
      el.draggable = false;
      el.src = asset.src;
      parent.prepend(el);
    }

    // Ports on an output are inputs. Each accepts exactly one matching source.
    function socket(type, inbound) {
      const title = labels[type] + ' ' + (inbound ? t('입력', 'input') : t('출력', 'output'));
      return button('port', title, '<i></i>', `data-bgx-kind="${type}" class="bgx-port ${inbound ? 'bgx-in' : 'bgx-source'}"`);
    }
    function makeCard(n) {
      if(n.type==='out')shelf.normalize(n);
      const el = document.createElement('div');
      el.dataset.bgxNode = n.key;
      el.className = 'bgx-node bgx-' + n.type;
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', n.label ? labels[n.type]+' · '+n.label : labels[n.type]);
      el.dataset.axis = axis(n);
      const asset = library.get(n.id);
      const header = `<div class="bgx-head">${icon(n.type === 'ref' && asset?.type === 'video' ? 'video' : icons[n.type])}
        <strong></strong>${button('menu',labels.context,icon('dots'),'aria-haspopup="menu" aria-expanded="false"')}</div>`;
      if (n.type === 'ref') {
        el.innerHTML = header + button('choose', labels.choose, asset
          ? '<span><b></b>' + icon('swap') + '</span>'
          : icon('image') + (n.id ? t('자료 없음 · 소재 교체','Missing media · Replace') : t('사진을 올리거나 선택하세요','Upload or choose a photo')),
          'class="bgx-preview" aria-expanded="false"') + socket('ref', false);
        const preview = el.querySelector('.bgx-preview');
        preview.disabled = !assets.length && !config.onImport;
        const swap = document.createElement('button');
        swap.type='button'; swap.dataset.bgx='choose'; swap.className='bgx-change'; swap.setAttribute('aria-expanded','false');
        swap.innerHTML=icon('swap')+labels.choose;
        el.querySelector('.bgx-head strong').after(swap);
        if (asset) {
          media(asset, preview);
          preview.querySelector('b').textContent = asset.name;
        }
      } else if (n.type === 'prompt') {
        el.innerHTML = header + `<div class="bgx-text">
          <textarea data-bgx-copy="brief" aria-label="${t('장면 설명','Scene description')}" placeholder="${t('상상하는 장면을 적어 보세요','Describe the scene you imagine')}"></textarea>
          <div class="bgx-titles">
            <input maxlength="70" data-bgx-copy="text" aria-label="${t('화면 제목','On-screen title')}" placeholder="${t('화면 제목 (선택)','Title (optional)')}">
            <input maxlength="35" data-bgx-copy="brand" aria-label="${t('서명','Signature')}" placeholder="${t('서명 (선택)','Signature')}">
          </div></div>` + socket('prompt', false);
        for (const input of el.querySelectorAll('[data-bgx-copy]'))input.value=n[input.dataset.bgxCopy] || '';
        Prompt9.controls(el.querySelector('textarea'),el.querySelector('.bgx-head strong'),true);
      } else {
        const mode = type => button(type, labels[type], icon(type) + labels[type], `aria-pressed="${n.mode === type}"`);
        const row = type => `<div class="bgx-row" data-bgx-row="${type}">
          ${socket(type, true)}
          <span>${labels[type]}</span><b></b>
          ${n[type] ? tool('unplug', labels.unplug + ' · ' + labels[type]) : ''}
        </div>`;
        el.innerHTML = header + shelf.row(n) + `<div class="bgx-mode">${mode('image')}${mode('video')}
          <select aria-label="${t('화면 비율','Aspect ratio')}">${ratios.filter(r=>!ratios.some(x=>shelf.picked(n).ratio.includes(x))||shelf.picked(n).ratio.includes(r)).map(r=>'<option '+(r===n.ratio?'selected':'')+'>'+r+'</option>').join('')}</select>
          ${button('refresh',t('미리보기 새로고침','Refresh preview'),icon('refresh'))}</div>
          <div class="bgx-inputs">${row('ref')}${row('prompt')}</div>
          <div class="bgx-comps"></div>
          <div class="bgx-hint"></div>
          ${button('send',labels.send,labels.send + icon('open'))}`;
      }
      if(n.type==='out')el.querySelector('.bgx-head strong').insertAdjacentHTML('afterend',
        button('enlarge',t('크게 보기','Enlarge'),icon('fit')+t('크게 보기','Enlarge'),'class="bgx-change" aria-expanded="false"'));
      const title=el.querySelector('.bgx-head strong');
      title.textContent=nameOf(n);
      title.title=nameOf(n);
      el.style.left = n.x + 'px';
      el.style.top = n.y + 'px';
      return el;
    }
    function summaries() {
      for (const n of nodes.filter(n => n.type === 'out')) {
        card(n.key).querySelectorAll('.bgx-row').forEach(row => {
          const type = row.dataset.bgxRow;
          const b = row.querySelector('b');
          const source = node(n[type]);
          const label = source ? nameOf(source) : labels[type];
          row.querySelector('span').textContent=label;
          row.querySelector('span').title=label;
          const preview=sourceText(n[type], type);
          b.textContent = b.title = preview.length>160 ? preview.slice(0,160).replace(/[\uD800-\uDBFF]$/,'')+'…' : preview;
          row.classList.toggle('bgx-empty', !n[type]);
        });
      }
    }
    function recipe(n) {
      const copy = node(n.prompt);
      const controls=studioControls(n);
      if(n.mode!=='video'||!shelf.picked(n).audio)delete controls.requestAudio;
      return {...controls,id:node(n.ref)?.id || '',model:n.model,resolution:n.resolution,mode:n.mode,style:n.style,ratio:n.ratio,
        title:copy?.text.trim().replace(/\s+/g,' ') || '',brand:copy?.brand?.trim() || '',
        prompt:copy?.brief || '',duration:seconds(n.duration)};
    }
    function clearPreviews(out) {
      for (const [canvas, stop] of readers) if (!out || out.contains(canvas)) {
        stop(); readers.delete(canvas);
      }
    }
    const showStyles = settings => !!(settings.title || settings.brand);
    const addTextHint = t('제목이나 서명을 넣으면 글자 배치 3종을 비교할 수 있어요.','Add a title or credit to compare three layouts.');
    function paint(n) {
      const out=card(n.key);
      if(!out)return;
      clearPreviews(out);
      const settings=recipe(n),asset=library.get(settings.id);
      const hint=out.querySelector('.bgx-hint'), compare=showStyles(settings);
      hint.textContent=!asset ? t('소재를 연결하면 미리보기가 표시됩니다.','Connect media to preview.') :
        !n.prompt ? t('장면 설정 노드를 연결해 주세요.','Connect the scene node.') :
        compare ? t('글자 배치 미리보기 · 생성 전','Type layouts · Before generation') : addTextHint;
      out.querySelector('[data-bgx="send"]').disabled=!asset;
      out.querySelector('[data-bgx="enlarge"]').disabled=!asset;
      out.querySelector('[data-bgx="refresh"]').disabled=!asset;
      const comps=out.querySelector('.bgx-comps');
      comps.hidden=!asset;
      if(!asset)return;
      // The renderer varies only typography. Without copy show one clean preview.
      if(!comps.childElementCount || comps.classList.contains('bgx-single')===compare){
        comps.classList.toggle('bgx-single',!compare);
        comps.innerHTML=compare ? styles.map((style,i)=>button('variant',layouts[i],
          '<canvas></canvas><span>'+String.fromCharCode(65+i)+' · '+layouts[i]+'</span>',
          'data-bgx-style="'+style+'"')).join('') :
          button('single',t('미리보기 확대','Enlarge preview'),'<canvas></canvas>');
      }
      const ratio=n.ratio.replace(':','/');
      comps.querySelectorAll('button').forEach(b=>{
        const style=b.dataset.bgxStyle||n.style,selected=style===n.style;
        if(compare)b.setAttribute('aria-pressed',String(selected));
        const canvas=b.querySelector('canvas');
        canvas.style.aspectRatio=ratio;
        canvas.onerror=()=>{ hint.textContent=t('소재를 다시 선택해 주세요.','Choose the media again.'); };
        const stop=window.BotoRender.preview(canvas,{...settings,style,src:asset.src,type:asset.type,
          motion:selected && n.mode==='video',duration:settings.duration});
        readers.set(canvas,stop);
      });
    }
    function render() {
      clearTimeout(previewTimer); clearPreviews();
      const active = root.contains(document.activeElement);
      closePanel();
      pending = edit = null;
      notice('');
      root.classList.toggle('bgx-compact', mobile);
      root.classList.toggle('bgx-short',short);
      cards.replaceChildren(...nodes.map(makeCard));
      summaries();
      nodes.filter(n=>n.type==='out').forEach(paint);
      historyButtons();
      select(selected,selection.has(selected)?selection:undefined);
      draw();
      if (active && !root.contains(document.activeElement)) root.focus({preventScroll: true});
      if (!nodes.length) notice(t('노드를 추가해 시작하세요.', 'Add a node to start.'), 0);
    }
    function point(event) {
      const rect = root.getBoundingClientRect();
      return {x: event.clientX - rect.left, y: event.clientY - rect.top};
    }
    const local = p => ({x: (p.x - view.x) / view.z, y: (p.y - view.y) / view.z});
    function center(el) {
      const rect = el.getBoundingClientRect();
      return local(point({clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2}));
    }
    function curve(a, b, kind) {
      // A narrow viewport parks the wires in two lanes to the right of the cards.
      const side = mobile && Math.abs(a.x - b.x) < 100;
      const d = side ? (kind === 'ref' ? 64 : 34) : clamp(Math.abs(a.x - b.x) * .53, 54, 260);
      const mid = side ? Math.max(a.x, b.x) + d : a.x + d;
      const end = side ? mid : b.x + (mobile ? d : -d);
      return `M${a.x},${a.y} C${mid},${a.y} ${end},${b.y} ${b.x},${b.y}`;
    }
    // When the output has been moved to the left of the source, route the
    // connection through the gap between the cards or around their far edge.
    function connection(source, target, type) {
      const a = center(source), b = center(target);
      const from = node(keyOf(source)), to = node(keyOf(target));
      if (axis(from)==='vertical' || axis(to)==='vertical') {
        const d = clamp(Math.abs(a.y-b.y)*.5,40,230);
        const step = clamp(Math.abs(a.x-b.x)*.5,40,230);
        const first = axis(from)==='vertical' ? [a.x,a.y+d] : [a.x+step,a.y];
        const second = axis(to)==='vertical' ? [b.x,b.y-d] : [b.x+(axis(to)==='stack'?step:-step),b.y];
        if(axis(from)==='vertical' && axis(to)==='vertical' && b.y<=a.y){
          const away = a.x < b.x
            ? Math.min(from.x,to.x)-36 : Math.max(from.x+card(from.key).offsetWidth,to.x+card(to.key).offsetWidth)+36;
          return 'M'+a.x+','+a.y+'v24H'+away+'V'+(b.y-24)+'H'+b.x+'V'+b.y;
        }
        return 'M'+a.x+','+a.y+' C'+first.join(',')+' '+second.join(',')+' '+b.x+','+b.y;
      }
      if (axis(to)==='stack') return curve(a, b, type);
      if (b.x >= a.x + 40) {
        const d = clamp((b.x-a.x)*.53,48,260);
        return 'M'+a.x+','+a.y+' C'+(a.x+d)+','+a.y+' '+(b.x-d)+','+b.y+' '+b.x+','+b.y;
      }
      const endA = from.y + card(from.key).offsetHeight, endB = to.y + card(to.key).offsetHeight;
      const margin = type === 'ref' ? 36 : 22;
      const upper = Math.min(from.y, to.y) - margin, lower = Math.max(endA, endB) + margin;
      const lane = endA < to.y ? (endA + to.y) / 2 : endB < from.y ? (endB + from.y) / 2 :
        a.y + b.y < upper + lower ? upper : lower;
      const x = a.x + margin, y = b.x - margin;
      const radius = Math.min(14, Math.abs(x - y) / 2);
      const ra = Math.sign(lane - a.y) * radius, rb = Math.sign(lane - b.y) * radius;
      return `M${a.x},${a.y} H${x-radius} Q${x},${a.y} ${x},${a.y+ra}
        V${lane-ra} Q${x},${lane} ${x-radius},${lane} H${y+radius}
        Q${y},${lane} ${y},${lane-rb} V${b.y+rb} Q${y},${b.y} ${y+radius},${b.y} H${b.x}`;
    }
    const eligible = (a, b) => a && b && a.dataset.bgxKind === b.dataset.bgxKind &&
      a.classList.contains('bgx-in') !== b.classList.contains('bgx-in');
    function draw(cursor) {
      const segments = [];
      const ports = [...cards.querySelectorAll('.bgx-port')];
      for (const p of ports) {
        p.classList.remove('bgx-linked');
        p.classList.toggle('bgx-target', !!eligible(pending, p) || pending === p);
        p.setAttribute('aria-pressed', String(pending === p));
      }
      for (const n of nodes.filter(n => n.type === 'out')) {
        for (const type of ['ref', 'prompt']) {
          if (!n[type]) continue;
          const a = card(n[type]).querySelector('.bgx-source');
          const b = card(n.key).querySelector(`[data-bgx-kind="${type}"]`);
          a.classList.add('bgx-linked');
          b.classList.add('bgx-linked');
          const d = connection(a, b, type);
          segments.push(`<g data-bgx-wire="${n.key}" data-bgx-kind="${type}">
            <title>${labels.unplug} · ${labels[type]}</title>
            <path class="bgx-band" d="${d}"/><path class="bgx-line" d="${d}"/></g>`);
        }
      }
      if (pending && cursor) {
        const at = center(pending), type = pending.dataset.bgxKind;
        const d = pending.classList.contains('bgx-in') ? curve(cursor, at, type) : curve(at, cursor, type);
        segments.push(`<path class="bgx-ghost" d="${d}"/>`);
      }
      wires.innerHTML = segments.join('');
    }
    function camera() {
      const {x, y, z} = view;
      world.style.transform = `translate(${x}px,${y}px) scale(${z})`;
      const pitch = 24 * z * (z < .6 ? 2 : 1);
      root.style.backgroundSize = `${pitch}px ${pitch}px`;
      root.style.backgroundPosition = `${x}px ${y}px`;
      control('reset').textContent = Math.round(z * 100) + '%';
      queueView();
    }
    function zoom(z, at = {x: root.clientWidth / 2, y: root.clientHeight / 2}) {
      const p = local(at);
      autoFit = false;
      view.z = clamp(z, .01, 2.5);
      view.x = at.x - p.x * view.z;
      view.y = at.y - p.y * view.z;
      camera();
    }
    const measure = n => {
      const el=card(n.key);
      return {x:n.x, y:n.y, w:el.offsetWidth, h:el.offsetHeight};
    };
    function bounds(list){
      const x=Math.min(...list.map(n=>n.x)),y=Math.min(...list.map(n=>n.y));
      return {x,y,w:Math.max(...list.map(n=>n.x+n.w))-x,h:Math.max(...list.map(n=>n.y+n.h))-y};
    }
    function fit(overview=false, list=nodes) {
      autoFit = list===nodes;
      const w = root.clientWidth, h = root.clientHeight;
      if (!w || !h || !list.length) return;
      const {x:left,y:top,w:width,h:height}=bounds(list.map(measure));
      const extra = list.some(n=>axis(n)==='stack') ? 52 : 0;
      const padding = mobile ? 12 : 30;
      const bars = find('.bgx-top').offsetTop+find('.bgx-top').offsetHeight+(short?6:10);
      view.z = Math.max(.01, Math.min((w-padding*2)/(width+extra),(h-2*bars)/height, list===nodes?1.05:1.25));
      view.x = Math.round((w-(width+extra)*view.z)/2-left*view.z);
      view.y = Math.round((h-height*view.z)/2-top*view.z);
      if(!overview && pristine && nodes.length===3 && view.z < (short ? .69 : mobile ? .77 : .84)) {
        const out=activeOutput();
        if(out) {
          const narrow=mobile||w<610;
          view.z=narrow?Math.min(mobile&&h<600?.88:.92,(w-18)/card(out.key).offsetWidth):Math.min(.91,(w-42)/width);
          view.x=Math.round(narrow?(w-card(out.key).offsetWidth*view.z)/2-out.x*view.z:(w-width*view.z)/2-left*view.z);
          const topMost=bars-top*view.z, bottomMost=h-bars-(height+top)*view.z;
          view.y=Math.round(mobile?topMost:topMost<bottomMost?(topMost+bottomMost)/2:Math.min(topMost,h-bars-(out.y+160)*view.z));
        }
      }
      camera();
    }
    // Find the closest empty rectangle without moving any other nodes. This works
    // in board coordinates so insertion also follows the pointer after zooming.
    function place(group, obstacles, target){
      const area=bounds(group), horizontal=88, vertical=38;
      const start={x:target.x-area.w/2,y:target.y-area.h/2};
      const candidates=[start];
      for(const o of obstacles){
        for(const x of [o.x-area.w-horizontal,o.x+o.w+horizontal])
          candidates.push({x,y:start.y},{x,y:o.y});
        for(const y of [o.y-area.h-vertical,o.y+o.h+vertical])
          candidates.push({x:start.x,y},{x:o.x,y});
      }
      const score=p=>Math.hypot(p.x-start.x,p.y-start.y);
      const best=candidates.sort((a,b)=>score(a)-score(b)).find(p=>obstacles.every(o=>
        p.x>=o.x+o.w+32 || p.x+area.w+32<=o.x || p.y>=o.y+o.h+24 || p.y+area.h+24<=o.y));
      for(const n of group){n.x+=best.x-area.x;n.y+=best.y-area.y}
    }
    function reveal(list) {
      if(nodes.length===1)return fit();
      const {x,y,w,h}=bounds(list.map(measure));
      const W=root.clientWidth,H=root.clientHeight;
      const pad=find('.bgx-top').offsetTop+find('.bgx-top').offsetHeight+10;
      if(list.length>1&&(w*view.z>W-24||h*view.z>H-2*pad))return fit(true,list);
      autoFit = false;
      const shift = (origin, start, size, canvas, pad) => {
        const min = pad - start * view.z, max = canvas - pad - (start + size) * view.z;
        return min <= max ? clamp(origin, min, max) : (min + max) / 2;
      };
      view.x = shift(view.x, x,w,W,20);
      view.y = shift(view.y, y,h,H,pad);
      camera();
    }
    function limit(count=1){
      if(nodes.length+count<=64)return false;
      notice(t('한 프로젝트에는 노드를 64개까지 추가할 수 있습니다.','Up to 64 nodes per project.'));
      return true;
    }
    function add(kind, target, origin) {
      if (limit())return;
      const type = kind==='video'||kind==='image' ? 'out' : kind;
      if(!types.includes(type))return;
      remember(true);
      pristine = false;
      const n = {key:++serial, type, x:0,y:0};
      if(type==='ref')n.id = defaultId;
      if(type==='prompt')Object.assign(n,{text:'',brand:'',brief:''});
      if(type==='out')Object.assign(n,{ref:null,prompt:null,mode:kind==='video'?'video':'image',style:'clean',ratio:'16:9',duration:5});
      const inherited = origin || node(selected);
      if(inherited?.axis)n.axis=inherited.axis;
      if(origin){
        if(origin.type==='out')origin[type]=n.key;
        else n[origin.type]=origin.key;
      }
      const fresh = makeCard(n);
      cards.append(fresh);
      const box=measure(n), anchorBox=inherited&&measure(inherited);
      if(!target && anchorBox){
        const b=anchorBox;
        const vertical=axis(inherited)==='vertical';
        if(origin) {
          const forward = type==='out';
          target = vertical ? {x:b.x+b.w/2,y:forward?b.y+b.h+92+box.h/2:b.y-92-box.h/2} :
            {x:forward?b.x+b.w+110+box.w/2:b.x-110-box.w/2, y:b.y+b.h/2};
        }else target = {x:b.x+box.w/2,y:b.y+b.h+38+box.h/2};
      }
      place([box], nodes.map(measure), target || local({x:root.clientWidth/2,y:root.clientHeight/2}));
      n.x=box.x;n.y=box.y;
      nodes.push(n);
      selected = n.key;
      render();
      reveal([n]);
    }
    function copyNodes(){
      if (!selection.size)return;
      clipboard={projectId,items:chosen().map(n=>({...n,...measure(n)}))};
    }
    function duplicate(items, target, sameProject=true) {
      if (!items?.length || limit(items.length))return;
      remember(true);
      pristine=false;
      const ids=new Map(items.map(n=>[n.key,++serial]));
      const group=items.map(n=>({...n,key:ids.get(n.key)}));
      for(const n of group){
        if(n.type==='out')for(const k of ['ref','prompt']){
          n[k]=ids.get(n[k]) || (sameProject&&node(n[k])?.type===k ? n[k] : null);
        }
        if(n.label)n.label=n.label.slice(0,52)+t(' 복사본',' copy');
      }
      const box=bounds(group);
      place(group, nodes.map(measure),target||{x:box.x+box.w/2,y:box.y+box.h*1.5+38});
      for(const n of group){delete n.w;delete n.h}
      nodes.push(...group);
      selection = new Set(ids.values());selected=ids.get(selected)||group[0].key;
      render(); reveal(group);
    }
    function remove(keys=selection) {
      if (!keys.size) return;
      remember(true);
      pristine = false;
      nodes = nodes.filter(n => !keys.has(n.key));
      for (const n of nodes) if(n.type==='out'){
        for(const k of ['ref','prompt'])if(keys.has(n[k]))n[k]=null;
      }
      selected = null;
      render();
    }
    function disconnect(){
      const affected=nodes.filter(n=>n.type==='out').flatMap(n=>['ref','prompt']
        .filter(k=>n[k]&&(selection.has(n.key)||selection.has(n[k]))).map(k=>[n,k]));
      if(!affected.length)return;
      remember();
      for(const [n,k] of affected)n[k]=null;
      render();
    }
    // Each weakly connected component remains intact. Shared inputs stay in a
    // single upstream lane and all dependent previews occupy a parallel lane.
    function arrange(direction, list=nodes){
      if(list.length<2)return;
      const vertical=direction==='vertical', chosenKeys=new Set(list.map(n=>n.key));
      const entries=new Map(list.map(n=>[n.key,{...measure(n),n,links:[]}]));
      for(const e of entries.values())if(e.n.type==='out'){
        for(const k of ['ref','prompt']){
          const other=entries.get(e.n[k]);
          if(other){ other.links.push(e); e.links.push(other) }
        }
      }
      const visited=new Set(), blocks=[];
      for(const first of entries.values()){
        if(visited.has(first))continue;
        const pending=[first], group=[];
        while(pending.length){
          const e=pending.shift();
          if(!visited.has(e)){visited.add(e);group.push(e);pending.push(...e.links)}
        }
        const sources=group.filter(e=>e.n.type!=='out');
        const outputs=group.filter(e=>e.n.type==='out');
        const lane=e=>vertical?e.h:e.w, across=e=>vertical?e.w:e.h;
        const span=items=>items.reduce((s,e)=>s+across(e)+36,0)-36;
        const extent=Math.max(span(sources),span(outputs));
        const inset=sources.length?Math.max(...sources.map(lane))+(vertical?100:120):0;
        for(const items of [sources,outputs]){
          let at=(extent-span(items))/2;
          for(const e of items){
            const offset=items===outputs ? inset : inset-(vertical?100:120)-lane(e);
            e.x=vertical?at:offset; e.y=vertical?offset:at;
            at+=across(e)+36;
          }
        }
        blocks.push({...bounds(group),group});
      }
      const gap=72, ideal=Math.max(...blocks.map(b=>b.w), Math.sqrt(blocks.reduce((s,b)=>s+(b.w+gap)*(b.h+gap),0)*root.clientWidth/Math.max(1,root.clientHeight)));
      let x=0,y=0,row=0;
      for(const b of blocks){
        if(x && x+b.w>ideal){x=0;y+=row+gap;row=0}
        for(const e of b.group){e.x+=x;e.y+=y}
        x+=b.w+gap;row=Math.max(row,b.h);
      }
      const area=bounds(list.map(measure)), group=[...entries.values()];
      place(group,nodes.filter(n=>!chosenKeys.has(n.key)).map(measure),{x:area.x+area.w/2,y:area.y+area.h/2});
      const changed=group.some(({n,x,y})=>Math.round(x)!==n.x||Math.round(y)!==n.y||n.axis!==direction);
      if(!changed)return fit(true,list);
      remember(true);pristine=false;
      for(const {n,x,y} of group){
        n.x=Math.round(x);n.y=Math.round(y);n.axis=direction;
        const el=card(n.key);
        el.style.left=n.x+'px';el.style.top=n.y+'px';el.dataset.axis=direction;
      }
      fit(true,list);draw();
      notice('');
    }
    function connect(key, type, source) {
      const out = node(key);
      if (out[type] === source) return cancelWire();
      remember();
      selected=key;
      out[type] = source;
      render();
    }
    function cancelWire() {
      if (!pending) return;
      pending = null;
      notice('');
      draw();
    }
    function wireTo(port) {
      if (port === pending) return cancelWire();
      if (eligible(pending, port)) {
        const inbound = port.classList.contains('bgx-in');
        return connect(keyOf(inbound ? port : pending), port.dataset.bgxKind, keyOf(inbound ? pending : port));
      }
      pending = port;
      const kind = labels[port.dataset.bgxKind];
      notice(t(kind + ' 연결점을 선택하세요.', 'Select the matching ' + kind.toLowerCase() + ' port.'), 0);
      draw();
    }

    function detail(n) {
      const settings=recipe(n),asset=library.get(settings.id);
      clearPreviews(panel);
      const surface=panel.querySelector('canvas');
      for(const b of panel.querySelectorAll('[data-bgx-style]'))b.setAttribute('aria-pressed',String(b.dataset.bgxStyle===n.style));
      if(asset)readers.set(surface,window.BotoRender.preview(surface,{...settings,type:asset.type,src:asset.src,
        motion:n.mode==='video',duration:settings.duration}));
    }
    function closePanel() {
      clearPreviews(panel);
      if (panel.contains(document.activeElement)) (anchor||root).focus({preventScroll: true});
      anchor?.setAttribute('aria-expanded', 'false');
      anchor = menuAt = null;
      panel.removeAttribute('role');panel.removeAttribute('aria-label');
      panel.hidden = true;
      panel.replaceChildren();
    }
    function menuItem(action, label, image, binding='',disabled=false) {
      return button(action,label,icon(image)+'<span>'+label+'</span>'+(binding?'<kbd>'+binding+'</kbd>':''),
        'role="menuitem" tabindex="-1"'+(disabled?' disabled':''));
    }
    const hr='<hr>';
    const heading=text=>'<div class="bgx-caption">'+text+'</div>';
    function insertItems(origin, slot){
      const add=(kind,label,image)=>menuItem('new-'+kind,label,image,'',nodes.length>=64);
      const refs=add('ref',labels.ref,'image'), scenes=add('prompt',labels.prompt,'prompt');
      const outputs=add('out',t('이미지 미리보기','Image preview'),'image')+add('video',t('영상 미리보기','Video preview'),'video');
      if(!origin)return refs+scenes+outputs;
      if(origin.type!=='out')return outputs;
      return slot==='ref'?refs:slot==='prompt'?scenes:(origin.ref?'':refs)+(origin.prompt?'':scenes);
    }
    function layoutItems(partial) {
      const disabled=nodes.length<2;
      return heading(partial?t('선택한 노드 정리','Arrange selection'):labels.arrange)+
        menuItem('horizontal',labels.horizontal,'horizontal','',disabled)+
        menuItem('vertical',labels.vertical,'vertical','',disabled);
    }
    function positionPanel(p, above=false){
      panel.hidden=false;
      panel.scrollTop=0;
      const w=panel.offsetWidth,h=panel.offsetHeight, gap=9;
      const x=clamp(p.x, gap,root.clientWidth-w-gap);
      const y=clamp(above?p.y-h-7:p.y,gap,root.clientHeight-h-gap);
      panel.style.left=x+'px'; panel.style.top=y+'px';
    }
    function showContext(p, n, opts={}) {
      closePanel(); cancelWire();
      const {btn,origin,slot,edge,action}=opts;
      if(n)select(n.key,selection.has(n.key)?selection:[n.key]);
      else if(!btn && !origin && !edge && action!=='arrange')select(null);
      const count=selection.size, partial=count>1&&(!!n||action==='arrange');
      const title = edge?labels.unplug:origin?t('노드 추가 및 연결','Add and connect'):n?
        count>1?t('노드 '+count+'개 선택',count+' selected'):labels[n.type]:
        action==='arrange'?labels.arrange:labels.add;
      menuAt={target:!btn&&action!=='extend'?local(p):null,origin,edge,partial};
      if(btn){anchor=btn;anchor.setAttribute('aria-expanded','true')}
      panel.className='bgx-panel bgx-context bgx-menu-'+(action||(n?'node':'canvas'));
      panel.setAttribute('role','menu');
      panel.setAttribute('aria-label',title);
      const paste=()=>menuItem('paste',labels.paste,'paste',cmd+'V',!clipboard?.items.length);
      if(edge){
        panel.innerHTML=menuItem('cut-wire',labels.unplug+' · '+labels[edge.dataset.bgxKind],'unplug');
      }else if(action==='arrange'){
        panel.innerHTML=layoutItems(partial);
        if(partial&&count<nodes.length)panel.innerHTML+=hr+menuItem('arrange-all',labels.arrange,'arrange');
      }else if(origin){
        panel.innerHTML=heading(title)+insertItems(origin,slot);
      }else if(n){
        const removable=nodes.some(o=>o.type==='out'&&['ref','prompt'].some(k=>o[k]&&(selection.has(o.key)||selection.has(o[k]))));
        let tools='';
        if(!partial){
          if(n.type==='out'&&n.ref&&library.has(node(n.ref)?.id))tools+=menuItem('send-current',labels.send,'open');
          if(n.type==='ref')tools+=menuItem('change-current',labels.choose,'swap');
          if(n.type==='prompt')tools+=menuItem('edit-current',t('장면 설명 편집','Edit scene'),'prompt');
          if(n.type!=='out'||!n.ref||!n.prompt)tools+=menuItem('extend',t('노드 추가 및 연결','Add and connect'),'link');
          tools+=menuItem('rename',labels.rename,'rename','F2');
        }
        if(!partial&&removable)tools+=menuItem('linked',t('연결된 노드 정리','Arrange linked nodes'),'arrange');
        panel.innerHTML=heading(title)+tools+menuItem('focus',labels.focus,'fit','⇧ F')+hr+
          menuItem('copy',t('복사','Copy'),'copy',cmd+'C')+
          menuItem('clone',labels.duplicate,'duplicate',cmd+'D',count+nodes.length>64)+
          (removable?menuItem('disconnect',labels.unplug,'unplug'):'')+
          (partial?hr+layoutItems(true):'')+hr+menuItem('remove',partial?t('선택 삭제','Delete selection'):labels.remove,'remove','⌫');
      }else{
        panel.innerHTML=heading(title)+insertItems()+
          (action==='add'? '':hr+paste()+menuItem('all',labels.all,'marquee',cmd+'A',!nodes.length)+
          menuItem('overview',t('전체 보기','Fit to view'),'fit','F',!nodes.length)+hr+layoutItems(false));
      }
      positionPanel(p, !!btn?.closest('.bgx-bottom'));
      panel.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
    }
    function rename(n){
      if(!n)return;
      closePanel();
      const rect=card(n.key).querySelector('.bgx-head').getBoundingClientRect();
      const p=point({clientX:rect.left,clientY:rect.bottom});
      panel.className='bgx-panel bgx-rename';
      panel.innerHTML='<label>'+labels.rename+'<input maxlength="64" autocomplete="off"></label><div>'+
        button('dismiss',t('취소','Cancel'),t('취소','Cancel'))+button('confirm-name',t('적용','Apply'),t('적용','Apply'))+'</div>';
      const input=panel.querySelector('input');
      input.value=nameOf(n);input.placeholder=labels[n.type];
      positionPanel(p);input.focus({preventScroll:true});input.select();
    }
    function confirmName(){
      const n=node(selected), title=panel.querySelector('input').value.trim();
      closePanel();
      if(!n||nameOf(n)===title)return;
      remember();
      if(!title||title===labels[n.type])delete n.label;
      else n.label=title;
      render();
    }
    function showPanel(btn) {
      const same = anchor === btn;
      closePanel();
      if (same) return;
      const action = btn.dataset.bgx;
      if(['arrange','add','menu'].includes(action)){
        const rect=btn.getBoundingClientRect();
        return showContext(point({clientX:rect.left,clientY:action==='menu'?rect.bottom:rect.top}),
          node(keyOf(btn)),{action,btn});
      }
      anchor = btn;
      anchor.setAttribute('aria-expanded', 'true');
      panel.className = 'bgx-panel bgx-menu-' + action;
      if(action==='enlarge'){
        panel.innerHTML='<div class="bgx-head"><strong>'+labels.out+'</strong>'+button('dismiss',t('닫기','Close'),icon('close'))+'</div>'+
          '<canvas></canvas><div class="bgx-choices">'+styles.map((style,i)=>button('choose-detail',layouts[i],String.fromCharCode(65+i)+' · '+layouts[i],'data-bgx-style="'+style+'"')).join('')+'</div>'+
          button('detail-send',labels.send,labels.send+icon('open'));
        const current=node(keyOf(btn));
        if(!showStyles(recipe(current))){
          const row=panel.querySelector('.bgx-choices');
          row.className='bgx-hint';
          row.textContent=current.prompt?addTextHint:t('장면 설정을 연결하면 제목을 추가할 수 있어요.','Connect a scene to add a title.');
        }
        detail(current);
      } else if(action==='projects'){
        panel.innerHTML='<strong>'+projectMenu+'</strong><div class="bgx-manage">'+
            button('create',t('새 작업','New project'),icon('add')+t('새 작업','New'))+
            button('duplicate',t('복제','Duplicate'),icon('duplicate')+t('복제','Duplicate'))+
            button('delete',t('프로젝트 삭제','Delete project'),icon('remove')+t('삭제','Delete'))+'</div>';
        const items=records();
        const findBar=document.createElement('div');
        findBar.className='project11';
        findBar.innerHTML='<input type="search" maxlength="85" aria-label="'+t('캔버스 검색','Search canvases')+'" placeholder="'+t('캔버스 검색','Search canvases')+'"><select aria-label="'+t('정렬','Sort')+'"><option value="recent">'+t('최근 수정','Recently edited')+'</option><option value="name">'+t('이름순','Name')+'</option></select>';
        panel.append(findBar);
        const projectRows=[];
        for (const item of items){
          const b=document.createElement('button');
          b.dataset.bgx='reopen'; b.dataset.bgxId=item.id;
          b.setAttribute('aria-pressed',String(item.id===projectId));
          b.innerHTML='<span></span><small></small>';
          b.querySelector('span').textContent=item.name;
          b.querySelector('small').textContent=item.id===projectId?t('사용 중','Current'):new Date(item.time).toLocaleDateString(en?'en-US':'ko-KR');
          const asset=library.get(item.nodes.find(n=>n.type==='ref')?.id);
          if(asset)media(asset,b);
          projectRows.push({b,item});panel.append(b);
        }
        const tip=document.createElement('p');
        tip.textContent=t('프로젝트는 이 브라우저에 저장됩니다. 소재는 보관함에서 불러옵니다.','Projects stay in this browser. Media comes from your library.');
        panel.append(tip);
        const q=findBar.querySelector('input'),sort=findBar.querySelector('select'),note=tip.textContent;
        const filterProjects=()=>{
          const term=q.value.toLocaleLowerCase().normalize('NFC').trim();
          const found=projectRows.filter(({b,item})=>{
            const hit=item.name.toLocaleLowerCase().normalize('NFC').includes(term);
            b.hidden=!hit;return hit
          });
          if(sort.value==='name')found.sort((a,b)=>a.item.name.localeCompare(b.item.name,en?'en':'ko',{numeric:true}));
          for(const {b} of found)panel.insertBefore(b,tip);
          tip.textContent=found.length?note:t('일치하는 캔버스가 없습니다.','No matching canvases.');
        };
        q.oninput=sort.onchange=filterProjects;
        q.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'){e.preventDefault();panel.querySelector('[data-bgx=reopen]:not([hidden])')?.click()}};
      } else if(action==='templates'){
        panel.innerHTML='<strong>'+t('새 프로젝트로 시작','Start a new project')+'</strong>';
        templates.forEach(([id,name,title],i)=>{
          const btn=document.createElement('button');
          btn.dataset.bgx='template'; btn.dataset.bgxId=id;
          btn.innerHTML='<span><b>'+name+'</b><small>'+title+'</small></span>'+icon('open');
          media(library.get(id),btn);
          panel.append(btn);
        });
      } else if (action === 'choose') {
        const current = node(keyOf(btn));
        if(config.onImport)panel.innerHTML=button('upload',t('내 사진 올리기','Upload a photo'),icon('upload')+t('내 사진 올리기','Upload a photo'));
        for (const [idx, asset] of assets.entries()) {
          const item = document.createElement('button');
          item.type = 'button';
          item.dataset.bgx = 'asset';
          item.dataset.bgxIdx = idx;
          item.setAttribute('aria-pressed', String(asset.id === current.id));
          item.innerHTML = '<span></span>' + (current.id === asset.id ? icon('check') : icon(asset.type === 'video' ? 'video' : 'image'));
          item.querySelector('span').textContent = asset.name;
          media(asset, item);
          panel.append(item);
        }
      } else {
        const help = [
          t('이름을 눌러 바꾸고, 폴더에서 프로젝트를 열거나 복제하세요.','Rename at the top. Open or duplicate via the folder.'),
          t('레퍼런스와 장면 설정을 연결하고 원하는 구도를 스튜디오에서 열어 보세요.','Connect a reference and scene. Choose a layout to open in Studio.'),
          t('제목과 서명은 미리보기에 표시됩니다. 장면 설명은 제작 설정으로 전달됩니다. 외부 API나 결제는 사용하지 않습니다.','Titles and signatures appear in the preview. Scene descriptions are saved as settings. No external API or charges.'),
          t('빈 곳을 우클릭하거나 두 번 눌러 노드를 추가하세요. 휴대폰에서는 길게 누르세요.','Right-click or double-click empty space to add a node. Touch and hold on mobile.'),
          t('노드 제목을 끌어 이동하고 두 번 눌러 확대하세요. 노드 메뉴 또는 F2로 이름을 바꿉니다.', 'Drag a header to move. Double-click to focus. Rename with F2 or the node menu.'),
          t('Shift를 누른 채 클릭하거나 드래그해 여러 노드를 선택하세요. 휴대폰은 점선 상자 도구를 쓰세요.','Shift-click or Shift-drag to select multiple nodes. On mobile use the box selection tool.'),
          t('왼쪽 아래 캔버스 정리에서 가로·세로 방향을 고르세요. 여러 노드를 선택하면 선택 영역만 정렬됩니다.','Choose horizontal or vertical layout at bottom left. A multi-selection restricts the layout to those nodes.'),
          t('연결점을 빈 곳에 끌어 놓으면 연결된 새 노드를 만들 수 있습니다.','Drag a port to empty space to add a connected node.'),
          t('양쪽 연결점을 차례로 누르거나 한쪽에서 다른 쪽으로 드래그하세요.', 'Tap two matching ports or drag between them.'),
          t('연결선을 누르면 연결이 끊어집니다.', 'Tap a wire to disconnect it.'),
          t('빈 곳을 드래그해 이동하세요. 휠이나 두 손가락으로 확대하거나 축소하세요.', 'Drag the background to pan. Scroll or pinch to zoom.'),
          t('선택한 노드는 Delete로 삭제하고 Esc로 선택을 취소하세요.', 'Delete removes a selected node. Esc clears the selection.')
        ];
        panel.innerHTML = `<strong>${labels.help}</strong><ul>${help.map(line => '<li>' + line + '</li>').join('')}</ul>`;
      }
      panel.hidden = false;
      const rect = btn.getBoundingClientRect();
      const at = point({clientX: rect.left, clientY: rect.top});
      const x = action === 'help' ? at.x + rect.width - panel.offsetWidth : at.x;
      let y = at.y + rect.height + 10;
      if (action === 'help' || y + panel.offsetHeight > root.clientHeight - 12) y = at.y - 10 - panel.offsetHeight;
      panel.style.left = clamp(x, 12, root.clientWidth - panel.offsetWidth - 12) + 'px';
      panel.style.top = clamp(y, 12, root.clientHeight - panel.offsetHeight - 12) + 'px';
      if(action==='enlarge'){
        panel.style.left=Math.round((root.clientWidth-panel.offsetWidth)/2)+'px';
        panel.style.top=Math.round((root.clientHeight-panel.offsetHeight)/2)+'px';
      }
      const focus = action==='projects'?panel.querySelector('input'):action==='choose'?panel.querySelector('button'):panel.querySelector('[aria-pressed="true"]') || panel.querySelector('button');
      if (focus) {
        focus.focus({preventScroll: true});
        panel.scrollTop = action==='projects'||action==='choose'?0:focus.offsetTop - (panel.clientHeight - focus.offsetHeight) / 2;
      }
    }
    function toolState() {
      root.classList.toggle('bgx-panning', hand || space);
      root.classList.toggle('bgx-box-mode',boxMode&&!space);
      control('marquee').setAttribute('aria-pressed', String(boxMode&&!space));
      control('cursor').setAttribute('aria-pressed', String(!hand && !space && !boxMode));
      control('hand').setAttribute('aria-pressed', String(hand || space));
    }
    function changeMode(n, mode) {
      if (n.mode === mode) return;
      remember();
      n.mode = mode;
      n.model='';n.resolution='';selected=n.key;shelf.normalize(n);render();
    }
    function send(n) {
      const packet=recipe(n);
      if(!library.has(packet.id))return notice(t('소재를 먼저 연결해 주세요.','Connect a reference first.'));
      handoff = packet;
      try { config.onSend?.(packet); }
      finally { handoff = null; }
    }
    const picker=find('[data-bgx-file]');
    let uploadTarget,uploadSequence=0;
    async function replacePhoto(f,ref) {
      const token=++uploadSequence;
      const message=(ko,english)=>notice(t(ko,english));
      if(!ref||!config.onImport||!f)return;
      if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>25*1024*1024)
        return message('25MB 이하의 JPG, PNG, WebP 사진을 골라 주세요.','Choose JPG, PNG or WebP up to 25 MB.');
      const url=URL.createObjectURL(f);
      try {
        const img=new Image();
        img.src=url;
        await img.decode();
        if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>55000000)throw Error();
        if(events.signal.aborted||token!==uploadSequence||!nodes.includes(ref))return;
        const imported=await config.onImport(f);
        if(events.signal.aborted||!imported?.id)return;
        assets.unshift(imported); library.set(imported.id,imported);
        if(token!==uploadSequence||!nodes.includes(ref))return;
        remember(); ref.id=imported.id; render(); save();
      } catch {message('사진을 불러올 수 없습니다.','Could not load this photo.');}
      finally { URL.revokeObjectURL(url); }
    }
    listen(picker,'change',()=>replacePhoto(picker.files[0],uploadTarget));
    listen(root,'dragover',e=>{if(e.dataTransfer.types.includes('Files')){ e.preventDefault(); e.stopPropagation(); }});
    listen(root,'drop',e=>{
      e.preventDefault();e.stopPropagation();
      const target=node(keyOf(e.target));
      const ref=target?.type==='ref'?target:target?.type==='out'?node(target.ref):
        node(selected)?.type==='ref'?node(selected):node(activeOutput()?.ref)||nodes.find(n=>n.type==='ref');
      if(target?.type==='out'&&!ref)return notice(t('이 미리보기에 레퍼런스를 먼저 연결하세요.','Connect a reference to this preview first.'));
      if(ref)replacePhoto(e.dataTransfer.files[0],ref);
      else notice(t('레퍼런스 노드를 추가해 주세요.','Add a reference node first.'));
    });
    let lastHeader;
    function focusNode(n){
      const el=card(n.key),w=root.clientWidth,h=root.clientHeight;
      autoFit=false;
      view.z=Math.min(1.25,(w-28)/el.offsetWidth);
      view.x=Math.round((w-el.offsetWidth*view.z)/2-view.z*n.x);
      view.y=Math.round(Math.max(find('.bgx-top').offsetTop+find('.bgx-top').offsetHeight+8,(h-el.offsetHeight*view.z)/2)-view.z*n.y);
      select(n.key);camera();
    }
    listen(root,'change', e=>{
      if(e.target.tagName==='SELECT'){
        const n=node(keyOf(e.target)); if(!n)return;remember();
        if(e.target.hasAttribute('data-bgx-res'))n.resolution=e.target.value;
        else n.ratio=e.target.value;
        select(n.key);paint(n);dirty();
      }
    });
    listen(root, 'click', e => {
      const btn = e.target.closest('[data-bgx]');
      if (!btn || btn.disabled) return;
      const action = btn.dataset.bgx;
      const n = node(keyOf(btn));
      if(drag)return;
      if(n?.type==='out'&&selected!==n.key&&action!=='menu')select(n.key);
      if(action==='models'){select(n.key);config.onModel?.();return}
      if (action === 'port') {
        if (e.detail === 0) wireTo(btn);
        return;
      }
      if(action==='choose-detail'||action==='detail-send'){
        const out=node(keyOf(anchor));
        if(action==='detail-send')return send(out);
        if(out.style!==btn.dataset.bgxStyle){
          remember();out.style=btn.dataset.bgxStyle;paint(out);detail(out);
        }
        return;
      }
      if (['add','arrange','menu','help','choose','projects','templates','enlarge'].includes(action)) {
        if(saveTimer && (action==='projects'||action==='templates')) save();
        return showPanel(btn);
      }
      if(action==='upload'){
        uploadTarget=node(keyOf(anchor)); closePanel();picker.value='';picker.click();return;
      }
      if (action === 'asset') {
        const ref = node(keyOf(anchor));
        const asset = assets[Number(btn.dataset.bgxIdx)];
        if (ref.id !== asset.id) {
          remember();
          ++uploadSequence; ref.id = asset.id;
          render();
        } else closePanel();
        return;
      }
      if(action==='confirm-name')return confirmName();
      const ctx=menuAt, current=node(selected), popup=panel.contains(btn)?{x:panel.offsetLeft,y:panel.offsetTop}:null;
      closePanel();
      if (action.startsWith('new-')) return add(action.slice(4),ctx?.target,ctx?.origin);
      switch (action) {
        case 'overview':return fit(true);
        case 'all':return selectAll();
        case 'rename':return rename(current);
        case 'change-current':return card(selected).querySelector('[data-bgx=choose]').click();
        case 'edit-current':return card(selected).querySelector('.p9-expand').click();
        case 'send-current':return send(current);
        case 'extend':return showContext(popup,null,{origin:current,action:'extend'});
        case 'clone':return duplicate(chosen().map(n=>({...n,...measure(n)})));
        case 'copy':copyNodes();return notice(t('노드를 복사했습니다.','Nodes copied.'));
        case 'paste':return duplicate(clipboard?.items,ctx?.target||local({x:root.clientWidth/2,y:root.clientHeight/2}),clipboard?.projectId===projectId);
        case 'disconnect':return disconnect();
        case 'cut-wire':return connect(+ctx.edge.dataset.bgxWire,ctx.edge.dataset.bgxKind,null);
        case 'focus':return fit(true,chosen());
        case 'linked': {
          const keys=new Set([selected]);
          for(const key of keys){
            for(const o of nodes)if(o.type==='out'&&[o.key,o.ref,o.prompt].includes(key)){
              keys.add(o.key); if(o.ref)keys.add(o.ref); if(o.prompt)keys.add(o.prompt);
            }
          }
          select(selected,keys);
          return showContext(popup,null,{action:'arrange'});
        }
        case 'arrange-all':select(null);return showPanel(control('arrange'));
        case 'horizontal':case 'vertical':return arrange(action,ctx?.partial?chosen():nodes);
        case 'create': return create('');
        case 'template': return create(btn.dataset.bgxId);
        case 'save': return notice(save()?t('이 브라우저에 저장했습니다.','Saved in this browser.'):t('저장 공간을 쓸 수 없어 이 창에서만 보관합니다.','Storage unavailable. Saved for this tab only.'));
        case 'duplicate': return openProject({id:uid(), name:currentName().slice(0,36)+t(' 복사본',' copy'),nodes:snapshot(),pristine,mobile,short});
        case 'delete': {
          if (!window.confirm(t('“'+currentName()+'” 프로젝트를 삭제할까요? 보관함의 소재는 유지됩니다.','Delete “'+currentName()+'”? Library photos will stay.')))return;
          if(read(projectId)?.revision!==revision)return notice(t('다른 창의 변경을 먼저 확인하세요.','Review changes from the other tab first.'));
          try {localStorage.removeItem(prefix+projectId);} catch {if(!memory.has(prefix+projectId))return notice(t('삭제할 수 없습니다.','Delete failed.'));}
          memory.delete(prefix+projectId);
          const next=records()[0];return next?openProject(next):create(defaultId);
        }
        case 'reopen': {
          const p=read(btn.dataset.bgxId);if(p&&p.id!==projectId)openProject(p);return;
        }
        case 'variant': {
          const style=btn.dataset.bgxStyle;
          if(n.style!==style){remember();n.style=style;paint(n);}
          return;
        }
        case 'single': return showPanel(card(n.key).querySelector('[data-bgx=enlarge]'));
        case 'refresh': paint(n);return notice(t('현재 설정으로 미리보기를 새로고침했습니다.','Preview refreshed with current settings.'));
        case 'unplug': connect(n.key, btn.closest('.bgx-row').dataset.bgxRow, null); break;
        case 'remove': remove(); break;
        case 'image': case 'video': changeMode(n, action);break;
        case 'send': send(n); break;
        case 'undo': restore(undo, redo); break;
        case 'redo': restore(redo, undo); break;
        case 'cursor':case 'hand':case 'marquee': hand=action==='hand';boxMode=action==='marquee';toolState();break;
        case 'sub': zoom(view.z / 1.2); break;
        case 'plus': zoom(view.z * 1.2); break;
        case 'reset': zoom(1); break;
        case 'fit': fit(true); break;
      }
    });
    listen(root, 'input', e => {
      if (e.target.hasAttribute('data-duration7')){
        const n=node(keyOf(e.target));if(!n)return;
        if(edit!==e.target){remember();edit=e.target}
        n.duration=shelf.picked(n).seconds[+e.target.value];
        e.target.nextElementSibling.textContent=n.duration+t('초','s');
        e.target.setAttribute('aria-valuetext',n.duration+'s');
        select(n.key);dirty();clearTimeout(previewTimer);previewTimer=setTimeout(()=>paint(n),120);return
      }
      if (e.target===titleBox) return dirty();
      if (!e.target.dataset.bgxCopy || e.isComposing) return;
      if (edit !== e.target) {
        remember();
        edit = e.target;
      }
      const n = node(keyOf(e.target));
      n[e.target.dataset.bgxCopy] = e.target.value;

      dirty(); summaries();
      if(e.target.dataset.bgxCopy==='brief')return;
      clearTimeout(previewTimer);
      previewTimer=setTimeout(()=>nodes.filter(x=>x.type==='out').forEach(paint),140);
    });
    listen(root,'compositionend',e=>{if(e.target.dataset.bgxCopy)e.target.dispatchEvent(new Event('input',{bubbles:true}))});
    listen(root, 'focusout', e => {
      if(e.target===titleBox && titleBox.value!==currentName()){titleBox.value=currentName();dirty();}
      if (e.target === edit) edit = null;
      if (!root.contains(e.relatedTarget)) {
        space = false;
        toolState();
      }
    });
    listen(document, 'pointerdown', e => {
      if (!root.contains(e.target)) {
        closePanel();
        cancelWire();
      }
    });
    listen(root, 'wheel', e => {
      if (panel.contains(e.target) || e.target.closest('textarea') && !e.ctrlKey && e.target.scrollHeight > e.target.clientHeight) return;
      e.preventDefault();
      if (drag) return;
      closePanel();
      const factor = e.ctrlKey ? .008 : e.deltaMode ? .04 : .0018;
      zoom(view.z * Math.exp(clamp(-e.deltaY * factor, -.6, .6)), point(e));
    }, {passive: false});

    function pinchData() {
      const [a, b] = [...pointers.values()];
      return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))};
    }
    function beginPan(p) {
      drag = {kind: 'pan', start: p, x: view.x, y: view.y};
    }
    listen(root, 'focusin', e=>{
      if(!e.target.matches(':focus-visible')||drag||!e.target.closest('.bgx-node'))return;
      const box=e.target.getBoundingClientRect(),frame=root.getBoundingClientRect();
      const pad=find('.bgx-top').offsetTop+find('.bgx-top').offsetHeight+8;
      const dx=Math.min(0,frame.right-10-box.right)+Math.max(0,frame.left+10-box.left);
      const dy=Math.min(0,frame.bottom-pad-box.bottom)+Math.max(0,frame.top+pad-box.top);
      if(dx||dy){autoFit=false;view.x+=dx;view.y+=dy;camera()}
    });
    const isUI = el => el.closest('.bgx-panel,.bgx-tools,input,textarea,select');
    listen(root,'contextmenu',e=>{
      if(isUI(e.target))return;
      e.preventDefault();
      if(drag||(touchMenuAt&&e.timeStamp-touchMenuAt<650)||anchor?.dataset.bgx==='enlarge')return;
      showContext(point(e),node(keyOf(e.target)),{edge:e.target.closest('[data-bgx-wire]')});
    });
    listen(root,'dblclick',e=>{
      if(isUI(e.target)||e.target.closest('.bgx-node,[data-bgx-wire]')||e.button!==0||drag)return;
      e.preventDefault(); showContext(point(e),null,{action:'add'});
    });
    function stopPress(){
      clearTimeout(longTimer);
      longTimer=null;
    }
    function hold(e){
      stopPress();
      if(e.pointerType!=='touch'||isUI(e.target)||pointers.size||e.target.closest('.bgx-port'))return;
      const p=point(e), el=e.target;
      longTimer=setTimeout(()=>{
        if(!root.contains(el)||drag?.moved||pointers.size>1)return;
        touchMenuAt=performance.now();
        if(drag)drag.kind='held';
        lasso.hidden=true;
        showContext(p,node(keyOf(el)),{edge:el.closest('[data-bgx-wire]')});
      },480);
    }
    listen(root,'click',e=>{
      if(touchMenuAt && !panel.contains(e.target) && performance.now()-touchMenuAt<750){
        e.preventDefault();e.stopImmediatePropagation();touchMenuAt=0;
      }
    },{capture:true});
    listen(root, 'pointerdown', e => {
      if (e.button !== 0 && e.button !== 1 || panel.contains(e.target)) return;
      touchMenuAt=0;
      if (!panel.hidden && !anchor?.contains(e.target)) {
        const dismiss=anchor?.dataset.bgx==='enlarge';
        closePanel();
        if(dismiss){e.preventDefault();return}
      }
      const el = e.target;
      const btn = el.closest('button');
      const port = el.closest('.bgx-port');
      const n = node(keyOf(el));
      const pan = hand || space || e.button === 1;
      if (el.closest('.bgx-tools')) {
        if (!['plus', 'sub', 'fit', 'reset'].includes(btn?.dataset.bgx)) cancelWire();
        return;
      }
      hold(e);
      if(!pan && n && !port && !isUI(el) && (e.shiftKey||e.metaKey||e.ctrlKey)){
        e.preventDefault();
        root.focus({preventScroll:true});
        const keys=new Set(selection);
        if(keys.has(n.key))keys.delete(n.key);else keys.add(n.key);
        select(n.key,keys);
        return;
      }
      if (!port && !pointers.size && !pan) {
        if ((btn&&!btn.classList.contains('bgx-preview')) || el.closest('textarea,input,select')) {
          cancelWire();
          if(btn?.dataset.bgx!=='menu')select(n?.key || null);
          return;
        }
        if (n) cancelWire();
      }
      e.preventDefault();
      root.focus({preventScroll: true});
      if (pointers.size >= 2) return;
      const p = point(e);
      root.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, p);
      root.classList.add('bgx-drag');
      if (pointers.size === 2) {
        stopPress();lasso.hidden=true;
        cancelWire();
        const start = pinchData();
        drag = {kind: 'pinch', start, center: local(start), z: view.z};
        return;
      }
      const edge = el.closest('[data-bgx-wire]');
      if (pan) {
        cancelWire();
        beginPan(p);
      } else if (port) {
        drag = {kind: 'wire', start: p, port};
      } else if (n) {
        select(n.key,selection.has(n.key)?selection:[n.key]);
        cards.append(card(n.key));
        drag = {kind:'node',start:p,n,group:chosen().map(n=>({n,x:n.x,y:n.y})),header:!!el.closest('.bgx-head'),photo:btn?.classList.contains('bgx-preview')?btn:null};
      } else if (boxMode || e.shiftKey) {
        cancelWire();
        drag={kind:'box',start:p,base:e.shiftKey?[...selection]:[],boxes:nodes.map(n=>({...measure(n),key:n.key}))};
      } else {
        beginPan(p);
        if (edge) drag.edge = edge;
      }
    });
    listen(root, 'pointermove', e => {
      if (!drag || !pointers.has(e.pointerId)||drag.kind==='held') return;
      const p = point(e);
      pointers.set(e.pointerId, p);
      if (drag.kind === 'pinch') {
        const now = pinchData();
        autoFit = false;
        view.z = clamp(drag.z * now.d / drag.start.d, .01, 2.5);
        view.x = now.x - drag.center.x * view.z;
        view.y = now.y - drag.center.y * view.z;
        camera();
        return;
      }
      const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      stopPress();
      if (drag.kind === 'node') {
        if (!drag.moved) remember();
        dirty();
        pristine = autoFit = false;
        for(const {n,x,y} of drag.group){
          const el=card(n.key);
          n.x=x+dx/view.z; n.y=y+dy/view.z;
          el.style.left=n.x+'px';
          el.style.top=n.y+'px';
        }
        draw();
      } else if(drag.kind==='box'){
        const x=Math.min(p.x,drag.start.x),y=Math.min(p.y,drag.start.y);
        const w=Math.abs(dx),h=Math.abs(dy);
        lasso.hidden=false;
        Object.assign(lasso.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
        const a=local({x,y}),b=local({x:x+w,y:y+h});
        const hits=drag.boxes.filter(c=>c.x+c.w>a.x&&c.y+c.h>a.y&&c.x<b.x&&c.y<b.y).map(c=>c.key);
        select(hits.at(-1),drag.base.concat(hits));
      } else if (drag.kind === 'wire') {
        pending = drag.port;
        draw(local(p));
      } else {
        autoFit = false;
        view.x = drag.x + dx;
        view.y = drag.y + dy;
        camera();
      }
      drag.moved = true;
    });
    function finish(e) {
      stopPress();
      if (!pointers.delete(e.pointerId) || !drag) return;
      const done = drag;
      if (pointers.size) {
        beginPan([...pointers.values()][0]);
        drag.moved = true;
        return;
      }
      drag = null;
      root.classList.remove('bgx-drag');
      lasso.hidden=true;
      if(done.kind==='held')return;
      if(done.kind==='node' && done.moved)dirty();
      if(done.kind==='box'&&!done.moved)select(null);
      if (e.type !== 'pointerup') return cancelWire();
      if(done.kind==='node'&&done.photo&&!done.moved&&!done.photo.disabled){
        select(done.n.key);showPanel(done.photo);return;
      }
      if(done.kind==='node'&&done.header&&!done.moved){
        if(lastHeader?.node===done.n&&e.timeStamp-lastHeader.time<400&&Math.hypot(e.clientX-lastHeader.x,e.clientY-lastHeader.y)<18){
          lastHeader=null;focusNode(done.n);
        }else lastHeader={node:done.n,time:e.timeStamp,x:e.clientX,y:e.clientY};
      }else lastHeader=null;
      if (done.kind === 'wire') {
        if (!done.moved) return wireTo(done.port);
        const drop=document.elementFromPoint(e.clientX,e.clientY);
        const target = drop?.closest('.bgx-port');
        if (root.contains(target) && eligible(pending, target)) return wireTo(target);
        const dest=drop?.closest('.bgx-node');
        const matching=dest?.querySelector('.bgx-port[data-bgx-kind="'+pending.dataset.bgxKind+'"]');
        if(!target&&eligible(pending,matching))return wireTo(matching);
        const origin=node(keyOf(pending)), slot=pending.dataset.bgxKind;
        cancelWire();
        if(target||dest)return notice(t('같은 종류의 연결점을 선택하세요.', 'Choose a matching port.'));
        if(root.contains(drop)&&!isUI(drop))showContext(point(e),null,{origin,slot});
      } else if (done.kind === 'pan' && !done.moved) {
        cancelWire();
        if (done.edge) connect(+done.edge.dataset.bgxWire, done.edge.dataset.bgxKind, null);
        else select(null);
      }
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(root, name, finish);
    listen(root, 'keydown', e => {
      if(e.isComposing)return;
      if(panel.contains(e.target)&&e.key==='Enter'&&e.target.matches('.bgx-rename input')){
        e.preventDefault();return confirmName();
      }
      if(panel.contains(e.target)&&menuAt&&['ArrowUp','ArrowDown','Tab','Home','End'].includes(e.key)){
        const all=[...panel.querySelectorAll('button:not(:disabled)')];
        const step=(e.key==='ArrowUp'||e.shiftKey)?-1:1;
        const index=e.key==='Home'?0:e.key==='End'?all.length-1:(all.indexOf(e.target)+step+all.length)%all.length;
        all[index]?.focus();
        e.preventDefault();return;
      }
      if(anchor?.dataset.bgx==='enlarge' && e.key==='Tab'){
        const all=[...panel.querySelectorAll('button')];
        const idx=all.indexOf(e.target);
        all[(idx+(e.shiftKey?-1:1)+all.length)%all.length].focus();
        e.preventDefault();return;
      }
      if(e.target===titleBox && !e.isComposing && e.key==='Enter') { e.preventDefault(); root.focus({preventScroll:true}); save(); return; }
      if (e.isComposing || e.target.matches('textarea,input,select') && e.key !== 'Escape' && !(e.key.toLowerCase()==='s' && (e.metaKey||e.ctrlKey))) return;
      const key = e.key.toLowerCase();
      if(key==='s' && (e.metaKey||e.ctrlKey)){
        e.preventDefault(); control('save').click();return;
      }
      const mod=e.metaKey||e.ctrlKey;
      if (key === 'escape') {
        if(!panel.hidden)closePanel();
        else if (pending) cancelWire();
        else {select(null);hand=boxMode=false;toolState()}
        root.focus({preventScroll: true});
      } else if (drag || !panel.hidden) return;
      else if (mod&&key==='z') e.shiftKey ? restore(redo,undo) : restore(undo,redo);
      else if(mod&&key==='y')restore(redo,undo);
      else if(mod&&key==='a')selectAll();
      else if(mod&&key==='d'&&selected)duplicate(chosen().map(n=>({...n,...measure(n)})));
      else if(mod&&key==='c'&&selected){copyNodes();notice(t('노드를 복사했습니다.','Nodes copied.'))}
      else if(mod&&key==='v'&&clipboard)duplicate(clipboard.items,local({x:root.clientWidth/2,y:root.clientHeight/2}),clipboard.projectId===projectId);
      else if(mod||e.altKey)return;
      else if (key === 'delete' || key === 'backspace') {
        if(selected)remove();
      } else if (key === ' ' && !e.target.closest('button')) {
        space = true;
        toolState();
      } else if (key==='f'||key==='0') {
        if(e.shiftKey&&selection.size)fit(true,chosen());else fit(true);
      } else if(key==='f2'&&selection.size===1)rename(node(selected));
      else if(key==='contextmenu'||(key==='f10'&&e.shiftKey)){
        showContext({x:root.clientWidth/2,y:root.clientHeight/2},node(selected));
      } else if(['v','h','m'].includes(key)) {
        hand=key==='h';boxMode=key==='m';toolState();
      } else if(key==='='||key==='+')zoom(view.z*1.2);
      else if(key==='-')zoom(view.z/1.2);
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    listen(root, 'keyup', e => {
      if (e.key === ' ') {
        space = false;
        toolState();
      }
    });
    listen(window, 'blur', () => {
      pointers.clear();stopPress();lasso.hidden=true;
      root.classList.remove('bgx-drag');
      drag = null;
      space = false;
      cancelWire();
      toolState();
    });
    listen(window,'pagehide',()=>{if(saveTimer) save();else saveView()});
    if(!templates.length)control('templates').hidden=true;
    render();
    if(previous && projectId===previous.id) {
      control('save').querySelector('span').textContent=memory.has(prefix+projectId)?t('이 창만','Tab only'):t('저장됨','Saved');
      if(nodes.some(n=>n.type==='ref'&&n.id&&!library.has(n.id)))
        notice(t('보관함에서 사라진 자료는 다시 연결해 주세요.','Please reconnect missing media.'));
    } else save();
    toolState();
    if (autoFit) fit();
    else camera();
    draw();
    let lastWidth = root.clientWidth, lastHeight = root.clientHeight;
    const observer = new ResizeObserver(() => {
      const w = root.clientWidth, h = root.clientHeight;
      if (!w || !h || w === lastWidth && h === lastHeight) return;
      closePanel();
      const narrow = compact(w,h);
      if (pristine && (narrow !== mobile || short !== (narrow&&h<704))) {
        mobile = narrow;short=mobile&&h<704;
        root.classList.toggle('bgx-short',short);
        resetBaseline(nodes);
        root.classList.toggle('bgx-compact', mobile);
        for (const n of nodes) {
          card(n.key).dataset.axis=axis(n);
          card(n.key).style.left = n.x + 'px';
          card(n.key).style.top = n.y + 'px';
        }
        autoFit = true;
      }
      if (autoFit) fit();
      else {
        view.x += (w - lastWidth) / 2;
        view.y += (h - lastHeight) / 2;
        camera();
      }
      draw();
      lastWidth = w;
      lastHeight = h;
    });
    observer.observe(root);
    function cleanup() {
      if (events.signal.aborted) return;
      if(saveTimer)save();
      clearPreviews();clearTimeout(previewTimer);
      saveView();
      clearTimeout(longTimer);
      draft={workspace,selected,selection:[...selection],handoff:!!handoff,incoming:handoff || incoming,id:projectId,revision,source:handoff?.id||config.selectedId,en,serial,mobile,autoFit,width:lastWidth,height:lastHeight,view:{...view},undo,redo};
      events.abort();
      observer.disconnect();
      clearTimeout(timer);
      root.remove();
      cleanups.delete(container);
    }
    // The host agent edits the same connected nodes as the inspector, as one undo step.
    function activeOutput(){
      if(events.signal.aborted)return null;
      const focus = node(selected);
      if(focus?.type==='out')return focus;
      return (focus && nodes.find(n=>n.type==='out' && n[focus.type]===focus.key)) ||
        nodes.find(n=>n.type==='out') || null;
    }
    cleanup.getState = () => {
      const out=activeOutput();
      return out ? {...recipe(out),outputKey:out.key,projectId} : null;
    };
    cleanup.apply = patch => {
      const out=activeOutput();
      if(!out || drag || !patch || typeof patch!=='object' || Array.isArray(patch))return false;
      const ref=node(out.ref),copy=node(out.prompt);
      const fields=Object.keys(patch);
      if(!fields.length)return false;
      const state=recipe(out);
      // Validate the whole request before writing so an invalid field cannot partially update a project.
      for(const k of fields){
        const v=patch[k];
        if(k==='id'){
          if(!ref || (v!=='' && !library.has(v)))return false;
        } else if(['title','brand','prompt'].includes(k)){
          if(!copy || typeof v!=='string' || (k==='prompt'?!Prompt9.fits(v):v.length>({title:70,brand:35})[k]))return false;
        } else if(k==='duration'){
          if(!Number.isInteger(Number(v)) || Number(v)<1 || Number(v)>60)return false;
        } else if(k==='model'){if(!catalog7.some(x=>x.name===v&&x.kind===(patch.mode||out.mode)))return false;}
        else if(k==='resolution'){if(typeof v!=='string'||v.length>32)return false;}
        else if(k==='ratio'){ if(!ratios.includes(v))return false; }
        else if(k==='style'){ if(!styles.includes(v))return false; }
        else if(k==='mode'){ if(!['image','video'].includes(v))return false; }
        else if(Object.hasOwn(studioDefaults,k)){if(!validStudioField(k,v))return false;}
        else return false;
      }
      const target=shelf.normalize({...state,...patch});
      if(patch.requestAudio===true&&!target.requestAudio)return false;
      if(['model','resolution','ratio','duration'].some(k=>fields.includes(k)&&patch[k]!==target[k]))return false;
      if(fields.every(k=>state[k]===patch[k]))return true;
      remember();
      for(const k of fields){
        if(k==='id'){ ++uploadSequence;ref.id=patch.id; }
        else if(k==='title')copy.text=patch.title;
        else if(k==='brand')copy.brand=patch.brand;
        else if(k==='prompt')copy.brief=patch.prompt;
        else out[k]=k==='duration'?Number(patch[k]):patch[k];
      }
      shelf.normalize(out);selected=out.key;
      render();save();
      return true;
    };
    // When coming back from Studio, only sync values the host actually changed.
    // A language switch or a normal remount must leave the user's edits intact.
    if(resumeDraft && draft.en===en && config.selectedId && config.selectedId===cleanup.getState()?.id){
      const changes=Object.fromEntries(Object.entries(incoming).filter(([k,v])=>draft.incoming?.[k]!==v));
      if(Object.keys(changes).length)cleanup.apply(changes);
    }
    cleanups.set(container, cleanup);
    return cleanup;
  }
  window.BotoGraph = {mount};
})();
