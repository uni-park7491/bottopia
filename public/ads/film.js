// The integer frame index is the only clock. Both openings cut to the
// identical body at frame 72 so that an encoder can reuse it.
(() => {
  'use strict';
  const W = 720, H = 1280, X = 56, R = 626, WIDTH = R - X;
  // [44,676] × [180,832] is the 6%, 14%, 35% safe area. Keep
  // extra space for the right-hand action rail and for animated type.
  const themes = {
    salon: ['#271112','#fff6ec','#ffc597','#862f25'],
    cafe: ['#102b22','#fff7e5','#e2f992','#206749'],
    sport: ['#101131','#fbfbf2','#d8ff45','#382ddd'],
    local: ['#1a1338','#fff5e8','#ffaf79','#5734bb']
  };
  function palette(spec) {
    const tags = clean(spec.offer)+' '+clean(spec.brand);
    if (/헬스|피트니스|운동|체육|클라이밍|필라테스|요가|골프|크로스핏|수영|복싱|러닝|짐$|gym|fitness|\bpt\b/i.test(tags)) return themes.sport;
    if (/커피|라떼|카페|베이커리|브런치|디저트|케이크|도넛|에스프레소|크루아상|빵집|cafe|café|coffee/i.test(tags)) return themes.cafe;
    if (/헤어|염색|컬러|네일|살롱|미용|브라운|두피|펌|클리닉|뷰티|hair|beauty|salon/i.test(tags)) return themes.salon;
    return themes.local;
  }
  const out = t => 1 - Math.pow(1 - Math.max(0, Math.min(1,t)), 3);
  const clean = s => String(s ?? '').normalize('NFC').trim().replace(/[^\S\n]+/g, ' ').replace(/ *\n+ */g,'\n');
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('ko', {granularity:'grapheme'}) : null;
  const graphemes = s => segmenter ? Array.from(segmenter.segment(s), x => x.segment) : Array.from(s);
  const cache = new Map();
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => cache.clear());

  // Prefer word boundaries. Extended graphemes are the fallback for unspaced
  // copy. Keep currency and punctuation on the preceding line where possible.
  function compose(c, s, max, height, lines, weight, width = WIDTH, digits = false) {
    s = clean(s);
    if (!s) return {rows:[], height:0};
    const key = JSON.stringify([s,max,height,lines,weight,width,digits]);
    if (cache.has(key)) return cache.get(key);
    const paragraphs = s.split('\n').length > lines ? [s.replace(/\n/g,' ')] : s.split('\n');
    const family = (digits ? 'DM, ' : '') + 'Pre, sans-serif';
    let result;
    for (let pass = 0; pass <= 1 && !result; pass++) {
      const groups = paragraphs.map(p => pass ? graphemes(p) : p.split(' '));
      for (let size = max; size >= 8; size--) {
        const step = size * 1.105, font = weight+' '+size+'px '+family, spacing = (-.042*size)+'px';
        if (!pass && size < Math.min(40,max*(lines>1 ? .8 : .48))) break;
        c.font = font; c.letterSpacing = spacing;
        const measure = v => {
          const m = c.measureText(v);
          return {v,w:m.actualBoundingBoxRight+m.actualBoundingBoxLeft,
            dx:m.actualBoundingBoxLeft, dy:(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2};
        };
        const rows = [];
        for (const group of groups) {
          let start = 0;
          while (start < group.length && rows.length <= lines) {
            let end = start, lastSpace = start;
            const span = j => group.slice(start,j).join(pass ? '' : ' ').trim();
            while (end < group.length && measure(span(end+1)).w <= width-3) {
              if (group[end] === ' ') lastSpace = end;
              end++;
            }
            if (end === start) { rows.push(null); break; }
            if (pass && end < group.length) {
              if (lastSpace > start && end-lastSpace <= 3) end = lastSpace;
              if (end > start+1 && /^[.,?!…%)원]/u.test(group[end])) end--;
            }
            if (!pass && start && group.length - start === 1 && group[start].length < 3) {
              const prev = rows.at(-1)?.v.split(' ');
              if (prev?.length > 1) {
                const pair = measure(prev.at(-1)+' '+group[start]);
                if (pair.w <= width-3) {
                  rows[rows.length-1] = measure(prev.slice(0,-1).join(' '));
                  rows.push(pair); break;
                }
              }
            }
            if (span(end)) rows.push(measure(span(end)));
            start = end;
          }
        }
        const h = step * rows.length;
        if (rows.includes(null) || rows.length > lines || h > height) continue;
        result = {font,spacing,step,rows,height:h};
        break;
      }
    }
    if (cache.size > 128) cache.clear();
    if (result) cache.set(key,result);
    return result || {rows:[],height:0};
  }

  function draw(canvas, frame, spec, images) {
    const c = canvas.getContext('2d');
    const f = Math.max(0, Math.min(359, Math.floor(+frame || 0)));
    const shots = Array.from(images || []).filter(img => img && (img.naturalWidth || img.width));
    const first = shots[0], second = shots[1] || first, third = shots[2] || first;
    const theme = palette(spec);
    const [dark,paper,accent,spot] = theme;
    const hasPhoto = Boolean(first);
    c.save();
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.direction = 'ltr';
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.lineCap = 'round'; c.lineJoin = 'round';
    const box = (color,y=0,h=H) => { c.fillStyle=color; c.fillRect(0,y,W,h); };
    const grad = (y1,y2,...stops) => {
      const g = c.createLinearGradient(0,y1,0,y2);
      stops.forEach((color,i) => g.addColorStop(i/(stops.length-1),color));
      box(g,Math.min(y1,y2),Math.abs(y1-y2));
    };
    function photo(img,y,h,z,fx=.5,fy=.5) {
      if (!img) return;
      const w = img.naturalWidth || img.width, b = img.naturalHeight || img.height;
      const scale = Math.max(W/w,h/b)*z;
      const sw = W/scale, sh = h/scale;
      c.drawImage(img,(w-sw)*fx,(b-sh)*fy,sw,sh,0,y,W,h);
    }
    function line(x,y,end,dy,color,t=2) {
      c.beginPath(); c.moveTo(x,y); c.lineTo(end,dy);
      c.lineWidth=t; c.strokeStyle=color; c.stroke();
    }
    function motif(x,y,r,color,angle=0) {
      c.save(); c.translate(x,y); c.rotate(angle); c.fillStyle=color;
      c.beginPath(); c.moveTo(0,-r);
      for (let i=0; i<4; i++) {
        c.bezierCurveTo(.08*r,-.18*r,.16*r,-.08*r,r,0);
        c.rotate(Math.PI/2);
      }
      c.fill(); c.restore();
    }
    // Type is anchored by ink bounds. Each row settles at a slightly different
    // time, without masking the beginning of a word on frame zero.
    function print(block, center, ink, x=X, last=ink, motion=0, right=false) {
      if (!block.rows.length) return;
      c.font=block.font; c.letterSpacing=block.spacing;
      block.rows.forEach((row,i) => {
        const dy=motion*(1+i*.4);
        if (motion) {
          // Open up the tracking while keeping each row's outside edge fixed.
          c.letterSpacing=(parseFloat(block.spacing)*(1+Math.abs(motion)*.058))+'px';
          const m=c.measureText(row.v);
          row={...row,dx:m.actualBoundingBoxLeft,w:m.actualBoundingBoxRight+m.actualBoundingBoxLeft};
        }
        c.fillStyle=i===block.rows.length-1 ? last : ink;
        c.fillText(row.v,x+row.dx+(right ? WIDTH-row.w : 0),
          center-block.height/2+(i+.5)*block.step+row.dy+dy);
      });
    }
    const brand=compose(c,spec.brand,36,66,2,740,spec.sample ? 378 : WIDTH-52);
    const sample=compose(c,spec.sample?'가상 매장':'',24,30,1,610,108);
    const area=compose(c,spec.area,36,62,2,610,WIDTH-48);
    function head(ink, highlight) {
      if (brand.rows.length) {
        motif(X+18,226,22,highlight,.09+f*.005);
        print(brand,226,ink,X+53);
      }
      if (sample.rows.length) print(sample,226,ink,R-sample.rows[0].w);
    }
    function place(y, color) {
      if (!area.rows.length) return;
      c.save(); c.translate(X+14,y);
      c.strokeStyle=color; c.lineWidth=3.2; c.beginPath();
      c.moveTo(0,17); c.bezierCurveTo(-5,11,-13,4,-13,-4);
      c.arc(0,-4,13,Math.PI,Math.PI*2); c.bezierCurveTo(13,4,5,11,0,17);
      c.stroke(); c.beginPath(); c.arc(0,-4,4.2,0,2*Math.PI);
      c.fillStyle=color; c.fill(); c.restore();
      print(area,y,color,X+44);
    }
    function arrow(x,y,color) {
      line(x-52,y,x,y,color,5);
      line(x-20,y-20,x,y,color,5);
      line(x-20,y+20,x,y,color,5);
    }
    // A rotating ink print with a variable aperture. The entire illustration
    // sits outside the information area, so an unsupplied photo has no stand-in.
    function press(x,y,r,ink,ground,phase,petals=19) {
      c.save();
      // Panning outer edges must not cover small labels or long addresses.
      c.beginPath();
      if (y<0) c.rect(0,0,W,185);
      else c.rect(0,f>=72 && f<156 ? 730 : 824,W,H);
      c.clip();
      c.translate(x,y);
      c.fillStyle=ink;
      if (theme===themes.sport) {
        // Stagger the tapered bands instead of rotating a floral motif.
        c.rotate(-.16+.095*Math.sin(phase*2));
        c.transform(1,0,-.48,1,0,0);
        for (let i=-7;i<8;i++) {
          const h=r*(.66+.20*Math.cos(i*.56-phase*2.7));
          c.fillRect(r*.17*i,-h,r*(.09+.035*Math.sin(phase*3+i*.56)),2*h);
        }
        c.restore(); return;
      }
      if (theme===themes.local) {
        c.rotate(phase*.28);
        c.strokeStyle=ink; c.lineWidth=r*.062;
        for(let i=0;i<8;i++) {
          c.rotate(.05+.08*Math.sin(phase*1.2));
          const d=r*(.84-.101*i);
          c.beginPath(); c.roundRect(-d,-d,d*2,d*2,d*.54); c.stroke();
        }
        c.restore(); return;
      }
      c.rotate(phase);
      const gap=.26+.15*Math.cos(phase*2.6);
      for (let i=0; i<petals; i++) {
        c.rotate(2*Math.PI/petals);
        c.beginPath();
        c.ellipse(r*.5,0,r*.5,r*(Math.PI/petals)*.57,gap,0,2*Math.PI);
        c.fillStyle=ink; c.fill();
      }
      motif(0,0,r*.145,ground,-phase*.7);
      c.restore();
    }
    function strands(start, color, phase) {
      c.save();
      for (let i=0; i<22; i++) {
        c.beginPath(); c.moveTo(-30,start+i*14+80);
        c.bezierCurveTo(190,start-190+phase*120+i*17,465,start+350-phase*140+i*4,760,start-25+i*11);
        c.strokeStyle=color; c.lineWidth=2.3; c.stroke();
      }
      c.restore();
    }
    function underline(y,w,color,t) {
      c.beginPath(); c.moveTo(X,y);
      c.quadraticCurveTo(X+w*t*.48,y-19,X+w*t,y-7);
      c.strokeStyle=color; c.lineWidth=4; c.stroke();
    }
    box(dark);
    if (f<72) {
      const b=spec.variant==='B', u=f/71, enter=out(f/17);
      // Strategy metadata controls pacing and emphasis only. Never print
      // owners' private targets, inferred availability or a generated claim.
      const opening=clean(spec.hook);
      const terms=/가격|비용|기장|커트|어깨선|포함|요금|얼마/.test(clean(spec.angle)+' '+opening);
      const action=/예약|상담|문의|주문/.test(clean(spec.goal));
      const pace=out(f/(terms ? 12 : 21));
      const phrase=opening.match(/^(.{2,10}[,，]) +(.{3,11})$/u);
      const hook=compose(c,phrase ? phrase[1]+'\n'+phrase[2] : opening,
        hasPhoto ? 95 : 113,hasPhoto ? 254 : 330,3,790);
      if (hasPhoto) {
        if (b) {
          // A question above a tight, rising crop. Keep the eyes unobscured.
          const lip=terms ? 315-25*pace : 276-30*enter;
          photo(first,lip,H-lip,terms ? 1.08+.073*u : 1.38-.22*u,.53+.025*u,.29);
          grad(lip,lip+402,dark,dark+'ef',dark+'a8',dark+'00');
          head(paper,accent);
          print(hook,412,paper,X,accent,11*(1-pace));
          if (terms && hook.rows.length) {
            const width=hook.rows.at(-1).w, y=431+hook.height/2;
            line(X,y,X+width*(.14+.86*out((f-4)/23)),y,accent,3);
          }
        } else {
          photo(first,0,1095,1.01+.072*u,.452+.034*u,.94);
          grad(0,313,dark+'4d',dark+'82',dark+'be',dark+'00');
          grad(365,1095,dark+'00',dark+'b3',dark+'d8',dark+'bb',dark);
          head(paper,accent);
          print(hook,767-hook.height/2,paper,X,accent,10*(1-enter));
          underline(798,Math.min(481,(hook.rows.at(-1)?.w || 0)*.93),accent,.25+.75*out(f/26));
        }
      } else {
        box(b ? accent : dark);
        const ink=b ? dark : paper, alt=b ? spot : accent;
        press(b ? 64 : 670,-171,326,alt,b ? accent : dark,.28+u*.47,14);
        press(b ? 428 : 280,1240,413+31*enter,alt,b ? accent : dark,.13+(b ? -.76 : .63)*u, b ? 12 : 22);
        head(ink,alt);
        print(hook,494,ink,X,alt,(b ? -14 : 15)*(1-pace),b);
        line(X,702,X+WIDTH*(.33+.67*enter),702,ink+'9a');
        if (action && terms && clean(spec.cta)) {
          print(compose(c,spec.cta,38,78,2,680,WIDTH-88),763,ink);
          arrow(R-13*(1-pace),763,ink);
        } else {
          place(763,ink);
          if (area.rows.every(row=>row.w<WIDTH-94)) motif(R-12,764,13,alt,u*1.6);
        }
      }
    } else if (f<156) {
      const u=(f-72)/83, enter=out((f-72)/19);
      const service=compose(c,spec.offer,91,186,2,790);
      const detail=compose(c,spec.detail,42,142,3,550);
      const gap=detail.rows.length?24:0;
      const top=(hasPhoto?480:518)-(service.height+detail.height+gap)/2;
      box(paper);
      head(dark,spot);
      line(X,281,X+WIDTH*(.3+.7*enter),281,spot+'8a');
      print(service,top+service.height/2,dark,X,dark,13*(1-enter));
      print(detail,top+service.height+gap+detail.height/2,spot,X,spot,19*(1-enter));
      if (hasPhoto) {
        const y=701+28*(1-enter);
        photo(second,y,H-y,1.14-.12*u,.35+.2*u,.45);
        motif(575,y,55,spot,.22+u*.76);
        motif(575,y,25,paper,.22+u*.76);
      } else {
        press(578,1120,387-25*enter,spot,paper,1.4-.85*u,17);
        press(71,948,147+36*enter,accent,paper,.36+u*.98,11);
      }
    } else if (f<240) {
      const u=(f-156)/83, enter=out((f-156)/19);
      if (hasPhoto) {
        // The supplied sample has hair on the viewer's left. A detail crop
        // leaves room for price, while uploads use a central composition.
        const close=spec.sample && shots.length===2;
        photo(third,0,H,close ? 1.50-.17*u : 1.14-.12*u,close ? .165-.044*u : .5,.38);
        grad(0,375,dark+'55',dark+'c7',dark+'00');
        grad(258,H,dark+'00',dark+'bc',dark+'dd',dark+'db',dark+'93',dark+'43');
      } else {
        box(spot);
        strands(-137,paper+'52',u);
        strands(932,accent,u);
      }
      const highlight=hasPhoto ? accent : paper;
      head(paper,highlight);
      const hasPrice=!!clean(spec.price);
      const eyebrow=compose(c,hasPrice?spec.offer:'',43,95,2,620);
      const primary=hasPrice ? compose(c,spec.price,132,160,1,800,WIDTH,true)
                             : compose(c,spec.offer,92,201,2,780);
      // Keep scope and extras visible while the price is on screen. Only
      // remove a repeated amount when it follows a complete condition.
      const detail=clean(spec.detail);
      const showTerms=hasPrice && /까지|별도|포함|제외|추가|한정|기준|부터|이상|이하|기장|대상|한해/.test(detail);
      const repeated=' '+clean(spec.price);
      const terms=showTerms && (detail.endsWith('까지'+repeated) || detail.includes('까지'+repeated+' ·')) ?
        detail.replace('까지'+repeated,'까지') : detail;
      const note=compose(c,showTerms?terms:'',36,88,2,620);
      const y=(showTerms?673-note.height:hasPhoto?688:632)+12*(1-enter);
      print(eyebrow,y-primary.height-19-eyebrow.height/2,highlight);
      print(primary,y-primary.height/2,paper);
      print(note,y+18+note.height/2,paper);
      line(X,721,X+WIDTH*(.24+.76*enter),721,paper+'ac');
      place(774,paper);
    } else {
      const u=(f-240)/119, enter=out((f-240)/21);
      const title=compose(c,spec.cta,79,167,2,770,WIDTH-94);
      const offer=compose(c,spec.period&&spec.period!=='영업시간 내'?spec.period:spec.offer,40,96,2,590);
      if (hasPhoto) {
        photo(first,0,611,1.12+.11*u,.22+.16*u,.14);
        grad(0,300,dark+'34',dark+'65',dark+'b2',dark+'00');
        grad(338,611,dark+'00',dark+'b9',dark);
        strands(990,accent+'40',u);
      } else {
        press(572,1233,390+39*enter,accent,dark,.12+u*.71);
        press(40,-83,239,spot,dark,1.2-u*.5,14);
      }
      head(paper,accent);
      const y=678-title.height/2;
      print(offer,678-title.height-34-offer.height/2,paper);
      print(title,y,accent,X,accent,12*(1-enter));
      arrow(R-16*(1-out((f-240)/27))-5*(1-Math.cos(u*Math.PI*4)),y,accent);
      line(X,719,R,719,accent+'ac');
      place(774,paper);
    }
    c.restore();
  }
  window.Film=Object.freeze({draw});
})();
