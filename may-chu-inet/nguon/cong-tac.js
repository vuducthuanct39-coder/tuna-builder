/* ===== nhiều người cùng làm một dự án (28/12/2026) =====
 Mỗi thay đổi gửi lên máy chủ thành danh sách mục [đường dẫn, cũ, mới]; máy khác nhận và áp vào dự án đang mở. Hai người sửa cùng lúc thì ghép
 ba bên (bản gốc chung, bản của tôi, bản trên máy chủ): khác chỗ thì giữ cả hai, trùng đúng một số liệu thì lấy của người gửi sau và ghi vào lịch sử.
 CGM.B = dự án đúng như trên máy chủ tại CGM.rev; CGM.L = dự án trên máy này ngay sau lần khớp gần nhất (hơn B phần phần mềm tự tính lại). */

/* --- lõi ghép: hàm thuần, không đụng giao diện; bộ thử may-chu-inet/thu/ghep.mjs lấy đúng đoạn này --- */
const cgmO=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),cgmCp=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
function cgmEq(a,b){if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;const A=Array.isArray(a);if(A!==Array.isArray(b))return false;
 if(A){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(!cgmEq(a[i],b[i]))return false;return true}
 const k=Object.keys(a);if(k.length!==Object.keys(b).length)return false;for(const x of k)if(!Object.hasOwn(b,x)||!cgmEq(a[x],b[x]))return false;return true}
/* mảng có mã riêng từng phần tử (cấu kiện, tầng, công việc…) thì so theo mã; trả về tên trường mã dùng chung cho mọi mảng đưa vào */
function cgmK(...L){L=L.filter(a=>a!==undefined);if(!L.length||!L.every(Array.isArray)||!L.some(a=>a.length))return null;
 for(const k of['key','id'])if(L.every(a=>{const s=new Set();return a.every(x=>cgmO(x)&&(typeof x[k]==='string'||typeof x[k]==='number')&&!s.has(x[k])&&s.add(x[k]))}))return k;return null}
const cgmBad=k=>k==='__proto__'||k==='constructor'||k==='prototype';
/* thay đổi từ a sang b */
function cgmDiff(a,b,p=[],R=[]){if(cgmEq(a,b))return R;
 if(cgmO(a)&&cgmO(b)){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(!cgmBad(k))cgmDiff(a[k],b[k],[...p,k],R);return R}
 const K=a===undefined||b===undefined?null:cgmK(a,b);
 if(K){const A=new Map(a.map(x=>[x[K],x])),B=new Map(b.map(x=>[x[K],x]));
  for(const[i,x]of A)if(!B.has(i))R.push({p:[...p,[K,i]],o:x});
  for(const[i,x]of B)A.has(i)?cgmDiff(A.get(i),x,[...p,[K,i]],R):R.push({p:[...p,[K,i]],n:x});
  const s=[...a.map(x=>x[K]).filter(i=>B.has(i)),...b.map(x=>x[K]).filter(i=>!A.has(i))],m=b.map(x=>x[K]);if(!cgmEq(s,m))R.push({p,k:K,q:s,r:m});return R}
 const o={p};if(a!==undefined)o.o=a;if(b!==undefined)o.n=b;R.push(o);return R}
const cgmTim=(a,s)=>Array.isArray(a)?a.find(x=>cgmO(x)&&x[s[0]]===s[1]):undefined;
function cgmLay(d,p){for(const s of p){if(d===null||typeof d!=='object')return undefined;d=Array.isArray(s)?cgmTim(d,s):Object.hasOwn(d,s)?d[s]:undefined}return d}
/* áp một mục vào d ngay tại chỗ (giữ nguyên các đối tượng không đổi); không còn chỗ để áp thì trả về false */
function cgmAp1(d,op){const p=op.p;if(p.some(s=>typeof s==='string'&&cgmBad(s)))return false;
 if(op.r){const a=cgmLay(d,p);if(!Array.isArray(a))return false;const V=new Map(op.r.map((x,i)=>[x,i])),cu=[...a];let t=-1;
  const W=cu.map((x,i)=>[V.has(x[op.k])?(t=V.get(x[op.k])):t,i,x]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]);a.length=0;for(const w of W)a.push(w[2]);return true}
 const c=cgmLay(d,p.slice(0,-1)),s=p[p.length-1],n=cgmCp(op.n);if(!p.length||c===null||typeof c!=='object')return false;
 if(Array.isArray(s)){if(!Array.isArray(c))return false;const i=c.findIndex(x=>cgmO(x)&&x[s[0]]===s[1]);
  if(n===undefined){if(i>=0)c.splice(i,1)}else if(i<0)c.push(n);else{const x=c[i];for(const k of Object.keys(x))delete x[k];Object.assign(x,n)}return true}
 if(Array.isArray(c))return false;if(n===undefined)delete c[s];else if(Array.isArray(n)&&Array.isArray(c[s])){c[s].length=0;for(const x of n)c[s].push(x)}else c[s]=n;return true}
const cgmAp=(d,L)=>L.reduce((k,o)=>k+(cgmAp1(d,o)?0:1),0);
/* đảo ngược một lần thay đổi */
const cgmDao=L=>L.map(o=>{if(o.r)return{p:o.p,k:o.k,q:o.r,r:o.q};const x={p:o.p};if('n'in o)x.o=o.n;if('o'in o)x.n=o.o;return x}).reverse();
/* ghép ba bên: b gốc chung, m của tôi, t trên máy chủ. X nhận các chỗ hai bên cùng sửa khác nhau */
function cgmGhep(b,m,t,p=[],X=[]){
 if(cgmEq(m,b)||cgmEq(m,t))return t;if(cgmEq(t,b))return m;
 if(m===undefined||t===undefined){X.push({p,m,t});return m===undefined?t:m} /* một bên xóa, bên kia còn sửa: giữ lại */
 if(cgmO(m)&&cgmO(t)){const o=cgmO(b)?b:{},r={};for(const k of new Set([...Object.keys(t),...Object.keys(m)])){if(cgmBad(k))continue;const v=cgmGhep(o[k],m[k],t[k],[...p,k],X);if(v!==undefined)r[k]=v}return r}
 if(Array.isArray(m)&&Array.isArray(t)){const o=Array.isArray(b)?b:[],K=cgmK(o,m,t);
  if(K){const B=new Map(o.map(x=>[x[K],x])),M=new Map(m.map(x=>[x[K],x])),T=new Map(t.map(x=>[x[K],x])),r=[],them=[];
   const doi=!cgmEq(o.filter(x=>M.has(x[K])).map(x=>x[K]),m.filter(x=>B.has(x[K])).map(x=>x[K]));
   for(const x of t){const i=x[K],y=M.get(i);
    if(!B.has(i)&&y&&!cgmEq(x,y)&&K==='id'){r.push(x);const z={...y,id:cgmMa(i,M,T,them)};them.push(z);X.push({p:[...p,[K,i]],m:z,t:x,doi:[i,z.id]});continue} /* hai người cùng thêm trùng mã: giữ cả hai */
    const v=cgmGhep(B.get(i),y,x,[...p,[K,i]],X);if(v!==undefined)r.push(v)}
   for(const x of m){const i=x[K];if(T.has(i))continue;const v=cgmGhep(B.get(i),x,undefined,[...p,[K,i]],X);if(v!==undefined)them.push(v)}
   const L=[...r,...them];if(doi){const V=new Map(m.map((x,i)=>[x[K],i]));let q=-1;return L.map((x,i)=>[V.has(x[K])?(q=V.get(x[K])):q,i,x]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]).map(x=>x[2])}return L}
  if([...o,...m,...t].every(cgmO)){ /* bảng không có mã dòng: so từng dòng theo nội dung */
   const js=JSON.stringify,dem=a=>{const c=new Map();for(const x of a){const s=js(x);c.set(s,(c.get(s)||0)+1)}return c},co=(c,s)=>{const n=c.get(s)||0;if(n)c.set(s,n-1);return n>0};
   const cm=dem(m),bo=dem(o.filter(x=>!co(cm,js(x)))),cb=dem(o);let mat=0;const r=t.filter(x=>!co(bo,js(x)));for(const n of bo.values())mat+=n;
   m.forEach((x,i)=>{if(co(cb,js(x)))return;let j=-1;for(let k=i-1;k>=0&&j<0;k--){const s=js(m[k]);j=r.findIndex(y=>js(y)===s)}r.splice(j<0&&i?r.length:j+1,0,x)});if(mat)X.push({p,m,t});return r}}
 X.push({p,m,t});return m}
function cgmMa(i,...L){const co=x=>L.some(a=>Array.isArray(a)?a.some(y=>y.id===x):a.has(x));if(typeof i==='number'){let n=i;for(const a of L)for(const x of Array.isArray(a)?a.map(y=>y.id):a.keys())if(typeof x==='number'&&x>n)n=x;return n+1}let n=2;while(co(i+'_'+n))n++;return i+'_'+n}
/* ghép cả dự án: thêm các ràng buộc giữa cấu kiện, tầng, công việc */
function cgmGhepDA(b,m,t){const X=[];m=cgmCp(m);
 {const B=new Set((b.tasks||[]).map(x=>x.key)),U=new Map((t.tasks||[]).map(x=>[x.uid,x.key]));let mx=Math.max(0,...[...(t.tasks||[]),...(m.tasks||[])].map(x=>+x.uid||0));
  for(const x of m.tasks||[])if(!B.has(x.key)&&U.has(x.uid)&&U.get(x.uid)!==x.key){const cu=x.uid,moi=++mx;for(const y of m.tasks)for(const q of y.pred||[])if(q.u===cu)q.u=moi;x.uid=moi}}
 const r=cgmCp(cgmGhep(b,m,t,[],X)),el=X.filter(x=>x.doi&&x.p[0]==='els');
 for(const x of el){const[i,j]=x.doi,cua=new Set((m.els||[]).filter(e=>e.host===i).map(e=>e.id)),cuaT=new Set((t.els||[]).filter(e=>e.host===i).map(e=>e.id));for(const e of r.els)if(e.host===i&&cua.has(e.id)&&!cuaT.has(e.id))e.host=j}
 /* người này xóa tường, tầng trong khi người kia vừa đặt cửa, cấu kiện lên đó: giữ lại chỗ đặt */
 const N=[t,m,b];for(let v=0;v<3;v++){const E=new Set((r.els||[]).map(e=>e.id)),V=new Set((r.levels||[]).map(l=>l.id));let n=0;
  for(const e of [...(r.els||[])]){
   if(e.host!=null&&!E.has(e.host)){const h=N.map(d=>(d.els||[]).find(x=>x.id===e.host)).find(Boolean);if(h){r.els.push(cgmCp(h));E.add(h.id);n++;X.push({p:['els',['id',h.id]],m:h,t:undefined})}}
   if(e.lv!=null&&!V.has(e.lv)){const h=N.map(d=>(d.levels||[]).find(x=>x.id===e.lv)).find(Boolean);if(h){r.levels.push(cgmCp(h));V.add(h.id);n++;X.push({p:['levels',['id',h.id]],m:h,t:undefined})}}}
  if(!n)break}
 return{d:r,X}}
/* --- hết lõi ghép --- */

/* phần chỉ thuộc máy này, không gửi: số đếm mã, kết nối, bật tắt hiển thị, trời trong khung 3D */
const CGMBO=['nid','srv','xem','m3dData','furHide','bpHide','mayHide','zoneHide','troi'];
const cgmCat=o=>{const d={...o};for(const k of CGMBO)delete d[k];return d},cgmChup=()=>JSON.parse(JSON.stringify(cgmCat(S)));
const CGMK={ho:undefined,ma:Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('')};
const CGM={};
function cgmXoa(){Object.assign(CGM,{da:0,rev:0,k:'',B:null,L:null,so:0,nguoi:[],chia:[],chu:null,xa:[],viec:[],ban:0,txt:'',dang:false,im:false,hoi:0,cho:0,loi:'',lech:0,lon:false,vao:false,goc:null,tin:'',at:0})}
cgmXoa();
const cgmG=()=>S.srv||S.xem||null,cgmSua=()=>!!S.srv&&!RO(),cgmCoF=()=>me?'tuna-cgm-cho:'+me.user:'';
const cgmDcDung=()=>ACC.mode==='srv'&&!!SRV.tok&&!!me&&!locked,cgmDcTuDong=()=>{if(!cgmDcDung()||!drvAuto()||CGMK.ho===0)return false;const c=consGet(me.user);return legalSkip(me.acc)||!!(c&&c.drv)};
const cgmTenU=(u,ten)=>u==='_da_xoa'?'Tài khoản đã xóa':u===me?.user?'Tôi':ten||u;
const cgmKhac=()=>CGM.nguoi.filter(x=>x.ma!==CGMK.ma);
const cgmMau=u=>{let h=7;for(const c of String(u))h=(h*31+c.charCodeAt(0))%360;return`hsl(${h} 70% 32%)`};
/* máy chủ bản cũ chưa có phần này thì phần mềm lưu cả dự án như trước */
async function cgmHoTro(){if(CGMK.ho===undefined){const r=await srv('toi');CGMK.ho=r.ct?1:0}return CGMK.ho===1}

/* --- theo dõi sửa đổi trên máy này --- */
let cgmU=null,cgmCoCho=false;
function cgmBan(){if(!me){cgmU=null;return}if(cgmU!==me.user){cgmU=me.user;cgmCoCho=lsG(cgmCoF(),'')==='1';cgmXoa();return} /* lần đầu sau khi đăng nhập: chỉ là mở lại dự án cũ */
 if(CGM.im||!cgmG())return;if(CGM.txt&&JSON.stringify(S)===CGM.txt)return;CGM.ban=Date.now();if(S.srv)lsS(cgmCoF(),'1')}
{const _p=persist;persist=function(){_p();cgmBan()}}
{const _m=mut;mut=function(fn,msg){_m(fn,msg);if(msg&&!RO()&&CGM.viec.length<12)CGM.viec.push(String(msg).slice(0,160))}}
/* hoàn tác, làm lại: bản cũ lấy ra được bù các thay đổi người khác đã gửi từ đó đến nay, nên chỉ lùi việc của mình */
function cgmBu(cu){const r=cu&&cu.rev||0;for(const x of CGM.xa)if(x.rev>r)cgmAp(S,x.ops);if(CGM.viec.length<12)CGM.viec.push('Hoàn tác, làm lại')}
function cgmKhop(){CGM.txt=JSON.stringify(S);DRV.lastTxt=CGM.txt;if(!CGM.ban){lsS(cgmCoF(),null);cgmCoCho=false}}

/* --- nhận bản mới T (rev) của máy chủ vào dự án đang mở --- */
function cgmNhan(T,rev){const M=cgmChup(),mine=!cgmEq(CGM.L,M),{d,X}=cgmGhepDA(CGM.L,M,T),ops=cgmDiff(M,d);
 cgmAp(S,ops);CGM.B=T;CGM.rev=rev;const g=cgmG();if(g){g.rev=rev;delete g.pb}
 if(ops.length){CGM.xa.push({rev,ops});if(CGM.xa.length>400)CGM.xa.shift();CGM.im=true;try{if(!S.levels.some(l=>l.id===curLv))curLv=lvSorted()[0]?.id;changed()}finally{CGM.im=false}cgmHinh()}
 if(mine){CGM.L=cgmCp(T);CGM.ban=CGM.ban||Date.now()}else{CGM.L=cgmChup();CGM.ban=0}
 CGM.im=true;persist();CGM.im=false;cgmKhop();return X}
function cgmNhanTD(td){const T=cgmCp(CGM.B);let hong=0;for(const x of td)hong+=cgmAp(T,JSON.parse(x.du));if(hong)console.warn('cùng làm: '+hong+' mục không áp được');
 const X=cgmNhan(T,td[td.length-1].rev),ng=[...new Set(td.filter(x=>x.u!==me.user).map(x=>cgmTenU(x.u,x.ten)))];
 for(const x of td.slice(-6))if(x.u!==me.user){const t=cgmTomTxt(cgmTomDoc(x.tom));log(cgmTenU(x.u,x.ten)+': '+t,'ok');CGM.tin=cgmTenU(x.u,x.ten)+' '+t}
 cgmBaoTrung(X,ng.join(', '))}
function cgmBaoTrung(X,ai){X=X.filter(x=>x.p[0]!=='pub'&&x.p[0]!=='tasks');if(!X.length)return;CGM.trung=(CGM.trung||0)+X.length;
 const t=[...new Set(X.map(x=>cgmNoi(x.p,S)))].slice(0,3).join('; ');const m=`Anh/chị và ${ai||'người khác'} cùng sửa: ${t}${X.length>3?' và '+(X.length-3)+' chỗ khác':''}. Đã giữ số liệu của anh/chị, bản kia còn trong Lịch sử.`;toast(m);log(m,'warn')}
/* mô hình 3D nhập từ ngoài: máy này chưa có hình thì tải về */
async function cgmHinh(){const da=CGM.da;for(const m of S.m3d||[]){if(CGM.da!==da)return;if(await m3Get(m.k))continue;try{const r=await srv('m3lay',{da,k:m.k});if(r.b){m3Take({m3d:[cgmCp(m)],m3dData:{[m.k]:r.b}});await m3Get(m.k);dirty3=true;drawPlan()}}catch(e){}}}
/* dựng dự án tại rev (0 = mới nhất) từ bản lưu đầy đủ và các thay đổi nối tiếp */
async function cgmTai(da,rev){const r=await srv('dung',{da,rev:rev||0}),d=JSON.parse(r.data);if(d.m3dData&&Array.isArray(d.m3d))m3Take({m3d:cgmCp(d.m3d),m3dData:d.m3dData});const T=cgmCat(d);for(const x of r.td)cgmAp(T,JSON.parse(x.du));return{d:T,rev:r.rev}}

/* --- vào, rời dự án chung --- */
/* gọi ngay sau khi mở hoặc lưu cả dự án: đã biết chắc nội dung trên máy chủ tại rev */
function cgmMo(da,rev,doc){const v=CGM.viec;cgmXoa();if(rev)CGM.goc={da,rev,doc};CGM.L=cgmChup();cgmU=me?.user||null;lsS(cgmCoF(),null);cgmCoCho=false;CGM.txt=JSON.stringify(S);return v}
async function cgmVao(){const g=cgmG(),da=g.da,goc=CGM.goc?.da===da?CGM.goc:null,M0=goc?CGM.L:cgmChup(),ro=!goc&&CGM.txt===''&&!cgmCoCho&&!CGM.ban&&g.rev;
 const ban=CGM.ban;CGM.vao=true;try{
  const r=await srv('vao',{da,pb:g.pb||'',may:CGMK.ma});if(cgmG()?.da!==da)return false;
  if(r.k==='xem'&&S.srv){cgmThanhXem()}
  let B,L=M0;const r0=goc?goc.rev:g.rev||r.goc;
  if(goc)B=goc.doc;else if(ro){const t=await cgmTai(da,0);B=t.d;r.rev=t.rev}
  else{if(!r0)throw srvErr('','het');B=(await cgmTai(da,r0)).d;L=B}
  if(cgmG()?.da!==da)return false;
  Object.assign(CGM,{da,k:r.k,chia:r.chia,chu:r.chu,nguoi:r.nguoi,goc:null,L,B,rev:goc||!ro?r0:r.rev,loi:'',xa:[],ban});
  cgmSoRieng(r.so);
  if(ro)cgmNhan(B,r.rev);else{const G=cgmG();G.rev=r0;delete G.pb;if(!cgmEq(L,cgmChup()))CGM.ban=CGM.ban||Date.now();CGM.im=true;persist();CGM.im=false;cgmKhop()}
  CGM.hoi=0;cgmVe();cgmHinh();return true}
 finally{CGM.vao=false}}
/* mỗi người một dải 100.000 số để cấu kiện vẽ cùng lúc không trùng mã; dự án một mình thì đánh số như cũ */
function cgmSoRieng(so){CGM.so=so;if(!CGM.chia.length&&!cgmKhac().length&&so<2)return;const a=so*1e5;let n=a;const x=i=>{const v=typeof i==='number'?i:+(/^L(\d+)$/.exec(i)||[])[1];if(v>=a&&v<a+1e5&&v>=n)n=v+1};
 S.levels.forEach(l=>x(l.id));S.els.forEach(e=>x(e.id));(S.cuts||[]).forEach(c=>x(c.id));if(S.nid<n||S.nid>=a+1e5)S.nid=Math.max(n,1)}
function cgmThanhXem(){const g=S.srv;S.xem={da:g.da,rev:g.rev||CGM.rev};delete S.srv;CGM.k='xem';lsS(cgmCoF(),null);toast('Anh/chị đang có quyền xem dự án chung này: thấy thay đổi của mọi người, không gửi được thay đổi.')}
/* quên trạng thái đang khớp nhưng nhớ là máy này còn phần chưa gửi */
function cgmBo(){const b=CGM.ban;cgmXoa();if(b)cgmCoCho=true}
function cgmNgat(m){const da=CGM.da;if(da&&SRV.tok)srv('roi',{da,may:CGMK.ma}).catch(()=>{});cgmBo();cgmVe();if(m)log(m,'warn')}
function cgmRoi(){if(CGM.da)cgmNgat();cgmU=null;const b=$('cgmBtn');if(b)b.hidden=true}
addEventListener('pagehide',()=>{if(CGM.da&&SRV.tok)try{navigator.sendBeacon(srvUrl(),JSON.stringify({op:'roi',token:SRV.tok,da:CGM.da,may:CGMK.ma}))}catch(e){}});

/* --- gửi phần sửa của máy này --- */
async function cgmGui(tay){for(let lan=0;lan<6;lan++){
  const luc=CGM.ban,M=cgmChup(),N=cgmGhepDA(CGM.L,M,CGM.B).d,ops=cgmDiff(CGM.B,N);
  if(!ops.length||cgmEq(CGM.L,M)){CGM.L=M;if(CGM.ban===luc)CGM.ban=0;cgmKhop();return true}
  const xoa=ops.filter(o=>o.p[0]==='els'&&o.p.length===2&&!('n'in o)).length;
  if(xoa>20&&xoa>CGM.B.els.length/2&&!CGM.lon&&(CGM.chia.length||cgmKhac().length)){if(CGM.lon!==null||tay){CGM.lon=null;cgmHoiLon(xoa)}return false}
  for(const o of ops)if(o.p[0]==='m3d')for(const m of N.m3d||[]){if(CGM.m3?.has(m.k))continue;const b=await m3B64(m.k);if(b)try{await srv('m3day',{da:CGM.da,k:m.k,b});}catch(e){if(e.ma!=='lon')throw e;toast(e.message)}(CGM.m3=CGM.m3||new Set()).add(m.k)}
  const viec=[...new Set(CGM.viec)],nv=CGM.viec.length,da=CGM.da,rev=CGM.rev,t=cgmTom(ops,CGM.B,N,viec);if(CGM.trung)t.tom.tr=CGM.trung;
  const du=JSON.stringify(ops),r=await srv('gui',{da,rev,du,tom:t.tom,ids:t.ids});if(CGM.da!==da||cgmG()?.da!==da)return false;
  if(r.cu){if(r.tai){const x=await cgmTai(da,0);if(cgmG()?.da!==da)return false;cgmBaoTrung(cgmNhan(x.d,x.rev),'')}else cgmNhanTD(r.td);continue}
  cgmAp(CGM.B,JSON.parse(du));CGM.rev=r.rev;S.srv.rev=r.rev;delete S.srv.pb;CGM.L=M;CGM.viec.splice(0,nv);CGM.trung=0;CGM.lon=false;if(CGM.ban===luc)CGM.ban=0;
  CGM.im=true;persist();CGM.im=false;cgmKhop();DRV.ok=true;DRV.lastAt=CGM.at=Date.now();DRV.err='';drvBadge('Đã gửi thay đổi lên máy chủ lúc '+ts2vn(nowTs()).slice(0,5));
  if(r.chup&&!tay)cgmBanDay().catch(()=>{});return true}
 throw new Error('Nhiều người đang sửa cùng lúc, phần mềm sẽ gửi lại sau ít giây')}
/* chụp bản đầy đủ ở đúng rev đang khớp với máy chủ */
async function cgmBanDay(){const rev=CGM.rev,[data,no]=await m3Json({...cgmCp(CGM.B),nid:S.nid},0,8e6);const r=await srv('chup',{da:CGM.da,rev,data,p:projName()});return{...r,no}}
function cgmHoiLon(n){const da=CGM.da;modal('Thay đổi lớn trong dự án chung',`<p>Lần sửa này xóa <b>${n}</b> trên ${CGM.B.els.length} cấu kiện của dự án chung. Phần mềm chưa gửi để tránh làm mất phần việc của người khác.</p><p><button class="btn pri" id="cgLt">Tách thành dự án riêng của tôi</button> <button class="btn" id="cgLg">Vẫn gửi cho mọi người</button> <button class="btn" id="cgLu">Hoàn tác</button></p><p class="note">Đã gửi rồi vẫn khôi phục được trong Cùng làm, Lịch sử.</p>`);
 $('cgLt').onclick=()=>{closeModal();if(cgmG()?.da===da)cgmTach()};$('cgLg').onclick=()=>{closeModal();CGM.lon=true;CGM.ban=1};$('cgLu').onclick=()=>{closeModal();undo()}}
function cgmTach(){delete S.srv;delete S.xem;lsS(cgmCoF(),null);cgmNgat('Dự án đang mở đã tách thành bản riêng, không còn cập nhật theo dự án chung. Bấm Lưu lên máy chủ để lưu thành dự án của anh/chị (đổi tên công trình trước).');persist();toast('Đã tách thành dự án riêng')}

/* --- nhịp chạy --- */
const cgmBanTay=()=>{if(drag||ptrs.size)return true;const a=document.activeElement;return!!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.type!=='checkbox'&&!!a.closest('#props,#bbody')&&Date.now()-CGM.phim<20000};
addEventListener('input',()=>{CGM.phim=Date.now()},true);addEventListener('focusin',()=>{CGM.phim=Date.now()},true);
async function cgmTheo(){CGM.vt=sel+'|'+curLv;const vt={s:sel||0,l:curLv,x:CGM.k==='xem'?1:0},da=CGM.da,cu=new Set(CGM.nguoi.map(x=>x.ma)),r=await srv('theo',{da,rev:CGM.rev,may:CGMK.ma,vt});if(CGM.da!==da||cgmG()?.da!==da)return;
 CGM.nguoi=r.nguoi;CGM.hoi=Date.now();if(CGM.quen)for(const x of cgmKhac())if(!cu.has(x.ma)&&x.u!==me.user)toast(cgmTenU(x.u,x.ten)+' vừa vào cùng làm');CGM.quen=true;
 if(r.k==='xem'&&S.srv)cgmThanhXem();else if(r.k!=='xem'&&S.xem){S.srv={da,rev:CGM.rev};delete S.xem;toast('Anh/chị đã được quyền sửa dự án chung này')}CGM.k=r.k;
 if(!r.co||(CGM.so<2&&cgmKhac().length&&!CGM.chia.length)){const v=await srv('vao',{da,may:CGMK.ma});if(CGM.da!==da)return;CGM.chia=v.chia;CGM.nguoi=v.nguoi;cgmSoRieng(v.so)}
 if(r.rev!==CGM.rev||r.tai){if(cgmBanTay()){CGM.hoi=0;return cgmVe()}
  if(r.tai){const x=await cgmTai(da,0);if(CGM.da!==da||cgmG()?.da!==da)return;cgmBaoTrung(cgmNhan(x.d,x.rev),'');log('Đã cập nhật dự án chung theo bản mới trên máy chủ.','ok')}else if(r.td.length)cgmNhanTD(r.td)}
 cgmVe();drawPlan()}
async function cgmNhip(){if(CGM.dang||CGM.vao)return;
 if(!cgmDcTuDong()||!cgmG()){if(CGM.da){if(cgmDcDung()&&!cgmG()&&++CGM.lech<4)return;cgmNgat(cgmDcDung()&&!cgmG()?'Dự án đang mở không còn là dự án chung trên máy chủ.':'')}else cgmVe();return}
 CGM.lech=0;const g=cgmG(),t=Date.now();if(t<CGM.cho)return;if(CGM.loi==='chon'&&CGM.loiDa===g.da)return;
 CGM.dang=true;try{
  if(!await cgmHoTro())return;
  if(CGM.da!==g.da){if(CGM.da)cgmBo(),CGM.dang=true;await cgmVao();return}
  if(CGM.ban&&S.xem&&!cgmBanTay()){if(!cgmEq(CGM.L,cgmChup())){toast('Anh/chị chỉ có quyền xem dự án chung. Phần vừa sửa đã tách thành bản riêng trên máy này.');cgmTach();return}CGM.ban=0;cgmKhop()}
  if(CGM.ban&&cgmSua()&&t-CGM.ban>1500&&!drag&&!ptrs.size){cgmVe('gui');await cgmGui();cgmVe()}
  const c=cgmKhac().length,n=document.hidden?30000:c?(CGM.vt!==sel+'|'+curLv?1200:3000):CGM.chia.length||CGM.k!=='chu'?8000:15000;if(Date.now()-CGM.hoi>=n)await cgmTheo();
  CGM.loi=''}
 catch(e){cgmLoi(e,g.da)}finally{CGM.dang=false}}
function cgmLoi(e,da){if(!e.ma)console.error(e);CGM.cho=Date.now()+(e.ma==='mang'?8000:e.ma==='day'?300000:15000);
 if(e.ma==='phien'||e.ma==='khoa'){setTimeout(srvCheck,0);return}
 if(e.ma==='quyen'){if(S.srv||S.xem){delete S.srv;delete S.xem;lsS(cgmCoF(),null);cgmNgat();const m='Dự án chung đã bị xóa hoặc anh/chị không còn quyền mở. Bản trên máy này vẫn giữ, lưu lên sẽ thành dự án riêng.';toast(m);log(m,'warn');persist()}return}
 if(e.ma==='het'){CGM.loi='chon';CGM.loiDa=da;const m='Bản trên máy này quá cũ so với máy chủ nên không tự ghép được. Mở lại dự án từ máy chủ, hoặc đổi tên công trình rồi lưu thành dự án riêng.';toast(m);log(m,'warn');return cgmVe()}
 if(CGM.loi!==e.message&&e.ma!=='mang')toast(e.message);CGM.loi=e.ma==='mang'?'mang':e.message;cgmVe()}
setInterval(cgmNhip,1000);
/* bấm Lưu lên máy chủ khi dự án đã ở trên máy chủ: gửi nốt phần sửa rồi chụp một bản đầy đủ. Trả về false nếu máy chủ chưa hỗ trợ */
async function cgmLuu(){if(!S.srv)return false;while(CGM.dang||CGM.vao)await wait(120);if(!await cgmHoTro())return false;
 CGM.dang=true;try{if(CGM.da!==S.srv.da&&!await cgmVao())return false;if(!await cgmGui(true))throw srvErr('Chưa gửi, đang chờ anh/chị chọn cách xử lý','hoi');return await cgmBanDay()}finally{CGM.dang=false;cgmVe()}}

/* --- lời tóm tắt thay đổi --- */
const CGMN={info:'Thông tin công trình',dtn:'Dự toán nhập từ tệp',goc:'Hệ tọa độ',dc:'Địa chất',nkt:'Nhật ký thi công',levels:'Tầng, cao độ',tasks:'Tiến độ',sched:'Tiến độ',tdH:'Tiến độ',tdK:'Tiến độ',bctd:'Báo cáo tiến độ, khối lượng',price:'Đơn giá',codes:'Mã định mức',rates:'Tỷ lệ chi phí',est:'Dự toán',dm:'Định mức',dmLib:'Định mức',docs:'Văn bản, hợp đồng',qlcl:'Chất lượng, nghiệm thu',atld:'An toàn lao động',look:'Kiểu dáng, vật liệu',son:'Màu sơn',cuts:'Mặt cắt',m3d:'Mô hình 3D nhập',under:'Ảnh nền',bg:'Báo giá nhà cung cấp',vt:'Vật tư',matx:'Vật liệu',matp:'Giá vật liệu',kct:'Tính kết cấu',ks:'Tính kết cấu',khb:'Tính hầm, thang, bể',kcau:'Tính cầu',kcsb:'Tính cảng, sân bay',kke:'Tính kè',kad:'Tính áo đường',kds:'Tính đường sắt',tkt:'Thiết kế thép',mong:'Móng',fin:'Hoàn thiện',tc:'Tài chính, kho',ttdt:'Thủ tục đầu tư',hsqt:'Hồ sơ quy trình',pt:'Phong thủy',meas:'Đo bóc trên ảnh',may:'Máy thi công',ct:'Biện pháp thi công',bim:'Hồ sơ BIM',pub:'Thiết lập xuất bản vẽ',ptype:'Loại công trình',stage:'Giai đoạn dự án',canh:'Cảnh quanh công trình',def:'Kích thước mặc định'};
const CGMF={x:'vị trí X',y:'vị trí Y',x1:'điểm đầu X',y1:'điểm đầu Y',x2:'điểm cuối X',y2:'điểm cuối Y',z:'cao độ',th:'bề dày',h:'chiều cao',b:'bề rộng',d:'chiều cao tiết diện',w:'chiều rộng',L:'chiều dài',D:'đường kính',off:'vị trí trên tường',sill:'cao bậu cửa',elev:'cao độ',name:'tên',pts:'đường bao',lv:'tầng',k:'loại',rot:'góc xoay',r0:'góc xoay',owner:'chủ đầu tư',author:'người lập',addr:'địa chỉ',dur:'thời gian (ngày)',start:'ngày bắt đầu',pct:'hoàn thành (%)',crew:'số người',mat:'vật liệu',n:'số lượng',code:'ký hiệu',pred:'việc trước',a:'thuộc tính',c:'màu'};
/* tên chỗ bị sửa, tìm trong các bản dự án D theo thứ tự */
function cgmNoi(p,...D){if(p[0]==='els'&&p[1]){const e=D.map(d=>cgmLay(d,p.slice(0,2))).find(Boolean);if(!e)return'Cấu kiện #'+p[1][1];const l=D.map(d=>(d.levels||[]).find(x=>x.id===e.lv)).find(Boolean);return elLabel(e)+(l?' ('+l.name+')':'')}
 if(Array.isArray(p[1])){const e=D.map(d=>cgmLay(d,p.slice(0,2))).find(Boolean);if(e?.name)return(CGMN[p[0]]||'Số liệu khác')+': '+e.name}return CGMN[p[0]]||'Số liệu khác'}
/* số liệu phần mềm tự tính lại từ tiến độ, không phải người sửa */
const cgmTuTinh=p=>p[0]==='tasks'&&/^(es|ef|ls|lf|tf|ff|cp|crit)$/.test(p[2]);
const cgmTruong=p=>{const s=p.slice(p[0]==='els'||Array.isArray(p[1])?2:1).filter(x=>typeof x==='string');return s.map(x=>CGMF[x]||x).join(', ')};
function cgmTom(ops,A,B,viec){const th={},su={},xo={},k=new Set(),ids=new Set(),SU=new Set();for(const o of ops){if(o.r)continue;const p=o.p;
  if(p[0]==='els'&&Array.isArray(p[1])){const id=p[1][1],e=cgmLay(B,p.slice(0,2))||cgmLay(A,p.slice(0,2))||{};ids.add(id);if(p.length>2){if(!SU.has(id)){SU.add(id);su[e.t]=(su[e.t]||0)+1}}else if('o'in o)xo[e.t]=(xo[e.t]||0)+1;else th[e.t]=(th[e.t]||0)+1}
  else k.add(CGMN[p[0]]||'Số liệu khác')}
 if(ids.size)k.delete('Tiến độ');return{tom:{v:viec.slice(-4),th,su,xo,k:[...k].slice(0,8)},ids:[...ids].slice(0,2000)}}
const cgmTomDoc=t=>{try{const x=JSON.parse(t||'{}');return cgmO(x)?x:{}}catch(e){return{}}};
function cgmTomTxt(t){const d=(o,c)=>{const L=cgmO(o)?Object.entries(o).filter(x=>+x[1]>0):[];return L.length?c+' '+L.slice(0,5).map(([k,n])=>+n+' '+(TYPES[k]||'cấu kiện').toLowerCase()).join(', ')+(L.length>5?'…':''):''};
 const a=[d(t.th,'thêm'),d(t.su,'sửa'),d(t.xo,'xóa')].filter(Boolean),k=Array.isArray(t.k)?t.k.map(String):[];if(k.length)a.push((a.length?'':'sửa ')+k.join(', '));return a.join('; ')||'sửa số liệu'}
const cgmSo=v=>{if(v===undefined)return'(không có)';if(typeof v==='number')return fmt(v,3);if(typeof v==='boolean')return v?'có':'không';if(typeof v==='string')return v.startsWith('data:')?'(ảnh)':v.length>60?v.slice(0,60)+'…':v||'(trống)';if(Array.isArray(v))return v.length+' mục';return'(bảng số liệu)'};

/* --- khôi phục --- */
/* đảo lại đúng một lần thay đổi; chỗ nào đã có người sửa tiếp thì để nguyên */
async function cgmTra(x){const L=cgmDao(JSON.parse((await srv('tdct',{da:CGM.da,rev:x.rev})).du));let lam=0,bo=0;const T=cgmChup();
 for(const o of L){if(cgmTuTinh(o.p))continue;if(o.r){cgmAp1(T,o);continue}if(cgmEq(cgmLay(T,o.p),o.n))continue;if(cgmEq(cgmLay(T,o.p),o.o)&&cgmAp1(T,o))lam++;else bo++}
 if(!lam)return toast(bo?'Các chỗ này đã được sửa tiếp sau đó nên không đảo lại được. Dùng “Đưa dự án về lúc này” nếu cần.':'Thay đổi này đã được đảo lại trước đó.');
 CGM.lon=true;mut(()=>cgmAp(S,cgmDiff(cgmChup(),T)),`Đảo lại thay đổi của ${cgmTenU(x.u,x.ten)} lúc ${cgmGio(x.t)}`);
 toast(`Đã đảo lại ${lam} chỗ${bo?', để nguyên '+bo+' chỗ đã được sửa tiếp sau đó':''}. Bấm Hoàn tác nếu chưa đúng.`);return true}
async function cgmVeLuc(x){const da=CGM.da,t=await cgmTai(da,x.rev);if(cgmG()?.da!==da)return;const L=cgmDiff(cgmChup(),t.d);if(!L.length)return toast('Dự án đang đúng như lúc đó');CGM.lon=true;
 mut(()=>{cgmAp(S,L);if(!S.levels.some(l=>l.id===curLv))curLv=lvSorted()[0].id},`Đưa dự án về lúc ${cgmGio(x.t)}`);cgmHinh();toast('Đã đưa dự án về lúc '+cgmGio(x.t)+'. Các bản sau đó vẫn còn trong lịch sử.');return true}
async function cgmBanSao(x){const t=await cgmTai(CGM.da,x.rev),d=cgmCp(t.d);mut(()=>{S=Object.assign(blank(),m3Take(d));S.info={...S.info,name:(S.info.name+' (bản lúc '+cgmGio(x.t)+')').slice(0,120)};S.nid=1+S.els.reduce((a,e)=>typeof e.id==='number'?Math.max(a,e.id):a,1e3);curLv=lvSorted()[0].id;sel=null},'Đã mở bản sao để xem, tách khỏi dự án chung. Bấm Hoàn tác để quay lại.');fitPlan();if(R)R.fitted=false;return true}
const cgmGio=t=>{const d=new Date(t*1000),p=n=>String(n).padStart(2,'0');return`${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()}`};

/* --- giao diện --- */
function cgmVe(tt){let b=$('cgmBtn');if(!b){b=document.createElement('button');b.id='cgmBtn';b.type='button';b.hidden=true;b.onclick=()=>showCgm();$('userBox').before(b)}
 const g=CGM.da&&cgmG();if(!g){b.hidden=true;b.dataset.h='';return}const K=[...new Map(cgmKhac().map(x=>[x.u,x])).values()];
 const s=CGM.loi==='mang'?['mat','Mất mạng, đang giữ thay đổi trên máy']:CGM.loi?['mat',CGM.loi==='chon'?'Cần mở lại dự án từ máy chủ':CGM.loi]:tt==='gui'?['gui','Đang gửi']:CGM.ban&&S.srv?['gui','Có thay đổi chưa gửi']:['ok',CGM.k==='xem'?'Đang xem, tự cập nhật':'Đã đồng bộ'];
 const h=K.slice(0,4).map(x=>`<i style="background:${cgmMau(x.u)}" title="${esc(cgmTenU(x.u,x.ten))}">${esc(cgmTat(x.ten||x.u))}</i>`).join('')+(K.length>4?`<i>+${K.length-4}</i>`:'')+`<span>${K.length?K.length+1+' người đang mở':CGM.chia.length?'Dự án chung':'Đã đồng bộ'}</span><em class="${s[0]}"></em>`;
 b.hidden=false;b.title=s[1]+(CGM.tin?'. Gần nhất: '+CGM.tin:'')+'. Bấm để xem ai đang làm, lịch sử thay đổi';b.setAttribute('aria-label','Cùng làm: '+s[1]);if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h}}
const cgmTat=s=>{const w=String(s).trim().split(/\s+/);return(w.length>1?w.at(-2)[0]+w.at(-1)[0]:w[0].slice(0,2)).toUpperCase()};
/* khung màu quanh cấu kiện người khác đang chọn, trên mặt bằng */
{const _d=drawPlan;drawPlan=function(){_d();if(!cw||!CGM.da)return;for(const x of cgmKhac()){let v;try{v=JSON.parse(x.vt||'{}')}catch(e){continue}const e=v.s&&v.l===curLv&&elOf(v.s);if(!e)continue;let P=null;
   if(e.host){const h=elOf(e.host);if(h){const q=geo(h),a=ptAt(h,q,e.off-e.w/2),c=ptAt(h,q,e.off+e.w/2);P=[a,c]}}else if(e.x1!=null)P=[[e.x1,e.y1],[e.x2,e.y2]];else if(Array.isArray(e.pts)&&Array.isArray(e.pts[0]))P=e.pts;else if(e.x!=null){const w=Math.max(.3,(+e.b||+e.w||.6)/2),d=Math.max(.3,(+e.d||+e.L||.6)/2);P=[[e.x-w,e.y-d],[e.x+w,e.y+d]]}
   if(!P)continue;const Q=P.map(p=>w2s(p[0],p[1])),x0=Math.min(...Q.map(p=>p[0]))-7,x1=Math.max(...Q.map(p=>p[0]))+7,y0=Math.min(...Q.map(p=>p[1]))-7,y1=Math.max(...Q.map(p=>p[1]))+7,m=cgmMau(x.u),t=cgmTenU(x.u,x.ten);
   cx.save();cx.strokeStyle=m;cx.lineWidth=2;cx.setLineDash([5,3]);cx.strokeRect(x0,y0,x1-x0,y1-y0);cx.setLineDash([]);cx.font="600 11px 'Inter Tight',sans-serif";cx.textAlign='left';cx.textBaseline='alphabetic';const w=cx.measureText(t).width+10;cx.fillStyle=m;cx.fillRect(x0,y0-16,w,16);cx.fillStyle='#fff';cx.fillText(t,x0+5,y0-4);cx.restore()}}}
document.head.insertAdjacentHTML('beforeend',`<style>#cgmBtn{display:flex;align-items:center;gap:6px;background:#ffffff1f;color:#fff;border:1px solid #ffffff55;border-radius:18px;padding:0 10px 0 6px;height:30px;font-weight:600;white-space:nowrap;cursor:pointer}#cgmBtn[hidden]{display:none}
#cgmBtn i,.cgP i{font:700 10px/22px 'Inter Tight',sans-serif;width:22px;height:22px;border-radius:50%;text-align:center;color:#fff;background:#475569;flex:none;display:inline-block}#cgmBtn i+i{margin-left:-10px;box-shadow:0 0 0 2px #0f5a95}#cgmBtn em{width:9px;height:9px;border-radius:50%;background:#22c55e}#cgmBtn em.gui{background:#fbbf24}#cgmBtn em.mat{background:#ef4444}
.cgP{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}.cgP>span{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:14px;padding:3px 10px 3px 4px}
.cgN{font-weight:700;margin:14px 0 4px;padding-top:8px;border-top:1px solid var(--line)}.cgR{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:4px 10px;padding:7px 0;border-bottom:1px solid var(--line);align-items:start}.cgR .g{color:var(--mute);font-variant-numeric:tabular-nums}.cgR .v{color:var(--mute);font-size:12px}.cgR .ct{grid-column:2/-1;overflow-x:auto}.cgR table{width:100%}.cgR td{word-break:break-word}
@media(max-width:900px){.cgR .ct{grid-column:1/-1}#cgmBtn span{display:none}#cgmBtn{padding:0 8px 0 5px}.cgR{grid-template-columns:44px minmax(0,1fr)}.cgR .nut{grid-column:2}}</style>`);
RIB['Tệp'].find(x=>x[0]==='Google Drive')?.[1].push(['cgm','Cùng làm, lịch sử','user']);RO_OK.add('cgm');
{const _a=act;act=function(a){if(a==='cgm')return showCgm();return _a.apply(this,arguments)}}
async function showCgm(loc={}){if(!me)return;if(ACC.mode!=='srv')return modal('Cùng làm một dự án','<p>Mục này dùng trên bản web và bản cài đặt, khi đăng nhập bằng tài khoản trên máy chủ. Bản trên claude.ai không nối được tới máy chủ.</p>');
 const g=cgmG();if(!g||!SRV.tok)return modal('Cùng làm một dự án',`<p>${!SRV.tok?'Đang dùng khi mất mạng. Đăng nhập lại khi có mạng để cùng làm.':'Dự án đang mở chưa ở trên máy chủ. Lưu lên máy chủ rồi chia sẻ cho tài khoản khác, mọi người mở cùng lúc và thấy thay đổi của nhau sau vài giây.'}</p><p>${SRV.tok&&!RO()?'<button class="btn pri" id="cgL">Lưu lên máy chủ</button> ':''}<button class="btn" id="cgM">Mở dự án trên máy chủ</button></p>`),$('cgL')&&($('cgL').onclick=async()=>{await srvSave(false);if(S.srv&&$('cgL'))showCgm()}),void($('cgM').onclick=()=>showSrv());
 modal('Cùng làm: '+(S.info?.name||''),`<div id="cgI" class="note">Đang tải…</div><h3>Lịch sử thay đổi</h3><div class="row" style="gap:6px;align-items:center"><select class="btn" id="cgA" aria-label="Lọc theo người"><option value="">Mọi người</option></select><label class="note" id="cgEw"><input type="checkbox" id="cgE"> Chỉ cấu kiện đang chọn</label></div><div id="cgH" class="note">Đang tải…</div>`,true);
 const I=$('cgI'),H=$('cgH'),da=g.da,e0=elOf(sel);$('cgEw').hidden=!e0;if(e0){$('cgEw').lastChild.textContent=' Chỉ '+elLabel(e0)+' đang chọn';$('cgE').checked=!!loc.el}
 let V=null;async function info(){try{if(!await cgmHoTro()){I.textContent='Máy chủ chưa cập nhật phần cùng làm.';H.textContent='';return false}
   if(CGM.da!==da&&!CGM.vao&&!CGM.dang){CGM.dang=true;try{await cgmVao()}finally{CGM.dang=false}}
   V=await srv('vao',{da,may:CGMK.ma});if(CGM.da===da){CGM.chia=V.chia;CGM.nguoi=V.nguoi;cgmSoRieng(V.so);cgmVe()}if(!I.isConnected)return false;const mo=new Set(V.nguoi.map(x=>x.u)),chu=V.chu.u===me.user,L=[{...V.chu,q:'chu'},...V.chia];
   I.className='';I.innerHTML=`<div class="cgP">${L.map(x=>`<span><i style="background:${cgmMau(x.u)}">${esc(cgmTat(x.ten||x.u))}</i>${esc(cgmTenU(x.u,x.ten))} · ${x.q==='chu'?'người tạo':x.q==='sua'?'được sửa':'chỉ xem'}${mo.has(x.u)?' · <b>đang mở</b>':''}${chu&&x.q!=='chu'?` <button class="btn" data-cgb="${esc(x.u)}">Bỏ</button>`:''}</span>`).join('')}</div>
    ${chu?'<form class="row" id="cgF" style="gap:6px"><input class="btn" name="u" placeholder="Tên tài khoản người cùng làm" required autocomplete="off"><select class="btn" name="q"><option value="sua">Được sửa</option><option value="xem">Chỉ xem</option></select><button class="btn pri">Mời cùng làm</button></form>':''}
    <p class="note">${V.k==='xem'?'Anh/chị có quyền xem, dự án tự cập nhật theo mọi người.':drvAuto()?'Thay đổi của anh/chị tự gửi sau vài giây.':'Đang tắt tự gửi thay đổi. <button class="btn" id="cgT">Bật lại</button>'} Người cùng làm thấy tên tài khoản, lúc đang mở và lịch sử sửa của nhau.</p>`;
   const viec=async o=>{try{await srv('chia',{da,...o});info()}catch(x){toast(x.message)}};I.querySelectorAll('[data-cgb]').forEach(b=>b.onclick=()=>viec({of:b.dataset.cgb,q:''}));
   if($('cgF'))$('cgF').onsubmit=x=>{x.preventDefault();const f=x.target;viec({of:uKey(f.u.value),q:f.q.value})};if($('cgT'))$('cgT').onclick=()=>{lsS('tuna-drv-auto','1');info()};return true}
  catch(x){I.textContent=x.message||String(x);H.textContent='';return false}}
 let truoc=0,ngay='',cu=0;async function ls(them){if(!them){truoc=0;ngay='';H.textContent='Đang tải…'}try{const o={da,truoc,ai:$('cgA').value,el:$('cgE').checked&&e0?String(e0.id):''},r=await srv('ls',o);if(!H.isConnected)return;cu=r.cu;
   if($('cgA').options.length<2)for(const a of r.ai)$('cgA').add(new Option(cgmTenU(a.u,a.ten),a.u));if(!them){H.className='';H.innerHTML=r.ds.length?'':'<p class="note">Chưa có thay đổi nào.</p>'}
   for(const x of r.ds){const t=cgmTomDoc(x.tom),[gi,ng]=cgmGio(x.t).split(' ');if(ng!==ngay){ngay=ng;H.insertAdjacentHTML('beforeend',`<div class="cgN">Ngày ${ng}</div>`)}
    const d=document.createElement('div');d.className='cgR';const sua=V.k!=='xem'&&!RO()&&S.srv,luu=x.kieu==='toan';d.innerHTML=`<span class="g">${gi}</span><div><b style="color:light-dark(${cgmMau(x.u)},#fff)">${esc(cgmTenU(x.u,x.ten))}</b> ${luu?'lưu cả dự án':esc(cgmTomTxt(t))}${t.tr?` <span class="v">(${+t.tr} chỗ trùng người khác, giữ của người này)</span>`:''}${Array.isArray(t.v)&&t.v.length?`<div class="v">${t.v.map(v=>esc(v)).join('<br>')}</div>`:''}</div><div class="nut row" style="gap:4px">${luu?'':'<button class="btn" data-n="ct">Chi tiết</button>'}${sua&&!luu?'<button class="btn" data-n="tra">Đảo lại</button>':''}${x.rev>=cu?`<button class="btn" data-n="sao">Mở bản sao</button>${sua&&x.rev<r.rev?'<button class="btn" data-n="ve">Đưa dự án về lúc này</button>':''}`:''}</div><div class="ct" hidden></div>`;
    d.querySelectorAll('[data-n]').forEach(b=>b.onclick=async()=>{const n=b.dataset.n;if(n==='ct')return ct(x,d.lastElementChild);if(n==='ve'&&b.dataset.cf!=='1'){b.dataset.cf='1';b.textContent='Bấm lần nữa: mọi người cùng về lúc này';return}if(n!=='sao'&&CGM.da!==da)return toast('Đang nối dự án chung, thử lại sau vài giây');if(RO())return roMsg();b.disabled=true;try{if(await({tra:cgmTra,ve:cgmVeLuc,sao:cgmBanSao})[n](x))closeModal()}catch(e){toast(e.message)}b.disabled=false});H.append(d);truoc=x.rev}
   H.querySelector('.cgT')?.remove();if(r.ds.length===60){const b=document.createElement('button');b.className='btn cgT';b.textContent='Xem cũ hơn';b.onclick=()=>{b.remove();ls(true)};H.append(b)}}catch(x){H.textContent=x.message}}
 async function ct(x,o){o.hidden=!o.hidden;if(o.hidden||o.dataset.ok)return;o.textContent='Đang tải…';try{const L=JSON.parse((await srv('tdct',{da,rev:x.rev})).du).filter(q=>!q.r&&!cgmTuTinh(q.p)),D=S,h=L.slice(0,150).map(q=>{const p=q.p,ca=p.length===2&&Array.isArray(p[1]),e=ca&&(q.n||q.o),gia=ca&&p[0]==='els'?{els:[e],levels:S.levels}:ca?{[p[0]]:[e]}:D;return`<tr><td>${esc(cgmNoi(p,gia,D))}</td><td>${ca?('o'in q?'xóa':'thêm mới'):esc(cgmTruong(p))}</td><td>${ca?'':esc(cgmSo(q.o))+' → <b>'+esc(cgmSo(q.n))+'</b>'}</td></tr>`}).join('');
   o.innerHTML=`<table class="tbl"><tbody>${h}</tbody></table>${L.length>150?`<p class="note">Còn ${L.length-150} chỗ nữa.</p>`:''}`;o.dataset.ok='1'}catch(e){o.textContent=e.message}}
 $('cgA').onchange=$('cgE').onchange=()=>ls();if(await info())ls()}
/* ===== hết phần nhiều người cùng làm ===== */
