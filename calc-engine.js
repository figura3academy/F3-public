/* ============================================================
   Motor de la calculadora financiera (estilo HP 10bII+)
   Entrada algebraica con precedencia y paréntesis.
   ============================================================ */

class HPEngine {
  constructor(){ this.reset(true); }

  reset(all){
    this.entry='';            // dígitos que el usuario teclea
    this.x=0;                 // registro X (valor mostrado)
    this.fresh=false;         // hay un número "nuevo" disponible para guardar
    this.lastWasOp=false;
    this.valStack=[]; this.opStack=[];
    this.pending=null;        // 'sto' | 'rcl' | 'disp'
    this.message='';
    this.error=false;
    if(this.lastX===undefined) this.lastX=0;
    if(all){
      this.decimals=2;
      this.tvm={N:0,IYR:0,PV:0,PMT:0,FV:0};
      this.pyr=12; this.begin=false;
      this.nom=0; this.eff=0;
      this.cf=[]; this.lastNPV=null; this.lastIRR=null;
      this.stats={n:0,sx:0,sx2:0};
      this.mem=new Array(10).fill(0);
      this.amort=null;
      this.lastX=0;
    }
  }

  /* ---------- helpers ---------- */
  currentValue(){
    if(this.entry!==''){
      const v=parseFloat(this.entry);
      return isFinite(v)?v:0;
    }
    return this.x;
  }
  setX(v){ this.x=v; this.entry=''; }
  err(msg){ this.error=true; this.message=msg||'Error'; this.x=0; this.entry=''; this.fresh=false; this.pending=null; this.clearStacks(); }
  clearStacks(){ this.valStack=[]; this.opStack=[]; this.lastWasOp=false; }

  static prec(o){ return o==='+'||o==='-'||o==='%c'?1 : (o==='*'||o==='/'?2 : (o==='^'?3:0)); }
  static apply(a,o,b){
    switch(o){
      case '+':return a+b; case '-':return a-b;
      case '*':return a*b; case '/':return a/b;
      case '^':return Math.pow(a,b);
      case '%c':return a===0?NaN:(b-a)/a*100;
    }
    return b;
  }

  /* ---------- entrada principal ---------- */
  input(id){
    // limpiar error con cualquier tecla salvo lectura
    if(this.error && id!=='clr' && id!=='clrall' && id!=='back'){ this.error=false; this.message=''; }

    // ¿estamos esperando un dígito tras STO / RCL / DISP?
    if(this.pending && /^d[0-9]$/.test(id)){
      const n=+id[1];
      if(this.pending==='sto'){ this.mem[n]=this.currentValue(); this.message='STO '+n; }
      else if(this.pending==='rcl'){ this.setX(this.mem[n]); this.fresh=true; this.message='RCL '+n; }
      else if(this.pending==='disp'){ this.decimals=n; this.message='DISP '+n; }
      this.pending=null; return;
    }
    if(this.pending && id!=='shift'){ this.pending=null; this.message=''; }

    switch(id){
      // dígitos
      case 'd0':case 'd1':case 'd2':case 'd3':case 'd4':
      case 'd5':case 'd6':case 'd7':case 'd8':case 'd9':
        this.typeDigit(id[1]); return;
      case 'dot': this.typeDot(); return;
      case 'eex': this.typeEEX(); return;

      // operadores
      case 'add': this.op('+'); return;
      case 'sub': this.op('-'); return;
      case 'mul': this.op('*'); return;
      case 'div': this.op('/'); return;
      case 'pow': this.op('^'); return;
      case 'pctchg': this.op('%c'); return;
      case 'eq': this.equals(); return;
      case 'lparen': this.lparen(); return;
      case 'rparen': this.rparen(); return;

      // unarios
      case 'sqrt': this.unary(v=>Math.sqrt(v)); return;
      case 'sq': this.unary(v=>v*v); return;
      case 'recip': this.unary(v=> v===0?NaN:1/v); return;
      case 'ln': this.unary(v=>Math.log(v)); return;
      case 'log': this.unary(v=>Math.log10(v)); return;
      case 'exp': this.unary(v=>Math.exp(v)); return;
      case 'tenx': this.unary(v=>Math.pow(10,v)); return;
      case 'fact': this.unary(v=>HPEngine.factorial(v)); return;
      case 'neg': this.negate(); return;
      case 'pct': this.percent(); return;
      case 'rnd': this.round(); return;
      case 'last': this.lastx(); return;
      case 'swap': case 'rolldn': this.swapXY(); return;
      case 'show': this.message='Valor exacto: '+this.x; return;

      // edición / borrado
      case 'back': this.backspace(); return;
      case 'clr': this.clearEntry(); return;
      case 'clrall': this.reset(true); this.message='— TODO BORRADO —'; return;

      // TVM
      case 'N': this.tvmKey('N'); return;
      case 'IYR': this.tvmKey('IYR'); return;
      case 'PV': this.tvmKey('PV'); return;
      case 'PMT': this.tvmKey('PMT'); return;
      case 'FV': this.tvmKey('FV'); return;
      case 'pyr': this.setPYR(); return;
      case 'xpyr': this.xPYR(); return;
      case 'begend': this.begin=!this.begin; this.message=this.begin?'MODO: ANTICIPADO':'MODO: VENCIDO'; return;

      // tasas
      case 'nom': this.rateKey('nom'); return;
      case 'eff': this.rateKey('eff'); return;

      // flujos
      case 'CFj': this.addCF(); return;
      case 'Nj': this.setNj(); return;
      case 'NPV': this.computeNPV(); return;
      case 'IRR': this.computeIRR(); return;
      case 'amort': this.computeAmort(); return;

      // estadística
      case 'sigplus': this.statAdd(); return;
      case 'sigminus': this.statRemove(); return;
      case 'mean': this.statMean(); return;
      case 'sdev': this.statSdev(); return;

      // memoria
      case 'sto': this.pending='sto'; this.message='STO _'; return;
      case 'rcl': this.pending='rcl'; this.message='RCL _'; return;
      case 'disp': this.pending='disp'; this.message='DISP _'; return;
    }
  }

  /* ---------- número en construcción ---------- */
  typeDigit(d){
    if(this.entry===''){ this.entry=d; }
    else if(this.entry==='0'){ this.entry=d; }
    else { this.entry+=d; }
    this.fresh=true; this.lastWasOp=false; this.message='';
  }
  typeDot(){
    if(this.entry===''){ this.entry='0.'; }
    else if(!this.entry.includes('.') && !this.entry.includes('e')){ this.entry+='.'; }
    this.fresh=true; this.lastWasOp=false;
  }
  typeEEX(){
    if(this.entry===''){ this.entry='1e'; }
    else if(!this.entry.includes('e')){ this.entry+='e'; }
    this.fresh=true; this.lastWasOp=false;
  }
  backspace(){
    if(this.error){ this.clearEntry(); return; }
    if(this.entry!==''){
      this.entry=this.entry.slice(0,-1);
      if(this.entry==='-'||this.entry==='') this.entry='';
    } else { this.x=0; }
  }
  clearEntry(){
    this.error=false;
    if(this.entry!==''){ this.entry=''; }
    else { this.x=0; this.clearStacks(); }
    this.message='';
  }
  negate(){
    if(this.entry!==''){
      if(this.entry.includes('e')){
        const i=this.entry.indexOf('e');
        let m=this.entry.slice(0,i), ex=this.entry.slice(i+1);
        ex = ex.startsWith('-')?ex.slice(1):'-'+ex;
        this.entry=m+'e'+ex;
      } else {
        this.entry=this.entry.startsWith('-')?this.entry.slice(1):'-'+this.entry;
      }
    } else {
      this.x=-this.x;
    }
  }

  /* ---------- aritmética algebraica ---------- */
  op(o){
    // operadores consecutivos: reemplaza el pendiente
    if(this.lastWasOp && this.entry===''){
      if(this.opStack.length) this.opStack[this.opStack.length-1]=o;
      return;
    }
    this.lastX=this.currentValue();
    this.valStack.push(this.currentValue());
    this.entry='';
    try{ this.reduce(o); }catch(e){ return; }
    this.opStack.push(o);
    this.x=this.valStack[this.valStack.length-1];
    this.lastWasOp=true; this.fresh=false;
  }
  reduce(o){
    while(this.opStack.length){
      const top=this.opStack[this.opStack.length-1];
      if(top==='(') break;
      const shouldReduce = (o==='^') ? (HPEngine.prec(top)>HPEngine.prec(o))
                                     : (HPEngine.prec(top)>=HPEngine.prec(o));
      if(!shouldReduce) break;
      this.popApply();
    }
  }
  popApply(){
    const o=this.opStack.pop();
    const b=this.valStack.pop();
    const a=this.valStack.pop();
    const r=HPEngine.apply(a,o,b);
    if(!isFinite(r)){ this.err('Error'); throw 'halt'; }
    this.valStack.push(r);
  }
  lparen(){
    if(!this.lastWasOp && this.entry!==''){
      this.valStack.push(this.currentValue()); this.entry='';
      this.opStack.push('*');
    }
    this.opStack.push('(');
    this.lastWasOp=true;
  }
  rparen(){
    if(!this.opStack.includes('(')){ this.err('Paréntesis sin abrir'); return; }
    try{
      this.valStack.push(this.currentValue()); this.entry='';
      while(this.opStack.length && this.opStack[this.opStack.length-1]!=='(') this.popApply();
      if(this.opStack.length) this.opStack.pop(); // quita '('
      this.x=this.valStack.pop();
      this.lastWasOp=false; this.fresh=true;
    }catch(e){}
  }
  equals(){
    try{
      this.lastX=this.currentValue();
      this.valStack.push(this.currentValue()); this.entry='';
      while(this.opStack.length){
        if(this.opStack[this.opStack.length-1]==='('){ this.opStack.pop(); continue; }
        this.popApply();
      }
      const r=this.valStack.pop();
      this.clearStacks();
      this.x=isFinite(r)?r:0; this.fresh=true; this.lastWasOp=false;
    }catch(e){}
  }
  unary(fn){
    const v=this.currentValue();
    this.lastX=v;
    const r=fn(v);
    if(!isFinite(r)){ this.err('Error'); return; }
    this.setX(r); this.fresh=true; this.lastWasOp=false;
  }
  percent(){
    const v=this.currentValue();
    let r=v/100;
    if(this.opStack.length){
      const top=this.opStack[this.opStack.length-1];
      const base=this.valStack[this.valStack.length-1];
      if(top==='+'||top==='-') r=base*v/100;
      else if(top==='*'||top==='/') r=v/100;
    }
    this.setX(r); this.fresh=true; this.lastWasOp=false;
  }
  round(){
    const f=Math.pow(10,this.decimals);
    this.setX(Math.round(this.currentValue()*f)/f); this.fresh=true;
  }
  lastx(){ this.setX(this.lastX||0); this.fresh=true; this.message='LAST x'; }
  swapXY(){ const a=this.currentValue(); this.setX(this.lastX||0); this.lastX=a; this.fresh=true; this.message='x\u2276y'; }

  /* ---------- TVM ---------- */
  i_period(){ return (this.tvm.IYR/100)/this.pyr; }
  type(){ return this.begin?1:0; }

  tvmKey(reg){
    if(this.fresh){
      this.tvm[reg]=this.currentValue();
      this.entry=''; this.fresh=false; this.x=this.tvm[reg];
      this.message=reg+' guardado';
    } else {
      this.computeTVM(reg);
    }
  }
  computeTVM(reg){
    const i=this.i_period(), t=this.type();
    const {N,PV,PMT,FV}=this.tvm;
    let r;
    if(!Number.isSafeInteger(this.pyr)||this.pyr<=0||![PV,PMT,FV,N].every(Number.isFinite)||
       (reg!=='N'&&N<0)||(reg!=='IYR'&&(!Number.isFinite(i)||i<=-1))){ this.err('Error: revisa datos'); return; }
    try{
      if(reg==='N'){
        if(i===0){ r = PMT===0?NaN:-(PV+FV)/PMT; }
        else{
          const k=PMT*(1+i*t)/i;
          r=Math.log((k-FV)/(PV+k))/Math.log1p(i);
        }
      } else if(reg==='PV'){
        if(i===0){ r=-(FV+PMT*N); }
        else{ const g=Math.pow(1+i,N); r=-(FV+PMT*(1+i*t)*((g-1)/i))/g; }
      } else if(reg==='FV'){
        if(i===0){ r=-(PV+PMT*N); }
        else{ const g=Math.pow(1+i,N); r=-(PV*g+PMT*(1+i*t)*((g-1)/i)); }
      } else if(reg==='PMT'){
        if(i===0){ r=N===0?NaN:-(PV+FV)/N; }
        else{ const g=Math.pow(1+i,N); r=-(FV+PV*g)/((1+i*t)*((g-1)/i)); }
      } else if(reg==='IYR'){
        r=this.solveIYR();
      }
    }catch(e){ r=NaN; }
    if(r===undefined||!isFinite(r)||(reg==='N'&&r<0)){ this.err('Error: revisa datos'); return; }
    this.tvm[reg]=r; this.x=r; this.entry=''; this.fresh=false;
    this.message=reg+' calculado';
  }
  /* f(i) en valor futuro: PV(1+i)^n + PMT(1+i·t)((1+i)^n-1)/i + FV */
  tvmResidual(i){
    const t=this.type(); const {N,PV,PMT,FV}=this.tvm;
    if(Math.abs(i)<1e-12) return PV+PMT*N+FV;
    const g=Math.pow(1+i,N);
    return PV*g + PMT*(1+i*t)*((g-1)/i) + FV;
  }
  // Reject non-conventional cash flows instead of reporting an arbitrary root.
  static signChanges(values){
    let previous=0, changes=0;
    for(const value of values){
      const sign=Math.sign(value);
      if(!sign) continue;
      if(previous&&sign!==previous) changes++;
      previous=sign;
    }
    return changes;
  }
  // The residual is normalized by absolute cash-flow magnitudes.
  // Bracket in log(1+i) space; never return a non-converged Newton estimate.
  static solveRate(residual){
    const atZero=residual(0);
    if(!Number.isFinite(atZero)) return NaN;
    if(Math.abs(atZero)<=1e-13) return 0;
    let lo=Math.log1p(-.9999999999), hi=Math.log1p(1e6);
    let flo=residual(Math.expm1(lo)), fhi=residual(Math.expm1(hi));
    if(!Number.isFinite(flo)||!Number.isFinite(fhi)||Math.sign(flo)===Math.sign(fhi)) return NaN;
    if(flo===0) return Math.expm1(lo);
    if(fhi===0) return Math.expm1(hi);
    for(let k=0;k<220;k++){
      const mid=(lo+hi)/2, rate=Math.expm1(mid), fm=residual(rate);
      if(!Number.isFinite(fm)) return NaN;
      if(Math.abs(fm)<=1e-12) return rate;
      if(mid===lo||mid===hi) return NaN;
      if(Math.sign(fm)===Math.sign(flo)){ lo=mid; flo=fm; }
      else{ hi=mid; fhi=fm; }
    }
    return NaN;
  }
  solveIYR(){
    const {N,PV,PMT,FV}=this.tvm;
    if(!(N>0)||![N,PV,PMT,FV].every(Number.isFinite)||!Number.isSafeInteger(this.pyr)||this.pyr<=0) return NaN;
    if(PMT!==0&&!Number.isSafeInteger(N)) return NaN;
    const flows=PMT===0?[PV,FV]:this.begin?[PV+PMT,...(N>1?[PMT]:[]),FV]:[PV,...(N>1?[PMT]:[]),PMT+FV];
    if(!flows.every(Number.isFinite)||HPEngine.signChanges(flows)!==1) return NaN;
    const scale=Math.max(Math.abs(PV),Math.abs(PMT),Math.abs(FV));
    if(!scale) return NaN;
    const pv=PV/scale, pmt=PMT/scale, fv=FV/scale, t=this.type();
    const residual=i=>{
      let terms;
      if(i===0) terms=[pv,pmt*N,fv];
      else if(i>0){
        const exponent=-N*Math.log1p(i);
        terms=[pv,pmt*(1+i*t)*(-Math.expm1(exponent))/i,fv*Math.exp(exponent)];
      }else{
        const exponent=N*Math.log1p(i);
        terms=[pv*Math.exp(exponent),pmt*(1+i*t)*Math.expm1(exponent)/i,fv];
      }
      const total=terms.reduce((a,b)=>a+b,0), magnitude=terms.reduce((a,b)=>a+Math.abs(b),0);
      return magnitude>0?total/magnitude:NaN;
    };
    const rate=HPEngine.solveRate(residual);
    return rate*this.pyr*100;
  }
  setPYR(){
    const v=this.currentValue();
    if(!Number.isSafeInteger(v)||v<1){ this.err('P/YR debe ser entero positivo'); return; }
    this.pyr=v;
    this.entry=''; this.fresh=false; this.x=this.pyr; this.message='P/YR = '+this.pyr;
  }
  xPYR(){
    const v=this.currentValue()*this.pyr;
    this.tvm.N=v; this.x=v; this.entry=''; this.fresh=false; this.message='N = '+v;
  }

  /* ---------- NOM / EFF ---------- */
  rateKey(which){
    const m=this.pyr;
    if(!Number.isSafeInteger(m)||m<1){ this.err('Revisa P/YR'); return; }
    if(this.fresh){
      const value=this.currentValue();
      if(!Number.isFinite(value)||(which==='nom'?value<=-100*m:value<=-100)){
        this.err('Tasa fuera de dominio'); return;
      }
      if(which==='nom'){ this.nom=value; this.message='NOM% guardado'; }
      else{ this.eff=value; this.message='EFF% guardado'; }
      this.entry=''; this.fresh=false; this.x=value;
    }else{
      const rate=which==='eff'?Math.expm1(m*Math.log1p(this.nom/100/m))*100:
        Math.expm1(Math.log1p(this.eff/100)/m)*m*100;
      if(!Number.isFinite(rate)||(which==='eff'?rate<=-100:rate<=-100*m)){ this.err('Tasa fuera de dominio'); return; }
      if(which==='eff'){ this.eff=rate; this.message='EFF% calculado'; }
      else{ this.nom=rate; this.message='NOM% calculado'; }
      this.setX(rate); this.fresh=false;
    }
  }

  /* ---------- Flujos de caja ---------- */
  addCF(){
    const amount=this.currentValue();
    const count=this.cf.reduce((sum,c)=>sum+c.n,0);
    if(!Number.isFinite(amount)||!Number.isSafeInteger(count)||count>=10000){ this.err('Límite de 10000 flujos'); return; }
    this.cf.push({amount,n:1});
    this.x=amount; this.entry=''; this.fresh=false;
    this.message='CF'+(this.cf.length-1)+' registrado';
  }
  setNj(){
    if(!this.cf.length){ this.message='No hay flujos'; return; }
    const n=this.currentValue();
    const total=this.cf.slice(0,-1).reduce((sum,c)=>sum+c.n,0)+n;
    if(!Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(total)||total>10000){ this.err('Nj entero positivo; máximo 10000 flujos'); return; }
    this.cf[this.cf.length-1].n=n;
    this.entry=''; this.fresh=false;
    this.message='Nj = '+n;
  }
  expandCF(){
    const arr=[];
    for(const c of this.cf){
      if(!Number.isFinite(c.amount)||!Number.isSafeInteger(c.n)||c.n<1||arr.length+c.n>10000) return [];
      for(let r=0;r<c.n;r++) arr.push(c.amount);
    }
    return arr;
  }
  npvAt(i){
    const arr=this.expandCF();
    if(!arr.length||!Number.isFinite(i)||i<=-1) return NaN;
    let s=0;
    for(let t=arr.length-1;t>=0;t--) s=s/(1+i)+arr[t];
    return s;
  }
  computeNPV(){
    if(this.cf.length<1){ this.err('Sin flujos'); return; }
    const v=this.npvAt(this.i_period());
    if(!Number.isFinite(v)){ this.err('Error: revisa datos'); return; }
    this.lastNPV=v; this.setX(v); this.fresh=false; this.message='VPN (NPV)';
  }
  computeIRR(){
    const arr=this.expandCF();
    const first=arr.findIndex(v=>v!==0);
    if(first<0||!Number.isSafeInteger(this.pyr)||this.pyr<=0||HPEngine.signChanges(arr)!==1){ this.err('TIR sin raíz única garantizada'); return; }
    let last=arr.length-1;
    while(last>first&&arr[last]===0) last--;
    const flows=arr.slice(first,last+1);
    const scale=flows.reduce((max,v)=>Math.max(max,Math.abs(v)),0);
    const residual=i=>{
      let sum=0, magnitude=0;
      const factor=i>=0?1/(1+i):1+i;
      for(let k=0;k<flows.length;k++){
        const v=flows[i>=0?flows.length-1-k:k]/scale;
        sum=sum*factor+v; magnitude=magnitude*factor+Math.abs(v);
      }
      return magnitude>0?sum/magnitude:NaN;
    };
    const rate=HPEngine.solveRate(residual);
    const irr=rate*this.pyr*100;
    if(!Number.isFinite(irr)){ this.err('TIR no converge'); return; }
    this.lastIRR=irr; this.setX(irr); this.fresh=false; this.message='TIR (IRR/YR)';
  }

  /* ---------- Amortización ---------- */
  computeAmort(){
    const i=this.i_period(); let {N,PV,PMT}=this.tvm;
    this.amort=null;
    if(!Number.isSafeInteger(N)||N<1||N>600||!Number.isFinite(PV)||PV===0||!Number.isFinite(i)||i<=-1){
      this.err('Revisa préstamo: N entero entre 1 y 600'); return;
    }
    if(!Number.isFinite(PMT)||PMT===0){
      this.computeTVM('PMT'); if(this.error) return; PMT=this.tvm.PMT;
    }
    const rows=[]; let bal=PV, ti=0, tp=0;
    for(let p=1;p<=N;p++){
      const interest=this.begin&&p===1?0:bal*i;
      const principal=-PMT-interest;
      bal-=principal;
      if(![interest,principal,bal].every(Number.isFinite)){ this.err('Error de amortización'); return; }
      ti+=interest; tp+=principal;
      rows.push({p,interest,principal,balance:bal});
    }
    this.amort={rows,totalInt:ti,totalPrin:tp};
    this.message='Tabla de amortización ▸ Resultados';
  }

  /* ---------- Estadística (1 variable) ---------- */
  statAdd(){
    const v=this.currentValue();
    this.stats.n++; this.stats.sx+=v; this.stats.sx2+=v*v;
    this.setX(this.stats.n); this.fresh=false; this.message='n = '+this.stats.n;
  }
  statRemove(){
    if(this.stats.n<=0) return;
    const v=this.currentValue();
    this.stats.n--; this.stats.sx-=v; this.stats.sx2-=v*v;
    this.setX(this.stats.n); this.fresh=false; this.message='n = '+this.stats.n;
  }
  statMean(){
    if(this.stats.n<1){ this.err('Sin datos'); return; }
    this.setX(this.stats.sx/this.stats.n); this.fresh=true; this.message='media x̄';
  }
  statSdev(){
    if(this.stats.n<2){ this.err('Faltan datos'); return; }
    const {n,sx,sx2}=this.stats;
    const variance=(sx2 - sx*sx/n)/(n-1);
    this.setX(Math.sqrt(Math.max(0,variance))); this.fresh=true; this.message='desv. Sx';
  }

  /* ---------- utilidades ---------- */
  static factorial(v){
    if(v<0) return NaN;
    if(Number.isInteger(v)){
      if(v>170) return Infinity;
      let r=1; for(let k=2;k<=v;k++) r*=k; return r;
    }
    return HPEngine.gamma(v+1);
  }
  static gamma(z){
    const g=7, c=[0.99999999999980993,676.5203681218851,-1259.1392167224028,
      771.32342877765313,-176.61502916214059,12.507343278686905,
      -0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
    if(z<0.5) return Math.PI/(Math.sin(Math.PI*z)*HPEngine.gamma(1-z));
    z-=1; let x=c[0];
    for(let k=1;k<g+2;k++) x+=c[k]/(z+k);
    const t=z+g+0.5;
    return Math.sqrt(2*Math.PI)*Math.pow(t,z+0.5)*Math.exp(-t)*x;
  }

  /* ---------- formateo del display ---------- */
  group(intStr){
    const neg=intStr.startsWith('-'); if(neg) intStr=intStr.slice(1);
    intStr=intStr.replace(/\B(?=(\d{3})+(?!\d))/g,',');
    return (neg?'-':'')+intStr;
  }
  formatNumber(v){
    if(!isFinite(v)) return 'Error';
    const d=this.decimals;
    const abs=Math.abs(v);
    if(abs!==0 && (abs>=1e12 || abs<1e-9)){
      return v.toExponential(Math.min(d,6)).replace('e','E').replace('E+','E');
    }
    let s=v.toFixed(d);
    if(Object.is(parseFloat(s),-0)) s=(0).toFixed(d);
    const parts=s.split('.');
    parts[0]=this.group(parts[0]);
    return parts.join('.');
  }
  displayString(){
    if(this.error) return this.message||'Error';
    if(this.entry!==''){
      // mostrar lo tecleado con separador de miles en la parte entera
      if(this.entry.includes('e')) return this.entry.replace('e','E');
      const parts=this.entry.split('.');
      parts[0]=this.group(parts[0]||'0');
      return parts.length>1?parts[0]+'.'+parts[1]:parts[0]+(this.entry.endsWith('.')?'.':'');
    }
    return this.formatNumber(this.x);
  }
}
