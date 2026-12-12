(function(){
  // Mottagaradress för offertförfrågningar.
  var EPOST = "vxoaudioserviceuf@gmail.com";

  document.querySelectorAll('[data-epost]').forEach(function(a){ a.textContent = EPOST; });

  /* ---------- Kurva ---------- */
  var DRV = {fs:38, qt:0.47, vas:42, ql:7};
  var PRESETS = [
    {id:'kompakt', vb:35,  fb:38, text:'Liten låda som är lätt att få plats med. Går inte lika djupt, men basen låter tajt.'},
    {id:'balans',  vb:70,  fb:31, text:'Jämn kurva och bra djup i en låda av normal storlek.'},
    {id:'djup',    vb:110, fb:29, text:'Går längst ner, men kräver den största lådan.'}
  ];
  var L=52, R=628, T=16, B=296, FMIN=15, FMAX=150, DMAX=6, DMIN=-18, N=100;
  var NS='http://www.w3.org/2000/svg';
  var svg=document.getElementById('chart');

  function X(f){ return L + Math.log(f/FMIN)/Math.log(FMAX/FMIN)*(R-L); }
  function Y(d){ var c=Math.max(DMIN,Math.min(DMAX,d)); return T + (DMAX-c)/(DMAX-DMIN)*(B-T); }
  function el(n,a){ var e=document.createElementNS(NS,n); for(var k in a){ e.setAttribute(k,a[k]); } return e; }
  function fmt(n){ return String(n).replace('.',','); }

  // Standardformeln för en bassreflexlåda (fjärde ordningen) med förluster.
  function resp(f,p){
    var u=f/DRV.fs, h=p.fb/DRV.fs, tb=1/h, a=DRV.vas/p.vb, ql=DRV.ql, qt=DRV.qt;
    var u2=u*u, u3=u2*u, u4=u2*u2, tb2=tb*tb;
    var dr=u4*tb2 - ((a+1)*tb2 + tb/(ql*qt) + 1)*u2 + 1;
    var di=-u3*tb2/qt - u3*tb/ql + u*tb/ql + u/qt;
    return 20*Math.log10((u4*tb2)/Math.hypot(dr,di));
  }
  function curve(p){
    var pts=[];
    for(var i=0;i<N;i++){ var f=FMIN*Math.pow(FMAX/FMIN,i/(N-1)); pts.push({f:f,d:resp(f,p)}); }
    return pts;
  }
  function f3(pts){
    for(var i=pts.length-1;i>0;i--){
      if(pts[i-1].d < -3){
        var t=(-3-pts[i-1].d)/(pts[i].d-pts[i-1].d);
        return Math.exp(Math.log(pts[i-1].f)+t*(Math.log(pts[i].f)-Math.log(pts[i-1].f)));
      }
    }
    return null;
  }

  PRESETS.forEach(function(p){ p.pts=curve(p); p.f3=f3(p.pts); });

  // Rutnät och axlar
  [6,0,-6,-12,-18].forEach(function(d){
    svg.appendChild(el('line',{x1:L,x2:R,y1:Y(d),y2:Y(d),'class':d===0?'ax-zero':'ax-grid'}));
    var t=el('text',{x:L-8,y:Y(d)+5,'text-anchor':'end','class':'ax-text'});
    t.textContent=(d>0?'+':(d<0?'\u2212':''))+Math.abs(d);
    svg.appendChild(t);
  });
  var dbl=el('text',{x:L-8,y:T-2,'text-anchor':'end','class':'ax-text'}); dbl.textContent='dB'; svg.appendChild(dbl);
  [20,30,40,60,80,100,150].forEach(function(f){
    svg.appendChild(el('line',{x1:X(f),x2:X(f),y1:T,y2:B,'class':'ax-grid'}));
    var t=el('text',{x:X(f),y:B+24,'text-anchor':'middle','class':'ax-text'});
    t.textContent=f===150?'150 Hz':String(f);
    svg.appendChild(t);
  });

  // Kurvor
  PRESETS.forEach(function(p){
    var d=p.pts.map(function(q,i){ return (i?'L':'M')+X(q.f).toFixed(1)+' '+Y(q.d).toFixed(1); }).join(' ');
    p.path=el('path',{d:d,'class':'c off'});
    svg.appendChild(p.path);
  });

  // Markör för -3 dB
  var mark=el('g',{'class':'f3'});
  var mline=el('line',{x1:0,x2:0,y1:T,y2:B,'class':'f3-line'});
  var mbg=el('rect',{'class':'f3-bg',rx:3});
  var mtxt=el('text',{'class':'f3-text',y:T+24});
  mark.appendChild(mline); mark.appendChild(mbg); mark.appendChild(mtxt);
  svg.appendChild(mark);

  function placeMarker(p){
    var x=X(p.f3), right=x<400;
    mark.style.transform='translate('+x.toFixed(1)+'px,0)';
    mtxt.textContent='\u22123 dB vid '+Math.round(p.f3)+' Hz';
    mtxt.setAttribute('text-anchor',right?'start':'end');
    mtxt.setAttribute('x',right?10:-10);
    try{
      var bb=mtxt.getBBox();
      mbg.setAttribute('x',bb.x-6); mbg.setAttribute('y',bb.y-3);
      mbg.setAttribute('width',bb.width+12); mbg.setAttribute('height',bb.height+6);
    }catch(e){}
  }

  var btns=document.querySelectorAll('.sheet .seg button');
  var current=null;
  function select(id){
    var p=PRESETS.filter(function(q){return q.id===id;})[0];
    current=p;
    PRESETS.forEach(function(q){ q.path.setAttribute('class','c '+(q===p?'on':'off')); });
    svg.appendChild(p.path); svg.appendChild(mark);
    btns.forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-id')===id?'true':'false'); });
    document.getElementById('r-vol').textContent=p.vb+' L';
    document.getElementById('r-fb').textContent=p.fb+' Hz';
    document.getElementById('r-f3').textContent=Math.round(p.f3)+' Hz';
    document.getElementById('r-text').textContent=p.text;
    svg.setAttribute('aria-label','Frekvenskurva för lådan '+id+'. Går ner till '+Math.round(p.f3)+' Hz.');
    placeMarker(p);
  }
  btns.forEach(function(b){ b.addEventListener('click',function(){ select(b.getAttribute('data-id')); }); });
  select('balans');
  if(document.fonts && document.fonts.ready){ document.fonts.ready.then(function(){ if(current){ placeMarker(current); } }); }

  /* ---------- Tjänster ---------- */
  var SERV={
    bas:{t:'Baslådor', v:'Baslådor', d:'Vi bygger baslådor efter dina element. Volym och portavstämning räknas ut för just dina basar, så att lådan passar både elementen och det du vill uppnå.'},
    mid:{t:'Middlådor', v:'Middlådor', d:'Vi bygger lådor för mellanregistret efter dina element, så att sång och instrument låter rena.'},
    stall:{t:'Ställa in ljudet', v:'Ställa in ljudet', d:'Vi ställer in ljudet så att alla delar spelar ihop och elementen inte belastas onödigt.'},
    bygg:{t:'Bygga ljud från grunden', v:'Bygga ljud från grunden', d:'Du berättar vad du vill ha och vad du kan lägga. Vi planerar och bygger ljudet från grunden.'}
  };
  var opts=document.querySelectorAll('.opt'), cur='bas';
  function showServ(k){
    cur=k;
    opts.forEach(function(o){ o.setAttribute('aria-pressed', o.getAttribute('data-k')===k?'true':'false'); });
    document.getElementById('p-title').textContent=SERV[k].t;
    document.getElementById('p-text').textContent=SERV[k].d;
    document.getElementById('p-ask').textContent='Fråga om '+SERV[k].t.toLowerCase();
  }
  opts.forEach(function(o){ o.addEventListener('click',function(){ showServ(o.getAttribute('data-k')); }); });
  document.getElementById('p-ask').addEventListener('click',function(){
    document.getElementById('what').value=SERV[cur].v;
    window.navigateToPage('kontakt');
    document.getElementById('have').focus({preventScroll:true});
  });
  showServ('bas');

  /* ---------- Formulär ---------- */
  var WEB3FORMS_KEY = "d7eeeb90-cd9d-4d14-8fce-8b91a24894f0";

  var form=document.getElementById('form'), out=document.getElementById('out');
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var what=form.what.value, have=form.have.value.trim(), name=form.name.value.trim(), contact=form.contact.value.trim();
    if(!name || !contact){
      out.hidden=false;
      document.getElementById('out-msg').textContent='Fyll i namn och hur vi når dig så kan vi svara.';
      document.getElementById('mailtext').hidden=true; document.getElementById('copy').hidden=true;
      return;
    }
    var easyModel=document.getElementById('easy-model').value;
    var easySelection='';
    var easyCount='';
    var easyTypeLabel='';
    var tuningText='';
    if(easyModel && have.indexOf(easyModel)<0){
      var easyType=document.getElementById('easy-type').value;
      easyCount=Number(document.getElementById('easy-count').value);
      easyTypeLabel=(easyType==='mid'||easyType==='mid-center')?(easyCount===1?'midd':'middar'):(easyCount===1?'bas':'basar');
      var tuningMode=document.getElementById('easy-tuning-mode').value;
      tuningText=tuningMode==='manual'?
        document.getElementById('easy-tuning').value+' Hz (manuellt valt)':
        'automatisk rekommendation';
      easySelection='Valt element i enkelt läge:\nMärke/modell: '+easyModel+'\nAntal: '+easyCount+' '+easyTypeLabel+'\nAvstämning: '+tuningText+'\n';
    } else if(easyModel){
      var easyType=document.getElementById('easy-type').value;
      easyCount=Number(document.getElementById('easy-count').value);
      easyTypeLabel=(easyType==='mid'||easyType==='mid-center')?(easyCount===1?'midd':'middar'):(easyCount===1?'bas':'basar');
      var tuningMode=document.getElementById('easy-tuning-mode').value;
      tuningText=tuningMode==='manual'?
        document.getElementById('easy-tuning').value+' Hz (manuellt valt)':
        'automatisk rekommendation';
    }
    var haveText=have||'(inget angivet)';
    if(easyModel){
      haveText=haveText.replace(/(^|\n)Element:\s*([^,\n]+)(,?)/, '$1Element/modell: '+easyModel+' — $2$3');
    }
    var haveWithSelection=easySelection?(easySelection+'\n'+haveText):(haveText);
    var subject='Offertförfrågan: '+what+(easyModel?' – '+easyModel:'')+' – '+name;
    var body='Hej!\n\nJag vill ha hjälp med: '+what+'\n\nDet här har jag idag:\n'+haveWithSelection+'\n\nNamn: '+name+'\nKontakt: '+contact+'\n';
    var submitBtn=form.querySelector('button[type=submit]');

    if(WEB3FORMS_KEY){
      submitBtn.disabled=true; submitBtn.textContent='Skickar...';
      fetch('https://api.web3forms.com/submit',{
        method:'POST',
        headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: subject,
          botcheck: false,
          from_name: name,
          name: name,
          contact: contact,
          what: what,
          have: haveWithSelection,
          selected_element: easyModel||'(inte valt i enkelt läge)',
          selected_element_count: easyCount?String(easyCount)+' '+easyTypeLabel:'(inte valt)',
          selected_element_tuning: tuningText||'(inte valt)',
          replyto: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) ? contact : undefined,
          message: body
        })
      }).then(function(r){
        if(!r.ok){ throw new Error('HTTP '+r.status); }
        return r.json();
      }).then(function(data){
        submitBtn.disabled=false; submitBtn.textContent='Skicka förfrågan';
        if(data.success){
          out.hidden=false;
          document.getElementById('out-msg').textContent='Tack! Din förfrågan är skickad - vi hör av oss.';
          document.getElementById('mailtext').hidden=true; document.getElementById('copy').hidden=true;
          form.reset();
        } else {
          fallbackMail(data.message||'Mejltjänsten kunde inte ta emot förfrågan.');
        }
      }).catch(function(error){
        submitBtn.disabled=false; submitBtn.textContent='Skicka förfrågan';
        fallbackMail('Mejltjänsten svarade inte. Försök igen senare. ('+error.message+')');
      });
    } else {
      fallbackMail('Automatisk mejlhantering är inte aktiverad ännu.');
    }

    function fallbackMail(reason){
      var ta=document.getElementById('mailtext');
      ta.hidden=false; document.getElementById('copy').hidden=false;
      ta.value='Till: '+EPOST+'\nÄmne: '+subject+'\n\n'+body;
      document.getElementById('out-msg').textContent=reason+' Kopiera texten och skicka den till '+EPOST+'.';
      out.hidden=false;
    }
  });
  document.getElementById('copy').addEventListener('click',function(){
    var ta=document.getElementById('mailtext'), btn=this;
    function done(){ btn.textContent='Kopierat'; setTimeout(function(){ btn.textContent='Kopiera texten'; },1800); }
    try{
      if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(ta.value).then(done,function(){ ta.select(); }); return; }
    }catch(err){}
    ta.select();
    try{ if(document.execCommand('copy')){ done(); } }catch(err){}
  });
})();
/* ---------- 3D-låda ---------- */
(function(){
  var cv=document.getElementById('c3d');
  if(!cv || !cv.getContext){ return; }
  var ctx=cv.getContext('2d');
  if(!ctx){ return; }
  var $=function(id){ return document.getElementById(id); };

  var S={type:'reflex',W:750,H:350,D:450,targetNet:80,t:25,n:2,size:12,cut:280,depth:130,disp:2,area:300,areaManual:false,fb:31,isOwner:false,showPanelSeams:false,finish:'naken',color:'bla',showDrivers:false,transparent:false,portSide:'right',hide:{top:false,bottom:false,left:false,right:false,back:false},terms:[{face:'back',x:100,y:100},{face:'back',x:850,y:100}]};
  var CUT={'6.5':150,'8':185,'10':240,'12':280,'15':355,'18':430};
  var DEPTH={'6.5':65,'8':85,'10':100,'12':130,'15':279,'18':160};
  function dispLiters(cutMM,depthMM){
    var r=cutMM/2000, area=Math.PI*r*r;
    return 0.25*area*(depthMM/1000)*1000;
  }
  var ALLSIZES=[6.5,8,10,12,15,18], MIDSIZES=[6.5,8,10];
  var DEF={
    bass:{W:750,H:350,D:450,t:25,n:2,size:12,cut:280,depth:130,area:300,areaManual:false,fb:31},
    mid:{W:500,H:300,D:300,t:19,n:2,size:6.5,cut:150,depth:65,area:100,areaManual:false,fb:70},
    'mid-center':{W:900,H:450,D:274,t:19,n:4,size:6.5,cut:150,depth:65,area:100,areaManual:true,fb:40},
    horn:{W:950,H:500,D:600,t:25,n:2,size:12,cut:280,depth:130,area:300,areaManual:false,fb:31}
  };
  var mem={}, famNow='bass';
  var CARPET=[
    {id:'svart',name:'Svart',hex:'#1B1B1B'}
  ];
  var LACK=[
    {id:'gron',name:'Grön',hex:'#1E8A3C'},
    {id:'rod',name:'Röd',hex:'#C4161C'},
    {id:'lila',name:'Lila',hex:'#6A2C91'},
    {id:'bla',name:'Blå',hex:'#1F4FBF'},
    {id:'guld',name:'Guld',hex:'#C9A227',metal:true},
    {id:'silver',name:'Silver',hex:'#BFC4CC',metal:true},
    {id:'svart',name:'Svart',hex:'#111214'},
    {id:'vit',name:'Vit',hex:'#F3F3F1'},
    {id:'gra',name:'Grå',hex:'#7B8088'},
    {id:'brun',name:'Brun',hex:'#5A3A22'}
  ];
  var MDF='#9A6A43';
  var cam={th:0.6,ph:1.15,zoom:1};
  var R=null;

  /* ---------- hjälpfunktioner ---------- */
  function fmt(x,d){ var m=Math.pow(10,d); return String(Math.round(x*m)/m).replace('.',','); }
  function num(id,min,max,def){
    var v=parseFloat(String($(id).value).replace(',','.'));
    if(!isFinite(v)){ v=def; }
    return Math.min(max,Math.max(min,v));
  }
  function isMidType(type){ return type==='mid'||type==='mid-center'; }
  function isMidFamily(family){ return family==='mid'||family==='mid-center'; }
  function recommendedPortArea(){
    var targetVolume=num('f-volume',1,5000,S.targetNet);
    var estimatedConeArea=Math.PI*Math.pow(S.size*2.54/2,2)*(2/3);
    var byVolume=targetVolume*3;
    var byDrivers=S.n*estimatedConeArea/3;
    var referenceFb=isMidType(S.type)?70:31;
    var tuningFactor=Math.sqrt(S.fb/referenceFb);
    var area=Math.max(byVolume,byDrivers)*tuningFactor;
    return Math.min(1500,Math.max(20,Math.round(area*10)/10));
  }
  function add(a,b){ return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]; }
  function sub(a,b){ return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; }
  function dot(a,b){ return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
  function cross(a,b){ return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
  function len(a){ return Math.sqrt(dot(a,a)); }
  function norm(a){ var l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; }
  function hexRgb(h){ return [parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]; }
  function mix(h,to,t){
    var a=hexRgb(h), b=hexRgb(to);
    return 'rgb('+Math.round(a[0]+(b[0]-a[0])*t)+','+Math.round(a[1]+(b[1]-a[1])*t)+','+Math.round(a[2]+(b[2]-a[2])*t)+')';
  }
  function current(){
    var list=S.finish==='matta'?CARPET:LACK, i;
    for(i=0;i<list.length;i++){ if(list[i].id===S.color){ return list[i]; } }
    return list[0];
  }
  function sizeName(s){ return String(s).replace('.',','); }

  /* ---------- läs och räkna ---------- */
  function read(){
    S.type=$('f-type').value;
    S.W=num('f-w',200,2500,950); S.H=num('f-h',150,1500,400);
    S.t=num('f-t',9,50,22);
    S.t=Math.min(S.t, Math.floor(Math.min(S.W,S.H,S.D)/4));
    S.fb=num('f-fb',15,150,31);
    S.n=Math.round(num('f-n',1,4,2)); S.size=parseFloat($('f-size').value);
    if(S.type==='mid-center'&&(!S.isOwner||S.n%2!==0)){
      S.type='mid';
      $('f-type').value='mid';
    }
    $('mid-center-note').hidden=!S.isOwner;
    S.cut=num('f-cut',100,520,CUT[String(S.size)]); S.depth=num('f-depth',20,400,DEPTH[String(S.size)]);
    S.disp=dispLiters(S.cut,S.depth);
    S.areaManual=$('f-area-manual').checked;
    if(S.areaManual){ S.area=num('f-area',20,1500,300); }
    else {
      S.area=recommendedPortArea();
      $('f-area').value=S.area;
    }
    $('f-area').disabled=!S.areaManual;
    S.hornLen=num('f-horn-len',60,2000,250);
    S.hide={
      top:$('f-hide-top').checked, bottom:$('f-hide-bottom').checked,
      left:$('f-hide-left').checked, right:$('f-hide-right').checked, back:$('f-hide-back').checked
    };
    S.terms=Array.prototype.map.call(document.querySelectorAll('.term-item'),function(el){
      return {
        face:el.querySelector('.term-face').value,
        x:num2(el.querySelector('.term-x').value,0,1)*10,
        y:num2(el.querySelector('.term-y').value,0,1)*10
      };
    });
  }
  function num2(v,min,def){
    var n=parseFloat(String(v).replace(',','.'));
    if(!isFinite(n)){ n=def; }
    return Math.max(min,n);
  }

  /* Portlängd, kalibrerad mot ett publicerat exempel (12", 950×350×555,9 mm,
     150 L netto / 152,94 L total, 30 Hz, 150 cm² -> 184,2 mm portlängd).
     Vb i formeln är lådans TOTALA invändiga volym (inte nettot efter att
     porten själv räknats bort), och ändkorrektionen är 1,0 × ekvivalent
     portdiameter. Det gav 186,6 mm på samma exempel - en match inom 1,3%. */
  function solvePort(A,fb,grossVol){
    var c=343000, deq=Math.sqrt(4*A/Math.PI);
    var Leff=A*c*c/(4*Math.PI*Math.PI*fb*fb*grossVol*1e6);
    var L=Leff-deq;
    if(L<5){ return {ok:false,reason:'tooShort'}; }
    return {ok:true,L:L};
  }

  var CORNER_BRACE_WIDTH=45, CORNER_BRACE_DEPTH=55, CORNER_BRACE_COUNT=2;

  function calc(){
    var t=S.t, r={warn:[]}, mid=isMidType(S.type), horn=S.type==='horn', po=(S.type==='reflex'||mid||horn);
    var under = mid;
    r.Wi=S.W-2*t; r.Hi=S.H-2*t; r.Di=S.D-2*t;
    r.gross=r.Wi*r.Hi*r.Di/1e6;
    r.disp=S.n*S.disp;
    r.cornerBraceVol=S.type==='reflex'?CORNER_BRACE_COUNT*CORNER_BRACE_WIDTH*CORNER_BRACE_DEPTH*0.5*r.Hi/1e6:0;
    var xl=-S.W/2+t, xr=S.W/2-t, yb=t, yt=S.H-t;

    if(horn){
      var n=S.n, cellW=r.Wi/n, divider=t;
      var mouthW=Math.max(15,cellW-(n>1?divider:0));
      var portArea=S.area*100, availVol=r.gross-r.disp;
      r.portH=portArea/r.Wi;
      r.pvArea=r.Wi*(r.portH+t);
      var portSol=solvePort(portArea,S.fb,r.gross);
      if(portSol.ok){
        r.len=portSol.L; r.straightLen=Math.min(r.len,r.Di); r.turnLen=0;
        r.route='Rak port ovanför hornen';
        r.net=availVol-r.pvArea*r.len/1e6;
      } else { r.tooShort=true; r.len=null; r.net=availVol; }
      var mouthH=Math.max(15,r.Hi-2*t-r.portH);
      var throatSide=Math.min(mouthW*0.85,mouthH*0.85,S.cut*1.15);
      var maxLen=Math.max(30,r.Di-2*t-10);
      var len=Math.min(S.hornLen,maxLen);
      r.hornLenUsed=len;
      var xl2=-r.Wi/2;
      r.cells=[];
      for(var i=0;i<n;i++){ r.cells.push({cx:xl2+cellW*(i+0.5),throatW:throatSide,throatH:throatSide,mouthW:mouthW,mouthH:mouthH}); }
      r.yc=2*t+mouthH/2;
      var throatArea=throatSide*throatSide/100, mouthArea=mouthW*mouthH/100;
      r.throatPer=throatArea; r.mouthPer=mouthArea;
      r.slot={x0:-r.Wi/2,x1:r.Wi/2,y0:S.H-t-r.portH,y1:S.H-t};
      r.sw=r.portH;
      if(len>10 && mouthArea>throatArea){
        var mrat=Math.log(mouthArea/throatArea), mconst=mrat/len;
        r.hornFc=(mconst*343000)/(4*Math.PI);
      } else { r.hornFc=null; }
      if(S.hornLen>maxLen){ r.warn.push('Halslängden får inte plats rakt i lådan (max ca '+Math.round(maxLen)+' mm här). Kortare halslängd eller djupare låda behövs.'); }
      if(throatSide<S.cut*0.9){ r.warn.push('Elementen ryms inte i sin egen kanal. Minska antalet element eller gör lådan bredare/högre.'); }
      if(mouthH<=15){ r.warn.push('Porten ovanför hornen lämnar för lite höjd åt hornmunnarna. Öka lådans höjd eller minska portarean.'); }
      if(r.tooShort){ r.warn.push('Den önskade avstämningen ger en port kortare än 5 mm. Öka avstämningen eller minska portarean.'); }
      else if(r.len>r.Di){ r.warn.push('Porten ovanför hornen behöver ca '+Math.round(r.len)+' mm men lådan är bara ca '+Math.round(r.Di)+' mm djup. Öka djupet eller höj avstämningen.'); }
      if(r.net<=0){ r.warn.push('Porten tar upp mer volym än lådan har. Minska portarean, gör lådan större eller höj avstämningen.'); }
      r.fw=r.Wi; r.xs=r.cells.map(function(c){ return c.cx; });
      r.slots=[r.slot]; r.dividerX=[];
      return r;
    }
    if(po){
      var A=S.area*100;
      var portCount=under?S.n:1;
      var centerSplit=under && S.type==='mid-center';
      r.centerSplit=centerSplit;
      r.dividerVol=under&&!centerSplit?(portCount-1)*t*r.Hi*r.Di/1e6:0;
      var availVol=r.gross-r.disp-r.dividerVol-r.cornerBraceVol;
      if(centerSplit){
        var clearPortWidth=r.Wi/S.n-S.cut*1.12;
        var maxPortWidth=Math.max(15,Math.min(r.Wi*0.3,clearPortWidth));
        var centerSol=solvePort(A,S.fb,r.gross-r.disp);
        var minPortWidth=A/Math.max(1,r.Hi-2*t);
        r.portW=Math.max(15,Math.min(maxPortWidth,Math.max(minPortWidth,centerSol.ok?centerSol.L*0.8:maxPortWidth)));
        r.sh=A/r.portW;
        r.branchDepth=r.portW/2;
        r.slot={
          x0:-r.portW/2,x1:r.portW/2,
          y0:S.H/2-r.sh/2,y1:S.H/2+r.sh/2
        };
        r.slots=[r.slot]; r.dividerX=[];
        r.pvArea=A+t*r.portW;
        yb=t;
        if(clearPortWidth<15){
          r.warn.push('Det finns inte tillräcklig bredd mellan middarna för mittporten. Gör lådan bredare eller minska elementens utskärning.');
        }
        if(r.sh>r.Hi-2*t){
          r.warn.push('Mittporten lämnar mindre än en skivtjocklek ovanför och under öppningen. Minska portarean eller öka lådans höjd.');
        }
        if(centerSol.ok){
          r.len=centerSol.L;
          r.maxStraight=r.len<=r.Di?r.len:Math.max(0,r.Di-r.branchDepth);
          r.straightLen=Math.min(r.len,r.maxStraight);
          r.turnLen=Math.max(0,r.len-r.straightLen);
          r.turnMax=Math.max(0,r.Wi/2-r.portW/2-t);
          r.turnName='åt vänster och höger';
          r.route=r.turnLen>5?'Mittport som delar sig åt vänster och höger':'Mittport rakt bakåt';
          if(r.turnLen>5 && r.straightLen-r.branchDepth<t*2){
            r.warn.push('Mittportens raka del är för kort för skivorna runt sidokanalerna. Ändra portarea, avstämning eller lådans mått.');
          }
          if(r.turnLen>5 && r.turnLen<t*2){
            r.warn.push('Sidokanalerna blir för korta för skivtjockleken. Ändra portarea, avstämning eller lådans mått.');
          }
          var branchRequired=r.turnLen>5;
          var straightSideLength=Math.max(0,r.straightLen-(branchRequired?r.branchDepth:0));
          var straightBoards=2*r.portW*r.straightLen+
            2*r.sh*straightSideLength;
          var branchBoards=4*r.turnLen*(r.sh+r.branchDepth);
          var endWallArea=branchRequired?A:0;
          r.net=availVol-(A*r.len+t*(straightBoards+branchBoards+endWallArea))/1e6;
        } else {
          r.tooShort=true; r.len=null; r.net=null;
        }
      } else if(under){
        var portGaps=(portCount-1)*t;
        r.sh=A/Math.max(1,r.Wi-portGaps); r.pvArea=r.Wi*(r.sh+t);
        r.slot={x0:-r.Wi/2,x1:r.Wi/2,y0:t,y1:t+r.sh};
        yb=2*t+r.sh;
        r.slots=[]; r.dividerX=[];
        if(portCount>1){
          var prevX=r.slot.x0;
          for(var pi=1;pi<portCount;pi++){
            var boundary=r.slot.x0+(r.slot.x1-r.slot.x0)*pi/portCount;
            r.slots.push({x0:prevX,x1:boundary-t/2,y0:r.slot.y0,y1:r.slot.y1});
            r.dividerX.push(boundary);
            prevX=boundary+t/2;
          }
          r.slots.push({x0:prevX,x1:r.slot.x1,y0:r.slot.y0,y1:r.slot.y1});
          var minPortW=Math.min.apply(null,r.slots.map(function(s){ return s.x1-s.x0; }));
          if(minPortW<15){ r.warn.push('Portarna blir för smala mellan middarna (ca '+Math.round(minPortW)+' mm). Öka lådans bredd, minska portarean eller minska antalet middar.'); }
        } else {
          r.slots.push(r.slot);
        }
      }
      else { r.sw=A/r.Hi; r.pvArea=(r.sw+t)*r.Hi; }
      if(!centerSplit){
        var portVol=under?(r.gross-r.dividerVol)/portCount:r.gross-r.cornerBraceVol;
        var sol=solvePort(under?A/portCount:A,S.fb,portVol);
        if(sol.ok){
          r.len=sol.L; r.net=availVol-r.pvArea*sol.L/1e6;
          r.maxStraight=Math.max(0,r.Di-(under?r.sh:r.sw));
          r.straightLen=Math.min(r.len,r.maxStraight);
          r.turnLen=Math.max(0,r.len-r.straightLen);
          r.turnMax=under?Math.max(0,r.Hi-r.sh-t):Math.max(0,r.Wi-r.sw-t);
          r.turnName=under?'uppåt':(S.portSide==='left'?'åt höger':'åt vänster');
          r.route=r.turnLen>5?'Viker '+r.turnName:'Rak port';
        }
        else {
          r.tooShort=true;
          r.len=null; r.net=null;
        }
      }
      if(!under){
        if(S.portSide==='left'){
          r.slot={x0:-S.W/2+t,x1:-S.W/2+t+r.sw,y0:t,y1:S.H-t};
          xl=r.slot.x1+t;
        } else {
          r.slot={x0:S.W/2-t-r.sw,x1:S.W/2-t,y0:t,y1:S.H-t};
          xr=r.slot.x0-t;
        }
        r.slots=[r.slot]; r.dividerX=[];
      }
      var gap=under?r.sh:r.sw;
      if(r.tooShort){ r.warn.push('Porten blir kortare än 5 mm. Prova att öka portarean eller sänka avstämningen/önskad nettovolym.'); }
      else if(r.net<=0){ r.warn.push('Porten tar upp mer volym än lådan har. Minska portarean, gör lådan större eller höj avstämningen.'); }
      else if(r.turnLen>r.turnMax){ r.warn.push('Porten viker '+r.turnName+' och behöver ytterligare ca '+Math.round(r.turnLen)+' mm. Det finns bara ca '+Math.round(r.turnMax)+' mm för vikningen. Öka lådans '+(centerSplit?'bredd':(under?'höjd':'bredd'))+' eller höj avstämningen.'); }
      if(!under && r.sw>r.Wi*0.6){ r.warn.push('Portslitsen blir väldigt bred ('+Math.round(r.sw)+' mm). Minska portarean eller gör lådan högre.'); }
      if(under && !centerSplit && r.sh>r.Hi*0.4){ r.warn.push('Portslitsen under elementen blir hög ('+Math.round(r.sh)+' mm). Gör lådan bredare eller minska portarean.'); }
    } else {
      r.net=r.gross-r.disp;
      if(r.net<=0){ r.warn.push('Volymen räcker inte för elementens förträngning.'); }
    }
    r.fw=xr-xl; r.xs=[]; r.yc=(yb+yt)/2; r.avail=yt-yb;
    for(var i=0;i<S.n;i++){ r.xs.push(xl+r.fw/S.n*(i+0.5)); }
    var need=S.n*S.cut*1.12;
    if(r.fw<need){ r.warn.push('Elementen ryms inte i bredd. Det behövs minst ca '+Math.round(need)+' mm men det finns ca '+Math.round(r.fw)+' mm. Gör lådan bredare eller minska antalet.'); }
    if(S.cut>r.avail-6){ r.warn.push(under?'Elementen ryms inte över porten. Utskärningen är '+Math.round(S.cut)+' mm men det finns ca '+Math.round(r.avail)+' mm över porten.':'Utskärningen är större än lådans invändiga höjd.'); }
    else if(S.cut*1.16>S.H-yb+t){ r.warn.push('Elementets fläns (ca '+Math.round(S.cut*1.16)+' mm) är större än ytan där det ska sitta.'); }
    return r;
  }


  function packCutParts(parts,orderMode,sheetWidth,sheetHeight,kerfWidth){
    var sheetW=sheetWidth||1220, sheetH=sheetHeight||2440, kerf=kerfWidth==null?3:kerfWidth;
    var rotateFirst=orderMode>=6, sortMode=rotateFirst?orderMode-6:orderMode;
    var pieces=[];
    parts.forEach(function(part){
      for(var i=0;i<part.count;i++){
        pieces.push({label:part.label+(part.count>1?' '+(i+1):''),width:part.width,height:part.height});
      }
    });
    pieces.sort(function(a,b){
      if(sortMode===1){ return Math.max(b.width,b.height)-Math.max(a.width,a.height); }
      if(sortMode===2){ return b.width-a.width || b.height-a.height; }
      if(sortMode===3){ return b.height-a.height || b.width-a.width; }
      if(sortMode===4){ return (a.width*a.height)-(b.width*b.height); }
      if(sortMode===5){ return Math.min(b.width,b.height)-Math.min(a.width,a.height); }
      return (b.width*b.height)-(a.width*a.height) || Math.max(b.width,b.height)-Math.max(a.width,a.height);
    });
    var sheets=[], impossible=[];
    function findPlacement(sheet,piece,index){
      var best=null;
      sheet.free.forEach(function(free){
        [false,true].forEach(function(rotated){
          if(rotated && piece.width===piece.height){ return; }
          var width=rotated?piece.height:piece.width, height=rotated?piece.width:piece.height;
          var usedW=width+(free.x+width<sheetW?kerf:0);
          var usedH=height+(free.y+height<sheetH?kerf:0);
          if(usedW>free.w || usedH>free.h){ return; }
          var leftoverW=free.w-usedW, leftoverH=free.h-usedH;
          var shortFit=Math.min(leftoverW,leftoverH), longFit=Math.max(leftoverW,leftoverH);
          var rotationFit=rotateFirst&&!rotated?1:0;
          if(!best || (rotateFirst && rotationFit<best.rotationFit) ||
            (rotationFit===best.rotationFit && (shortFit<best.shortFit || (shortFit===best.shortFit && longFit<best.longFit)))){
            best={sheetIndex:index,freeIndex:sheet.free.indexOf(free),x:free.x,y:free.y,width:width,height:height,usedW:usedW,usedH:usedH,rotated:rotated,shortFit:shortFit,longFit:longFit,rotationFit:rotationFit};
          }
        });
      });
      return best;
    }
    function intersects(a,b){
      return a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;
    }
    function splitFreeRects(sheet,used){
      var next=[];
      sheet.free.forEach(function(free){
        if(!intersects(free,used)){ next.push(free); return; }
        var right=free.x+free.w, bottom=free.y+free.h;
        if(used.x>free.x){ next.push({x:free.x,y:free.y,w:used.x-free.x,h:free.h}); }
        if(used.x+used.w<right){ next.push({x:used.x+used.w,y:free.y,w:right-(used.x+used.w),h:free.h}); }
        if(used.y>free.y){ next.push({x:free.x,y:free.y,w:free.w,h:used.y-free.y}); }
        if(used.y+used.h<bottom){ next.push({x:free.x,y:used.y+used.h,w:free.w,h:bottom-(used.y+used.h)}); }
      });
      sheet.free=next.filter(function(rect,index){
        if(rect.w<=0 || rect.h<=0){ return false; }
        return !next.some(function(other,otherIndex){
          return index!==otherIndex && rect.x>=other.x && rect.y>=other.y &&
            rect.x+rect.w<=other.x+other.w && rect.y+rect.h<=other.y+other.h;
        });
      });
    }
    pieces.forEach(function(piece){
      if((piece.width>sheetW || piece.height>sheetH) && (piece.height>sheetW || piece.width>sheetH)){
        impossible.push(piece);
        return;
      }
      var best=null;
      sheets.forEach(function(sheet,index){
        var candidate=findPlacement(sheet,piece,index);
        if(candidate && (!best || (rotateFirst && candidate.rotationFit<best.rotationFit) ||
          (candidate.rotationFit===best.rotationFit && (candidate.shortFit<best.shortFit ||
          (candidate.shortFit===best.shortFit && candidate.longFit<best.longFit))))){ best=candidate; }
      });
      if(!best){
        var sheet={free:[{x:0,y:0,w:sheetW,h:sheetH}],placed:[]};
        sheets.push(sheet);
        best=findPlacement(sheet,piece,sheets.length-1);
      }
      if(!best){ impossible.push(piece); return; }
      var target=sheets[best.sheetIndex];
      target.placed.push({label:piece.label,x:best.x,y:best.y,width:best.width,height:best.height,rotated:best.rotated});
      splitFreeRects(target,{x:best.x,y:best.y,w:best.usedW,h:best.usedH});
    });
    return {sheets:sheets,impossible:impossible,width:sheetW,height:sheetH,kerf:kerf};
  }
  function findBestCutLayout(parts,sheetWidth,sheetHeight,kerf){
    var layout=null, bestBounds=Infinity;
    for(var mode=0;mode<12;mode++){
      var candidate=packCutParts(parts,mode,sheetWidth,sheetHeight,kerf);
      var bounds=candidate.sheets.reduce(function(total,sheet){
        var maxX=0,maxY=0;
        sheet.placed.forEach(function(piece){
          maxX=Math.max(maxX,piece.x+piece.width);
          maxY=Math.max(maxY,piece.y+piece.height);
        });
        return total+maxX*maxY;
      },0);
      if(!layout || candidate.sheets.length<layout.sheets.length ||
        (candidate.sheets.length===layout.sheets.length && bounds<bestBounds)){
        layout=candidate; bestBounds=bounds;
      }
    }
    return layout;
  }
  var MDF_SHEET_PRICES_INCL_VAT={12:529,16:579,19:679,22:895,25:1095};
  var CARPET_SHEET={width:2000,height:1420,priceInclVat:179};
  var TERMINAL_PRICE_INCL_VAT=45;
  function formatSek(amount){
    return new Intl.NumberFormat('sv-SE',{maximumFractionDigits:0}).format(amount)+' kr';
  }
  function formatSekExact(amount){
    return new Intl.NumberFormat('sv-SE',{minimumFractionDigits:2,maximumFractionDigits:2}).format(amount)+' kr';
  }
  function formatSquareMetres(areaMm2){
    return new Intl.NumberFormat('sv-SE',{minimumFractionDigits:2,maximumFractionDigits:2}).format(areaMm2/1000000)+' m²';
  }
  function renderCutPlan(parts,thickness,finish,box,terminalCount){
    var plan=$('cut-plan');
    plan.textContent='';
    var layout=findBestCutLayout(parts,1220,2440,3);
    var mdfPurchaseTotal=null, mdfPartValue=null, carpetPurchaseTotal=null, carpetPartValue=0;
    var summary=document.createElement('p');
    summary.className='sheet-plan-summary';
    summary.textContent='Förslag: '+layout.sheets.length+' '+(layout.sheets.length===1?'skiva':'skivor')+
      ' på 1220 × 2440 mm. Delar får vridas 90°. Beräknat sågspår: '+layout.kerf+' mm.';
    plan.appendChild(summary);
    var cost=document.createElement('p');
    cost.className='sheet-plan-cost';
    var partCost=null;
    if(layout.impossible.length){
      cost.textContent='MDF-kostnad kan inte beräknas eftersom minst en del inte ryms på skivan.';
    } else if(!Object.prototype.hasOwnProperty.call(MDF_SHEET_PRICES_INCL_VAT,thickness)){
      cost.textContent='MDF-pris saknas för '+thickness+' mm.';
    } else {
      var pricePerSheet=MDF_SHEET_PRICES_INCL_VAT[thickness];
      var partArea=layout.sheets.reduce(function(total,sheet){
        return total+sheet.placed.reduce(function(sheetTotal,piece){
          return sheetTotal+piece.width*piece.height;
        },0);
      },0);
      mdfPurchaseTotal=layout.sheets.length*pricePerSheet;
      mdfPartValue=partArea/(layout.width*layout.height)*pricePerSheet;
      cost.textContent='Skivinköp ('+thickness+' mm): '+layout.sheets.length+' × '+formatSek(pricePerSheet)+
        ' = '+formatSek(mdfPurchaseTotal)+' inkl. moms.';
      partCost=document.createElement('p');
      partCost.className='sheet-plan-part-cost';
      partCost.textContent='Delarnas MDF-värde (utan spill och sågspår): '+
        formatSekExact(mdfPartValue)+' inkl. moms ('+
        formatSquareMetres(partArea)+' panelarea).';
    }
    plan.appendChild(cost);
    if(partCost){ plan.appendChild(partCost); }
    if(finish==='matta'){
      var carpetParts=[
        {label:'Fram',count:1,width:box.width,height:box.height},
        {label:'Bak',count:1,width:box.width,height:box.height},
        {label:'Topp',count:1,width:box.width,height:box.depth},
        {label:'Botten',count:1,width:box.width,height:box.depth},
        {label:'Sidor',count:2,width:box.height,height:box.depth}
      ];
      var carpetLayout=findBestCutLayout(carpetParts,CARPET_SHEET.width,CARPET_SHEET.height,0);
      var carpetArea=carpetParts.reduce(function(total,piece){
        return total+piece.count*piece.width*piece.height;
      },0);
      carpetPartValue=carpetArea/(CARPET_SHEET.width*CARPET_SHEET.height)*CARPET_SHEET.priceInclVat;
      var carpetPurchase=document.createElement('p');
      carpetPurchase.className='sheet-plan-cost';
      if(carpetLayout.impossible.length){
        carpetPurchase.textContent='Mattinköp kan inte beräknas: minst en utsida ryms inte på mattan.';
      } else {
        var carpetSheetCount=carpetLayout.sheets.length;
        carpetPurchaseTotal=carpetSheetCount*CARPET_SHEET.priceInclVat;
        carpetPurchase.textContent='Mattinköp ('+CARPET_SHEET.width+' × '+CARPET_SHEET.height+' mm): '+
          carpetSheetCount+' × '+formatSek(CARPET_SHEET.priceInclVat)+' = '+
          formatSek(carpetPurchaseTotal)+' inkl. moms.';
      }
      plan.appendChild(carpetPurchase);
      var carpetPartCost=document.createElement('p');
      carpetPartCost.className='sheet-plan-part-cost';
      carpetPartCost.textContent='Mattvärde för sex utsidor: '+
        formatSekExact(carpetPartValue)+
        ' inkl. moms, '+formatSquareMetres(carpetArea)+' yta.';
      plan.appendChild(carpetPartCost);
      var carpetNote=document.createElement('p');
      carpetNote.className='sheet-plan-note';
      carpetNote.textContent='Mattkostnaden räknas på hela ytan av lådans sex utsidor. Högtalar- och portöppningar dras inte av; portens insida, sömsmån och överlapp ingår inte.';
      plan.appendChild(carpetNote);
    }
    var terminalTotal=terminalCount*TERMINAL_PRICE_INCL_VAT;
    var terminalCost=document.createElement('p');
    terminalCost.className='sheet-plan-cost';
    terminalCost.textContent='Högtalarterminaler: '+terminalCount+' × '+
      formatSek(TERMINAL_PRICE_INCL_VAT)+' = '+formatSek(terminalTotal)+' inkl. moms.';
    plan.appendChild(terminalCost);
    var totalPurchase=document.createElement('p');
    totalPurchase.className='sheet-plan-total';
    if(mdfPurchaseTotal==null || (finish==='matta' && carpetPurchaseTotal==null)){
      totalPurchase.textContent='Totalt materialinköp kan inte beräknas eftersom en eller flera delar inte ryms på skivorna.';
    } else {
      totalPurchase.textContent='Totalt materialinköp: '+
        formatSek(mdfPurchaseTotal+terminalTotal+(finish==='matta'?carpetPurchaseTotal:0))+' inkl. moms.';
    }
    plan.appendChild(totalPurchase);
    var totalPartValue=document.createElement('p');
    totalPartValue.className='sheet-plan-total';
    if(mdfPartValue==null){
      totalPartValue.textContent='Totalt materialvärde för delarna kan inte beräknas.';
    } else {
      totalPartValue.textContent='Totalt materialvärde för delarna: '+
        formatSekExact(mdfPartValue+terminalTotal+(finish==='matta'?carpetPartValue:0))+' inkl. moms.';
    }
    plan.appendChild(totalPartValue);
    var svgNS='http://www.w3.org/2000/svg';
    var colors=['#d9b38c','#b9d6c2','#c6c6e8','#e6c6a8','#a9d8e5','#e7d79a','#d7b4ca'];
    layout.sheets.forEach(function(sheet,index){
      var section=document.createElement('section');
      section.className='sheet-plan-item';
      var heading=document.createElement('h3');
      heading.textContent='Skiva '+(index+1);
      section.appendChild(heading);
      var svg=document.createElementNS(svgNS,'svg');
      svg.setAttribute('viewBox','0 0 '+layout.width+' '+layout.height);
      svg.setAttribute('role','img');
      svg.setAttribute('aria-label','Sågplan för skiva '+(index+1)+', 1220 gånger 2440 millimeter');
      var background=document.createElementNS(svgNS,'rect');
      background.setAttribute('class','sheet-board');
      background.setAttribute('x','0'); background.setAttribute('y','0');
      background.setAttribute('width',String(layout.width)); background.setAttribute('height',String(layout.height));
      svg.appendChild(background);
      sheet.placed.forEach(function(piece,pieceIndex){
        var group=document.createElementNS(svgNS,'g');
        var rect=document.createElementNS(svgNS,'rect');
        rect.setAttribute('class','sheet-piece');
        rect.setAttribute('x',String(piece.x)); rect.setAttribute('y',String(piece.y));
        rect.setAttribute('width',String(piece.width)); rect.setAttribute('height',String(piece.height));
        rect.setAttribute('fill',colors[pieceIndex%colors.length]);
        var title=document.createElementNS(svgNS,'title');
        title.textContent=piece.label+' – '+piece.width+' × '+piece.height+' mm'+(piece.rotated?' (vriden 90°)':'');
        rect.appendChild(title); group.appendChild(rect);
        if(piece.width>=100 && piece.height>=65){
          var label=document.createElementNS(svgNS,'text');
          label.setAttribute('class','sheet-piece-label');
          label.setAttribute('x',String(piece.x+piece.width/2));
          label.setAttribute('y',String(piece.y+piece.height/2));
          label.setAttribute('font-size',String(Math.min(30,Math.max(14,Math.min(piece.width,piece.height)*0.14))));
          var line1=document.createElementNS(svgNS,'tspan');
          line1.setAttribute('x',String(piece.x+piece.width/2)); line1.setAttribute('dy','-0.15em'); line1.textContent=piece.label;
          var line2=document.createElementNS(svgNS,'tspan');
          line2.setAttribute('x',String(piece.x+piece.width/2)); line2.setAttribute('dy','1.25em');
          line2.textContent=piece.width+' × '+piece.height+' mm'+(piece.rotated?' · vriden':'');
          label.appendChild(line1); label.appendChild(line2); group.appendChild(label);
        }
        svg.appendChild(group);
      });
      section.appendChild(svg);
      var pieceList=document.createElement('ul');
      pieceList.className='sheet-piece-list';
      sheet.placed.forEach(function(piece){
        var item=document.createElement('li');
        var label=document.createElement('strong');
        label.textContent=piece.label+': ';
        item.appendChild(label);
        item.appendChild(document.createTextNode(piece.width+' × '+piece.height+' mm'+(piece.rotated?' (vriden 90°)':'')));
        pieceList.appendChild(item);
      });
      section.appendChild(pieceList);
      plan.appendChild(section);
    });
    if(layout.impossible.length){
      var warning=document.createElement('p');
      warning.className='sheet-plan-warning';
      warning.textContent='Får inte plats på en skiva ens efter vridning: '+layout.impossible.map(function(piece){
        return piece.label+' ('+piece.width+' × '+piece.height+' mm)';
      }).join(', ')+'. Kontrollera måtten eller välj större skivformat.';
      plan.appendChild(warning);
    }
    var note=document.createElement('p');
    note.className='sheet-plan-note';
    note.textContent='Placeringen är ett beräknat förslag och inte en garanti för optimalt minimalt spill. Sågspåret är reserverat mellan delarna. Stag och dubbel baffel ingår inte i såglistan. Mät skivan och kontrollera måtten före kapning.';
    plan.appendChild(note);
  }

  function showResults(){
    $('tag').textContent=S.W+' × '+S.H+' × '+S.D+' mm';
    $('r-out').textContent=S.W+' × '+S.H+' × '+S.D;
    $('r-in').textContent=Math.round(R.Wi)+' × '+Math.round(R.Hi)+' × '+Math.round(R.Di);
    $('r-gross').textContent=fmt(R.gross,1)+' L';
    $('r-net').textContent=(R.net!=null && R.net>0)?fmt(R.net,1)+' L':'–';
    $('outer-dimensions-label').textContent=S.isOwner?'Yttermått':'Mått';
    $('volume-label').textContent=S.isOwner?'Nettovolym':'Volym';
    document.querySelectorAll('[data-owner-result]').forEach(function(result){ result.hidden=!S.isOwner; });
    $('owner-seam-controls').hidden=!S.isOwner;
    $('f-d-display').textContent=S.D+' mm';
    $('r-elem').textContent=Math.round(S.n*S.cut)+' av '+Math.round(R.fw)+' mm';
    var under=isMidType(S.type), po=(S.type==='reflex'||under||S.type==='horn'), isHorn=S.type==='horn';
    $('w-slot').hidden=!po||!S.isOwner; $('w-len').hidden=!po||!S.isOwner; $('w-route').hidden=!po||!S.isOwner;
    $('w-slot').querySelector('dt').textContent=R.centerSplit?'Portöppning mellan middarna':'Port per midd, bredd × höjd';
    $('w-len').querySelector('dt').textContent=R.centerSplit?'Mittportens längd, uppskattad':(under?'Portlängd per port, uppskattad':'Portlängd, uppskattad');
    $('w-route').querySelector('dt').textContent=R.centerSplit?'Mittportens väg':(under?'Portarnas väg':'Portens väg');
    $('grp-port').hidden=!po; $('grp-horn').hidden=!isHorn;
    $('w-throat').hidden=!isHorn; $('w-mouth').hidden=!isHorn; $('w-fc').hidden=!isHorn;
    if(po){
      $('r-slot').textContent=isHorn?Math.round(R.Wi)+' × '+Math.round(R.portH)+' mm':(R.centerSplit?Math.round(R.portW)+' × '+Math.round(R.sh)+' mm':(under?((R.slots&&R.slots.length>1)?R.slots.length+' st, '+Math.round(R.slots[0].x1-R.slots[0].x0)+' × '+Math.round(R.sh)+' mm vardera':Math.round(R.Wi)+' × '+Math.round(R.sh)+' mm'):Math.round(R.sw)+' × '+Math.round(R.Hi)+' mm'));
      $('r-len').textContent=(R.len!=null)?Math.round(R.len)+' mm':'–';
      $('r-route').textContent=(R.len!=null)?R.route+(R.turnLen>5?' ('+Math.round(R.straightLen)+' mm rakt + '+Math.round(R.turnLen)+' mm '+R.turnName+')':''):'–';
    }
    if(isHorn){
      $('r-throat').textContent=fmt(R.throatPer,0)+' cm²';
      $('r-mouth').textContent=fmt(R.mouthPer,0)+' cm²';
      $('r-fc').textContent=(R.hornFc!=null)?Math.round(R.hornFc)+' Hz':'–';
    }
    var w=$('warn');
    if(R.warn.length){
      w.hidden=false; w.textContent='';
      var p=document.createElement('p'); p.textContent='Kolla det här:'; w.appendChild(p);
      var ul=document.createElement('ul');
      R.warn.forEach(function(m){ var li=document.createElement('li'); li.textContent=m; ul.appendChild(li); });
      w.appendChild(ul);
    } else { w.hidden=true; w.textContent=''; }

    var t=S.t, parts=[
      {label:'Front',count:1,width:S.W,height:S.H},
      {label:'Bak',count:1,width:S.W,height:S.H},
      {label:'Topp',count:1,width:S.W,height:S.D-2*t},
      {label:'Botten',count:1,width:S.W,height:S.D-2*t},
      {label:'Sidor',count:2,width:S.H-2*t,height:S.D-2*t}
    ];
    if(under && R.dividerX && R.dividerX.length){
      parts.push({label:'Avdelarvägg mellan middar',count:R.dividerX.length,width:Math.round(R.Hi),height:Math.round(R.Di)});
    }
    if(po && R.len!=null && R.centerSplit){
      var centerStraight=Math.max(5,Math.round(R.straightLen-t));
      var centerSide=Math.max(5,Math.round(R.straightLen-(R.turnLen>5?R.branchDepth:0)-t));
      parts.push({label:'Mittport, topp och botten',count:2,width:Math.round(R.portW),height:centerStraight});
      parts.push({label:'Mittport, sidor',count:2,width:Math.round(R.sh),height:centerSide});
      if(R.turnLen>5){
        parts.push({label:'Mittport, ändvägg',count:1,width:Math.round(R.portW),height:Math.round(R.sh)});
        var centerTurnFits=R.turnLen<=R.turnMax;
        parts.push({label:'Sidokanaler åt höger/vänster, topp och botten'+(centerTurnFits?'':' (ryms ej)'),count:4,width:Math.round(R.turnLen),height:Math.round(R.branchDepth)});
        parts.push({label:'Sidokanaler åt höger/vänster, fram- och bakstycken'+(centerTurnFits?'':' (ryms ej)'),count:4,width:Math.round(R.turnLen),height:Math.round(R.sh)});
      }
    } else if(po && R.len!=null){
      var pl=Math.round(Math.max(5,R.straightLen-t));
      if(under){
        R.slots.forEach(function(slot,index){
          parts.push({label:'Portvägg rak, port '+(index+1),count:1,width:Math.round(slot.x1-slot.x0),height:pl});
        });
      } else {
        parts.push({label:'Portvägg rak',count:1,width:isHorn?Math.round(R.Wi):Math.round(R.Hi),height:pl});
      }
      if(R.turnLen>5){
        var turnFits=R.turnLen<=R.turnMax;
        if(under){
          R.slots.forEach(function(slot,index){
            parts.push({label:'Portvägg upp, port '+(index+1)+(turnFits?'':' (ryms ej)'),count:1,width:Math.round(slot.x1-slot.x0),height:Math.round(R.turnLen)});
          });
        } else {
          parts.push({label:'Portvägg vänster'+(turnFits?'':' (ryms ej)'),count:1,width:Math.round(R.Hi),height:Math.round(R.turnLen)});
        }
      }
    }
    if(S.type==='reflex'){
      parts.push({label:'Triangulära hörnstag ('+CORNER_BRACE_WIDTH+' × '+CORNER_BRACE_DEPTH+' mm)',count:CORNER_BRACE_COUNT,width:Math.round(R.Hi),height:CORNER_BRACE_DEPTH});
    }
    $('cut-body').innerHTML=parts.map(function(part){
      return '<tr><td>'+part.label+'</td><td>'+part.count+'</td><td>'+part.width+' × '+part.height+'</td></tr>';
    }).join('')+(isHorn?'<tr><td colspan="3" style="color:var(--muted);font-style:italic">Hornkanalernas vinklade väggar är inte med här - såga dem efter mun- och halsmåtten ovan.</td></tr>':'');
    $('cut-parts-note').textContent=R.centerSplit
      ?(R.turnLen>5?'Mittporten går rakt bakåt och viker sedan åt vänster och höger.':'Mittporten går rakt bakåt utan sidovikning.')+' Såglistan visar beräknade skivor; kontrollera passning, skivtjocklek och portmått före sågning. Stag och dubbel baffel ingår inte.'
      :'Front och bak täcker hela lådans utsida. Topp, botten och sidor läggs mellan dem. Middlådor får avdelarväggar mellan middarna och portväggarna delas upp per port. Portkanalens övriga sidor är lådans egna paneler; en vikning ger en extra portvägg. Baslådans två triangulära hörnstag sitter i de bakre hörnen, har 45 × 55 mm planmått och går mellan topp och botten; såga den diagonala kanten manuellt. Övriga stag och dubbel baffel är inte med.';
    if(S.isOwner){ renderCutPlan(parts,S.t,S.finish,{width:S.W,height:S.H,depth:S.D},S.terms.length); }
    else { $('cut-plan').textContent=''; }
    cv.setAttribute('aria-label','3D-modell av lådan, '+S.W+' gånger '+S.H+' gånger '+S.D+' millimeter'+((R.net!=null&&R.net>0)?', nettovolym ca '+fmt(R.net,0)+' liter':'')+'. Använd piltangenterna för att vrida och plus och minus för att zooma.');
  }

  /* ---------- texturer ---------- */
  var pats={};
  function noiseCanvas(kind,hex,sz){
    var c=document.createElement('canvas'); c.width=sz; c.height=sz;
    var g=c.getContext('2d');
    g.fillStyle=hex; g.fillRect(0,0,sz,sz);
    var seed=12345;
    function rnd(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }
    var n=kind==='carpet'?sz*sz*0.5:sz*sz*0.3, i, x, y, r, d;
    for(i=0;i<n;i++){
      x=rnd()*sz; y=rnd()*sz; r=kind==='carpet'?1+rnd()*2.2:0.6+rnd()*1.2; d=rnd()<0.5;
      g.fillStyle=d?'rgba(0,0,0,'+(0.08+rnd()*0.16)+')':'rgba(255,255,255,'+(0.06+rnd()*0.14)+')';
      g.fillRect(x,y,r,r);
    }
    if(kind==='mdf'){
      /* Långa, mjuka ådringslinjer i varierande längd och ton - som fanerytan
         på en riktig plywoodlåda, inte bara jämnt brus. */
      for(i=0;i<26;i++){
        var y0=rnd()*sz, len=sz*(0.35+rnd()*0.65), x0=rnd()*sz*0.3;
        var dark=rnd()<0.6, a=0.05+rnd()*0.09;
        g.strokeStyle=dark?'rgba(80,52,26,'+a+')':'rgba(255,235,190,'+(a*0.8)+')';
        g.lineWidth=0.6+rnd()*1.4;
        g.beginPath();
        var yy=y0;
        g.moveTo(x0,yy);
        for(x=x0;x<x0+len && x<sz*1.3;x+=sz*0.08){ yy+=(rnd()-0.5)*2.2; g.lineTo(x,yy); }
        g.stroke();
      }
      for(i=0;i<5;i++){
        var by=rnd()*sz, bh=sz*(0.04+rnd()*0.08);
        g.fillStyle='rgba(60,38,18,'+(0.03+rnd()*0.04)+')';
        g.fillRect(0,by,sz,bh);
      }
    }
    return c;
  }
  function getPattern(kind,hex){
    var key=kind+hex;
    if(pats[key]){ return pats[key]; }
    if(kind==='mdf'){ pats[key]=hex; return hex; }
    var sz=kind==='carpet'?64:160, p=ctx.createPattern(noiseCanvas(kind,hex,sz),'repeat'), mm=kind==='carpet'?60:230;
    try{ p.setTransform(new DOMMatrix([mm/sz,0,0,mm/sz,0,0])); }catch(e){}
    pats[key]=p; return p;
  }

  /* ---------- rendering ---------- */
  var scheduled=false;
  function invalidate(){ if(scheduled){ return; } scheduled=true; requestAnimationFrame(function(){ scheduled=false; draw(); }); }

  function resize(){
    var r=cv.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
    var w=Math.max(1,Math.round(r.width*dpr)), h=Math.max(1,Math.round(r.height*dpr));
    if(cv.width!==w || cv.height!==h){ cv.width=w; cv.height=h; }
    invalidate();
  }

  function draw(){
    if(!R){ return; }
    var cw=cv.width, ch=cv.height;
    if(!cw || !ch){ return; }
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,cw,ch);
    var W=S.W, H=S.H, D=S.D, t=S.t, dpr=cw/(cv.clientWidth||cw);
    var Rb=0.5*Math.sqrt(W*W+H*H+D*D), fov=35*Math.PI/180, f=(ch/2)/Math.tan(fov/2);
    var dist=Rb/Math.sin(fov/2)*1.02/cam.zoom;
    var tg=[0,H/2,0], sp=Math.sin(cam.ph), cp=Math.cos(cam.ph);
    var pos=[tg[0]+dist*sp*Math.sin(cam.th), tg[1]+dist*cp, tg[2]+dist*sp*Math.cos(cam.th)];
    var F=norm(sub(tg,pos)), Rt=norm(cross(F,[0,1,0])), Up=cross(Rt,F);
    function P(p){ var v=sub(p,pos), zc=dot(v,F), k=f/zc; return [cw/2+dot(v,Rt)*k, ch/2-dot(v,Up)*k, zc]; }
    var css=getComputedStyle(cv.closest('#lada')||document.documentElement);
    var lineCol=css.getPropertyValue('--line').trim()||'#1F4E8C';
    var fin=S.finish, col=current();
    var under=isMidType(S.type), po=(S.type==='reflex'||under||S.type==='horn'), isHornT=S.type==='horn';
    var LIGHT=norm([-0.35,0.75,0.55]);
    var zF=D/2;

    function addPoly(pts){ ctx.moveTo(pts[0][0],pts[0][1]); for(var i=1;i<pts.length;i++){ ctx.lineTo(pts[i][0],pts[i][1]); } ctx.closePath(); }
    function poly(pts){ ctx.beginPath(); addPoly(pts); }

    /* golv och skugga */
    var G=Math.ceil(Math.max(W,D)*0.9/100)*100, x, z;
    ctx.save();
    ctx.strokeStyle=lineCol; ctx.globalAlpha=0.2; ctx.lineWidth=Math.max(1,dpr);
    ctx.beginPath();
    for(x=-G;x<=G;x+=100){ var a=P([x,0,-G]), b=P([x,0,G]); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); }
    for(z=-G;z<=G;z+=100){ var c1=P([-G,0,z]), d1=P([G,0,z]); ctx.moveTo(c1[0],c1[1]); ctx.lineTo(d1[0],d1[1]); }
    ctx.stroke();
    ctx.restore();
    [1.22,1.12,1.04].forEach(function(s){
      poly([[-W/2*s,0,-D/2*s],[W/2*s,0,-D/2*s],[W/2*s,0,D/2*s],[-W/2*s,0,D/2*s]].map(P));
      ctx.fillStyle='rgba(0,0,0,0.09)'; ctx.fill();
    });

    /* sidor */
    var xL=-W/2, xR=W/2, zB=-D/2;
    var faces=[
      {id:'front',n:[0,0,1],O:[xL,0,zF],U:[W,0,0],V:[0,H,0]},
      {id:'back',n:[0,0,-1],O:[xR,0,zB],U:[-W,0,0],V:[0,H,0]},
      {id:'right',n:[1,0,0],O:[xR,0,zF],U:[0,0,-D],V:[0,H,0]},
      {id:'left',n:[-1,0,0],O:[xL,0,zB],U:[0,0,D],V:[0,H,0]},
      {id:'top',n:[0,1,0],O:[xL,H,zF],U:[W,0,0],V:[0,0,-D]},
      {id:'bottom',n:[0,-1,0],O:[xL,0,zB],U:[W,0,0],V:[0,0,D]}
    ];
    faces.forEach(function(fc){
      fc.vis=dot(fc.n,sub(pos,fc.O))>0;
      fc.lu=len(fc.U); fc.lv=len(fc.V);
      var O=fc.O, U=fc.U, V=fc.V;
      fc.c=[O,add(O,U),add(add(O,U),V),add(O,V)].map(P);
      fc.ctr=add(O,add([U[0]/2,U[1]/2,U[2]/2],[V[0]/2,V[1]/2,V[2]/2]));
    });

    function setFace(fc){
      var c=fc.c;
      poly(c); ctx.clip();
      ctx.setTransform((c[1][0]-c[0][0])/fc.lu,(c[1][1]-c[0][1])/fc.lu,(c[3][0]-c[0][0])/fc.lv,(c[3][1]-c[0][1])/fc.lv,c[0][0],c[0][1]);
    }

    function paintBase(fc,alpha){
      ctx.save(); ctx.globalAlpha=alpha; setFace(fc);
      var lu=fc.lu, lv=fc.lv, e=Math.max(lu,lv);
      if(fc.id==='front' && !isHornT){
        var corners=fc.c, a=(corners[1][0]-corners[0][0])/lu, b=(corners[1][1]-corners[0][1])/lu;
        var c=(corners[3][0]-corners[0][0])/lv, d=(corners[3][1]-corners[0][1])/lv;
        ctx.setTransform(1,0,0,1,0,0);
        ctx.beginPath(); ctx.rect(-cw,-ch,cw*3,ch*3);
        R.xs.forEach(function(cx){ addPoly(circ(cx,R.yc,S.cut/2,zF)); });
        ctx.clip('evenodd');
        ctx.setTransform(a,b,c,d,corners[0][0],corners[0][1]);
      }
      if(fin==='naken'){ ctx.fillStyle=getPattern('mdf',MDF); }
      else if(fin==='matta'){ ctx.fillStyle=getPattern('carpet',col.hex); }
      else if(col.metal){
        var mg=ctx.createLinearGradient(0,0,lu,lv*0.35);
        mg.addColorStop(0,mix(col.hex,'#000000',0.35)); mg.addColorStop(0.28,col.hex);
        mg.addColorStop(0.5,mix(col.hex,'#ffffff',0.55)); mg.addColorStop(0.75,col.hex);
        mg.addColorStop(1,mix(col.hex,'#000000',0.4));
        ctx.fillStyle=mg;
      } else { ctx.fillStyle=col.hex; }
      ctx.fillRect(-e,-e,lu+2*e,lv+2*e);
      var b=0.5+0.5*Math.max(0,dot(fc.n,LIGHT)), sh=Math.max(0,(0.88-b)/0.88)*0.6;
      if(sh>0){ ctx.fillStyle='rgba(0,0,0,'+sh+')'; ctx.fillRect(-e,-e,lu+2*e,lv+2*e); }
      if(fin==='lack'){
        var vd=norm(sub(pos,fc.ctr)), uh=[fc.U[0]/lu,fc.U[1]/lu,fc.U[2]/lu];
        var hl=Math.min(0.95,Math.max(0.05,0.5+0.55*dot(vd,uh)));
        var ga=col.metal?0.34:(col.id==='svart'?0.3:0.24);
        var gr=ctx.createLinearGradient(0,0,lu,0);
        gr.addColorStop(Math.max(0,hl-0.2),'rgba(255,255,255,0)');
        gr.addColorStop(hl,'rgba(255,255,255,'+ga+')');
        gr.addColorStop(Math.min(1,hl+0.2),'rgba(255,255,255,0)');
        ctx.fillStyle=gr; ctx.fillRect(-e,-e,lu+2*e,lv+2*e);
        var gv=ctx.createLinearGradient(0,lv,0,0);
        gv.addColorStop(0,'rgba(255,255,255,0.12)'); gv.addColorStop(0.5,'rgba(255,255,255,0)');
        ctx.fillStyle=gv; ctx.fillRect(-e,-e,lu+2*e,lv+2*e);
      }
      ctx.restore();
    }

    /* Allt på fronten ritas med exakt perspektiv, punkt för punkt */
    function circ(cx,cy,rad,zz){
      var pts=[], N=56, i, an;
      for(i=0;i<N;i++){ an=i/N*Math.PI*2; pts.push(P([cx+Math.cos(an)*rad,cy+Math.sin(an)*rad,zz])); }
      return pts;
    }
    function radiusPx(pts,c){ var m=0; pts.forEach(function(q){ m=Math.max(m,Math.hypot(q[0]-c[0],q[1]-c[1])); }); return m; }
    function drawDriver(cx,cy,r,zz){
      var i, an; if(zz===undefined){ zz=zF; }
      var frame=circ(cx,cy,r*1.16,zz+5), frameInner=circ(cx,cy,r*0.98,zz+5);
      ctx.beginPath(); addPoly(frame); addPoly(frameInner); ctx.fillStyle='#17191c'; ctx.fill('evenodd');
      ctx.strokeStyle='#050607'; ctx.lineWidth=Math.max(1,2*dpr); ctx.beginPath(); addPoly(frame); ctx.stroke();
      var surroundProfile=[
        {radius:0.99,z:5,color:'#17191c'},
        {radius:0.965,z:17,color:'#25282b'},
        {radius:0.92,z:30,color:'#414649'},
        {radius:0.875,z:25,color:'#323638'},
        {radius:0.825,z:10,color:'#1b1d20'},
        {radius:0.78,z:3,color:'#111315'}
      ];
      var surroundBottom=zz-10;
      for(var bottomBand=0;bottomBand<surroundProfile.length-1;bottomBand++){
        var bottomOuter=surroundProfile[bottomBand], bottomInner=surroundProfile[bottomBand+1];
        for(var bottomSegment=0;bottomSegment<56;bottomSegment++){
          var bottomStart=bottomSegment/56*Math.PI*2, bottomEnd=(bottomSegment+1)/56*Math.PI*2;
          var bottomMiddle=(bottomStart+bottomEnd)/2, bottomNormal=[0,0,-1];
          if(dot(bottomNormal,sub(pos,[cx,cy,surroundBottom]))<=0){ continue; }
          poly([
            P([cx+Math.cos(bottomStart)*r*bottomOuter.radius,cy+Math.sin(bottomStart)*r*bottomOuter.radius,surroundBottom]),
            P([cx+Math.cos(bottomEnd)*r*bottomOuter.radius,cy+Math.sin(bottomEnd)*r*bottomOuter.radius,surroundBottom]),
            P([cx+Math.cos(bottomEnd)*r*bottomInner.radius,cy+Math.sin(bottomEnd)*r*bottomInner.radius,surroundBottom]),
            P([cx+Math.cos(bottomStart)*r*bottomInner.radius,cy+Math.sin(bottomStart)*r*bottomInner.radius,surroundBottom])
          ]);
          ctx.fillStyle=shadeHex('#111315',bottomNormal); ctx.fill();
        }
      }
      for(var surroundBand=0;surroundBand<surroundProfile.length-1;surroundBand++){
        var outerProfile=surroundProfile[surroundBand], innerProfile=surroundProfile[surroundBand+1];
        for(var surroundSegment=0;surroundSegment<56;surroundSegment++){
          var surroundStart=surroundSegment/56*Math.PI*2, surroundEnd=(surroundSegment+1)/56*Math.PI*2;
          var surroundMiddle=(surroundStart+surroundEnd)/2;
          var rubberNormal=norm([Math.cos(surroundMiddle)*0.28,Math.sin(surroundMiddle)*0.28,1]);
          poly([
            P([cx+Math.cos(surroundStart)*r*outerProfile.radius,cy+Math.sin(surroundStart)*r*outerProfile.radius,zz+outerProfile.z]),
            P([cx+Math.cos(surroundEnd)*r*outerProfile.radius,cy+Math.sin(surroundEnd)*r*outerProfile.radius,zz+outerProfile.z]),
            P([cx+Math.cos(surroundEnd)*r*innerProfile.radius,cy+Math.sin(surroundEnd)*r*innerProfile.radius,zz+innerProfile.z]),
            P([cx+Math.cos(surroundStart)*r*innerProfile.radius,cy+Math.sin(surroundStart)*r*innerProfile.radius,zz+innerProfile.z])
          ]);
          ctx.fillStyle=shadeHex(outerProfile.color,rubberNormal); ctx.fill();
        }
      }
      var outerRubber=surroundProfile[0], innerRubber=surroundProfile[surroundProfile.length-1];
      for(var rubberSegment=0;rubberSegment<56;rubberSegment++){
        var rubberStart=rubberSegment/56*Math.PI*2, rubberEnd=(rubberSegment+1)/56*Math.PI*2;
        var rubberMiddle=(rubberStart+rubberEnd)/2, radialNormal=[Math.cos(rubberMiddle),Math.sin(rubberMiddle),0];
        if(dot(radialNormal,sub(pos,[cx+Math.cos(rubberMiddle)*r*outerRubber.radius,cy+Math.sin(rubberMiddle)*r*outerRubber.radius,zz]))>0){
          poly([
            P([cx+Math.cos(rubberStart)*r*outerRubber.radius,cy+Math.sin(rubberStart)*r*outerRubber.radius,zz+outerRubber.z]),
            P([cx+Math.cos(rubberEnd)*r*outerRubber.radius,cy+Math.sin(rubberEnd)*r*outerRubber.radius,zz+outerRubber.z]),
            P([cx+Math.cos(rubberEnd)*r*outerRubber.radius,cy+Math.sin(rubberEnd)*r*outerRubber.radius,surroundBottom]),
            P([cx+Math.cos(rubberStart)*r*outerRubber.radius,cy+Math.sin(rubberStart)*r*outerRubber.radius,surroundBottom])
          ]);
          ctx.fillStyle='#111315'; ctx.fill();
        }
        var innerNormal=[-radialNormal[0],-radialNormal[1],0];
        if(dot(innerNormal,sub(pos,[cx+Math.cos(rubberMiddle)*r*innerRubber.radius,cy+Math.sin(rubberMiddle)*r*innerRubber.radius,zz]))>0){
          poly([
            P([cx+Math.cos(rubberStart)*r*innerRubber.radius,cy+Math.sin(rubberStart)*r*innerRubber.radius,zz+innerRubber.z]),
            P([cx+Math.cos(rubberEnd)*r*innerRubber.radius,cy+Math.sin(rubberEnd)*r*innerRubber.radius,zz+innerRubber.z]),
            P([cx+Math.cos(rubberEnd)*r*innerRubber.radius,cy+Math.sin(rubberEnd)*r*innerRubber.radius,surroundBottom]),
            P([cx+Math.cos(rubberStart)*r*innerRubber.radius,cy+Math.sin(rubberStart)*r*innerRubber.radius,surroundBottom])
          ]);
          ctx.fillStyle='#0b0d0f'; ctx.fill();
        }
      }
      [1,2,3,4].forEach(function(profileIndex){
        var profile=surroundProfile[profileIndex];
        ctx.strokeStyle=profileIndex===2?'rgba(220,224,225,0.58)':'rgba(0,0,0,0.62)';
        ctx.lineWidth=Math.max(1,profileIndex===2?1.8*dpr:dpr); ctx.beginPath(); addPoly(circ(cx,cy,r*profile.radius,zz+profile.z)); ctx.stroke();
      });
      var coneRadius=r*0.78, coneDepth=r*0.24;
      function coneZ(x,y){
        var radial=Math.min(coneRadius,Math.hypot(x-cx,y-cy));
        return zz+2-coneDepth*(1-radial/coneRadius);
      }
      var cone=circ(cx,cy,coneRadius,zz+2), coneCenter=P([cx,cy,zz+2-coneDepth]), projectedConeRadius=radiusPx(cone,coneCenter);
      var bands=[0.78,0.7,0.62,0.54,0.46,0.38,0.32];
      for(var band=0;band<bands.length-1;band++){
        var outerRadius=r*bands[band], innerRadius=r*bands[band+1];
        var outerZ=coneZ(cx+outerRadius,cy), innerZ=coneZ(cx+innerRadius,cy);
        for(var segment=0;segment<56;segment++){
          var startAngle=segment/56*Math.PI*2, endAngle=(segment+1)/56*Math.PI*2;
          var middleAngle=(startAngle+endAngle)/2;
          var surfaceNormal=norm([Math.cos(middleAngle)*0.22,Math.sin(middleAngle)*0.22,1]);
          poly([
            P([cx+Math.cos(startAngle)*outerRadius,cy+Math.sin(startAngle)*outerRadius,outerZ]),
            P([cx+Math.cos(endAngle)*outerRadius,cy+Math.sin(endAngle)*outerRadius,outerZ]),
            P([cx+Math.cos(endAngle)*innerRadius,cy+Math.sin(endAngle)*innerRadius,innerZ]),
            P([cx+Math.cos(startAngle)*innerRadius,cy+Math.sin(startAngle)*innerRadius,innerZ])
          ]);
          ctx.fillStyle=shadeHex('#17191b',surfaceNormal); ctx.fill();
        }
      }
      ctx.save(); ctx.beginPath(); addPoly(cone); ctx.clip();
      ctx.strokeStyle='rgba(154,173,166,0.15)'; ctx.lineWidth=Math.max(0.7,dpr*0.7);
      for(var weave=-7;weave<=7;weave++){
        var y=cy+weave*r*0.095;
        var startX=cx-r*0.72, endX=cx+r*0.72;
        ctx.beginPath(); ctx.moveTo.apply(ctx,P([startX,y-r*0.08,coneZ(startX,y-r*0.08)]));
        ctx.lineTo.apply(ctx,P([endX,y+r*0.08,coneZ(endX,y+r*0.08)])); ctx.stroke();
      }
      ctx.strokeStyle='rgba(0,0,0,0.3)';
      for(var crossWeave=-7;crossWeave<=7;crossWeave++){
        var x=cx+crossWeave*r*0.095;
        var startY=cy-r*0.72, endY=cy+r*0.72;
        ctx.beginPath(); ctx.moveTo.apply(ctx,P([x-r*0.08,startY,coneZ(x-r*0.08,startY)]));
        ctx.lineTo.apply(ctx,P([x+r*0.08,endY,coneZ(x+r*0.08,endY)])); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle='rgba(255,255,255,0.1)'; ctx.lineWidth=Math.max(1,dpr); ctx.beginPath(); addPoly(cone); ctx.stroke();
      var voiceCoilOuter=circ(cx,cy,r*0.43,coneZ(cx+r*0.43,cy)), voiceCoilInner=circ(cx,cy,r*0.36,coneZ(cx+r*0.36,cy));
      ctx.beginPath(); addPoly(voiceCoilOuter); addPoly(voiceCoilInner); ctx.fillStyle='#131518'; ctx.fill('evenodd');
      ctx.strokeStyle='rgba(190,195,194,0.4)'; ctx.lineWidth=Math.max(1,dpr); ctx.beginPath(); addPoly(voiceCoilOuter); ctx.stroke();
      var capRadius=r*0.32, cap=circ(cx,cy,capRadius,coneZ(cx+capRadius,cy)), cc=P([cx,cy,coneZ(cx,cy)]), rc=radiusPx(cap,cc);
      var capGradient=ctx.createRadialGradient(cc[0]-rc*0.24,cc[1]-rc*0.3,rc*0.04,cc[0],cc[1],rc);
      capGradient.addColorStop(0,'#292b2d'); capGradient.addColorStop(0.7,'#08090a'); capGradient.addColorStop(1,'#17191b');
      ctx.beginPath(); addPoly(cap); ctx.fillStyle=capGradient; ctx.fill();
      ctx.strokeStyle='rgba(170,175,176,0.36)'; ctx.lineWidth=Math.max(1,dpr); ctx.beginPath(); addPoly(cap); ctx.stroke();
      ctx.fillStyle='#8a9099';
      for(i=0;i<8;i++){
        an=i*Math.PI/4+Math.PI/8;
        var sp2=P([cx+Math.cos(an)*r*1.08,cy+Math.sin(an)*r*1.08,zz+5]);
        var screwRadius=Math.max(1.2*dpr,r*0.022*f/sp2[2]);
        ctx.beginPath(); ctx.arc(sp2[0],sp2[1],screwRadius,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle='rgba(0,0,0,0.75)'; ctx.lineWidth=Math.max(1,dpr); ctx.stroke();
      }
    }
    function drawDriverBack(cx,cy,faceZ,r,depth){
      var mountZ=faceZ-t-2, basketZ=mountZ-Math.min(depth*0.48,D*0.32);
      var magnetFront=mountZ-Math.min(depth*0.2,D*0.14);
      var magnetBack=mountZ-Math.min(depth*0.78,D*0.5), outer=r*1.08, inner=r*0.52, ribHalf=r*0.055;
      for(var i=0;i<8;i++){
        var an=i*Math.PI/4, px=-Math.sin(an)*ribHalf, py=Math.cos(an)*ribHalf;
        var pts=[
          [cx+Math.cos(an)*outer+px,cy+Math.sin(an)*outer+py,mountZ],
          [cx+Math.cos(an)*outer-px,cy+Math.sin(an)*outer-py,mountZ],
          [cx+Math.cos(an)*inner-px,cy+Math.sin(an)*inner-py,basketZ],
          [cx+Math.cos(an)*inner+px,cy+Math.sin(an)*inner+py,basketZ]
        ].map(P);
        poly(pts); ctx.fillStyle=i%2?'#343a40':'#555d65'; ctx.fill();
        ctx.strokeStyle='rgba(0,0,0,0.55)'; ctx.lineWidth=Math.max(1,dpr); ctx.stroke();
      }
      drawAxialCylinder(cx,cy,r*0.52,magnetFront,magnetBack,'#777b7d');
      drawAxialCylinder(cx,cy,r*0.52,magnetBack,magnetBack-Math.max(8,depth*0.08),'#5e6265');
      drawAxialCylinder(cx,cy,r*0.2,magnetBack-Math.max(8,depth*0.08),magnetBack-Math.max(18,depth*0.16),'#545a5e');
    }
    function drawDriverHole(cx,cy,r,faceZ,thickness){
      var front=circ(cx,cy,r,faceZ), back=circ(cx,cy,r,faceZ-thickness);
      for(var i=0;i<front.length;i++){
        var j=(i+1)%front.length, a=i/front.length*Math.PI*2, b=(i+1)/front.length*Math.PI*2;
        var normal=norm([Math.cos((a+b)/2),Math.sin((a+b)/2),0]);
        if(dot(normal,sub(pos,[cx,cy,faceZ-thickness/2]))<=0){ continue; }
        poly([front[i],front[j],back[j],back[i]]);
        ctx.fillStyle=shadeHex(MDF,normal); ctx.fill();
      }
      ctx.beginPath(); addPoly(front);
      ctx.strokeStyle='rgba(40,24,12,0.7)'; ctx.lineWidth=Math.max(1,1.2*dpr); ctx.stroke();
    }
    function drawAxialCylinder(cx,cy,r,z0,z1,hex){
      var n=24;
      var frontZ=Math.max(z0,z1), backZ=Math.min(z0,z1);
      for(var i=0;i<n;i++){
        var a0=i/n*Math.PI*2, a1=(i+1)/n*Math.PI*2;
        var normal=[Math.cos((a0+a1)/2),Math.sin((a0+a1)/2),0];
        if(dot(normal,sub(pos,[cx,cy,(frontZ+backZ)/2]))<=0){ continue; }
        poly([
          P([cx+Math.cos(a0)*r,cy+Math.sin(a0)*r,frontZ]),
          P([cx+Math.cos(a1)*r,cy+Math.sin(a1)*r,frontZ]),
          P([cx+Math.cos(a1)*r,cy+Math.sin(a1)*r,backZ]),
          P([cx+Math.cos(a0)*r,cy+Math.sin(a0)*r,backZ])
        ]);
        ctx.fillStyle=shadeHex(hex,normal); ctx.fill();
      }
      function cap(z,normal){
        if(dot(normal,sub(pos,[cx,cy,z]))<=0){ return; }
        poly(Array.from({length:n},function(_,index){ var angle=index/n*Math.PI*2; return P([cx+Math.cos(angle)*r,cy+Math.sin(angle)*r,z]); }));
        ctx.fillStyle=normal[2]>0?'#969B9E':(normal[2]<0?'#62676A':shadeHex(hex,normal)); ctx.fill();
        ctx.strokeStyle='rgba(0,0,0,0.55)'; ctx.lineWidth=Math.max(1,dpr); ctx.stroke();
      }
      cap(frontZ,[0,0,1]);
      cap(backZ,[0,0,-1]);
    }
    /* Porten: öppning i fronten och en riktig kanal bakåt */
    function drawSlot(x0,x1,y0,y1,zE,sideOpenDepth){
      var op=[[x0,y0,zF],[x1,y0,zF],[x1,y1,zF],[x0,y1,zF]].map(P), xm=(x0+x1)/2, ym=(y0+y1)/2;
      var sideEnd=zE+(sideOpenDepth||0);
      ctx.save(); poly(op); ctx.clip();
      ctx.fillStyle='#51402F'; ctx.fillRect(0,0,cw,ch);
      poly([[x0,y0,zE],[x1,y0,zE],[x1,y1,zE],[x0,y1,zE]].map(P)); ctx.fillStyle='#604A34'; ctx.fill();
      var walls=[
        {n:[1,0,0], q:[[x0,y0,zF],[x0,y0,sideEnd],[x0,y1,sideEnd],[x0,y1,zF]], a:[x0,ym,zF], b:[x0,ym,sideEnd], c:'#76583A'},
        {n:[-1,0,0], q:[[x1,y0,zF],[x1,y0,sideEnd],[x1,y1,sideEnd],[x1,y1,zF]], a:[x1,ym,zF], b:[x1,ym,sideEnd], c:'#6B4F34'},
        {n:[0,1,0], q:[[x0,y0,zF],[x0,y0,zE],[x1,y0,zE],[x1,y0,zF]], a:[xm,y0,zF], b:[xm,y0,zE], c:'#805F3E'},
        {n:[0,-1,0], q:[[x0,y1,zF],[x0,y1,zE],[x1,y1,zE],[x1,y1,zF]], a:[xm,y1,zF], b:[xm,y1,zE], c:'#674A2F'}
      ];
      walls.forEach(function(w){
        if(dot(w.n,sub(pos,w.a))<=0){ return; }
        poly(w.q.map(P)); ctx.fillStyle=w.c; ctx.fill();
        ctx.strokeStyle='rgba(0,0,0,0.12)'; ctx.lineWidth=Math.max(1,dpr); ctx.stroke();
      });
      ctx.restore();
      ctx.strokeStyle='rgba(0,0,0,0.25)'; ctx.lineWidth=Math.max(1,1.3*dpr); poly(op); ctx.stroke();
    }
    var zE=(po && R.len!=null)?zF-R.straightLen:zF-Math.min(30,D*0.25);
    function paintFront(alpha){
      ctx.save(); ctx.globalAlpha=alpha;
      if(po){ (R.slots||[R.slot]).forEach(function(s){ drawSlot(s.x0,s.x1,s.y0,s.y1,zE,R.centerSplit?R.branchDepth:0); }); }
      if(!isHornT && S.showDrivers){
        for(var i=0;i<R.xs.length;i++){ drawDriver(R.xs[i],R.yc,S.cut/2); }
      }
      ctx.restore();
    }
    /* Raka hornkanaler: en per element, hals (litet, med elementet) längst
       in i lådan, vidgas till en stor munöppning i fronten - som fyra
       separata horn sida vid sida. */
    function shadeHex(hex,n){
      var b=0.55+0.42*Math.max(0,dot(n,LIGHT)), rgb=hexRgb(hex);
      return 'rgb('+Math.round(Math.min(255,rgb[0]*b))+','+Math.round(Math.min(255,rgb[1]*b))+','+Math.round(Math.min(255,rgb[2]*b))+')';
    }
    function paintFlatQuad(p0,p1,p2,p3,hole){
      var n=norm(cross(sub(p1,p0),sub(p3,p0)));
      var pts=[p0,p1,p2,p3].map(P);
      var baseHex=fin==='naken'?MDF:col.hex;
      ctx.beginPath(); addPoly(pts);
      if(hole){ addPoly(circ(hole.cx,hole.cy,hole.r,hole.z).map(P)); }
      ctx.fillStyle=shadeHex(baseHex,n); ctx.fill('evenodd');
      ctx.strokeStyle='rgba(0,0,0,0.35)'; ctx.lineWidth=Math.max(1,dpr); ctx.stroke();
    }
    function paintHornChambers(alpha){
      if(!isHornT || !R.cells){ return; }
      ctx.save(); ctx.globalAlpha=alpha;
      var zt=zF-R.hornLenUsed;
      R.cells.forEach(function(c){
        var cx=c.cx, cy=R.yc;
        var T=[[cx-c.throatW/2,cy-c.throatH/2,zt],[cx+c.throatW/2,cy-c.throatH/2,zt],[cx+c.throatW/2,cy+c.throatH/2,zt],[cx-c.throatW/2,cy+c.throatH/2,zt]];
        var M=[[cx-c.mouthW/2,cy-c.mouthH/2,zF],[cx+c.mouthW/2,cy-c.mouthH/2,zF],[cx+c.mouthW/2,cy+c.mouthH/2,zF],[cx-c.mouthW/2,cy+c.mouthH/2,zF]];
        var driverR=Math.min(S.cut,c.throatW)*0.44;
        paintFlatQuad(T[0],T[1],T[2],T[3],S.showDrivers?null:{cx:cx,cy:cy,r:driverR,z:zt});
        for(var i=0;i<4;i++){ var j=(i+1)%4; paintFlatQuad(T[i],T[j],M[j],M[i]); }
      });
      if(S.showDrivers){ R.cells.forEach(function(c){ drawDriver(c.cx,R.yc,c.throatW/2*0.88,zt+1); }); }
      ctx.restore();
    }
    var byId={}; faces.forEach(function(fc){ byId[fc.id]=fc; });
    var hidden={front:false,back:S.hide.back,top:S.hide.top,bottom:S.hide.bottom,left:S.hide.left,right:S.hide.right};
    var PANEL_EDGE_LINKS={
      front:[['top','v','end'],['bottom','v','start'],['left','u','start'],['right','u','end']],
      back:[['top','v','end'],['bottom','v','start'],['left','u','end'],['right','u','start']],
      left:[['top','v','end'],['bottom','v','start'],['back','u','start']],
      right:[['top','v','end'],['bottom','v','start'],['back','u','end']],
      top:[['left','u','start'],['right','u','end'],['back','v','end']],
      bottom:[['left','u','start'],['right','u','end'],['back','v','start']]
    };
    function paintOpenPanelEdges(){
      faces.forEach(function(fc){
        if(hidden[fc.id]){ return; }
        (PANEL_EDGE_LINKS[fc.id]||[]).forEach(function(edge){
          if(!hidden[edge[0]]){ return; }
          var start, end;
          if(edge[1]==='u'){
            start=edge[2]==='start'?fc.O:add(fc.O,fc.U);
            end=add(start,fc.V);
          } else {
            start=edge[2]==='start'?fc.O:add(fc.O,fc.V);
            end=add(start,fc.U);
          }
          var inward=[-fc.n[0]*t,-fc.n[1]*t,-fc.n[2]*t];
          var points=[start,end,add(end,inward),add(start,inward)];
          var center=points.reduce(function(sum,point){ return add(sum,point); },[0,0,0]).map(function(value){ return value/points.length; });
          var normal=norm(cross(sub(end,start),inward));
          if(dot(normal,sub(pos,center))<0){ normal=[-normal[0],-normal[1],-normal[2]]; }
          var projected=points.map(P), edgeX=projected[1][0]-projected[0][0], edgeY=projected[1][1]-projected[0][1];
          var widthX=((projected[3][0]-projected[0][0])+(projected[2][0]-projected[1][0]))/2;
          var widthY=((projected[3][1]-projected[0][1])+(projected[2][1]-projected[1][1]))/2;
          var widthPx=Math.hypot(widthX,widthY), minWidthPx=5*dpr*t/25;
          if(widthPx<minWidthPx){
            var directionX, directionY;
            if(widthPx>0.01){ directionX=widthX/widthPx; directionY=widthY/widthPx; }
            else {
              var edgeLength=Math.hypot(edgeX,edgeY)||1;
              directionX=-edgeY/edgeLength; directionY=edgeX/edgeLength;
            }
            var extra=minWidthPx-widthPx;
            projected[2][0]+=directionX*extra; projected[2][1]+=directionY*extra;
            projected[3][0]+=directionX*extra; projected[3][1]+=directionY*extra;
          }
          quad(projected,shadeHex(MDF,normal),S.transparent?0.32:1);
        });
      });
    }

    function paintOneTerminal(t){
      var fc=byId[t.face]; if(!fc || !fc.vis || hidden[fc.id]){ return; }
      ctx.save(); setFace(fc);
      var lu=fc.lu, lv=fc.lv;
      var cu=Math.min(lu-8,Math.max(8,t.x)), cv2=Math.min(lv-8,Math.max(8,t.y));
      var sz=Math.max(24,Math.min(lu,lv)*0.16), rx=sz*0.62, ry=sz*0.42, rr=Math.min(rx,ry)*0.22;
      ctx.beginPath();
      ctx.moveTo(cu-rx+rr,cv2-ry);
      ctx.lineTo(cu+rx-rr,cv2-ry); ctx.arcTo(cu+rx,cv2-ry,cu+rx,cv2-ry+rr,rr);
      ctx.lineTo(cu+rx,cv2+ry-rr); ctx.arcTo(cu+rx,cv2+ry,cu+rx-rr,cv2+ry,rr);
      ctx.lineTo(cu-rx+rr,cv2+ry); ctx.arcTo(cu-rx,cv2+ry,cu-rx,cv2+ry-rr,rr);
      ctx.lineTo(cu-rx,cv2-ry+rr); ctx.arcTo(cu-rx,cv2-ry,cu-rx+rr,cv2-ry,rr);
      ctx.closePath();
      var pg=ctx.createLinearGradient(cu,cv2-ry,cu,cv2+ry);
      pg.addColorStop(0,'#3a3d42'); pg.addColorStop(1,'#0e0f12');
      ctx.fillStyle=pg; ctx.fill();
      ctx.strokeStyle='rgba(0,0,0,0.5)'; ctx.lineWidth=Math.max(1,lu*0.002); ctx.stroke();
      var jr=Math.min(rx,ry)*0.34, jx=rx*0.42;
      [[cu-jx,'#C4161C'],[cu+jx,'#1B1B1B']].forEach(function(j){
        ctx.beginPath(); ctx.arc(j[0],cv2,jr,0,Math.PI*2);
        var jg=ctx.createRadialGradient(j[0]-jr*0.3,cv2-jr*0.3,jr*0.1,j[0],cv2,jr);
        jg.addColorStop(0,j[1]==='#C4161C'?'#e5544f':'#54585f'); jg.addColorStop(1,j[1]);
        ctx.fillStyle=jg; ctx.fill();
        ctx.strokeStyle='rgba(0,0,0,0.5)'; ctx.lineWidth=Math.max(1,lu*0.0015); ctx.stroke();
      });
      ctx.restore();
    }
    function paintTerminals(){ S.terms.forEach(paintOneTerminal); }

    /* Portens kanalväggar och avdelarna mellan middarna ritas som separata skivor. */
    function paintDuct(emphasize){
      if(!po){ return; }
      var x0=R.slot.x0, x1=R.slot.x1, y0=R.slot.y0, y1=R.slot.y1, pq;
      if(R.centerSplit){
        if(R.len!=null && zE<zF){
          var straightFaces=box(x0,x1,y0,y1,zE,zF);
          paintVisibleBox([straightFaces[4],straightFaces[5]],true,emphasize);
          if(R.turnLen>5){
            var branchDepth=Math.min(R.branchDepth,zF-zE);
            var branchLength=Math.min(R.turnLen,R.turnMax);
            var branchZ0=zE, branchZ1=zE+branchDepth;
            var junctionFaces=box(x0,x1,y0,y1,branchZ1,zF);
            paintVisibleBox([junctionFaces[2],junctionFaces[3]],true,emphasize);
            paintVisibleBox([[[x0,y0,zE],[x1,y0,zE],[x1,y1,zE],[x0,y1,zE]]],true,emphasize);
            [-1,1].forEach(function(side){
              var bx0=side<0?x0-branchLength:x1;
              var bx1=side<0?x0:x1+branchLength;
              var branchFaces=box(bx0,bx1,y0,y1,branchZ0,branchZ1);
              paintVisibleBox([branchFaces[0],branchFaces[1],branchFaces[4],branchFaces[5]],true,emphasize);
            });
          } else {
            paintVisibleBox([straightFaces[2],straightFaces[3]],true,emphasize);
          }
        }
        return;
      }
      if(R.len!=null && zE<zF){
        if(isHornT){ pq=box(x0,x1,y0-t,y0,zF,zE); }
        else if(under){
          R.slots.forEach(function(slot){
            paintVisibleBox(box(slot.x0,slot.x1,y1,y1+t,zF,zE),true,emphasize);
          });
        }
        else if(S.portSide==='left'){ pq=box(x1,x1+t,y0,y1,zF,zE); }
        else { pq=box(x0-t,x0,y0,y1,zF,zE); }
        if(!under){ paintVisibleBox(pq,true,emphasize); }
      }
      if(under && R.dividerX && R.dividerX.length){
        R.dividerX.forEach(function(bx){
          paintVisibleBox(box(bx-t/2,bx+t/2,t,H-t,zB+t,zF-t),true,emphasize);
        });
      }
      if(R.len!=null && zE<zF && R.turnLen>5){
        var turnDrawLen=Math.min(R.turnLen,R.turnMax);
        if(under){
          R.slots.forEach(function(slot){
            paintVisibleBox(box(slot.x0,slot.x1,y1,y1+t+turnDrawLen,zE-t,zE),true,emphasize);
          });
        }
        else if(S.portSide==='left'){ pq=box(x1,x1+t+turnDrawLen,y0,y1,zE-t,zE); }
        else { pq=box(x0-turnDrawLen,x0,y0,y1,zE-t,zE); }
        if(!under){ paintVisibleBox(pq,true,emphasize); }
      }
    }
    function paintDuctThroughFrontOpenings(){
      if(!po || R.len==null || !faces[0].vis){ return; }
      ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.beginPath();
      if(isHornT){ addPoly([[R.slot.x0,R.slot.y0,zF],[R.slot.x1,R.slot.y0,zF],[R.slot.x1,R.slot.y1,zF],[R.slot.x0,R.slot.y1,zF]].map(P)); }
      else { R.xs.forEach(function(cx){ addPoly(circ(cx,R.yc,S.cut/2,zF)); }); }
      ctx.clip();
      paintDuct(true);
      ctx.restore();
    }
    function paintVisibleBox(panels,twoSided,emphasize){
      var all=panels.reduce(function(points,panel){ return points.concat(panel); },[]);
      var center=all.reduce(function(sum,p){ return add(sum,p); },[0,0,0]).map(function(v){ return v/all.length; });
      panels.map(function(panel){
        var faceCenter=panel.reduce(function(sum,p){ return add(sum,p); },[0,0,0]).map(function(v){ return v/panel.length; });
        var normal=norm(cross(sub(panel[1],panel[0]),sub(panel[3],panel[0])));
        if(dot(normal,sub(faceCenter,center))<0){ normal=[-normal[0],-normal[1],-normal[2]]; }
        var facing=dot(normal,sub(pos,faceCenter));
        if(!twoSided && facing<=0){ return null; }
        if(facing<0){ normal=[-normal[0],-normal[1],-normal[2]]; }
        var pp=panel.map(P);
        return {pp:pp,fill:mix(shadeHex(MDF,normal),'#100B07',emphasize?0.82:0.42),zc:pp.reduce(function(sum,p){ return sum+p[2]; },0)/pp.length};
      }).filter(Boolean).sort(function(a,b){ return b.zc-a.zc; }).forEach(function(face){ quad(face.pp,face.fill,1); });
    }
    function paintCornerBraces(){
      if(S.type!=='reflex' || (!anyHidden && !S.transparent)){ return; }
      var corners=[
        {x:-R.Wi/2,z:-R.Di/2,dx:1,dz:1},
        {x:R.Wi/2,z:-R.Di/2,dx:-1,dz:1}
      ];
      corners.forEach(function(corner){
        var a=[corner.x,t,corner.z];
        var b=[corner.x+corner.dx*CORNER_BRACE_WIDTH,t,corner.z];
        var c=[corner.x,t,corner.z+corner.dz*CORNER_BRACE_DEPTH];
        var A=[corner.x,H-t,corner.z];
        var B=[corner.x+corner.dx*CORNER_BRACE_WIDTH,H-t,corner.z];
        var C=[corner.x,H-t,corner.z+corner.dz*CORNER_BRACE_DEPTH];
        paintVisibleBox([
          [a,b,c,c],
          [A,C,B,B],
          [a,A,B,b],
          [b,B,C,c],
          [c,C,A,a]
        ],true,false);
      });
    }
    function box(x0,x1,ya,yb2,za,zb2){
      return [
        [[x0,ya,zb2],[x1,ya,zb2],[x1,yb2,zb2],[x0,yb2,zb2]],
        [[x0,ya,za],[x1,ya,za],[x1,yb2,za],[x0,yb2,za]],
        [[x0,ya,za],[x0,ya,zb2],[x0,yb2,zb2],[x0,yb2,za]],
        [[x1,ya,za],[x1,ya,zb2],[x1,yb2,zb2],[x1,yb2,za]],
        [[x0,yb2,za],[x1,yb2,za],[x1,yb2,zb2],[x0,yb2,zb2]],
        [[x0,ya,za],[x1,ya,za],[x1,ya,zb2],[x0,ya,zb2]]
      ];
    }
    function quad(pts,fill,a){
      ctx.save(); ctx.globalAlpha=a; poly(pts); ctx.fillStyle=fill; ctx.fill();
      ctx.strokeStyle='rgba(0,0,0,0.4)'; ctx.lineWidth=Math.max(1,dpr); ctx.stroke(); ctx.restore();
    }
    function edges(fc,a,dash){
      ctx.save(); ctx.strokeStyle='rgba(0,0,0,'+a+')'; ctx.lineWidth=Math.max(1,1.2*dpr);
      if(dash){ ctx.setLineDash([5*dpr,4*dpr]); }
      poly(fc.c); ctx.stroke(); ctx.restore();
    }
    function paintPanelSeams(){
      if(!S.isOwner || !S.showPanelSeams || S.transparent){ return; }
      ctx.save();
      ctx.strokeStyle='rgba(28,18,12,0.82)';
      ctx.lineWidth=Math.max(1.5,1.6*dpr);
      ctx.setLineDash([5*dpr,3*dpr]);
      faces.forEach(function(fc){
        if(!fc.vis || hidden[fc.id] || (fc.id!=='left' && fc.id!=='right' && fc.id!=='top' && fc.id!=='bottom')){ return; }
        var points=[];
        function at(u,v){
          return add(fc.O,add(
            fc.U.map(function(value){return value*u/fc.lu;}),
            fc.V.map(function(value){return value*v/fc.lv;})
          ));
        }
        if(fc.id==='left'||fc.id==='right'){
          var u0=t, u1=fc.lu-t, v0=t, v1=fc.lv-t;
          points=[[at(u0,v0),at(u1,v0)],[at(u1,v0),at(u1,v1)],[at(u1,v1),at(u0,v1)],[at(u0,v1),at(u0,v0)]];
        } else {
          var vFront=t, vBack=fc.lv-t;
          points=[[at(0,vFront),at(fc.lu,vFront)],[at(0,vBack),at(fc.lu,vBack)]];
        }
        points.forEach(function(line){
          var start=P(line[0]), end=P(line[1]);
          ctx.beginPath(); ctx.moveTo(start[0],start[1]); ctx.lineTo(end[0],end[1]); ctx.stroke();
        });
      });
      ctx.restore();
    }
    /* Insidan av en bortre vägg, synlig genom hålet där en annan panel
       tagits bort. Rå MDF-ton, ingen glans - samma yta oavsett utsidans finish. */
    function paintInside(fc){
      ctx.save(); ctx.globalAlpha=S.transparent?0.32:1; setFace(fc);
      var lu=fc.lu, lv=fc.lv, e=Math.max(lu,lv);
      ctx.fillStyle=getPattern('mdf',MDF);
      ctx.fillRect(-e,-e,lu+2*e,lv+2*e);
      var b=0.5+0.5*Math.max(0,dot([-fc.n[0],-fc.n[1],-fc.n[2]],LIGHT));
      var sh=Math.max(0,(0.8-b)/0.8)*0.5;
      if(sh>0){ ctx.fillStyle='rgba(0,0,0,'+sh+')'; ctx.fillRect(-e,-e,lu+2*e,lv+2*e); }
      ctx.restore();
    }

    /* Målningsordning (bak till fram): insidan av bortre väggar (bara när
       en panel är borttagen), portkanalen/skiljeväggen, de kvarvarande
       solida ytterväggarna, fronten och terminalerna, sist kanterna. */
    var anyHidden=hidden.top||hidden.bottom||hidden.left||hidden.right||hidden.back;
    if(anyHidden || !S.showDrivers || S.transparent){
      faces.forEach(function(fc){ if(!fc.vis && !hidden[fc.id]){ paintInside(fc); } });
    }
    if(S.transparent||anyHidden){
      if(S.showDrivers){
        if(!isHornT){ R.xs.forEach(function(cx){ drawDriverBack(cx,R.yc,zF,S.cut/2,S.depth); }); }
        else { R.cells.forEach(function(c){ drawDriverBack(c.cx,R.yc,zF-R.hornLenUsed,Math.min(S.cut,c.throatW)*0.44,S.depth); }); }
      }
    }
    paintOpenPanelEdges();
    if(anyHidden || S.transparent){ paintDuct(); }
    faces.filter(function(fc){ return fc.vis && !hidden[fc.id]; }).sort(function(a,b){
      var za=a.c.reduce(function(sum,p){ return sum+p[2]; },0)/a.c.length;
      var zb=b.c.reduce(function(sum,p){ return sum+p[2]; },0)/b.c.length;
      return zb-za;
    }).forEach(function(fc){ paintBase(fc,S.transparent?0.32:1); });
    if(faces[0].vis){
      if(!isHornT){ R.xs.forEach(function(cx){ drawDriverHole(cx,R.yc,S.cut/2,zF,t); }); }
      paintFront(1); paintHornChambers(1);
      if(!anyHidden && !S.transparent){ paintDuctThroughFrontOpenings(); }
      if(isHornT && !S.showDrivers){
        R.cells.forEach(function(c){
          var driverR=Math.min(S.cut,c.throatW)*0.44, faceZ=zF-R.hornLenUsed;
          drawDriverHole(c.cx,R.yc,driverR,faceZ,t);
        });
      }
    }
    paintTerminals();
    paintCornerBraces();
    faces.forEach(function(fc){
      if(fc.vis && !hidden[fc.id]){ edges(fc,0.45,false); }
      else if(fc.vis && hidden[fc.id]){ edges(fc,0.28,true); }
    });
    paintPanelSeams();
  }

  /* ---------- kontroller ---------- */
  var pointers={}, lastPinch=0;
  cv.addEventListener('pointerdown',function(e){
    cv.setPointerCapture(e.pointerId); pointers[e.pointerId]={x:e.clientX,y:e.clientY};
    if(Object.keys(pointers).length===2){ lastPinch=pinchDist(); }
  });
  function pinchDist(){ var k=Object.keys(pointers); if(k.length<2){ return 0; } var a=pointers[k[0]], b=pointers[k[1]]; return Math.hypot(a.x-b.x,a.y-b.y); }
  cv.addEventListener('pointermove',function(e){
    var p=pointers[e.pointerId]; if(!p){ return; }
    var dx=e.clientX-p.x, dy=e.clientY-p.y; p.x=e.clientX; p.y=e.clientY;
    if(Object.keys(pointers).length>=2){
      var d=pinchDist(); if(lastPinch>0 && d>0){ cam.zoom=Math.min(3,Math.max(0.4,cam.zoom*d/lastPinch)); } lastPinch=d;
    } else {
      cam.th-=dx*0.008; cam.ph=Math.min(Math.PI-0.08,Math.max(0.08,cam.ph-dy*0.008));
    }
    invalidate();
  });
  function up(e){ delete pointers[e.pointerId]; lastPinch=0; }
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',function(e){
    e.preventDefault();
    cam.zoom=Math.min(3,Math.max(0.4,cam.zoom*Math.exp(-e.deltaY*0.0015))); invalidate();
  },{passive:false});
  cv.addEventListener('keydown',function(e){
    var k=e.key, h=true;
    if(k==='ArrowLeft'){ cam.th+=0.12; }
    else if(k==='ArrowRight'){ cam.th-=0.12; }
    else if(k==='ArrowUp'){ cam.ph=Math.max(0.08,cam.ph-0.1); }
    else if(k==='ArrowDown'){ cam.ph=Math.min(Math.PI-0.08,cam.ph+0.1); }
    else if(k==='+' || k==='='){ cam.zoom=Math.min(3,cam.zoom*1.15); }
    else if(k==='-' || k==='_'){ cam.zoom=Math.max(0.4,cam.zoom/1.15); }
    else { h=false; }
    if(h){ e.preventDefault(); invalidate(); }
  });

  function flyTo(th,ph,z){
    cam.th=th; cam.ph=ph; cam.zoom=z; invalidate();
  }
  var VIEWS={front:[0,1.3],angle:[0.6,1.15],back:[Math.PI,1.3],top:[0.5,0.5]};
  document.querySelectorAll('[data-view]').forEach(function(b){
    b.addEventListener('click',function(){ var v=VIEWS[b.getAttribute('data-view')]; flyTo(v[0],v[1],1); });
  });
  document.querySelectorAll('[data-zoom]').forEach(function(b){
    b.addEventListener('click',function(){ cam.zoom=Math.min(3,Math.max(0.4,cam.zoom*parseFloat(b.getAttribute('data-zoom')))); invalidate(); });
  });
  /* ---------- yta och färger ---------- */
  function buildSwatches(){
    var box=$('sws'); box.textContent='';
    var list=S.finish==='matta'?CARPET:(S.finish==='lack'?LACK:[]);
    if(!list.some(function(c){ return c.id===S.color; })){ S.color=list.length?list[0].id:S.color; }
    list.forEach(function(c){
      var b=document.createElement('button'); b.type='button'; b.className='sw';
      b.setAttribute('aria-pressed',c.id===S.color?'true':'false');
      var i=document.createElement('i'); i.style.background=c.hex; b.appendChild(i);
      b.appendChild(document.createTextNode(c.name));
      b.addEventListener('click',function(){ S.color=c.id; buildSwatches(); invalidate(); });
      box.appendChild(b);
    });
    box.hidden=!list.length; $('fin-note').hidden=S.finish!=='naken';
  }
  document.querySelectorAll('[data-fin]').forEach(function(b){
    b.addEventListener('click',function(){
      S.finish=b.getAttribute('data-fin');
      document.querySelectorAll('[data-fin]').forEach(function(x){ x.setAttribute('aria-pressed',x===b?'true':'false'); });
      buildSwatches();
      if(R){ showResults(); }
      invalidate();
    });
  });

  /* ---------- formulär ---------- */
  function fillSizes(list,sel){
    var s=$('f-size'); s.textContent='';
    list.forEach(function(v){
      var o=document.createElement('option'); o.value=String(v); o.textContent=sizeName(v)+' tum';
      if(v===sel){ o.selected=true; }
      s.appendChild(o);
    });
  }
  function fillThickness(fam,requested){
    var values=isMidFamily(fam)?[12,16,19]:[19,22,25];
    var fallback=isMidFamily(fam)?19:25;
    var selected=values.indexOf(Number(requested))>=0?Number(requested):fallback;
    var select=$('f-t'); select.textContent='';
    values.forEach(function(value){
      var option=document.createElement('option');
      option.value=String(value); option.textContent=value+' mm';
      option.selected=value===selected;
      select.appendChild(option);
    });
  }
  function setVals(fam,v){
    var list=isMidFamily(fam)?MIDSIZES:ALLSIZES, size=list.indexOf(v.size)>=0?v.size:list[0];
    fillSizes(list,size);
    $('f-w').value=v.W; $('f-h').value=v.H; fillThickness(fam,v.t); $('f-n').value=v.n;
    $('f-cut').value=size===v.size?v.cut:CUT[String(size)]; $('f-depth').value=size===v.size?v.depth:DEPTH[String(size)];
    $('f-area').value=v.area; $('f-area-manual').checked=!!v.areaManual; $('f-fb').value=v.fb;
  }
  function grab(){
    return {W:S.W,H:S.H,D:S.D,t:S.t,n:S.n,size:S.size,cut:S.cut,depth:S.depth,area:S.area,areaManual:S.areaManual,fb:S.fb};
  }
  var FACE_LABELS={back:'Baksida',top:'Topp',left:'Vänster sida',right:'Höger sida'};
  function axisLabels(face){
    if(face==='top'){ return ['Från vänster kant, cm','Från framkant, cm']; }
    if(face==='back'){ return ['Från vänster kant (bakifrån sett), cm','Höjd från botten, cm']; }
    return ['Från framkant, cm','Höjd från botten, cm'];
  }
  function buildTermList(){
    var n=parseInt($('f-term-n').value,10), box=$('term-list'), prev=S.terms||[];
    box.textContent='';
    var defaults=[{face:'back',x:10,y:10},{face:'back',x:S.W/10-10,y:10},{face:'back',x:10,y:S.H/10-10},{face:'top',x:S.W/20,y:5}];
    for(var i=0;i<n;i++){
      var d=prev[i]||defaults[i]||{face:'back',x:10,y:10};
      var item=document.createElement('div'); item.className='term-item';
      var h=document.createElement('div'); h.className='term-head'; h.textContent='Terminal '+(i+1);
      var row=document.createElement('div'); row.className='grid2';
      var f1=document.createElement('div'); f1.className='fld';
      var lab1=document.createElement('label'); lab1.textContent='Sida';
      var sel=document.createElement('select'); sel.className='term-face';
      ['back','top','left','right'].forEach(function(k){ var op=document.createElement('option'); op.value=k; op.textContent=FACE_LABELS[k]; if(k===d.face){ op.selected=true; } sel.appendChild(op); });
      f1.appendChild(lab1); f1.appendChild(sel);
      var f2=document.createElement('div'); f2.className='fld';
      var lab2=document.createElement('label'); lab2.className='term-lab-x';
      var inpX=document.createElement('input'); inpX.type='number'; inpX.className='term-x'; inpX.step='0.5'; inpX.value=(d.x/10).toFixed(1);
      f2.appendChild(lab2); f2.appendChild(inpX);
      var f3=document.createElement('div'); f3.className='fld';
      var lab3=document.createElement('label'); lab3.className='term-lab-y';
      var inpY=document.createElement('input'); inpY.type='number'; inpY.className='term-y'; inpY.step='0.5'; inpY.value=(d.y/10).toFixed(1);
      f3.appendChild(lab3); f3.appendChild(inpY);
      function relabel(){ var la=axisLabels(sel.value); lab2.textContent=la[0]; lab3.textContent=la[1]; }
      relabel();
      sel.addEventListener('change',function(){ relabel(); update(); });
      inpX.addEventListener('input',update); inpY.addEventListener('input',update);
      row.appendChild(f1); row.appendChild(f2); row.appendChild(f3);
      item.appendChild(h); item.appendChild(row); box.appendChild(item);
    }
  }
  $('f-term-n').addEventListener('change',function(){ read(); buildTermList(); update(); });

  function depthForNet(target,minDepth){
    var bestValid=null, bestGross=null;
    minDepth=minDepth||200;
    for(var depth=minDepth;depth<=1500;depth++){
      S.D=depth;
      var result=calc(), grossNet=result.gross-result.disp;
      if(isFinite(grossNet)){
        var grossDiff=Math.abs(grossNet-target);
        if(!bestGross || grossDiff<bestGross.diff){ bestGross={depth:depth,net:grossNet,diff:grossDiff}; }
      }
      if(typeof result.net==='number' && isFinite(result.net) && result.net>0 && !result.tooShort){
        var netDiff=Math.abs(result.net-target);
        if(!bestValid || netDiff<bestValid.diff){ bestValid={depth:depth,net:result.net,diff:netDiff}; }
      }
    }
    if(bestValid){
      S.D=bestValid.depth;
      return {
        depth:bestValid.depth,
        actual:bestValid.net,
        reached:bestValid.diff<=Math.max(0.5,target*0.005),
        portInvalid:false
      };
    }
    S.D=bestGross?bestGross.depth:minDepth;
    var fallback=calc();
    return {
      depth:S.D,
      actual:null,
      grossNet:bestGross?bestGross.net:null,
      reached:false,
      portInvalid:!!fallback.tooShort
    };
  }
  function update(){
    read();
    S.targetNet=num('f-volume',1,5000,S.targetNet);
    var fit=depthForNet(S.targetNet);
    R=calc();
    if(!fit.reached){
      if(fit.portInvalid){
        R.warn.push('Porten blir kortare än 5 mm med den här kombinationen, så önskad nettovolym kan inte beräknas. Prova att öka portarean eller sänka avstämningen/önskad nettovolym.');
      } else if(fit.actual==null){
        R.warn.push('Ingen giltig nettovolym kunde räknas ut med de här måtten. Kontrollera lådans mått, port och element.');
      } else {
        R.warn.push('Önskad nettovolym kan inte nås med de här måtten inom djupet 200–1500 mm. Närmaste möjliga nettovolym är '+fmt(fit.actual,1)+' L.');
      }
    }
    showResults(); invalidate();
  }

  var easyCatalogUpdated='2026-11-08';
  var easyModels=[
    {
      label:'HELIX IK S12-DVC2',size:12,boxType:'reflex',cut:276.8,mountDepth:95.5,
      verified:true,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/helix-ik-s12',
      manufacturer:'Audiotec Fischer',specUrl:'https://www.audiotec-fischer.de/en/helix/subwoofers/ik-s12',
      specs:{rms:300,fs:36,qts:0.48,vas:40,sd:523,xmax:8},
      recommendation:{netPerDriver:40,portAreaPerDriver:78,tuningHz:36}
    },
    {
      label:'Black Hydra Gamma-10',size:10,boxType:'reflex',cut:229.6,mountDepth:88.7,
      verified:true,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/gamma-10',
      manufacturer:'Alphard Group',specUrl:'https://alphardaudio.ru/products/subwoofers/black-hydra-gamma-10/',
      specs:{rms:400,fs:31.4,qts:0.44,vas:35.23,xmax:15}
    },
    {
      label:'HELIX IK S8-SVC2',size:8,boxType:'reflex',cut:182,mountDepth:81,
      verified:false,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/helix-ik-s8',
      specs:{rms:300,fs:43,qts:0.51,vas:11,xmax:6}
    },
    {
      label:'Digital Designs DD508e-D4',size:8,boxType:'reflex',cut:180.8,mountDepth:123.8,
      verified:false,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/digital-designs-dd508e-d4',
      specs:{rms:500,fs:44,qts:0.71,vas:4.19,xmax:14}
    },
    {
      label:'Eton ET-MW8',size:8,boxType:'reflex',
      verified:false,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/eton-et-mw8'
    },
    {
      label:'DS18 ZR8.2D',size:8,boxType:'reflex',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-zr82d-8-tums-baselement.html',
      specs:{rms:300}
    },
    {
      label:'DD Audio 815f-D1',size:15,boxType:'reflex',mountDepth:292.1,
      verified:false,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/dd-audio-815f-d1',
      specs:{rms:2500,fs:34,qts:0.608,vas:62.66,xmax:31}
    },
    {
      label:'Master Audio SX1545/4',size:15,boxType:'reflex',cut:360,mountDepth:195,
      verified:false,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/master-audio-sx15454',
      specs:{rms:1500,fs:44,qts:0.27,xmax:12.5}
    },
    {
      label:'Deaf Bonce DB-4512R D1',size:12,boxType:'reflex',
      verified:false,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/db-4512r-d1',
      specs:{rms:4500,fs:40,qts:0.59,vas:38,xmax:45}
    },
    {
      label:'DS18 SELECT SLC12S',size:12,boxType:'reflex',cut:277,mountDepth:139,
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-select-slc12s-12-tums-baselement.html',
      specs:{rms:250}
    },
    {
      label:'Bass Habit Play PL300',size:12,boxType:'reflex',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ljud-och-bild-i-bil/bilbasar/baselement/index.html',
      sourceIsCategory:true,specs:{rms:300}
    },
    {
      label:'Bass Habit Elite E300D2',size:12,boxType:'reflex',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ljud-och-bild-i-bil/bilbasar/baselement/index.html',
      sourceIsCategory:true
    },
    {
      label:'Bass Habit Elite 2 E2380D2',size:15,boxType:'reflex',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ljud-och-bild-i-bil/bilbasar/baselement/index.html',
      sourceIsCategory:true
    },
    {
      label:'Apocalypse DB-3.5K 15 D2',size:15,boxType:'reflex',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/db-3-5k-15-d2',
      specs:{rms:3500,xmax:25}
    },
    {
      label:'BASSFACE Team RED 15/1 SPL',size:15,boxType:'reflex',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/subwoofer/15/bassface-team-red-151-spl.html',
      specs:{rms:6000}
    },
    {
      label:'Reiss RS-RX12.D4',size:12,boxType:'reflex',cut:281,mountDepth:172,
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/rs-rx12-d4',
      specs:{rms:800,fs:44.685,qts:0.584,vas:12.078}
    },
    {
      label:'VIBE Black Death BD12D2SPL-V4',size:12,boxType:'reflex',cut:281,mountDepth:229,
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/bd12d2spl-v4',
      specs:{rms:3000}
    },
    {
      label:'Apocalypse DB-SA272D2',size:12,boxType:'reflex',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/apocalypse-db-sa272d2',
      specs:{rms:1500,fs:31.12,qts:0.36,vas:30.74,xmax:18}
    },
    {
      label:'Massive Audio MKG124',size:12,boxType:'reflex',cut:287,mountDepth:179,
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/mkg124',
      specs:{rms:750,fs:32.2,qts:0.56,vas:35.7,xmax:15}
    },
    {
      label:'Apocalypse DB-3015D1R',size:15,boxType:'reflex',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/db-3015d1r',
      specs:{rms:2800,fs:33,qts:0.45,vas:69,xmax:20}
    },
    {
      label:'DD Audio 312e-D4',size:12,boxType:'reflex',cut:290,mountDepth:150,
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/products/dd-audio-312e-d4-12-tums-baselement',
      specs:{rms:500,fs:37,qts:0.64,vas:22.31,xmax:14}
    },
    {
      label:'DD Audio 208e-D4',size:8,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/baselement',
      sourceIsCategory:true
    },
    {
      label:'Ground Zero GZRW 8XSPL-D1',size:8,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/baselement',
      sourceIsCategory:true
    },
    {
      label:'MM Audio HD-8v2',size:8,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/baselement',
      sourceIsCategory:true
    },
    {
      label:'MM Audio Street 10 v2',size:10,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/baselement',
      sourceIsCategory:true
    },
    {
      label:'DD Audio 210e-D4',size:10,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/baselement',
      sourceIsCategory:true
    },
    {
      label:'DD Audio 512e-D2',size:12,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/baselement',
      sourceIsCategory:true
    },
    {
      label:'Ground Zero GZRW 15XSPL',size:15,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/baselement',
      sourceIsCategory:true
    },
    {
      label:'Avatar Volcano 15D1',size:15,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/baselement',
      sourceIsCategory:true
    },
    {
      label:'Alpine R2-W12D4',size:12,boxType:'reflex',cut:276,mountDepth:152,
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/products/alpine-r2-w12d4-12-tums-baselement',
      specs:{rms:750,xmax:20}
    },
    {
      label:'EDGE EDS15D2-E0',size:15,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/products/edge-eds15d2-e0-15-baselement',
      specs:{rms:1600}
    },
    {
      label:'Reiss RS-KM15.D4',size:15,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/products/reiss-rs-km15-d4',
      specs:{rms:1750,fs:33,sd:779}
    },
    {
      label:'Eton ET-PW10',size:10,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/products/eton-et-pw10',
      specs:{rms:500}
    },
    {
      label:'DS18 ZXI10.2D',size:10,boxType:'reflex',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/products/ds18-zxi10-2d-langslagigt-10-tums-baselement',
      specs:{rms:800,xmax:28.5}
    },
    {
      label:'VIBE SLICK12D2',size:12,boxType:'reflex',cut:277,mountDepth:147,
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/products/vibe-slick12d2',
      specs:{rms:500}
    },
    {
      label:'BASSFACE IndyEVO8/2',size:8,boxType:'reflex',cut:185,mountDepth:120,
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/subwoofer/8/bass-face-indyevo82.html',
      specs:{rms:750}
    },
    {
      label:'BASSFACE IndyEVO10/2',size:10,boxType:'reflex',cut:240,mountDepth:160,
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/subwoofer/10/bassface-indyevo102.html',
      specs:{rms:1250}
    },
    {
      label:'BASSFACE IndyS12/2',size:12,boxType:'reflex',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/subwoofer/12/bass-face-indys122.html',
      specs:{rms:1300}
    },
    {
      label:'BASSFACE IndyS10/2',size:10,boxType:'reflex',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/subwoofer/10/bass-face-indys102.html',
      specs:{rms:1000}
    },
    {
      label:'RJAUDIO RJ-W102s4',size:10,boxType:'reflex',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/subwoofer/10/rj-w102s4.html',
      specs:{rms:3000,fs:49.316,qts:0.665,vas:6.35,sd:346.36,xmax:21}
    },
    {
      label:'ESB DB-BURN DB2-8',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/esb-db-burn-db2-8.html',
      specs:{rms:235,fs:76.9,qts:0.515,vas:16.111,sd:216,xmax:4.45}
    },
    {
      label:'Bass Habit Rebel SR200M',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',
      sourceIsCategory:true
    },
    {
      label:'DS18 PRO-GM8.4B',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',
      sourceIsCategory:true
    },
    {
      label:'GS Audio VOCE 10 NEO',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',
      sourceIsCategory:true
    },
    {
      label:'Deaf Bonce Apocalypse M81A',size:8,boxType:'mid',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/m81a',
      specs:{rms:300,fs:105,qts:0.4,vas:11.3}
    },
    {
      label:'Bass Habit Play SP200M',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/bass-habit-play-sp200m-8tums-midbas.html'
    },
    {
      label:'Rebec EX165',size:6.5,boxType:'mid',cut:142,
      verified:false,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/rebec-ex165',
      specs:{rms:75,fs:49.44,qts:0.463,vas:9.25,sd:107.513}
    },
    {
      label:'ESB DB-BURN DB2-6.5',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/esb-db-burn-db2-65.html',
      specs:{rms:170,fs:99,qts:0.617,vas:5.906,sd:139,xmax:3.45}
    },
    {
      label:'Loud as Hell Chaos LAH-CH65',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/products/lah-ch65',
      specs:{rms:150}
    },
    {
      label:'Loud as Hell Chaos LAH-CH8',size:8,boxType:'mid',
      verified:false,store:'TopAudio',storeUrl:'https://topaudio.se/loud-as-hell-chaos-ch8-par',
      specs:{rms:180}
    },
    {
      label:'Loud as Hell Chaos LAH-CH10',size:10,boxType:'mid',
      verified:false,store:'RMS Audio',storeUrl:'https://rmsaudio.se/products/loud-as-hell-chaos-10-10-tum-midbas-4-ohm',
      specs:{rms:200}
    },
    {
      label:'Loud as Hell Terror LAH-TE104',size:10,boxType:'mid',
      verified:false,store:'Sound Auto Concept',storeUrl:'https://soundautoconcept.com/en/products/loud-as-hell-lah-te104-haut-parleur-medium-10-500w-rms',
      specs:{rms:500,fs:60,qts:0.61,vas:6.62}
    },
    {
      label:'Loud as Hell Inferno LAH-IN104',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/products/loud-as-hell-inferno-10-4-ohm',
      specs:{rms:2500}
    },
    {
      label:'DLS Cruise CRPP-VO2.68',size:6.5,boxType:'mid',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/cruise-crpp-vo2-68-modellanpassad-6-5-tums-midbas'
    },
    {
      label:'Master Audio LSN10/4',size:10,boxType:'mid',cut:232,mountDepth:103,
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/lsn10-4',
      specs:{rms:300,fs:60,qts:0.31,vas:28.5,sd:370,xmax:6.5}
    },
    {
      label:'TRF 10MR600ND',size:10,boxType:'mid',cut:235,mountDepth:100,
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/trf-10mr600nd.html',
      specs:{rms:400,fs:69.8,qts:0.28,vas:35.6,sd:349.6}
    },
    {
      label:'RJAUDIO RJM-10.0',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/rjaudio-rjm-100.html',
      specs:{rms:180}
    },
    {
      label:'MDS Predator PS08 500D2',size:8,boxType:'reflex',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/bashogtalare/basar',sourceIsCategory:true
    },
    {
      label:'MDS Predator PS08 500D4',size:8,boxType:'reflex',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/bashogtalare/basar',sourceIsCategory:true
    },
    {
      label:'MDS Predator PS10 500D2',size:10,boxType:'reflex',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/bashogtalare/basar',sourceIsCategory:true
    },
    {
      label:'MDS Predator PS10 500D4',size:10,boxType:'reflex',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/bashogtalare/basar',sourceIsCategory:true
    },
    {
      label:'MDS Predator PS12 500D2',size:12,boxType:'reflex',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/bashogtalare/basar',sourceIsCategory:true
    },
    {
      label:'MDS Predator PS12 500D4',size:12,boxType:'reflex',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/bashogtalare/basar',sourceIsCategory:true
    },
    {
      label:'MDS Predator PS12 1000D2',size:12,boxType:'reflex',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/bashogtalare/basar',sourceIsCategory:true
    },
    {
      label:'MDS Predator PS12 1000D4',size:12,boxType:'reflex',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/bashogtalare/basar',sourceIsCategory:true
    },
    {
      label:'DLE Full Force FF15D4-MK3',size:15,boxType:'reflex',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/bashogtalare/basar',sourceIsCategory:true
    },
    {
      label:'Gladen Alpha 10',size:10,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Alpha 12',size:12,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Gamma 08',size:8,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Gamma 10 Slim',size:10,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Gamma 12 Slim',size:12,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Gamma GS 08 Slim-VB',size:8,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Gamma GS 10 Slim-SB',size:10,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Gamma GSRB-08',size:8,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen M-Line 12',size:12,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Pro 10',size:10,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen RS 08',size:8,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen RS 12',size:12,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen RS-X 08 Slim D2',size:8,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen RS-X 10 Slim D2',size:10,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Sigma SSW 12',size:12,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Sigma SSW08',size:8,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Sigma SSW10',size:10,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Sigma SSWX 08',size:8,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Sigma SSWX 10',size:10,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Sigma SSWX 12',size:12,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Zeta 08',size:8,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Gladen Zeta 10',size:10,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'Trulli TD10S',size:10,boxType:'reflex',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt-kategori/basar/',sourceIsCategory:true
    },
    {
      label:'MDS PA6H Hurricane',size:6.5,boxType:'mid',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/pa6h.html'
    },
    {
      label:'MDS FC6H Hurricane',size:6.5,boxType:'mid',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/fc6h.html'
    },
    {
      label:'Avatar MBR-65',size:6.5,boxType:'mid',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/mbr-65'
    },
    {
      label:'TT Technology 855SPL',size:8,boxType:'mid',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/tt-technology-855spl',
      specs:{rms:250}
    },
    {
      label:'VIBE BDPRO8M-V9',size:8,boxType:'mid',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/bdpro8m-v9',
      specs:{rms:225}
    },
    {
      label:'Reiss RS-M102VB',size:10,boxType:'mid',
      verified:false,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/reiss-rs-m102vb',
      specs:{rms:550,fs:73.153,qts:0.269,vas:30.29,sd:369.65}
    },
    {
      label:'One Audio MB8',size:8,boxType:'mid',
      verified:false,store:'Ljudbyggaren',storeUrl:'https://ljudbyggaren.se/produkt/one-audio-mb8-midbas/'
    },
    {
      label:'Bass Habit SP165M',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'Bass Habit Rebel SR165M',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'Bass Habit SPL Elite SE2200M',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'Deaf Bonce AP-M81SE',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'Deaf Bonce AP-M81AC PRO',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'Deaf Bonce M67AC PRO',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'GAS Audio Power MAD PM1-64',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'GAS Audio Power MAD PM2-64',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'GAS Audio Power MAD PM2-84',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'DS18 PRO-GM6.4',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'DS18 PRO-GM6.4B',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ljud-och-bild-i-bil/bilhogtalare/midbas-mellanregister/',sourceIsCategory:true
    },
    {
      label:'DS18 PRO-X6.4BM',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'DS18 PRO-X6.4M',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'GS Audio VOCE 8',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'Faital Pro 8FE200',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'Avatar Tsunami 81',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'Soundmax 8X',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',sourceIsCategory:true
    },
    {
      label:'Soundmax SX-MX6PRO',size:6.5,boxType:'mid',
      verified:false,store:'Eget element'
    },
    {
      label:'RJAUDIO RJM-65.0',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/rjaudio-rjm-650.html',
      specs:{rms:125}
    },
    {
      label:'RJAUDIO RJM-65B',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/rjaudio-rjm-65b.html',
      specs:{rms:180}
    },
    {
      label:'RJAUDIO RJM-65.1',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'SPAUDIO SP-6.5EM',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'SPAUDIO SP-8EM',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'SPAUDIO SP8CM Slim',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'SPAUDIO SP8MM',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'SWAT SP PRO-80',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'RJAUDIO RJM-8.0',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'RJAUDIO RJM-80.1',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'RJAUDIO RJM-8.2',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'FOR-X XMD-3080',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'FOR-X XMD-282PRO',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'FOR-X XMD-82PROv2',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'FOR-X XMD-220N',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'FOR-X XMD-178N',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'TRF 8MR180ND',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'DRAGSTER DMQ-80N',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/',sourceIsCategory:true
    },
    {
      label:'RJAUDIO RJM-10.1',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'RJAUDIO RJM-10B',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'RJAUDIO RJM-10Bv2',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'RJAUDIO RJM-10.3neo',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'RJAUDIO RJM-10.2',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'SWAT SBT-100Pro',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'SPAUDIO SP10CM',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'BASSFACE SPL10 Indy SPL10M/4',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'BASSFACE Team XPL10/4',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'FOR-X XMB-25F',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'FOR-X XMB-10N',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'TRF 10MR800ND X4',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/',sourceIsCategory:true
    },
    {
      label:'FOR-X XMD-3065',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'SPAUDIO SP6.5CM Slim',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'SPAUDIO SP6.5CM',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'FOR-X XMD-1516NEO',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'ESB 4.165',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'ESB 5.165',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'ACADEMY DRAGSTER AMW 65SQ',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'ACADEMY DRAGSTER AMW-6',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'ACADEMY DRAGSTER AMW-6NEO',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'ACADEMY DRAGSTER AMW-65CNC',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'SPAUDIO SP6MM NEO',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/',sourceIsCategory:true
    },
    {
      label:'MDS Predator PA10S8',size:10,boxType:'mid',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/pa10s8.html',specs:{rms:150}
    },
    {
      label:'MDS PA8H Hurricane',size:8,boxType:'mid',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/pa8h.html',specs:{rms:200}
    },
    {
      label:'Ragnarök L-250',size:10,boxType:'mid',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/l-250-loki-series'
    },
    {
      label:'DS18 10XL1000MB-4',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-10xl1000mb-4-tung-10-tums-midbas-styck.html',specs:{rms:500}
    },
    {
      label:'Recoil MS10-8',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/recoil-ms10-8-10-tums-spl-midbas-mellanregister-styck.html',
      specs:{rms:250,fs:73,qts:0.85,vas:48.6,sd:397.6,xmax:1}
    },
    {
      label:'Recoil MS10-4',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ljud-och-bild-i-bil/bilhogtalare/midbas-mellanregister/',
      sourceIsCategory:true
    },
    {
      label:'Ragnarök OD-200',size:8,boxType:'mid',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/od-200',specs:{rms:400}
    },
    {
      label:'Ragnarök FR-60',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/products/ragnarok-fr-60-freya-series',
      specs:{rms:150}
    },
    {
      label:'Ragnarök TY-60',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',
      sourceIsCategory:true,specs:{rms:80}
    },
    {
      label:'Ragnarök TY-80',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',
      sourceIsCategory:true,specs:{rms:80}
    },
    {
      label:'Ragnarök L-160',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',
      sourceIsCategory:true,specs:{rms:250}
    },
    {
      label:'Ragnarök L-200',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister',
      sourceIsCategory:true,specs:{rms:280}
    },
    {
      label:'DD Audio VO-M106-S4',size:6.5,boxType:'mid',
      verified:false,store:'DD Audio',storeUrl:'https://ddaudio.com/vo-series/speakers/midrange/vo-m106/',
      specs:{rms:100,fs:130,qts:1.21,vas:4.5}
    },
    {
      label:'DD Audio VO-M208-S4',size:8,boxType:'mid',
      verified:false,store:'DD Audio',storeUrl:'https://ddaudio.com/vo-series/speakers/midrange/vo-m208/',
      specs:{rms:150}
    },
    {
      label:'DS18 6PRO300MB-4',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-6pro300mb-4-65-tums-midbas-styck.html',
      specs:{rms:150}
    },
    {
      label:'DS18 PROJECT360.64',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-project36064-6-tums-midbas-mellanregister-styck.html',
      specs:{rms:300}
    },
    {
      label:'DS18 PROJECT360.84',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-project36084-8-tums-midbas-mellanregister-styck.html',
      specs:{rms:300}
    },
    {
      label:'DS18 PRO-X8.4BM',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-x84bm-8-tums-midbas-styck.html',
      specs:{rms:275}
    },
    {
      label:'DS18 PRO-X8.4M',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-x84m-8-tums-midbas-styck.html',
      specs:{rms:275}
    },
    {
      label:'DS18 PRO-X10.4M',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-x104m-10-tums-midbas-styck.html',
      specs:{rms:300}
    },
    {
      label:'DS18 PRO-ZXI10MBASS',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-zxi10mbass-tung-10-tums-ferrit-midbas-styck.html',
      specs:{rms:500,fs:78,qts:0.435,vas:25.1,xmax:11}
    },
    {
      label:'Deaf Bonce AP-W81AC',size:8,boxType:'mid',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/ap-w81ac',specs:{rms:300}
    },
    {
      label:'DLS Cruise CRPP-UW62',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dls-cruise-crpp-uw62-65-tums-midbas-mellanregister-2-ohm.html',specs:{rms:100}
    },
    {
      label:'DLS Cruise CRPP-UW64',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dls-cruise-crpp-uw64-65-tums-midbas-mellanregister-4-ohm.html',specs:{rms:100}
    },
    {
      label:'DLS Cruise CRPP-UW83',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dls-cruise-crpp-uw83-8-tums-midbas-mellanregister-3-ohm.html',specs:{rms:100}
    },
    {
      label:'DLS Cruise CRPP-VO2.64',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dls-cruise-crpp-vo264-modellanpassat-65-tums-midbas-mellanregister.html'
    },
    {
      label:'DLS Scandinavia 165',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/scandinavia-165.html'
    },
    {
      label:'DS18 6PRO300MR-4',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-6pro300mr-4-65-tums-midbas-styck.html',
      specs:{rms:150,fs:118,qts:0.57,vas:8.85,sd:158.37}
    },
    {
      label:'DS18 6PRO500MR-4',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-6pro500mr-4-65-tums-midbas-mellanregister-styck.html'
    },
    {
      label:'DS18 6XL650-4',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-6xl650-4-galet-tung-65-tums-midbas-styck.html'
    },
    {
      label:'DS18 6XL650N-8',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-6xl650n-8-galet-tung-65-tums-midbas-styck.html'
    },
    {
      label:'DS18 6XL650NB-4',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-6xl650nb-4-galet-tung-65-tums-midbas-styck.html'
    },
    {
      label:'DS18 8XL800-4',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-8xl800-4-tung-8-tums-midbas-styck.html'
    },
    {
      label:'DS18 8PRO400MR-4',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-8pro400mr-4-8-tums-midbas-styck.html'
    },
    {
      label:'DS18 PRO-GM8.4',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-gm84-8-tums-midbas-styck.html',specs:{rms:190}
    },
    {
      label:'DS18 PRO-X6M',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-x6m-65-tums-midbas-styck.html'
    },
    {
      label:'DS18 PRO-X6.4RGB',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-x64rgb-65-tums-rgb-led-midbas-styck.html'
    },
    {
      label:'DS18 PRO-X6.4RGBCAP',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-x64rgbcap-65-tums-midbas-med-rgb-led-belysning-styck.html'
    },
    {
      label:'DS18 PRO-X8.4RGB',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-x84rgb-8-tums-rgb-led-midbas-styck.html'
    },
    {
      label:'DS18 PRO-X8.4RGBCAP',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-x84rgbcap-8-tums-midbas-med-rgb-led-belysning-styck.html'
    },
    {
      label:'DS18 PRO-ZXi6M',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pro-zxi6m-tung-65-tums-midbas-med-neo-ferritmagnet-styck.html'
    },
    {
      label:'DS18 10XL1400-4',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-10xl1400-4-tung-10-tums-midbas-styck.html'
    },
    {
      label:'DS18 10XL1400MB-4',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-10xl1400mb-4-tung-10-tums-midbas-styck.html'
    },
    {
      label:'DS18 Pancadão PRO-1KP8.4',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pancado-pro-1kp84-extrem-8-tums-midbas-styck.html',specs:{rms:1000}
    },
    {
      label:'DS18 Pancadão PRO-1.5KP10.4',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/ds18-pancado-pro-15kp104-extrem-10-tums-midbas-styck.html',specs:{rms:1500}
    },
    {
      label:'GAS MAD PM1-84',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/madpm184.html'
    },
    {
      label:'GAS MAD PM2-64S',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-mad-pm2-64s-slimmad-65-tums-midbas.html'
    },
    {
      label:'GAS MAD PM2-84S',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-mad-pm2-84s-slimmad-8-tums-midbas.html'
    },
    {
      label:'GAS MAD PM2-104',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-mad-pm2-104-grym-10-tums-midbas-styck.html'
    },
    {
      label:'GAS MAD PM3-64N',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-mad-pm3-64n-65-tums-neo-midbas.html'
    },
    {
      label:'GAS MAD PM3-84N',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-mad-pm3-84n-8-tums-neo-midbas.html'
    },
    {
      label:'GAS MAX PM2-64',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-max-pm2-64-67-tums-midbas-mellanregister-styck.html',
      specs:{rms:225,fs:128,qts:0.33,vas:5.59}
    },
    {
      label:'GAS MAX PM2-84',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-max-pm2-84-8-tums-midbas-mellanregister-styck.html',specs:{rms:300}
    },
    {
      label:'GAS MAX PMW1-64',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-max-pmw1-64-65-tums-bas-midbas-styck.html'
    },
    {
      label:'GAS MAX PMW1-64N',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-max-pmw1-64n-65-tums-neo-midbas-styck.html'
    },
    {
      label:'GAS MAX PMW1-84',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-max-pmw1-84-8-tums-bas-midbas-styck.html'
    },
    {
      label:'GAS MAX PMW1-84N',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/gas-max-pmw1-84n-8-tums-neo-midbas-styck.html'
    },
    {
      label:'Hammer Tech Omni Class OCF65',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/hammer-tech-omni-class-ocf65-65tums-mellanregister-par.html',specs:{rms:120}
    },
    {
      label:'Hammer Tech Omni Class OCF8',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/hammer-tech-omni-class-ocf8-8tums-mellanregister-par.html',specs:{rms:150}
    },
    {
      label:'Hammer Tech Omni Class OCF10',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/hammer-tech-omni-class-ocf10-10tums-mellanregister-par.html',specs:{rms:200}
    },
    {
      label:'Hammer Tech Heavy Class HCF6.5',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/hammer-tech-heavy-class-hcf65-65-tums-mellanregister.html'
    },
    {
      label:'Hammer Tech Heavy Class HCF8.0',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/hammer-tech-heavy-class-hcf80-80-tums-mellanregister.html'
    },
    {
      label:'Hammer Tech Heavy Class HCF10.0',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/hammer-tech-heavy-class-hcf100-10-tums-mellanregister.html'
    },
    {
      label:'Hammer Tech Light Class LCF65E',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/hammer-tech-light-class-lcf65e-65-tums-mellanregister.html'
    },
    {
      label:'Hammer Tech Light Class LCF80E',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/hammer-tech-light-class-lcf80e-8-tums-mellanregister.html'
    },
    {
      label:'Hammer Tech Light Class LCF10E',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/hammer-tech-light-class-lcf10e-10-tums-mellanregister.html'
    },
    {
      label:'Hammer Tech Assault Class ACF10NEO',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/hammer-tech-assault-class-acf10neo-10-tums-mellanregister.html'
    },
    {
      label:'B² Audio RAGE 6P',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/b-audio-rage6pro.html'
    },
    {
      label:'B² Audio RAGE 6P V3',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/b-audio-rage-6p-v3-65-tums-midbasar.html'
    },
    {
      label:'B² Audio RAGE 8PV3',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/b-audio-rage8pv3-8-midbas.html',specs:{rms:300}
    },
    {
      label:'B² Audio RAGE 8PWR',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/b-audio-rage8-pwr.html'
    },
    {
      label:'B² Audio RIOT 6P',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/riot6p.html'
    },
    {
      label:'B² Audio RIOT 8P',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/riot8p.html'
    },
    {
      label:'Dayton Audio GF180-4',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dayton-audio-gf180-4-65-tums-midbas-mellanregister-4-ohm.html'
    },
    {
      label:'Dayton Audio DC160-4',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dayton-audio-dc160-4-65tums-midbas-mellanregister.html'
    },
    {
      label:'Dayton Audio MB820-8',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dayton-audio-mb820-8-8tums-midbas.html'
    },
    {
      label:'Dayton Audio DC250-8',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dayton-audio-dc250-8-10tums-midbas.html'
    },
    {
      label:'Dayton Audio MB1025-8',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dayton-audio-mb1025-8-10tums-midbas.html'
    },
    {
      label:'Dayton Audio Signature SIG180-4',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dayton-audio-signature-sig180-4-65tums-midbas-mellanregister.html'
    },
    {
      label:'Dayton Audio Signature SIG225-4',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dayton-audio-signature-sig225-4-8tums-midbas-mellanregister.html'
    },
    {
      label:'Dayton Audio Signature SIG270-4',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/dayton-audio-signature-sig270-4-10tums-midbas-mellanregister.html'
    },
    {
      label:'JL Audio C3-650cw',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/jl-audio-c3-650cw-65-tums-midbas-styck.html'
    },
    {
      label:'JL Audio C6-650cw',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/jl-audio-c6-650cw-65-tums-midbas-styck.html'
    },
    {
      label:'JL Audio C7-650cw',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/jl-audio-c7-650cw-65-tums-midbas-styck.html'
    },
    {
      label:'Pioneer TS-M1610PRO',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/pioneer-ts-m1610pro-65-tums-midbas-par.html'
    },
    {
      label:'Pioneer TS-M2010PRO',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/pioneer-ts-m2010pro-8-tums-midbas-par.html'
    },
    {
      label:'Monacor SP-8/150PA',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/monacor-sp-8-150pa-8-tums-pa-midbas-mellanregister-8-ohm.html'
    },
    {
      label:'PRV Audio 10W650A-4',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/prv-audio-10w650a-4-10tums-midbas-4ohm-styck.html'
    },
    {
      label:'PRV Audio 8MB450-4 v2',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/prv-audio-8mb450-4-v2-8tums-midbas-4ohm-styck.html'
    },
    {
      label:'Recoil PMB8.4',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/recoil-pmb84-8-tums-midbas-mellanregister-par.html'
    },
    {
      label:'Recoil RM65-4P',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/recoil-rm65-4p-65-tums-mellanregister-par.html'
    },
    {
      label:'Recoil RM8-4P',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/recoil-rm8-4p-8-tums-midbas-mellanregister-par.html'
    },
    {
      label:'Recoil RMB65-4P',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/recoil-rmb65-4p-65-tums-midbas-mellanregister-par.html'
    },
    {
      label:'Recoil RMB8-4P',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/recoil-rmb8-4p-8-tums-midbas-mellanregister-par.html'
    },
    {
      label:'Recoil LM8-4P',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/recoil-lm8-4p-slimmad-8-tums-midbas-mellanregister-par.html'
    },
    {
      label:'Recoil HM65.4',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/recoil-hm654-65-tums-midbas-mellanregister-par.html'
    },
    {
      label:'Rockwood DVC-165',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/rockwood-dvc-165-65-tums-midbas-mellanregister-2x4-ohm.html'
    },
    {
      label:'Rockwood DVC-200',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/rockwood-dvc-200-8-tums-midbas-mellanregister-2x4-ohm.html'
    },
    {
      label:'Audible Physics Abbey Road MW6',size:6.5,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/audible-physics-abbey-road-mw6-65-tums-midbas-mellanregister-par.html'
    },
    {
      label:'SB Audience Bianco-8MW250',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/sb-audience-bianco-8mw250-8-tums-midbas.html'
    },
    {
      label:'SB Audience Bianco-8MWN150',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/sb-audience-bianco-8mwn150-8-tums-midbas.html'
    },
    {
      label:'SB Audience Bianco-10MW150',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/sb-audience-bianco-10mw150-10-tums-midbas.html'
    },
    {
      label:'SB Audience Nero-8MWN400D',size:8,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/sb-audience-nero-8mwn400d-8-tums-midbas-mellanregister.html'
    },
    {
      label:'SB Audience Nero-10MWN600D',size:10,boxType:'mid',
      verified:false,store:'BRL',storeUrl:'https://www.brl.se/sv/artiklar/sb-audience-nero-10mwn600d-10-tums-midbas.html'
    },
    {
      label:'Cerwin Vega HED 6.5 PRO',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/cerwin-vega-hed-series-6-5-pro'
    },
    {
      label:'Cerwin Vega HED 8 PRO',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/cerwin-vega-hed-series-8-pro'
    },
    {
      label:'Cerwin-Vega Stroker PRO 10',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/cerwin-vega-stroker-pro-10'
    },
    {
      label:'Cerwin-Vega Stroker PRO 8',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/cerwin-vega-stroker-pro-8'
    },
    {
      label:'DD Audio AW6.5a',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-aw6-5a-6-5-tums-midbas'
    },
    {
      label:'DD Audio VO-FR508',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-fr508-8-tums-midbas-mellanregister'
    },
    {
      label:'DD Audio VO-M206-S4',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-m206-s4-6-5-tums-midbas-mellanregister'
    },
    {
      label:'DD Audio VO-M210-S4',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-m210-s4-10-tums-midbas-mellanregister'
    },
    {
      label:'DD Audio VO-M406-S4',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-m406-s4-6-5'
    },
    {
      label:'DD Audio VO-M408-S4',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-m408-s4-8'
    },
    {
      label:'DD Audio VO-MN306',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-mn306-6-5-tums-midbas-mellanregister'
    },
    {
      label:'DD Audio VO-MN308',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-mn308-8-tums-midbas-mellanregister'
    },
    {
      label:'DD Audio VO-MWN710-S2',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-mwn710-s2-10-tums-midbas'
    },
    {
      label:'DD Audio VO-W508-S2',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-w508-s2'
    },
    {
      label:'DD Audio VO-W510-S2',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-w510-s2-10'
    },
    {
      label:'DD Audio VO-W510-S4',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-w510-s4-10'
    },
    {
      label:'DD Audio VO-W8c-S2',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/dd-audio-vo-w8c-s2-8-tums-midbas'
    },
    {
      label:'EDGE Midrange Unlimited SPL 6.5',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/edge-6-5-midrange-unlimited-spl'
    },
    {
      label:'EDGE EDUPRO6-E3',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/edge-edupro6-e3-6-5-unlimited-serien'
    },
    {
      label:'Ground Zero GZCM 10.0SPL',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/ground-zero-gzcm-10-0spl'
    },
    {
      label:'GS Audio PL-164 FLAT',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/gs-audio-pl-164-6-5-flat'
    },
    {
      label:'GS Audio PL-204 FLAT',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/gs-audio-pl-204-8-flat'
    },
    {
      label:'GS Audio RAVE 8',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/gs-audio-rave-8'
    },
    {
      label:'GS Audio SQ 8 v.2',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/gs-audio-sq-8-v-2'
    },
    {
      label:'GS Audio Voce 10 Limited Edition',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/gs-audio-voce-10-limited-edition'
    },
    {
      label:'GS Audio Voce 6.5',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/gs-audio-voce-6-5'
    },
    {
      label:'GS Audio Voce NEO 10 XL',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/gs-audio-voce-neo-10-xl-svart-farg-just-nu'
    },
    {
      label:'GS Audio Voce NEO 8',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/gs-audio-voce-neo-8'
    },
    {
      label:'Helix Compose Ci3 C165.2FM-S3',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/helix-compose-ci3-c165-2fm-s3-mangsidig-6-5-tums-koaxialhogtalare'
    },
    {
      label:'Helix Compose Ci3 W200FM-S2',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/helix-ci3-w200fm-s3-2-ohm'
    },
    {
      label:'Helix S 6B',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/helix-s-6b-6-5-tums-midbas'
    },
    {
      label:'Loud as Hell Chaos 10 4 Ohm',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/loud-as-hell-chaos-10-4-ohm'
    },
    {
      label:'Loud as Hell Inferno 10 4 Ohm',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/loud-as-hell-inferno-10-4-ohm'
    },
    {
      label:'Loud as Hell Terror 10 4 Ohm',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/loud-as-hell-terror-10-4-ohm'
    },
    {
      label:'MM Audio FL 6.5 Midbas',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/mm-audio-fl-6-5-midbas-6-5-tum'
    },
    {
      label:'Rockford Fosgate Punch PPS4-6 PRO 4ohm',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/rockford-fosgate-punch-pps4-6-6-5-pro-4ohm'
    },
    {
      label:'Rockford Fosgate Punch PPS48 PRO 4ohm',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/rockford-fosgate-punch-pps48-8-pro-4ohm'
    },
    {
      label:'TT Technology Neo 8',size:8,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/tt-technology-neo-8'
    },
    {
      label:'TT Technology Pro 10',size:10,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/tt-technology-pro-10'
    },
    {
      label:'Xcelsus XXM 650',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/xcelsus-xxm-650-6-5'
    },
    {
      label:'XLS 6.5 Mellanregister',size:6.5,boxType:'mid',
      verified:false,store:'MekarBilar',storeUrl:'https://mekarbilar.se/collections/midbasar-mellanregister/products/xls6-5-mellanregister'
    },
    {
      label:'Cerwin-Vega Stroker PRO 6.5',size:6.5,boxType:'mid',
      verified:false,store:'DBakuten',storeUrl:'https://dbakuten.se/sv/products/cerwin-vega-stroker-pro-65'
    },
    {
      label:'Dragster DME-62',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/dragster-dme-62.html'
    },
    {
      label:'FOR-X XMD-1316',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/for-x-xmd-1316.html'
    },
    {
      label:'FOR-X XMD-1016NEO',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/for-x-xmd-1016neo.html'
    },
    {
      label:'Bassface SPL6',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/bassface-spl6.html'
    },
    {
      label:'FOR-X XMD-206',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/for-x-xmd-206.html'
    },
    {
      label:'FOR-X XFR-65 Slimfit',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/for-x-xfr-65.html'
    },
    {
      label:'Mobass MB-6',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/mobass-mb-6.html'
    },
    {
      label:'ESB 3.165',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/esb-3165.html'
    },
    {
      label:'Dragster DMX-62',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/dragster-dmx-62.html'
    },
    {
      label:'FOR-X XMD-1616',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/for-x-xmd-1616.html'
    },
    {
      label:'FOR-X XMD-2016 NEO',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/for-x-xmd-2016-n.html'
    },
    {
      label:'Academy Dragster ACM-62N',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/academy-dragster-acm-62n.html'
    },
    {
      label:'TRF 6MR180ND',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/trf-6mr180nd.html'
    },
    {
      label:'Dragster DMQ-65N',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/dragster-dmq-65n.html'
    },
    {
      label:'FOR-X Maestro-165W',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/for-x-maestro-165w.html'
    },
    {
      label:'FOR-X XMD-1716 NEO',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/for-x-xmd-1716-neo.html'
    },
    {
      label:'ESB 8.165',size:6.5,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/65/esb-8165.html'
    },
    {
      label:'FOR-X XMD-1020NEO',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/for-x-xmd-1020neo.html'
    },
    {
      label:'FOR-X XMD-1320',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/for-x-xmd-1320.html'
    },
    {
      label:'Dragster DME-82',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/dragster-dme-82.html'
    },
    {
      label:'FOR-X XMD-208v2',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/for-x-xmd-208v2.html'
    },
    {
      label:'SWAT REV-80pro',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/swat-rev-80pro.html'
    },
    {
      label:'FOR-X XFR-80 Slimfit',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/for-x-xfr-80.html'
    },
    {
      label:'Academy Dragster ACM-82F',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/academy-dragster-acm-82f.html'
    },
    {
      label:'Sundown LCMR-8',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/sundown-lcmr-8.html'
    },
    {
      label:'Mobass MB-8',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/mobass-mb-8.html'
    },
    {
      label:'Bassface SPL8',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/bassface-spl8.html'
    },
    {
      label:'TRF 8MR170ND NEO',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/trf-8mr170nd-neo.html'
    },
    {
      label:'FOR-X XMD-1620',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/for-x-xmd-1620.html'
    },
    {
      label:'Bassface Team XPL8/4',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/bassface-team-xpl84.html'
    },
    {
      label:'FOR-X XMD-800N',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/for-x-xmd-800n.html'
    },
    {
      label:'Dragster DMN-82',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/dragster-dmn-82.html'
    },
    {
      label:'Academy Dragster ACM-82N',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/academy-dragster-acm-82n.html'
    },
    {
      label:'Dragster DMX-82',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/dragster-dmx-82.html'
    },
    {
      label:'FOR-X XMD-520SC',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/for-x-xmd-520sc.html'
    },
    {
      label:'TRF 8MR400ND NEO',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/trf-8mr400nd-neo.html'
    },
    {
      label:'RJAUDIO RJP-8',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/rjaudio-rjp-8.html'
    },
    {
      label:'FOR-X XMB-8N',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/for-x-xmb-8n.html'
    },
    {
      label:'FOR-X XMD-520',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/for-x-xmd-520.html'
    },
    {
      label:'TRF 8MR600ND X4',size:8,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/8/trf-8mr600nd-x4.html'
    },
    {
      label:'Dragster DMX-10.1',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/dragster-dmx-101.html'
    },
    {
      label:'SPAUDIO SP10MM',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/sp10mm.html'
    },
    {
      label:'RJAUDIO RJP-10',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/rjaudio-rjp-10.html'
    },
    {
      label:'FOR-X XMD-525',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/for-x-xmd-525.html'
    },
    {
      label:'TRF 10MR400ND NEO',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/trf-10mr400nd-neo.html'
    },
    {
      label:'SPAUDIO SP10MM PLUS',size:10,boxType:'mid',
      verified:false,store:'JJAudio',storeUrl:'https://www.jjaudio.se/hogtalare/midbas/10/spaudio-sp10mm-plus.html'
    },
    {
      label:'Tornado Sound 6.5EN',size:6.5,boxType:'mid',
      verified:false,store:'MDS',storeUrl:'https://www.mds.se/2012524.html'
    },
    {
      label:'Faital Pro 6FE200',size:6.5,boxType:'mid',
      verified:false,store:'Eventrent',storeUrl:'https://www.eventrent.nu/product/6fe200-4ohm'
    }
  ];
  var lastEasyRecommendation=null;
  var easyMidModelCount=easyModels.filter(function(model){ return model.boxType==='mid'&&MIDSIZES.indexOf(model.size)>=0; }).length;
  $('easy-catalog-note').textContent='Manuellt sammanställd delkatalog med '+easyMidModelCount+' middmodeller i storlekarna 6,5–10 tum, senast kontrollerad '+easyCatalogUpdated+'. Även slutsålda och utgångna modeller kan finnas med. Listan kan inte garanteras vara komplett eller uppdateras automatiskt.';
  var easyBrandPrefixes=[
    'Black Hydra','Bass Habit','Deaf Bonce','Digital Designs','DD Audio','Ground Zero',
    'MM Audio','Master Audio','Loud as Hell','GAS Audio Power','GAS Audio','GS Audio',
    'One Audio','TT Technology','Tornado Sound','Faital Pro','Soundmax','Ragnarök',
    'Ragnarok','Massive Audio','Gladen','Academy Dragster','Bassface','BASSFACE','RJAUDIO','SPAUDIO',
    'MDS','DS18','Eton','HELIX','DLS','TRF','Reiss','Rebec','Avatar','VIBE','ESB',
    'Alpine','EDGE','Trulli','Dayton Audio','JL Audio','SB Audience','Audible Physics',
    'Hammer Tech','PRV Audio','B² Audio','GAS MAX','GAS MAD',
    'Cerwin Vega','Cerwin-Vega','Rockford Fosgate',
    'FOR-X','Dragster','Mobass','Sundown','SWAT'
  ];
  function easyBrand(model){
    if(model.brand){ return model.brand; }
    var label=model.label.toLowerCase();
    for(var i=0;i<easyBrandPrefixes.length;i++){
      var brand=easyBrandPrefixes[i];
      if(label.indexOf(brand.toLowerCase())===0){ return brand; }
    }
    if(label.indexOf('apocalypse ')===0){ return 'Deaf Bonce'; }
    return model.label.split(/\s+/)[0];
  }
  function renderEasyBrandOptions(){
    var type=$('easy-type').value, list=$('easy-brand'), previous=list.value;
    var catalogType=isMidFamily(type)?'mid':type;
    var brands=[];
    easyModels.filter(function(model){
      return model.boxType===catalogType&&(isMidFamily(type)?MIDSIZES:ALLSIZES).indexOf(model.size)>=0;
    }).forEach(function(model){
      var brand=easyBrand(model);
      if(brands.indexOf(brand)<0){ brands.push(brand); }
    });
    brands.sort(function(a,b){ return a.localeCompare(b,'sv'); });
    list.textContent='';
    var placeholder=document.createElement('option');
    placeholder.value='';
    placeholder.textContent='Välj ett märke';
    list.appendChild(placeholder);
    brands.forEach(function(brand){
      var option=document.createElement('option');
      option.value=brand;
      option.textContent=brand;
      list.appendChild(option);
    });
    list.value=brands.indexOf(previous)>=0?previous:'';
    renderEasyModelOptions();
  }
  function renderEasyModelOptions(){
    var type=$('easy-type').value, brand=$('easy-brand').value, list=$('easy-model');
    var catalogType=isMidFamily(type)?'mid':type;
    list.textContent='';
    var placeholder=document.createElement('option');
    placeholder.value='';
    placeholder.textContent=brand?'Välj en modell':'Välj märke först';
    list.appendChild(placeholder);
    list.disabled=!brand;
    easyModels.filter(function(model){
      return model.boxType===catalogType&&easyBrand(model)===brand&&
        (isMidFamily(type)?MIDSIZES:ALLSIZES).indexOf(model.size)>=0;
    }).forEach(function(model){
      var option=document.createElement('option');
      option.value=model.label;
      option.textContent=model.label;
      list.appendChild(option);
    });
  }
  function updateEasyCountOptions(){
    var type=$('easy-type').value, isMid=isMidFamily(type), isCenter=type==='mid-center';
    $('easy-mid-center-note').hidden=!isCenter||!S.isOwner;
    $('easy-count-label').textContent=isMid?'Antal middar':'Antal basar';
    Array.prototype.forEach.call($('easy-count').options,function(option){
      var count=Number(option.value);
      option.textContent=count+' '+(isMid?(count===1?'midd':'middar'):(count===1?'bas':'basar'));
      option.disabled=isCenter&&count%2!==0;
    });
    if(isCenter&&Number($('easy-count').value)%2!==0){ $('easy-count').value='2'; }
  }
  function selectedEasyModel(){
    var label=$('easy-model').value.trim().toLowerCase();
    return easyModels.filter(function(model){ return model.label.toLowerCase()===label; })[0]||null;
  }
  function easyBoxRecommendation(model){
    if(model.recommendation){ return model.recommendation; }
    var isMid=model.boxType==='mid';
    var volumes=isMid?{'6.5':8,'8':12,'10':20}:{'8':15,'10':25,'12':40,'15':65};
    var areas=isMid?{'6.5':25,'8':30,'10':40}:{'8':50,'10':75,'12':100,'15':150};
    var volume=volumes[String(model.size)], area=areas[String(model.size)];
    var specs=model.specs||{};
    if(isMid&&specs.vas){
      volume=Math.min(volume*1.15,Math.max(volume*0.75,specs.vas*0.55));
    } else if(specs.vas){
      volume=Math.min(volume*1.5,Math.max(volume*0.65,specs.vas*0.55));
    }
    var midTuning={'6.5':105,'8':95,'10':85};
    var tuning=isMid?midTuning[String(model.size)]:32;
    if(specs.fs){ tuning=Math.max(isMid?80:28,Math.min(isMid?120:40,specs.fs*(isMid?1.15:0.8))); }
    return {netPerDriver:volume,portAreaPerDriver:area,tuningHz:tuning,estimated:true};
  }
  function appendEasySource(status,label,url){
    var link=document.createElement('a');
    link.href=url; link.target='_blank'; link.rel='noopener noreferrer'; link.textContent=label;
    status.appendChild(link);
  }
  function updateEasyModelSelection(){
    var model=selectedEasyModel(), status=$('easy-model-status'), apply=$('easy-apply-to-sketch');
    status.textContent='';
    $('easy-recommendation').hidden=true;
    $('easy-error').hidden=true;
    lastEasyRecommendation=null;
    if(!model){
      status.textContent=isMidFamily($('easy-type').value)?
        'Välj en 6,5–10-tums midd i delkatalogen.':
        'Välj en 8–15-tums bas i delkatalogen.';
      $('easy-calculate').disabled=true;
      apply.hidden=true;
      $('easy-tuning-mode').disabled=true;
      $('easy-tuning-field').hidden=true;
      return;
    }
    var type=$('easy-type').value, catalogType=isMidFamily(type)?'mid':type;
    var compatible=(isMidFamily(type)?MIDSIZES:ALLSIZES).indexOf(model.size)>=0&&
      model.boxType===catalogType;
    status.appendChild(document.createTextNode(model.label+' · '+model.store+' · '));
    if(model.verified&&model.recommendation){
      status.appendChild(document.createTextNode('Tillverkarens lådförslag finns. '));
    } else {
      status.appendChild(document.createTextNode(model.specs&&model.specs.fs&&model.specs.qts&&model.specs.vas?
        'Uppskattning baserad på publicerade elementdata. ':
        'Grov uppskattning utifrån elementstorlek; fullständiga elementdata saknas. '));
    }
    if(model.storeUrl){ appendEasySource(status,model.sourceIsCategory?'Butikens kategori':'Produktsida',model.storeUrl); }
    if(model.specUrl){
      status.appendChild(document.createTextNode(' · '));
      appendEasySource(status,'Tillverkarspecifikation',model.specUrl);
    }
    if(model.specs){
      var details=[];
      if(model.specs.rms){ details.push('RMS '+model.specs.rms+' W'); }
      if(model.specs.fs){ details.push('Fs '+fmt(model.specs.fs,1)+' Hz'); }
      if(model.specs.qts){ details.push('Qts '+fmt(model.specs.qts,3)); }
      if(model.specs.vas){ details.push('Vas '+fmt(model.specs.vas,2)+' L'); }
      if(model.specs.sd){ details.push('Sd '+fmt(model.specs.sd,1)+' cm²'); }
      if(model.specs.xmax){ details.push('Xmax '+fmt(model.specs.xmax,2)+' mm'); }
      status.appendChild(document.createTextNode(' Specifikationer: '+details.join(', ')+'.'));
    }
    if(!compatible){
      status.appendChild(document.createTextNode(' Välj '+(model.boxType==='mid'?'middlåda':'baslåda')+' för att använda elementet i skissen.'));
    }
    $('easy-calculate').disabled=!compatible;
    $('easy-tuning-mode').disabled=!compatible;
    if($('easy-tuning-mode').disabled){
      $('easy-tuning-mode').value='recommend';
      $('easy-tuning-field').hidden=true;
    }
    apply.hidden=!compatible;
  }
  function clearEasyResult(){
    $('easy-recommendation').hidden=true;
    $('easy-error').hidden=true;
    lastEasyRecommendation=null;
  }
  function easyInputs(){
    return {
      model:selectedEasyModel(),
      count:Number($('easy-count').value),
      tuning:$('easy-tuning-mode').value==='manual'?Number($('easy-tuning').value):null
    };
  }
  function validateEasyInputs(values){
    var validCount=isFinite(values.count)&&values.count>=1&&values.count<=4&&Math.floor(values.count)===values.count;
    return !!values.model&&validCount&&($('easy-type').value!=='mid-center'||values.count%2===0);
  }
  function automaticDimensions(model,count,target,boxRecommendation){
    var type=$('easy-type').value, isMid=isMidFamily(type), board=isMid?19:25;
    var cut=model.cut||CUT[String(model.size)];
    var minWidth=Math.ceil(Math.max(isMid?250:350,count*cut*1.12+2*board+30)/50)*50;
    var minHeight=Math.ceil(Math.max(isMid?cut+75:275,cut+50)/25)*25;
    var previousInputs={}, inputIds=['f-type','f-w','f-h','f-volume','f-t','f-n','f-size','f-cut','f-depth','f-area','f-fb'];
    inputIds.forEach(function(id){ previousInputs[id]=$(id).value; });
    var previousAreaManual=$('f-area-manual').checked, previousDepth=S.D, previousTargetNet=S.targetNet;
    var baseArea=count*boxRecommendation.portAreaPerDriver;
    var maxArea=isMid?Math.min(1500,Math.max(baseArea,count*200)):baseArea;
    var areaStep=isMid?25:Math.max(1,maxArea-baseArea+1);
    var maxWidth=isMid?Math.min(2500,Math.max(1300,minWidth+300)):1300;
    var maxHeight=isMid?Math.min(650,minHeight+300):minHeight;
    var best=null;
    $('f-n').value=String(count);
    $('f-type').value=type;
    $('f-type').dispatchEvent(new Event('change',{bubbles:true}));
    $('f-n').value=String(count);
    $('f-size').value=String(model.size);
    $('f-cut').value=cut;
    $('f-depth').value=model.mountDepth||DEPTH[String(model.size)];
    $('f-area-manual').checked=true;
    $('f-volume').value=String(target);
    $('f-fb').value=String($('easy-tuning-mode').value==='manual'?Number($('easy-tuning').value):boxRecommendation.tuningHz);
    var firstArea=isMid?Math.ceil(baseArea/areaStep)*areaStep:baseArea;
    for(var area=firstArea;area<=maxArea;area+=areaStep){
      $('f-area').value=String(area);
      for(var width=minWidth;width<=maxWidth;width+=50){
        for(var height=minHeight;height<=maxHeight;height+=25){
          $('f-w').value=String(width);
          $('f-h').value=String(height);
          read();
          S.targetNet=target;
          var fit=depthForNet(target,isMid?150:200);
          if(!fit.reached||fit.actual==null){ continue; }
          var result=calc();
          var invalid=type==='mid-center'?result.warn.length>0:result.warn.some(function(warning){
            return /ryms inte|kortare än|tar upp mer volym|Portslitsen|vikning|väldigt bred|förträngning/i.test(warning);
          });
          if(invalid||(isMid&&result.len<2*board+10)){ continue; }
          var depth=S.D, depthRatioTarget=isMid?0.85:1.35;
          var ratioPenalty=Math.abs(Math.log((width/height)/1.6))*0.15+
            Math.abs(Math.log((depth/height)/depthRatioTarget))*0.2;
          var areaPenalty=isMid?(area-baseArea)/Math.max(1,maxArea-baseArea)*0.04:0;
          var score=width*height*depth*(1+ratioPenalty+areaPenalty);
          if(!best||score<best.score){
            best={width:width,height:height,depth:depth,net:result.net,portLength:result.len,portArea:area,score:score};
          }
        }
      }
    }
    if(best){
      $('f-w').value=String(best.width);
      $('f-h').value=String(best.height);
      $('f-volume').value=String(target);
      $('f-area').value=String(best.portArea);
      read();
      S.D=best.depth;
      R=calc();
      showResults();
      invalidate();
      var finalResult=R;
      best.net=finalResult.net;
      best.portLength=finalResult.len;
    } else {
      $('f-type').value=previousInputs['f-type'];
      $('f-type').dispatchEvent(new Event('change',{bubbles:true}));
      inputIds.forEach(function(id){
        if(id!=='f-type'){ $(id).value=previousInputs[id]; }
      });
      $('f-area-manual').checked=previousAreaManual;
      read();
      S.D=previousDepth;
      S.targetNet=previousTargetNet;
      R=calc();
      showResults();
      invalidate();
    }
    return best;
  }
  function previewDimensions(model,count){
    var type=$('easy-type').value, isMid=isMidFamily(type), board=isMid?19:25;
    var cut=model.cut||CUT[String(model.size)];
    function round50(value){ return Math.ceil(value/50)*50; }
    return {
      width:round50(Math.max(450,count*cut*1.35+2*board+50)),
      height:round50(Math.max(300,cut*1.35+2*board+50)),
      depth:round50(Math.max(250,model.size*(isMid?30:32)))
    };
  }
  function calculateEasyPrototype(){
    var error=$('easy-error'), result=$('easy-recommendation'), values=easyInputs(), model=values.model;
    error.hidden=true; error.textContent=''; result.hidden=true; lastEasyRecommendation=null;
    if(!validateEasyInputs(values)){
      error.textContent=$('easy-type').value==='mid-center'?
        'Välj en middmodell och ange 2 eller 4 middar.':
        'Välj en modell och ange antal mellan 1 och 4.';
      error.hidden=false; return;
    }
    if($('easy-calculate').disabled){
      error.textContent='Välj en modell som passar den valda lådtypen.';
      error.hidden=false; return;
    }
    var maxTuning=model.boxType==='mid'?120:80;
    if(values.tuning!==null&&(!isFinite(values.tuning)||values.tuning<20||values.tuning>maxTuning)){
      error.textContent='Avstämningen måste vara mellan 20 och '+maxTuning+' Hz.';
      error.hidden=false; return;
    }
    var boxRecommendation=easyBoxRecommendation(model);
    if($('easy-type').value==='mid-center'&&values.tuning===null){
      boxRecommendation={
        netPerDriver:boxRecommendation.netPerDriver,
        portAreaPerDriver:boxRecommendation.portAreaPerDriver,
        tuningHz:Math.min(boxRecommendation.tuningHz,70),
        estimated:boxRecommendation.estimated
      };
    }
    var target=values.count*boxRecommendation.netPerDriver;
    var plan=automaticDimensions(model,values.count,target,boxRecommendation);
    if(!plan){
      error.textContent='Kunde inte hitta mått som både passar elementen och når den uppskattade nettovolymen. Kontrollera modellen och prova ett annat antal.';
      error.hidden=false; return;
    }
    var tuning=values.tuning===null?boxRecommendation.tuningHz:values.tuning;
    var portArea=plan.portArea||values.count*boxRecommendation.portAreaPerDriver;
    $('easy-result-dimensions').textContent=plan.width+' × '+plan.height+' × '+plan.depth+' mm';
    $('easy-result-volume').textContent=fmt(plan.net,1)+' L ('+
      (boxRecommendation.estimated?'beräknat mål ':'tillverkarens riktvärde ')+fmt(target,0)+' L)';
    $('easy-result-area').textContent=fmt(portArea,1)+' cm²';
    $('easy-result-length').textContent=plan.portLength!=null?Math.round(plan.portLength)+' mm':'Kan inte beräknas';
    $('easy-result-tuning').textContent=Math.round(tuning)+' Hz';
    $('easy-result-note').textContent=boxRecommendation.estimated?
      'Detta är en uppskattning, inte en verifierad lådrekommendation. Den bygger på tillgängliga butiks-/elementuppgifter och en volymschablon för storleken. Alla mått väljs automatiskt; för middlådor anpassas portarean för en byggbar port och balanserade mått. Kontrollera tillverkarens data, portutformning och luftfart innan sågning.':
      'Appen har valt alla yttermått automatiskt. Förslaget utgår från '+model.manufacturer+
      's publicerade basreflexrekommendation per element och 3D-kalkylatorns port-/volymmodell. Kontrollera faktisk portutformning och luftfart innan sågning.';
    if($('easy-type').value==='mid-center'){
      $('easy-result-note').textContent+=' Förslaget använder mittport mellan middarna; automatisk avstämning begränsas till högst 70 Hz för att få en byggbar port. Kontrollera portens väg i 3D-skissen och såglistan.';
    }
    lastEasyRecommendation={
      model:model,count:values.count,width:plan.width,height:plan.height,depth:plan.depth,
      tuning:tuning,portArea:portArea,net:plan.net,estimated:boxRecommendation.estimated,
      automaticTuning:values.tuning===null
    };
    result.hidden=false;
  }
  function applyEasyPrototypeToSketch(){
    var values=easyInputs(), model=values.model, type=$('easy-type').value;
    var error=$('easy-error');
    error.hidden=true; error.textContent='';
    if(!validateEasyInputs(values)||!model){
      error.textContent=type==='mid-center'?
        'Välj en middmodell och ange 2 eller 4 middar.':
        'Välj en katalogmodell och ange antal mellan 1 och 4.';
      error.hidden=false; return;
    }
    if(model.boxType!==(isMidFamily(type)?'mid':type)||
       (isMidFamily(type)?MIDSIZES:ALLSIZES).indexOf(model.size)<0){
      error.textContent='Modellen passar inte den valda lådtypen i 3D-kalkylatorn.';
      error.hidden=false; return;
    }
    if(easyBoxRecommendation(model)){
      if(!lastEasyRecommendation||lastEasyRecommendation.model!==model||lastEasyRecommendation.count!==values.count){
        calculateEasyPrototype();
      }
      if(!lastEasyRecommendation){ return; }
    }
    var recommendation=lastEasyRecommendation;
    $('f-n').value=String(values.count);
    $('f-type').value=type;
    $('f-type').dispatchEvent(new Event('change',{bubbles:true}));
    $('f-n').value=String(values.count);
    $('f-size').value=String(model.size);
    $('f-cut').value=model.cut||CUT[String(model.size)];
    $('f-depth').value=model.mountDepth||DEPTH[String(model.size)];
    var dimensions=recommendation||previewDimensions(model,values.count);
    $('f-w').value=String(dimensions.width);
    $('f-h').value=String(dimensions.height);
    if(recommendation){
      $('f-volume').value=fmt(recommendation.net,1).replace(',','.');
      $('f-fb').value=String(Math.round(recommendation.tuning));
      $('f-area').value=String(recommendation.portArea);
      $('f-area-manual').checked=true;
      read();
      S.D=recommendation.depth;
      var sketchAtSuggestedDepth=calc();
      if(typeof sketchAtSuggestedDepth.net!=='number'||!isFinite(sketchAtSuggestedDepth.net)||sketchAtSuggestedDepth.net<=0){
        error.textContent='Förslaget kunde inte visas i 3D-kalkylatorn med de här inställningarna.';
        error.hidden=false; return;
      }
      $('f-volume').value=fmt(sketchAtSuggestedDepth.net,1).replace(',','.');
    } else {
      $('f-area-manual').checked=false;
      $('f-volume').value='1';
      read();
      S.D=dimensions.depth;
      var preview=calc();
      if(typeof preview.net==='number'&&isFinite(preview.net)&&preview.net>0){
        $('f-volume').value=fmt(preview.net,1).replace(',','.');
      }
    }
    update();
    if(recommendation){
      $('easy-result-dimensions').textContent=S.W+' × '+S.H+' × '+S.D+' mm';
      $('easy-result-volume').textContent=typeof R.net==='number'&&isFinite(R.net)?fmt(R.net,1)+' L':'Kan inte beräknas';
      $('easy-result-area').textContent=fmt(S.area,1)+' cm²';
      $('easy-result-length').textContent=typeof R.len==='number'&&isFinite(R.len)?Math.round(R.len)+' mm':'Kan inte beräknas';
      $('easy-result-tuning').textContent=Math.round(S.fb)+' Hz';
      $('easy-result-note').textContent=recommendation.estimated?
        'Skissen visar en grov uppskattning, inte en verifierad lådrekommendation. Kontrollera elementdata och konstruktion innan sågning.':
        'Skissen är uppdaterad med tillverkarens lådförslag och kalkylatorns automatiskt valda mått. Kontrollera portutformningen innan sågning.';
      if(type==='mid-center'){
        $('easy-result-note').textContent+=' Porten ligger mellan middarna; '+
          (recommendation.automaticTuning?'automatisk avstämning begränsas till högst 70 Hz för att få en byggbar port. ':'')+
          'Kontrollera dess väg i 3D-skissen och såglistan.';
      }
    }
    var status=$('easy-model-status');
    status.appendChild(document.createTextNode(model.cut&&model.mountDepth?
      ' 3D-skissen är uppdaterad med publicerade monteringsmått.':
      ' 3D-skissen är uppdaterad, men använder typiska monteringsmått eftersom exakta mått saknas.'));
    if(!recommendation){
      status.appendChild(document.createTextNode(' Måtten är endast en 3D-förhandsvisning; volym och port är inte en rekommendation för modellen.'));
    }
  }
  function clearEasyResult(){
    $('easy-recommendation').hidden=true;
    $('easy-error').hidden=true;
    lastEasyRecommendation=null;
    updateEasyModelSelection();
  }
  $('easy-model').addEventListener('change',clearEasyResult);
  $('easy-brand').addEventListener('change',function(){
    clearEasyResult();
    renderEasyModelOptions();
    updateEasyModelSelection();
  });
  $('easy-type').addEventListener('change',function(){
    clearEasyResult();
    $('easy-brand').value='';
    renderEasyBrandOptions();
    updateEasyCountOptions();
    updateEasyModelSelection();
    $('easy-tuning').max=isMidFamily(this.value)?'120':'80';
  });
  $('easy-apply-to-sketch').addEventListener('click',applyEasyPrototypeToSketch);
  $('easy-tuning-mode').addEventListener('change',function(){
    clearEasyResult();
    $('easy-tuning-field').hidden=this.value!=='manual';
    if(this.value==='manual'){
      var selected=selectedEasyModel();
      $('easy-tuning').value=selected?String(Math.round(easyBoxRecommendation(selected).tuningHz)):'32';
    }
  });
  $('easy-calculate').addEventListener('click',calculateEasyPrototype);
  ['easy-count','easy-tuning'].forEach(function(id){
    $(id).addEventListener('keydown',function(event){
      if(event.key==='Enter'){ event.preventDefault(); calculateEasyPrototype(); }
    });
    $(id).addEventListener('input',clearEasyResult);
    $(id).addEventListener('change',clearEasyResult);
  });
  renderEasyBrandOptions();
  updateEasyCountOptions();
  updateEasyModelSelection();

  ['f-w','f-h','f-volume','f-t','f-cut','f-depth','f-area','f-area-manual','f-fb','f-horn-len'].forEach(function(id){
    $(id).addEventListener('input',update); $(id).addEventListener('change',update);
  });
  function updateMidCount(){
    if($('f-type').value==='mid-center'&&Math.round(num('f-n',1,4,2))%2!==0){
      $('f-type').value='mid';
      $('f-type').dispatchEvent(new Event('change',{bubbles:true}));
    } else {
      update();
    }
  }
  $('f-n').addEventListener('input',updateMidCount);
  $('f-n').addEventListener('change',updateMidCount);
  ['f-hide-top','f-hide-bottom','f-hide-left','f-hide-right','f-hide-back'].forEach(function(id){
    $(id).addEventListener('change',function(){ read(); invalidate(); });
  });
  $('f-show-seams').addEventListener('change',function(){
    S.showPanelSeams=S.isOwner && this.checked;
    invalidate();
  });
  $('f-type').addEventListener('change',function(){
    read();
    var type=$('f-type').value;
    var nf=isMidType(type)?type:(type==='horn'?'horn':'bass');
    if(nf!==famNow){
      mem[famNow]=grab();
      setVals(nf,mem[nf]||DEF[nf]);
      famNow=nf;
    }
    update();
  });
  $('f-size').addEventListener('change',function(){
    var s=String(parseFloat($('f-size').value)); $('f-cut').value=CUT[s]; $('f-depth').value=DEPTH[s]; update();
  });
  $('labform').addEventListener('submit',function(e){ e.preventDefault(); });

  $('lab-send').addEventListener('click',function(){
    read(); R=calc();
    var col=current(), yta=S.finish==='matta'?'Matta, '+col.name.toLowerCase():'Olackad (MDF)';
    var TYPLBL={reflex:'baslåda',mid:'middlåda', 'mid-center':'middlåda med mittport',horn:'hornlåda (raka horn per element)',closed:'sluten'};
    var easyModel=selectedEasyModel();
    var s='';
    if(easyModel){
      var easyCount=Number($('easy-count').value);
      var easyTypeLabel=isMidFamily($('easy-type').value)?(easyCount===1?'midd':'middar'):(easyCount===1?'bas':'basar');
      var tuningMode=$('easy-tuning-mode').value;
      s+='Valt element i enkelt läge:\n';
      s+='Märke/modell: '+easyModel.label+'\n';
      s+='Antal: '+easyCount+' '+easyTypeLabel+'\n';
      s+='Avstämning: '+(tuningMode==='manual'?$('easy-tuning').value+' Hz (manuellt valt)':'automatisk rekommendation')+'\n';
    }
    s+='Låda: '+TYPLBL[S.type]+', '+S.W+' × '+S.H+' × '+S.D+' mm (utsida), skiva '+S.t+' mm.\n'+
      'Element/modell: '+(easyModel?easyModel.label:'Inte valt i enkelt läge')+' — '+S.n+' × '+sizeName(S.size)+' tum, utskärning '+S.cut+' mm, monteringsdjup '+(easyModel&&easyModel.mountDepth?easyModel.mountDepth:DEPTH[String(S.size)])+' mm.\n';
    if(S.type==='reflex'||isMidType(S.type)){
      s+='Nettovolym ca '+((R.net!=null&&R.net>0)?fmt(R.net,0):'?')+' L, avstämning '+S.fb+' Hz, portarea '+S.area+' cm², portlängd ca '+(R.len!=null?Math.round(R.len):'?')+' mm ('+(R.route||'kan inte beräknas')+').\n';
    } else if(S.type==='horn'){
      s+='Halslängd '+Math.round(R.hornLenUsed)+' mm, halsarea '+fmt(R.throatPer,0)+' cm², munarea '+fmt(R.mouthPer,0)+' cm² per element, uppnådd cutoff ca '+(R.hornFc!=null?Math.round(R.hornFc):'?')+' Hz.\n';
    } else {
      s+='Nettovolym ca '+((R.net!=null&&R.net>0)?fmt(R.net,0):'?')+' L.\n';
    }
    s+='Yta: '+yta+'.';
    s+='\nTerminaler ('+S.terms.length+' st)';
    if(S.terms.length){ s+=': '+S.terms.map(function(t){ return FACE_LABELS[t.face]+' ('+(t.x/10).toFixed(1)+'×'+(t.y/10).toFixed(1)+' cm)'; }).join(', '); }
    s+='.';
    var have=document.getElementById('have');
    have.value=(have.value?have.value+'\n\n':'')+s;
    var what=document.getElementById('what'); if(what){ what.value=isMidType(S.type)?'Middlådor':'Baslådor'; }
    window.navigateToPage('kontakt');
    document.getElementById('have').focus({preventScroll:true});
  });

  if(window.ResizeObserver){ new ResizeObserver(resize).observe(cv); } else { window.addEventListener('resize',resize); }
  if(window.matchMedia){
    var mq=window.matchMedia('(prefers-color-scheme: dark)');
    if(mq.addEventListener){ mq.addEventListener('change',invalidate); }
  }
  fillSizes(ALLSIZES,12);
  buildTermList();
  buildSwatches(); update(); resize();

  var main=document.getElementById('topp');
  var pageSections=Array.prototype.filter.call(main.children,function(child){ return child.tagName==='SECTION'; });
  var pageLinks=Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  function showPageFromHash(){
    var id=decodeURIComponent(window.location.hash.slice(1));
    if(id==='fardigritade'){
      id='startsida';
      window.location.hash=id;
    }
    var page=pageSections.find(function(section){ return section.id===id; })||document.getElementById('startsida');
    pageSections.forEach(function(section){
      section.hidden=section!==page && !(page.id==='startsida' && section.id==='lada');
    });
    pageLinks.forEach(function(link){
      if(link.hash==='#'+page.id){ link.setAttribute('aria-current','page'); }
      else { link.removeAttribute('aria-current'); }
    });
  }
  function navigateToPage(id){
    if(window.location.hash==='#'+id){ showPageFromHash(); }
    else { window.location.hash=id; showPageFromHash(); }
  }
  window.navigateToPage=navigateToPage;
  window.addEventListener('hashchange',showPageFromHash);
  showPageFromHash();

  var specialDrawingChoices=document.getElementById('special-drawing-choices');
  var specialDrawingResults=document.getElementById('special-drawing-results');
  var specialDrawingCategory=document.getElementById('special-drawing-category');
  var specialDrawingEmpty=document.getElementById('special-drawing-empty');
  var selectedSpecialCategory='reflex';
  document.querySelectorAll('[data-special-category]').forEach(function(button){
    button.addEventListener('click',function(){
      selectedSpecialCategory=button.getAttribute('data-special-category');
      specialDrawingCategory.textContent=selectedSpecialCategory==='mid'?'Middlåda':'Baslåda';
      specialDrawingEmpty.textContent=selectedSpecialCategory==='mid'
        ?'Inga färdigritade middlådor finns här ännu.'
        :'Inga färdigritade baslådor finns här ännu.';
      specialDrawingChoices.hidden=true;
      specialDrawingResults.hidden=false;
    });
  });
  document.getElementById('special-drawing-back').addEventListener('click',function(){
    specialDrawingResults.hidden=true;
    specialDrawingChoices.hidden=false;
    document.querySelector('[data-special-category="'+selectedSpecialCategory+'"]').focus();
  });

  /* Såglistan visas bara för teamets mejladresser efter inloggning. */
  var ownerEmails=['vxoaudioserviceuf@gmail.com','da.dzanic09@gmail.com'];
  var authBtn=document.getElementById('auth-open');
  var authError=document.getElementById('cut-pin-err');
  var authStatus=document.getElementById('cut-auth-status');
  var authDialog=document.getElementById('auth-dialog');
  var authForm=document.getElementById('auth-form');
  var authDialogError=document.getElementById('auth-dialog-error');
  var authEmail=document.getElementById('auth-email');
  var authPassword=document.getElementById('auth-password');
  function isOwner(email){ return typeof email==='string' && ownerEmails.indexOf(email.toLowerCase())!==-1; }
  function showCutList(){
    document.getElementById('cutbox').hidden=false;
    document.getElementById('cut-locked').hidden=true;
    document.getElementById('cut-open').hidden=false;
  }
  function hideCutList(){
    document.getElementById('cutbox').hidden=true;
    document.getElementById('cut-locked').hidden=false;
    document.getElementById('cut-open').hidden=true;
  }
  function updateCutListAccess(user){
    var hasAccess=!!user && isOwner(user.email);
    S.isOwner=hasAccess;
    if(!hasAccess&&$('easy-type').value==='mid-center'){
      $('easy-type').value='mid';
      $('easy-type').dispatchEvent(new Event('change',{bubbles:true}));
    }
    $('easy-type-mid-center').hidden=!hasAccess;
    $('easy-type-mid-center').disabled=!hasAccess;
    $('f-type-mid-center').hidden=!hasAccess;
    $('f-type-mid-center').disabled=!hasAccess;
    $('mid-center-note').hidden=!hasAccess;
    if(!hasAccess){
      if($('f-type').value==='mid-center'){
        $('f-type').value='mid';
        $('f-type').dispatchEvent(new Event('change',{bubbles:true}));
      }
    }
    S.showPanelSeams=hasAccess;
    $('f-show-seams').checked=hasAccess;
    $('easy-prototype').hidden=false;
    if(R){ showResults(); }
    if(authError){ authError.textContent=''; authError.hidden=true; }
    if(hasAccess){
      showCutList();
      if(authStatus){ authStatus.textContent=''; authStatus.hidden=true; }
    }
    else {
      hideCutList();
      if(authStatus){
        authStatus.textContent=user ? 'Inloggad som '+user.email+'. Kontot har inte åtkomst till såglistan.' : '';
        authStatus.hidden=!user;
      }
    }
    if(authBtn){
      authBtn.textContent=user?'Logga ut':'Logga in';
      authBtn.setAttribute('aria-label',user?'Logga ut':'Logga in');
    }
    invalidate();
  }
  function showAuthError(error){
    var code=error && error.code;
    var message='Inloggningen misslyckades. Försök igen.';
    if(code==='auth/unauthorized-domain'){
      message='Den här webbplatsens domän är inte godkänd för inloggning i Firebase.';
    } else if(code==='auth/popup-closed-by-user'){
      message='Google-inloggningen stängdes innan den blev klar.';
    } else if(code==='auth/network-request-failed'){
      message='Inloggningen kunde inte nå Google. Kontrollera internetanslutningen och försök igen.';
    }
    if(code){ message+=' (Felkod: '+code+')'; }
    if(authDialogError && authDialog.open){
      authDialogError.textContent=message;
      authDialogError.hidden=false;
    } else {
      authError.textContent=message;
      authError.hidden=false;
    }
  }
  window.updateOwnerCutList=updateCutListAccess;
  updateCutListAccess(window.firebaseAuthStateReady ? window.firebaseAuthUser : window.firebaseAuth && window.firebaseAuth.currentUser);
  if(window.firebaseAuth){
    window.firebaseAuth.getRedirectResult().then(function(result){
      if(result.user){ updateCutListAccess(result.user); }
    }).catch(showAuthError);
  }
  function signInWithGoogle(){
    var provider=new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    document.getElementById('auth-google').disabled=true;
    window.firebaseAuth.signInWithPopup(provider).then(function(result){
      updateCutListAccess(result.user);
      authDialog.close();
    }).catch(function(error){
      if(error && error.code==='auth/popup-blocked'){
        window.firebaseAuth.signInWithRedirect(provider).catch(showAuthError);
      } else {
        showAuthError(error);
      }
    }).then(function(){
      document.getElementById('auth-google').disabled=false;
    });
  }
  if(authBtn){ authBtn.addEventListener('click',function(){
    authError.hidden=true;
    if(!window.firebaseAuth){
      authError.textContent='Firebase är inte konfigurerat än.';
      authError.hidden=false;
    } else if(window.firebaseAuth.currentUser){
      window.firebaseAuth.signOut().catch(function(){
        authError.textContent='Utloggningen misslyckades. Försök igen.';
        authError.hidden=false;
      });
    } else {
      authDialogError.hidden=true;
      authDialog.showModal();
    }
  }); }
  if(authForm){ authForm.addEventListener('submit',function(event){
    event.preventDefault();
    var action=event.submitter && event.submitter.value;
    var email=authEmail.value.trim();
    var password=authPassword.value;
    var submitButtons=authForm.querySelectorAll('button[type="submit"]');
    submitButtons.forEach(function(button){ button.disabled=true; });
    authDialogError.hidden=true;
    var request=action==='signup'
      ? window.firebaseAuth.createUserWithEmailAndPassword(email,password)
      : window.firebaseAuth.signInWithEmailAndPassword(email,password);
    request.then(function(result){
      updateCutListAccess(result.user);
      authDialog.close();
      authForm.reset();
    }).catch(function(error){
      var messages={
        'auth/email-already-in-use':'Det finns redan ett konto med den mejladressen. Logga in i stället.',
        'auth/invalid-email':'Skriv in en giltig mejladress.',
        'auth/weak-password':'Lösenordet måste innehålla minst 6 tecken.',
        'auth/invalid-credential':'Mejladressen eller lösenordet stämmer inte.',
        'auth/user-not-found':'Mejladressen eller lösenordet stämmer inte.',
        'auth/wrong-password':'Mejladressen eller lösenordet stämmer inte.',
        'auth/operation-not-allowed':'Mejllösenordsinloggning är inte aktiverad i Firebase ännu.'
      };
      authDialogError.textContent=messages[error && error.code] || 'Det gick inte att skapa konto eller logga in. Försök igen.'+(error && error.code ? ' (Felkod: '+error.code+')' : '');
      authDialogError.hidden=false;
    }).then(function(){
      submitButtons.forEach(function(button){ button.disabled=false; });
    });
  }); }
  var googleButton=document.getElementById('auth-google');
  if(googleButton){ googleButton.addEventListener('click',function(){
    authDialogError.hidden=true;
    signInWithGoogle();
  }); }
  var resetButton=document.getElementById('auth-reset');
  if(resetButton){ resetButton.addEventListener('click',function(){
    authDialogError.hidden=true;
    var email=authEmail.value.trim();
    if(!email){
      authDialogError.textContent='Skriv in din mejladress först, så skickar vi en återställningslänk.';
      authDialogError.hidden=false;
      authEmail.focus();
      return;
    }
    window.firebaseAuth.sendPasswordResetEmail(email).then(function(){
      authDialogError.textContent='Om mejladressen har ett konto skickas en länk för att återställa lösenordet.';
      authDialogError.hidden=false;
    }).catch(showAuthError);
  }); }
  var closeButton=document.getElementById('auth-close');
  if(closeButton){ closeButton.addEventListener('click',function(){ authDialog.close(); }); }
})();