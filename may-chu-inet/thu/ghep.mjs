// Thử phần lõi ghép thay đổi: node may-chu-inet/thu/ghep.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';
const s=fs.readFileSync(new URL('../nguon/cong-tac.js',import.meta.url),'utf8'),a=s.indexOf('/* --- lõi ghép'),b=s.indexOf('/* --- hết lõi ghép');
const {cgmDiff:diff,cgmAp:ap,cgmDao:dao,cgmGhepDA:ghep,cgmEq:eq,cgmCp:cp}=new Function(s.slice(a,b)+';return{cgmDiff,cgmAp,cgmDao,cgmGhepDA,cgmEq,cgmCp}')();
const goc=()=>({info:{name:'Nhà'},levels:[{id:'L1',elev:0},{id:'L2',elev:3}],els:[{id:1,t:'wall',lv:'L1',x1:0,x2:5,th:.2},{id:2,t:'door',lv:'L1',host:1,off:1},{id:3,t:'col',lv:'L2',b:.2}],tasks:[{key:'L1|wall',uid:1,pred:[]}],nk:[{n:'a'},{n:'b'}],price:{}});
const hai=(f,g)=>{const B=goc(),M=goc(),T=goc();f(M);g(T);return ghep(B,M,T)};
const E=(d,i)=>d.els.find(e=>e.id===i);
{const{d,X}=hai(m=>{E(m,1).th=.3},t=>{E(t,1).x2=8;t.els.push({id:9,t:'col',lv:'L1'})});assert.equal(E(d,1).th,.3);assert.equal(E(d,1).x2,8);assert.ok(E(d,9));assert.equal(X.length,0)}
{const{d,X}=hai(m=>{E(m,1).th=.3},t=>{E(t,1).th=.1});assert.equal(E(d,1).th,.3);assert.equal(X.length,1)}
{const{d}=hai(m=>{m.els=m.els.filter(e=>e.id>2)},t=>{t.els.push({id:9,t:'win',lv:'L1',host:1})});assert.ok(E(d,1),'giữ tường có cửa sổ mới');assert.ok(!E(d,2))}
{const{d}=hai(m=>{m.els.push({id:10,t:'col',lv:'L2'})},t=>{t.levels.pop();t.els=t.els.filter(e=>e.lv!=='L2')});assert.ok(d.levels.find(l=>l.id==='L2'));assert.ok(!E(d,3))}
{const{d}=hai(m=>{m.els.push({id:4,t:'wall',lv:'L1'},{id:5,t:'win',lv:'L1',host:4})},t=>{t.els.push({id:4,t:'col',lv:'L1'})});assert.equal(E(d,4).t,'col');const w=E(d,5);assert.equal(E(d,w.host).t,'wall')}
{const{d}=hai(m=>{m.tasks.push({key:'A',uid:2,pred:[]},{key:'A2',uid:3,pred:[{u:2}]})},t=>{t.tasks.push({key:'B',uid:2,pred:[]})});assert.equal(new Set(d.tasks.map(x=>x.uid)).size,4);const A=d.tasks.find(x=>x.key==='A');assert.equal(d.tasks.find(x=>x.key==='A2').pred[0].u,A.uid)}
{const{d}=hai(m=>{m.nk.splice(1,0,{n:'m'})},t=>{t.nk.push({n:'t'});t.nk.shift()});assert.deepEqual(d.nk.map(x=>x.n).sort(),['b','m','t'])}
{const x={};assert.equal(ap(x,[{p:['__proto__','ban'],n:1}]),1);assert.equal({}.ban,undefined)}
// ngẫu nhiên: áp thay đổi ra đúng bản mới, đảo lại ra đúng bản cũ, nhiều máy cùng gửi thì cuối cùng giống hệt nhau
let r=1;const R=n=>(r=(r*48271)%2147483647)%n;
const sua=(d,k)=>{for(let i=R(4)+1;i--;){const e=d.els[R(d.els.length||1)];switch(R(10)){case 0:d.els.push({id:k+R(1e6),t:'col',lv:'L1',x:R(9),pts:[[1,R(9)]]});break;case 1:if(e)d.els=d.els.filter(x=>x!==e&&x.host!==e.id);break;case 2:if(e)e.x=R(99);break;case 3:if(e)e.a={code:'C'+R(9),n:null};break;case 4:d.price['m'+R(5)]=R(100);break;case 5:d.nk.splice(R(d.nk.length+1),0,{n:R(1e6)});break;case 6:if(d.nk.length)d.nk.splice(R(d.nk.length),1);break;case 7:d.els.sort((a,b)=>R(2)?1:-1);break;case 8:if(e)delete e.a;d.info.name='N'+R(5);break;case 9:if(d.cuts&&R(3)===0)delete d.cuts;else(d.cuts=d.cuts||[]).push({id:k+R(1e6),n:R(9)})}}};
for(let v=0;v<1500;v++){const A=goc(),B=cp(A);sua(B,1e7);const o=JSON.parse(JSON.stringify(diff(A,B))),C=cp(A);assert.equal(ap(C,o),0);assert.ok(eq(C,B),'áp '+v);ap(C,dao(o));assert.ok(eq({...C,els:0,nk:0},{...A,els:0,nk:0}));assert.deepEqual(C.els.map(e=>JSON.stringify(Object.entries(e).sort())).sort(),A.els.map(e=>JSON.stringify(Object.entries(e).sort())).sort())}
for(let v=0;v<300;v++){const sv=[];const M=[1,2,3].map(i=>({k:i*1e7,rev:0,B:goc(),S:goc()}));
 const keo=m=>{if(m.rev===sv.length)return;const T=cp(m.B);while(m.rev<sv.length)assert.equal(ap(T,JSON.parse(sv[m.rev++])),0);m.S=ghep(m.B,m.S,T).d;m.B=T};
 const gui=m=>{keo(m);const o=diff(m.B,m.S);if(!o.length)return;const j=JSON.stringify(o);sv.push(j);m.rev++;assert.equal(ap(m.B,JSON.parse(j)),0);assert.ok(eq(m.B,m.S))};
 for(let i=0;i<25;i++){const m=M[R(3)];const t=R(3);t===0?keo(m):t===1?gui(m):sua(m.S,m.k)}
 M.forEach(gui);M.forEach(keo);assert.ok(eq(M[0].S,M[1].S)&&eq(M[1].S,M[2].S),'khớp '+v)}
console.log('ĐẠT: lõi ghép');
