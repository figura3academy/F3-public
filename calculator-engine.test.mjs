import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const src=readFileSync(new URL('calc-engine.js',import.meta.url),'utf8');
const Engine=runInNewContext(src+'\nHPEngine;');
function close(actual,expected,tol=1e-7){assert.ok(Number.isFinite(actual));assert.ok(Math.abs(actual-expected)<=tol*Math.max(1,Math.abs(expected)),actual+' != '+expected);}
function tvm(pyr,begin,values,reg,expected){const e=new Engine();e.pyr=pyr;e.begin=begin;Object.assign(e.tvm,values);e.computeTVM(reg);if(expected==='error')assert.equal(e.error,true);else{assert.equal(e.error,false);close(e.x,expected);}}
const pmt=-10000*.01/(1-1/(1.01**12));
for(const [label,pyr,begin,values,reg,expected] of [
 ['FV',1,false,{N:2,IYR:5,PV:-1000,PMT:0},'FV',1102.5],
 ['PV',1,false,{N:2,IYR:5,FV:1102.5,PMT:0},'PV',-1000],
 ['PMT END',12,false,{N:12,IYR:12,PV:10000,FV:0},'PMT',pmt],
 ['PMT BEGIN',12,true,{N:12,IYR:12,PV:10000,FV:0},'PMT',pmt/1.01],
 ['N',1,false,{IYR:5,PV:-1000,PMT:0,FV:1102.5},'N',2],
 ['IYR positiva',1,false,{N:2,PV:-1000,PMT:0,FV:1102.5},'IYR',5],
 ['IYR cero',1,false,{N:2,PV:-1000,PMT:0,FV:1000},'IYR',0],
 ['IYR negativa',1,false,{N:2,PV:-1000,PMT:0,FV:810},'IYR',-10],
 ['IYR sin raíz',1,false,{N:2,PV:1000,PMT:100,FV:1000},'IYR','error'],
 ['IYR indeterminada',1,false,{N:0,PV:0,PMT:0,FV:0},'IYR','error'],
 ['IYR préstamo END',12,false,{N:12,PV:10000,PMT:pmt,FV:0},'IYR',12],
 ['IYR préstamo BEGIN',12,true,{N:12,PV:10000,PMT:pmt/1.01,FV:0},'IYR',12],
 ['IYR fuera de alcance, pagos con N fraccionario',12,false,{N:1.5,PV:-100,PMT:10,FV:100},'IYR','error']
])test('TVM: '+label,()=>tvm(pyr,begin,values,reg,expected));
for(const [label,flows,expected] of [
 ['positiva',[-100,110],10],['negativa',[-100,90],-10],['cero',[-100,100],0],
 ['sin raíz',[100,100],'error'],['múltiples raíces',[-100,230,-132],'error']
])test('TIR: '+label,()=>{const e=new Engine();e.pyr=1;e.cf=flows.map(amount=>({amount,n:1}));e.computeIRR();if(expected==='error')assert.equal(e.error,true);else{assert.equal(e.error,false);close(e.x,expected);}});
test('VPN con flujos repetidos',()=>{const e=new Engine();e.pyr=1;e.tvm.IYR=10;e.cf=[{amount:-100,n:1},{amount:60,n:2}];e.computeNPV();assert.equal(e.error,false);close(e.x,-100+60/1.1+60/1.21);});
test('P/YR rechaza cero o fracciones sin corromper frecuencia',()=>{const e=new Engine();for(const v of [0,.3,-1,2.5]){e.setX(v);e.setPYR();assert.equal(e.error,true);assert.equal(e.pyr,12);}e.clearEntry();e.setX(4);e.setPYR();assert.equal(e.error,false);assert.equal(e.pyr,4);});
test('NOM/EFF ida y vuelta',()=>{const e=new Engine();e.nom=12;e.rateKey('eff');close(e.eff,(1.01**12-1)*100);e.rateKey('nom');close(e.nom,12);});
test('Nj limita expansión y conserva estado previo',()=>{const e=new Engine();e.cf=[{amount:50,n:1}];e.setX(10001);e.setNj();assert.equal(e.error,true);assert.equal(e.cf[0].n,1);});
for(const [begin,payment] of [[false,pmt],[true,pmt/1.01]])test('Amortización '+(begin?'BEGIN':'END'),()=>{const e=new Engine();e.pyr=12;e.begin=begin;e.tvm={N:12,IYR:12,PV:10000,PMT:payment,FV:0};e.computeAmort();assert.equal(e.error,false);assert.equal(e.amort.rows.length,12);close(e.amort.rows.at(-1).balance,0);close(e.amort.totalPrin,10000);if(begin)close(e.amort.rows[0].interest,0);});
test('Amortización no presenta una tabla truncada como completa',()=>{const e=new Engine();e.tvm={N:601,IYR:12,PV:10000,PMT:-100,FV:0};e.computeAmort();assert.equal(e.error,true);assert.equal(e.amort,null);});
for(const [keys,expected] of [
 [['d2','mul','lparen','d3','add','d4','rparen','eq'],14],
 [['lparen','d2','add','d3','rparen','mul','d4','eq'],20],
 [['d2','add','d3','mul','d4','eq'],14],
 [['d2','mul','lparen','d3','add','lparen','d4','mul','d5','rparen','rparen','eq'],46]
])test('Aritmética: '+keys.join(' '),()=>{const e=new Engine();keys.forEach(k=>e.input(k));assert.equal(e.error,false);close(e.x,expected);});
test('Dividir entre cero no deja operación pendiente',()=>{const e=new Engine();['d1','div','d0','add'].forEach(k=>e.input(k));assert.equal(e.error,true);assert.equal(e.opStack.length,0);e.input('clr');assert.equal(e.error,false);['d2','add','d3','eq'].forEach(k=>e.input(k));close(e.x,5);});

test('TVM: BEGIN de un periodo con pago inmediato y FV cero es indeterminado',()=>tvm(12,true,{N:1,PV:10000,PMT:-10000,FV:0},'IYR','error'));
test('TVM: recuperación de tasas convencionales y rechazo de casos indeterminados',()=>{for(const begin of [false,true])for(const pyr of [1,4,12])for(const N of [1,2,12,60,360])for(const rate of [-.3,-.01,0,.005,.02,.2]){const PV=10000,PMT=rate===0?-PV/N:-PV*rate/((1-(1+rate)**(-N))*(1+(begin?rate:0)));tvm(pyr,begin,{N,PV,FV:0,PMT},'IYR',begin&&N===1?'error':rate*pyr*100);}});
