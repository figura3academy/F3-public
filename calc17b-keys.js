/* ============================================================
   HP 17bII+ · teclado fiel a la foto + sistema de menús
   Reutiliza el motor HPEngine (calc-engine.js)
   ============================================================ */
const eng = new HPEngine();

/* ---- Teclas físicas tal cual la HP 17bII+ ----
   pri = leyenda principal (arriba) · sec = 2ª función (abajo, blanca)
   id  = comando normal · sid = comando con SHIFT (cian) activo          */
const TOP_ROWS = [
  /* fila STO (6 columnas) */
  [ {pri:'STO', sec:'',        id:'sto'},
    {pri:'RCL', sec:'RND',     id:'rcl',   sid:'rnd'},
    {pri:'%',   sec:'MATH',    id:'pct',   sid:'math'},
    {pri:'DSP', sec:'MODES',   id:'disp',  sid:'modes'},
    {pri:'PRT', sec:'PRINTER', id:'prt',   sid:'printer'},
    {pri:'EXIT',sec:'MAIN',    id:'exit',  sid:'main'} ],
  /* fila INPUT (INPUT ocupa 2 columnas) */
  [ {pri:'INPUT', sec:'CLR DATA', id:'input', sid:'clrdata', cls:'wide'},
    {pri:'+/\u2212', sec:'E',     id:'neg',   sid:'eex'},
    {pri:'(',  sec:'R\u2193',     id:'lparen',sid:'rolldn', cls:'op'},
    {pri:')',  sec:'x\u2276y',    id:'rparen',sid:'swap',   cls:'op'},
    {pri:'\u2190', sec:'',        id:'back',  cls:'op'} ],
];
const NUM_ROWS = [
  [ {pri:'\u25b2', sec:'', id:'up'},
    {pri:'7', id:'d7', cls:'num'}, {pri:'8', id:'d8', cls:'num'}, {pri:'9', id:'d9', cls:'num'},
    {pri:'\u00f7', sec:'1/x', id:'div', sid:'recip', cls:'op'} ],
  [ {pri:'\u25bc', sec:'', id:'down'},
    {pri:'4', id:'d4', cls:'num'}, {pri:'5', id:'d5', cls:'num'}, {pri:'6', id:'d6', cls:'num'},
    {pri:'\u00d7', sec:'y\u02e3', id:'mul', sid:'pow', cls:'op'} ],
  [ {pri:'', sec:'', id:'shift', cls:'shift-key'},
    {pri:'1', id:'d1', cls:'num'}, {pri:'2', id:'d2', cls:'num'}, {pri:'3', id:'d3', cls:'num'},
    {pri:'\u2212', sec:'\u221ax', id:'sub', sid:'sqrt', cls:'op'} ],
  [ {pri:'CLR', sec:'OFF', id:'clr', sid:'off'},
    {pri:'0', sec:'MEM',  id:'d0',  sid:'mem', cls:'num'},
    {pri:'\u2022', sec:'SHOW', id:'dot', sid:'show', cls:'num'},
    {pri:'=', sec:'LAST', id:'eq',  sid:'last', cls:'op eq'},
    {pri:'+', sec:'x\u00b2', id:'add', sid:'sq', cls:'op'} ],
];

/* ---- Sistema de menús: réplica del árbol real de la HP 17bII+ ----
   Menú inicial (encendido):  FIN · BUS · SUM · TIME · SOLVE · CURRX     */
const MENUS = {
  HOME:  [ {l:'FIN',cmd:'menu:FIN'},{l:'BUS',cmd:'menu:BUS'},{l:'SUM',cmd:'menu:SUM'},{l:'TIME',cmd:'menu:TIME'},{l:'SOLVE',cmd:'menu:SOLVE'},{l:'CURRX',cmd:'menu:CURRX'} ],
  FIN:   [ {l:'TVM',cmd:'menu:TVM'},{l:'ICNV',cmd:'menu:ICNV'},{l:'CFLO',cmd:'menu:CFLO'},{l:'BOND',cmd:'menu:BOND'},{l:'DEPRC',cmd:'menu:DEPRC'},{l:'MAIN',cmd:'menu:HOME'} ],
  TVM:   [ {l:'N',cmd:'N'},{l:'I%YR',cmd:'IYR'},{l:'PV',cmd:'PV'},{l:'PMT',cmd:'PMT'},{l:'FV',cmd:'FV'},{l:'OTHER',cmd:'menu:TVMO'} ],
  TVMO:  [ {l:'P/YR',cmd:'pyr'},{l:'BEG',cmd:'setbeg'},{l:'END',cmd:'setend'},{l:'AMRT',cmd:'amort'},{l:'',cmd:''},{l:'EXIT',cmd:'menu:TVM'} ],
  ICNV:  [ {l:'NOM%',cmd:'nom'},{l:'EFF%',cmd:'eff'},{l:'P',cmd:'pyr'},{l:'',cmd:''},{l:'',cmd:''},{l:'EXIT',cmd:'menu:FIN'} ],
  CFLO:  [ {l:'CFj',cmd:'CFj'},{l:'Nj',cmd:'Nj'},{l:'CALC',cmd:'menu:CFC'},{l:'',cmd:''},{l:'',cmd:''},{l:'EXIT',cmd:'menu:FIN'} ],
  CFC:   [ {l:'NPV',cmd:'NPV'},{l:'IRR%',cmd:'IRR'},{l:'NFV',cmd:'cflonfv'},{l:'NUS',cmd:'cflonus'},{l:'',cmd:''},{l:'EXIT',cmd:'menu:CFLO'} ],
  BOND:  [ {l:'CPN%',cmd:'bondcpn'},{l:'N',cmd:'N'},{l:'I%YR',cmd:'IYR'},{l:'PRICE',cmd:'bondprice'},{l:'',cmd:''},{l:'EXIT',cmd:'menu:FIN'} ],
  DEPRC: [ {l:'BASIS',cmd:'depbasis'},{l:'SALV',cmd:'depsalv'},{l:'LIFE',cmd:'deplife'},{l:'SL',cmd:'depsl'},{l:'',cmd:''},{l:'EXIT',cmd:'menu:FIN'} ],
  BUS:   [ {l:'%CHG',cmd:'bchg'},{l:'%TOT',cmd:'btot'},{l:'MU%C',cmd:'bmuc'},{l:'MU%P',cmd:'bmup'},{l:'',cmd:''},{l:'MAIN',cmd:'menu:HOME'} ],
  SUM:   [ {l:'\u03a3+',cmd:'sigplus'},{l:'\u03a3\u2212',cmd:'sigminus'},{l:'x\u0304',cmd:'mean'},{l:'Sx',cmd:'sdev'},{l:'',cmd:''},{l:'MAIN',cmd:'menu:HOME'} ],
  TIME:  [ {l:'DATE',cmd:'timedate'},{l:'TIME',cmd:'timeclock'},{l:'',cmd:''},{l:'',cmd:''},{l:'',cmd:''},{l:'MAIN',cmd:'menu:HOME'} ],
  SOLVE: [ {l:'NEW',cmd:'soon'},{l:'EDIT',cmd:'soon'},{l:'CALC',cmd:'soon'},{l:'',cmd:''},{l:'',cmd:''},{l:'MAIN',cmd:'menu:HOME'} ],
  CURRX: [ {l:'RATE',cmd:'currxrate'},{l:'\u00d7RATE',cmd:'currxget'},{l:'\u00f7RATE',cmd:'currxstor'},{l:'',cmd:''},{l:'',cmd:''},{l:'MAIN',cmd:'menu:HOME'} ],
  MATH:  [ {l:'LOG',cmd:'log'},{l:'LN',cmd:'ln'},{l:'e\u02e3',cmd:'exp'},{l:'10\u02e3',cmd:'tenx'},{l:'n!',cmd:'fact'},{l:'EXIT',cmd:'menu:HOME'} ],
};
const MENU_PARENT = {HOME:'HOME',FIN:'HOME',TVM:'FIN',TVMO:'TVM',ICNV:'FIN',CFLO:'FIN',CFC:'CFLO',BOND:'FIN',DEPRC:'FIN',BUS:'HOME',SUM:'HOME',TIME:'HOME',SOLVE:'HOME',CURRX:'HOME',MATH:'HOME'};
const MENU_TITLE = {HOME:'Men\u00fa principal',FIN:'FIN \u00b7 Finanzas',TVM:'TVM \u00b7 Valor del dinero',TVMO:'TVM \u00b7 Opciones',ICNV:'ICNV \u00b7 Conversi\u00f3n de tasas',CFLO:'CFLO \u00b7 Flujos de caja',CFC:'CFLO \u00b7 C\u00e1lculo',BOND:'BOND \u00b7 Bonos',DEPRC:'DEPRC \u00b7 Depreciaci\u00f3n',BUS:'BUS \u00b7 Porcentajes',SUM:'SUM \u00b7 Estad\u00edstica',TIME:'TIME \u00b7 Reloj',SOLVE:'SOLVE \u00b7 Ecuaciones',CURRX:'CURRX \u00b7 Divisas',MATH:'MATH \u00b7 Funciones'};
let currentMenu = 'HOME';
let shiftActive = false;
const keyEls = {};

/* ---- estado de funciones financieras extra ---- */
let busState=null;                 // {fn, a}
let depStore={basis:0,salv:0,life:0};
let bondStore={cpn:0};
let currxRate=0;
const BUSMSG={chg:'%CHG \u00b7 ingresa el valor NUEVO',tot:'%TOT \u00b7 ingresa la PARTE',muc:'MU%C \u00b7 ingresa el PRECIO',mup:'MU%P \u00b7 ingresa el PRECIO'};
const BUSRES={chg:'Cambio porcentual',tot:'Porcentaje del total',muc:'Margen sobre costo',mup:'Margen sobre precio'};

function busCalc(fn){
  const v=eng.currentValue();
  if(!busState || busState.fn!==fn){ busState={fn,a:v}; eng.entry=''; eng.fresh=false; eng.message=BUSMSG[fn]; return; }
  const a=busState.a, b=v; let r;
  if(fn==='chg'||fn==='muc') r = a===0?NaN:(b-a)/a*100;
  else if(fn==='tot') r = a===0?NaN:b/a*100;
  else if(fn==='mup') r = b===0?NaN:(b-a)/b*100;
  busState=null;
  if(!isFinite(r)){ eng.err('Error'); return; }
  eng.setX(r); eng.fresh=true; eng.message=BUSRES[fn];
}
function depKey(field){
  if(eng.fresh){ depStore[field]=eng.currentValue(); eng.entry=''; eng.fresh=false; eng.message=field.toUpperCase()+' guardado'; }
  else { eng.setX(depStore[field]); eng.message=field.toUpperCase(); }
}
function depSL(){
  if(depStore.life<=0){ eng.err('Falta LIFE (vida)'); return; }
  eng.setX((depStore.basis-depStore.salv)/depStore.life); eng.fresh=false; eng.message='Depreciaci\u00f3n anual (SL)';
}
function bondCpn(){
  if(eng.fresh){ bondStore.cpn=eng.currentValue(); eng.entry=''; eng.fresh=false; eng.message='CPN% (cup\u00f3n anual) guardado'; }
  else { eng.setX(bondStore.cpn); eng.message='CPN%'; }
}
function bondPrice(){
  const N=eng.tvm.N, y=eng.i_period();
  if(!Number.isSafeInteger(N)||N<1||!Number.isFinite(y)||y<=-1||!Number.isFinite(bondStore.cpn)||bondStore.cpn<0){
    eng.err('Revisa N, I%YR y cupón'); return;
  }
  const c=bondStore.cpn/eng.pyr;
  const discount=Math.exp(-N*Math.log1p(y));
  const annuity=y===0?N:-Math.expm1(-N*Math.log1p(y))/y;
  const price=c*annuity+100*discount;
  if(!Number.isFinite(price)){ eng.err('Error de precio'); return; }
  eng.setX(price); eng.fresh=false; eng.message='Precio del bono (nominal 100)';
}
function cfloNFV(){
  const n=eng.expandCF().length-1, i=eng.i_period();
  if(n<1||!Number.isFinite(i)||i<=-1){ eng.err('Revisa flujos y tasa'); return; }
  const value=eng.npvAt(i)*Math.pow(1+i,n);
  if(!Number.isFinite(value)){ eng.err('Error de valor futuro'); return; }
  eng.setX(value); eng.fresh=false; eng.message='Valor futuro neto (NFV)';
}
function cfloNUS(){
  const n=eng.expandCF().length-1, i=eng.i_period();
  if(n<1||!Number.isFinite(i)||i<=-1){ eng.err('Revisa flujos y tasa'); return; }
  const af=i===0?n:-Math.expm1(-n*Math.log1p(i))/i;
  const value=eng.npvAt(i)/af;
  if(!Number.isFinite(value)){ eng.err('Error de serie uniforme'); return; }
  eng.setX(value); eng.fresh=false; eng.message='Serie uniforme neta (NUS)';
}
function timeShow(kind){
  const d=new Date();
  if(kind==='date') eng.message='Fecha: '+d.toLocaleDateString('es-MX',{weekday:'short',day:'2-digit',month:'short',year:'numeric'});
  else eng.message='Hora: '+d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
}
function currxRateKey(){
  if(eng.fresh){ currxRate=eng.currentValue(); eng.entry=''; eng.fresh=false; eng.message='Tipo de cambio = '+currxRate; }
  else { eng.setX(currxRate); eng.message='Tipo de cambio'; }
}
function currxConv(mul){
  if(currxRate<=0){ eng.err('Carga RATE'); return; }
  eng.setX(mul?eng.currentValue()*currxRate:eng.currentValue()/currxRate);
  eng.fresh=false; eng.message=mul?'\u00d7 tipo de cambio':'\u00f7 tipo de cambio';
}

/* ---- comandos especiales que el motor no conoce (mensajes / navegación) ---- */
function localDispatch(id){
  switch(id){
    case 'prt': case 'printer': eng.message='PRT \u00b7 impresi\u00f3n no disponible'; return true;
    case 'exit': setMenu(MENU_PARENT[currentMenu]||'HOME'); eng.message=MENU_TITLE[currentMenu]; return true;
    case 'main': setMenu('HOME'); eng.message='Men\u00fa principal \u00b7 FIN BUS SUM TIME SOLVE CURRX'; return true;
    case 'soon': eng.message='Funci\u00f3n no simulada (requiere fechas/editor)'; return true;
    case 'setbeg': eng.begin=true; eng.message='MODO: ANTICIPADO (BEGIN)'; return true;
    case 'setend': eng.begin=false; eng.message='MODO: VENCIDO (END)'; return true;
    case 'math': setMenu('MATH'); eng.message='MATH \u00b7 LOG LN e\u02e3 10\u02e3 n!'; return true;
    case 'input': eng.input('eq'); return true;          // INPUT = confirmar / ENTER
    case 'up': eng.message='\u25b2  desplazar'; return true;
    case 'down': eng.message='\u25bc  desplazar'; return true;
    case 'modes': eng.input('begend'); return true;       // MODES \u2192 BEG/END
    case 'off': eng.message='\u2014 apagado \u2014'; return true;
    case 'mem': eng.input('rcl'); return true;            // MEM \u2192 recuperar
    case 'clrdata': eng.cf=[]; eng.stats={n:0,sx:0,sx2:0}; busState=null; eng.setX(0); eng.fresh=false; eng.message='Datos borrados'; return true;
    // funciones financieras extra
    case 'bchg': busCalc('chg'); return true;
    case 'btot': busCalc('tot'); return true;
    case 'bmuc': busCalc('muc'); return true;
    case 'bmup': busCalc('mup'); return true;
    case 'depbasis': depKey('basis'); return true;
    case 'depsalv': depKey('salv'); return true;
    case 'deplife': depKey('life'); return true;
    case 'depsl': depSL(); return true;
    case 'bondcpn': bondCpn(); return true;
    case 'bondprice': bondPrice(); return true;
    case 'cflonfv': cfloNFV(); return true;
    case 'cflonus': cfloNUS(); return true;
    case 'timedate': timeShow('date'); return true;
    case 'timeclock': timeShow('time'); return true;
    case 'currxrate': currxRateKey(); return true;
    case 'currxget': currxConv(true); return true;
    case 'currxstor': currxConv(false); return true;
  }
  return false;
}

/* ---- construir teclado ---- */
function keyHTML(key){
  if(key.id==='shift'){ return '<span class="cy"></span>'; }
  const sym = /^[+\u2212\u00d7\u00f7=]$/.test(key.pri) ? ' sym' : '';
  return '<span class="pri'+sym+'">'+(key.pri||'')+'</span><span class="sec">'+(key.sec||'')+'</span>';
}
function makeKey(key){
  const b=document.createElement('button');
  b.type='button';
  b.className='key '+(key.cls||'');
  b.setAttribute('aria-label',key.id==='shift'?'SHIFT':key.pri+(key.sec?' / '+key.sec:''));
  b.innerHTML=keyHTML(key);
  b.addEventListener('click',()=>press(key,b));
  keyEls[key.id]=b;
  return b;
}
function buildKeypad(){
  const top=document.getElementById('keysTop');
  TOP_ROWS.forEach(row=>row.forEach(k=>top.appendChild(makeKey(k))));
  const num=document.getElementById('keysNum');
  NUM_ROWS.forEach(row=>row.forEach(k=>num.appendChild(makeKey(k))));

  // soft-keys del menú (▲)
  const sk=document.getElementById('softkeys');
  for(let i=0;i<6;i++){
    const b=document.createElement('button');
    b.type='button'; b.className='skey'; b.innerHTML='\u25b2'; b.dataset.idx=i;
    b.addEventListener('click',()=>softPress(i,b));
    sk.appendChild(b);
  }
}

/* ---- pulsación de tecla normal ---- */
function press(key,btn){
  flash(btn);
  if(key.id==='shift'){ shiftActive=!shiftActive; render(); return; }
  if(eng.error){ /* se limpia dentro del motor */ }
  let id=key.id;
  if(shiftActive){ if(key.sid) id=key.sid; shiftActive=false; }
  dispatch(id);
}
function softPress(i,btn){
  flash(btn);
  const item=MENUS[currentMenu][i];
  if(!item||!item.cmd){ return; }
  if(item.cmd.startsWith('menu:')){ const m=item.cmd.slice(5); setMenu(m); eng.message=MENU_TITLE[m]||''; saveState(); render(); return; }
  if(shiftActive) shiftActive=false;
  dispatch(item.cmd);
}
function dispatch(id){
  if(!localDispatch(id)){
    try{ eng.input(id); }catch(e){}
  }
  saveState(); render();
}
function setMenu(name){ if(MENUS[name]) currentMenu=name; }
function flash(btn){ if(!btn) return; btn.classList.add('press'); setTimeout(()=>btn.classList.remove('press'),90); }

/* ---- render del LCD ---- */
function render(){
  const main=document.getElementById('lcdMain');
  const txt=eng.displayString();
  main.textContent=txt;
  main.classList.toggle('seg', !/[A-Za-z\u00c0-\u017f]/.test(txt));

  const sub=document.getElementById('lcdSub');
  let subtxt=eng.message||'';
  if(eng.opStack && eng.opStack.length && !eng.error){
    const depth=eng.opStack.filter(o=>o==='(').length;
    if(depth) subtxt=(subtxt?subtxt+'  ':'')+'( '.repeat(depth).trim();
  }
  sub.textContent=subtxt;

  // barra de menú del LCD según el menú activo
  const menuEls=document.querySelectorAll('.lcd-menu span');
  const softkeys=document.getElementById('softkeys').children;
  MENUS[currentMenu].forEach((it,i)=>{
    if(menuEls[i]) menuEls[i].textContent=it.l;
    if(softkeys[i]){
      softkeys[i].setAttribute('aria-label',it.l||'Sin función');
      softkeys[i].disabled=!it.cmd;
    }
  });

  setAnn('annShift', shiftActive);
  setAnn('annBegin', eng.begin);
  setAnn('annPend', eng.opStack.length>0);
  setAnn('annSto', eng.pending==='sto'||eng.pending==='disp');
  setAnn('annRcl', eng.pending==='rcl');
  setAnn('annStat', eng.stats.n>0);
  document.getElementById('annPyr').textContent=eng.pyr+' P/YR';
  document.getElementById('annMode').textContent=eng.begin?'BEGIN':'END';

  document.getElementById('calc').classList.toggle('shift-on', shiftActive);
  if(keyEls.shift) keyEls.shift.classList.toggle('active', shiftActive);
  ['sto','rcl','disp'].forEach(kk=>{
    if(keyEls[kk]) keyEls[kk].classList.toggle('armed',
      (kk==='sto'&&eng.pending==='sto')||(kk==='rcl'&&eng.pending==='rcl')||(kk==='disp'&&eng.pending==='disp'));
  });
}
function setAnn(id,on){ const e=document.getElementById(id); if(e) e.classList.toggle('on',!!on); }

/* ---- persistencia ---- */
function saveState(){
  try{
    localStorage.setItem('hp17b_calc_state',JSON.stringify({
      x:eng.x, decimals:eng.decimals, tvm:eng.tvm, pyr:eng.pyr, begin:eng.begin,
      nom:eng.nom, eff:eng.eff, cf:eng.cf, lastNPV:eng.lastNPV, lastIRR:eng.lastIRR,
      stats:eng.stats, mem:eng.mem, menu:currentMenu, depStore, bondStore, currxRate
    }));
  }catch(e){}
}
function loadState(){
  try{
    const s=JSON.parse(localStorage.getItem('hp17b_calc_state')||'null');
    if(!s) return;
    Object.assign(eng,{
      x:s.x||0, decimals:s.decimals??2, tvm:s.tvm||eng.tvm, pyr:s.pyr||12, begin:!!s.begin,
      nom:s.nom||0, eff:s.eff||0, cf:s.cf||[], lastNPV:s.lastNPV??null, lastIRR:s.lastIRR??null,
      stats:s.stats||{n:0,sx:0,sx2:0}, mem:s.mem||new Array(10).fill(0)
    });
    if(s.menu && MENUS[s.menu]) currentMenu=s.menu;
    if(!Number.isSafeInteger(eng.pyr)||eng.pyr<1) eng.pyr=12;
    if(!Number.isInteger(eng.decimals)||eng.decimals<0||eng.decimals>9) eng.decimals=2;
    if(!Number.isFinite(eng.x)) eng.x=0;
    if(!eng.tvm||!['N','IYR','PV','PMT','FV'].every(k=>Number.isFinite(eng.tvm[k]))) eng.tvm={N:0,IYR:0,PV:0,PMT:0,FV:0};
    if(!Array.isArray(eng.cf)||eng.cf.length>10000||eng.cf.some(c=>!c||!Number.isFinite(c.amount)||!Number.isSafeInteger(c.n)||c.n<1)||eng.cf.reduce((n,c)=>n+c.n,0)>10000) eng.cf=[];
    if(!Array.isArray(eng.mem)||eng.mem.length!==10||!eng.mem.every(Number.isFinite)) eng.mem=new Array(10).fill(0);
    if(!eng.stats||!Number.isSafeInteger(eng.stats.n)||eng.stats.n<0||!Number.isFinite(eng.stats.sx)||!Number.isFinite(eng.stats.sx2)) eng.stats={n:0,sx:0,sx2:0};
    if(s.depStore&&['basis','salv','life'].every(k=>Number.isFinite(s.depStore[k]))) depStore=s.depStore;
    if(s.bondStore&&Number.isFinite(s.bondStore.cpn)) bondStore=s.bondStore;
    if(Number.isFinite(s.currxRate)&&s.currxRate>0) currxRate=s.currxRate;
  }catch(e){}
}

/* ---- teclado físico ---- */
const KEYMAP={'0':'d0','1':'d1','2':'d2','3':'d3','4':'d4','5':'d5','6':'d6','7':'d7','8':'d8','9':'d9',
  '.':'dot','+':'add','-':'sub','*':'mul','/':'div','=':'eq','Enter':'eq','Backspace':'back','Escape':'clr',
  '(':'lparen',')':'rparen','^':'pow','%':'pct'};
function handleKeydown(e){
  const tag=e.target&&e.target.tagName;
  if(e.ctrlKey||e.metaKey||e.altKey||tag==='INPUT'||tag==='TEXTAREA'||(tag==='BUTTON'&&(e.key==='Enter'||e.key===' '))) return;
  const id=KEYMAP[e.key];
  if(!id) return;
  e.preventDefault();
  if(keyEls[id]) flash(keyEls[id]);
  dispatch(id);
}

/* ---- init ---- */
function initCalc(){
  buildKeypad();
  loadState();
  render();
  const reset=document.getElementById('btnReset');
  if(reset) reset.onclick=()=>{ eng.reset(true); currentMenu='HOME'; shiftActive=false; busState=null; depStore={basis:0,salv:0,life:0}; bondStore={cpn:0}; currxRate=0; eng.message='\u2014 todo borrado \u2014'; saveState(); render(); };
  window.addEventListener('keydown',handleKeydown);
}
