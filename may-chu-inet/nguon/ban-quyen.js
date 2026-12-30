/* ===== bản quyền theo mã máy (30/12/2026) =====
 Mỗi máy có một mã: bản cài Windows lấy từ phần cứng (W…), trình duyệt tự sinh một lần rồi giữ lại (T…). Mã gửi kèm mọi yêu cầu tới máy chủ;
 máy chủ giới hạn số máy của từng tài khoản và cấp giấy phép có chữ ký để dùng tiếp khi mất mạng.
 Chuỗi tin cậy: khóa chủ (OWNER_PUB) ký xác nhận khóa của máy chủ (cc), khóa máy chủ ký giấy phép (gp). Đổi tên miền hay máy chủ không phải sửa ở đây.
 Máy không bao giờ có mạng: chủ ký thẳng mã kích hoạt cho đúng mã máy và tài khoản đó (kh). */
/* true: dùng khi mất mạng luôn phải có giấy phép. Chỉ đổi sang true sau khi chủ đã bật bản quyền trên máy chủ thật và máy của khách đã vào mạng nhận giấy phép. */
const BQ_BUOC=false;
const BQ={tt:null,nhac:''};
const BQC='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const bqKt=s=>BQC[[...s].reduce((a,c,i)=>(a*31+c.charCodeAt(0)+i)%1021,7)%32];
/* mã 16 ký tự: loại máy, 14 ký tự băm, 1 ký tự kiểm tra để bắt lỗi đọc nhầm qua điện thoại */
async function bqBam(loai,goc){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',enc8('tuna-may|'+goc)));let b='';for(const x of h.slice(0,9))b+=x.toString(2).padStart(8,'0');let s=loai;for(let i=0;i<14;i++)s+=BQC[parseInt(b.slice(i*5,i*5+5),2)];return s+bqKt(s)}
const bqHien=m=>String(m||'').replace(/(.{4})(?=.)/g,'$1-');
const bqDocMa=s=>{const m=String(s||'').toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');return /^[TW][0-9A-Z]{15}$/.test(m)&&bqKt(m.slice(0,15))===m[15]?m:''};
/* số riêng của trình duyệt, giữ ở hai nơi để xóa một nơi vẫn còn */
function bqKho(v){return new Promise(ok=>{try{const r=indexedDB.open('tuna-may',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>ok('');r.onsuccess=()=>{const d=r.result;try{const t=d.transaction('k',v?'readwrite':'readonly'),q=v?t.objectStore('k').put(v,'may'):t.objectStore('k').get('may');t.oncomplete=()=>{d.close();ok(v||q.result||'')};t.onabort=t.onerror=()=>{d.close();ok('')}}catch(e){d.close();ok('')}}}catch(e){ok('')}})}
let bqMaP=null;const bqMa=()=>bqMaP||(bqMaP=(async()=>{
 const K=window.go?.main?.Khung;if(K?.MaMay)try{return await bqBam('W',await K.MaMay())}catch(e){console.warn('Không đọc được mã phần cứng:',e)}
 const a=await Promise.race([bqKho(),wait(3000,'')]),b=lsG('tuna-may','');const s=a||b||rnd();if(s!==a)bqKho(s);if(s!==b)lsS('tuna-may',s);return bqBam('T',s)})());
const bqTen=()=>{const u=navigator.userAgent,h=/Windows/.test(u)?'Windows':/Android/.test(u)?'Android':/iPhone|iPad/.test(u)?'iPhone, iPad':/Mac OS/.test(u)?'máy Mac':/Linux/.test(u)?'Linux':'máy khác';
 return window.go?.main?.Khung?'Bản cài đặt trên '+h:(/Edg\//.test(u)?'Edge':/OPR\//.test(u)?'Opera':/Firefox\//.test(u)?'Firefox':/Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'Trình duyệt')+' trên '+h};
/* srv() gọi mỗi lần có trả lời: j.bq không có = máy chủ bản cũ, null = chủ chưa bật */
function bqNhan(j){if(j.bq===undefined||!j.tk)return;BQ.tt=j.bq;lsS('tuna-bq-gp:'+j.tk.id,j.bq?JSON.stringify({gp:j.bq.gp,cc:j.bq.cc}):null)}
/* vặn lùi đồng hồ máy để kéo dài hạn thì không dùng được khi mất mạng */
function bqGio(){const t=Date.now(),m=+lsG('tuna-bq-gio','0')||0;if(t>m)lsS('tuna-bq-gio',String(t));return t>m-864e5}
const bqKiem=async(k,ky,nd)=>crypto.subtle.verify(ES,await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:k.x,y:k.y,ext:true},EC,false,['verify']),ub64(ky),enc8(nd));
async function bqGp(u){try{const{gp,cc}=JSON.parse(lsG('tuna-bq-gp:'+u,'null'))||{};if(!gp||!cc||!PUB())return null;const[p,s]=gp.split('.');
  if(!await bqKiem(PUB(),cc.ky,`tuna-mc1|${cc.x}|${cc.y}`)||!await bqKiem(cc,s,p))return null;
  const g=JSON.parse(new TextDecoder().decode(ub64(p))),t=Date.now()/1000;return g.u===u&&g.ma===await bqMa()&&t>g.t-3600&&t<g.den?g:null}catch(e){return null}}
/* mã kích hoạt: "<hạn>.<chữ ký>", chủ ký trên "tuna-kh1|mã máy|tài khoản|hạn" */
const bqKhKy=async(d,ma,u,han)=>han+'.'+b64u(new Uint8Array(await crypto.subtle.sign(ES,await ownerPriv(d),enc8(`tuna-kh1|${ma}|${u}|${han}`))));
async function bqKh(u,c=lsG('tuna-bq-kh:'+u,'')){try{const m=String(c||'').replace(/\s+/g,'').match(/^(0|\d{8})\.([A-Za-z0-9_-]{86})$/);return m&&PUB()&&await bqKiem(PUB(),m[2],`tuna-kh1|${await bqMa()}|${u}|${m[1]}`)?m[1]:null}catch(e){return null}}
/* tài khoản được dùng khi không có mạng, kèm đúng quyền; null = không được */
async function bqOff(o){if(!o?.a)return null;const u=o.a.id;if(!bqGio())return null;
 const h=await bqKh(u);if(h&&(h==='0'||h>=today8()))return{...o.a,role:'editor',exp:h,hethan:false,kh:true};
 const gp=lsG('tuna-bq-gp:'+u,'');if(gp||BQ_BUOC){const g=await bqGp(u);return g?offRole({...o.a,role:g.vt==='chu'?'owner':'editor',exp:g.han,hethan:false}):null}
 if(h)return{...o.a,role:'viewer',exp:h,hethan:true,kh:true};
 return offOK(o)?offRole(o.a):null}
/* --- tình trạng trên màn hình --- */
const bqLoi=()=>({thieu:'Bản phần mềm đang mở đã cũ, cần tải lại hoặc cập nhật',het:'Tài khoản đã dùng đủ '+(BQ.tt?.so||'')+' máy, máy này chỉ xem được',chan:'Máy này đã bị chủ phần mềm chặn'})[BQ.tt?.may]||'';
const bqCon=a=>/^\d{8}$/.test(a?.exp||'')?Math.round((Date.parse(a.exp.replace(/(\d{4})(\d\d)(\d\d)/,'$1-$2-$3'))-Date.parse(today()))/864e5):null;
function bqNut(){if(!me||ACC.mode!=='srv')return;const l=RO()&&bqLoi();if(l){$('userBox').textContent=(me.acc.name||me.user)+' · chỉ xem';$('roBtn').textContent=({het:'🔒 Quá số máy',chan:'🔒 Máy bị chặn'})[BQ.tt.may]||'🔒 Bản cũ';$('roBtn').dataset.bq='1'}else if($('roBtn').dataset.bq){delete $('roBtn').dataset.bq;$('roBtn').textContent='🔒 Chỉ xem'}
 const k=me.user+'|'+(l||'');if(l&&BQ.nhac!==k){BQ.nhac=k;toast(l+'. Bấm nút có hình khóa ở góc trên để xử lý.')}else if(!l)BQ.nhac=''}
async function bqVao(){if(!me||ACC.mode!=='srv')return;bqNut();const n=bqCon(me.acc);
 if(me.role==='editor'&&!me.acc.thu&&n!=null&&n<=15){const t='Bản quyền còn '+n+' ngày (đến hết '+d8(me.acc.exp)+'). Vào Tệp > Bản quyền, mã máy để gửi yêu cầu gia hạn.';log(t,'warn');toast(t)}
 if(me.role==='owner'&&SRV.tok)try{const x=(await srv('bqds')).ds.filter(a=>a.xin);if(x.length&&me){const t=x.length+' tài khoản đang chờ gia hạn: '+x.slice(0,3).map(a=>a.id).join(', ')+(x.length>3?'…':'')+'. Vào Tệp > Bản quyền, mã máy để xử lý.';log(t,'warn');toast(t)}}catch(e){}}
{const _s=srvApply;srvApply=function(a){_s(a);bqNut()};const _u=unlock;unlock=async function(a){await _u(a);if(me)bqVao()};const _r=roMsg;roMsg=function(){const l=ACC.mode==='srv'&&bqLoi();if(!l)return _r();const n=Date.now();if(n-roT<1500)return;roT=n;toast(l+'.')};
 const _p=showApprove;showApprove=function(){return ACC.mode==='srv'&&bqLoi()?showBanQuyen():_p()};const _o=srvOut;srvOut=function(){_o();BQ.tt=null}}
setInterval(bqGio,600000);
const bqTg=t=>t?new Date(t*1000).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const bqThang=(cl='',bo)=>`<select class="btn" ${cl}><option value="1">1 tháng</option><option value="6">6 tháng</option><option value="12" selected>12 tháng</option><option value="24">24 tháng</option>${bo?'':'<option value="0">Không thời hạn</option>'}</select>`;
const bqChep=(b,t)=>b.onclick=()=>{const p=navigator.clipboard?.writeText(t);p?p.then(()=>toast('Đã chép'),()=>toast('Bôi đen rồi chép')):toast('Bôi đen rồi chép')};
const bqMayHtml=m=>`<p>Mã máy này: <b style="font-family:monospace;font-size:17px;user-select:all">${bqHien(m)}</b> <button type="button" class="btn" id="bqCp" style="color:#10202e">Chép</button></p>`;
const bqForm=(id,fn)=>{const f=$(id);if(f)f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button:not([type=button])');b.disabled=true;try{await fn(f)}catch(x){toast(x.message||String(x))}finally{b.disabled=false}}};
/* --- mục Bản quyền, mã máy --- */
async function showBanQuyen(){if(!me)return;if(ACC.mode!=='srv')return modal('Bản quyền, mã máy','<p>Mục này dùng ở bản web và bản cài đặt trên máy tính.</p>');
 const m=await bqMa();if(isOwnerMe())return bqChu(m);const a=me.acc,n=bqCon(a),l=bqLoi();
 modal('Bản quyền, mã máy',`${bqMayHtml(m)}<p>Tình trạng: <b>${esc(l||(me.role==='editor'?'có bản quyền, hạn '+d8(a.exp)+(n!=null?' (còn '+n+' ngày)':''):a.hethan?'đã hết hạn ngày '+d8(a.exp):'chưa được cấp bản quyền'))}</b>. <button class="btn" id="bqKl">Kiểm tra lại</button></p>
 <div id="bqL" class="note">Đang hỏi máy chủ…</div>
 <h3>Kích hoạt không cần mạng</h3><p class="note">Dùng khi máy không nối mạng được. Gửi mã máy và tên tài khoản <b>${esc(me.user)}</b> cho chủ phần mềm để nhận mã kích hoạt.</p><form id="bqKf" class="row"><input class="btn" name="c" placeholder="Mã kích hoạt" autocomplete="off" required style="flex:1;min-width:240px"><button class="btn pri">Kích hoạt</button></form>`,true);
 bqChep($('bqCp'),bqHien(m));$('bqKl').onclick=async()=>{await srvCheck();if(me){toast('Đã kiểm tra lại');showBanQuyen()}};
 bqForm('bqKf',async f=>{const c=f.c.value.replace(/\s+/g,''),h=await bqKh(me.user,c);if(!h)throw'Mã kích hoạt không đúng, hoặc không dành cho máy và tài khoản này';if(h!=='0'&&h<today8())throw'Mã kích hoạt đã hết hạn ngày '+d8(h);
  lsS('tuna-bq-kh:'+me.user,c);if(!SRV.tok){const b=await bqOff(offG(me.user));if(b)srvApply(b)}toast('Đã nhận mã kích hoạt, dùng khi không có mạng'+(h==='0'?'':' đến hết '+d8(h)));showBanQuyen()});
 const L=$('bqL');async function tai(){let r;try{if(!SRV.tok)throw new Error('Đang dùng khi không có mạng. Có mạng thì đăng nhập lại để xem danh sách máy và gửi yêu cầu gia hạn.');r=await srv('bqtoi')}catch(e){L.textContent=e.message;return}
  L.innerHTML=`${r.bat?`<h3>Máy đang dùng (${r.ds.filter(x=>!x.tt).length}/${r.so})</h3>${r.ds.length?`<table class="tbl"><thead><tr><th>Máy</th><th>Mã máy</th><th>Dùng gần nhất</th><th></th></tr></thead><tbody>${r.ds.map(x=>`<tr><td>${esc(x.ten)}${x.ma===m?' <b>(máy này)</b>':''}</td><td style="font-family:monospace">${bqHien(esc(x.ma))}</td><td>${bqTg(x.cuoi)}</td><td>${x.tt?'Bị chặn':x.ma===m?'':`<button class="btn" data-go="${esc(x.ma)}">Gỡ máy này</button>`}</td></tr>`).join('')}</tbody></table>`:''}<p class="note">Đổi máy mới thì gỡ máy cũ ở đây, mỗi 30 ngày tự gỡ được 3 máy.</p>`:''}
  <h3>Gia hạn trực tuyến</h3>${r.xin?`<p>Đã gửi yêu cầu ${r.xin.thang} tháng lúc ${bqTg(r.xin.t)}. Chủ phần mềm xác nhận xong thì hạn mới tự cập nhật, không phải cài lại.</p>`:''}<form id="bqX" class="row" style="gap:6px">${bqThang('name="t"',true)}<button class="btn ${r.xin?'':'pri'}">${r.xin?'Gửi lại yêu cầu':'Gửi yêu cầu gia hạn'}</button></form>`;
  L.querySelectorAll('[data-go]').forEach(b=>b.onclick=async()=>{if(b.dataset.cf!=='1'){b.dataset.cf='1';b.textContent='Bấm lần nữa để gỡ';return}try{await srv('bqgo',{ma:b.dataset.go});await srvCheck();toast('Đã gỡ máy');if(me)showBanQuyen()}catch(e){toast(e.message)}});
  bqForm('bqX',async f=>{await srv('bqxin',{thang:+f.t.value});toast('Đã gửi yêu cầu gia hạn');tai()})}
 tai()}
/* phần của chủ */
function bqChu(m){modal('Bản quyền theo máy',`<div id="bqL" class="note">Đang tải…</div>
 <h3>Cấp mã kích hoạt cho máy không có mạng</h3><p class="note">Khách đọc mã máy ở màn hình đăng nhập, mục “Kích hoạt không cần mạng”. Mã kích hoạt chỉ chạy trên đúng máy và tài khoản đó, không thu hồi được trước hạn nên không nên cấp quá dài.</p>
 <form id="bqC" class="row" style="gap:6px"><input class="btn" name="m" placeholder="Mã máy (16 ký tự)" required autocomplete="off" style="min-width:210px"><input class="btn" name="u" placeholder="Tên tài khoản" required autocomplete="off">${bqThang('name="t"')}<input class="btn" name="k" type="password" placeholder="Mã chủ (43 ký tự)" autocomplete="off" ${OKEY?'hidden':'required'}><button class="btn pri">Cấp mã</button></form><div id="bqCo"></div>
 <p class="note">Mã máy đang mở: ${bqHien(m)}. Tài khoản chủ không bị giới hạn số máy.</p>`,true);
 const khoa=async v=>{const k=OKEY||v.trim();if(!await checkOwnerKey(k))throw'Mã chủ không đúng';return OKEY=k};
 bqForm('bqC',async f=>{const ma=bqDocMa(f.m.value),u=uKey(f.u.value);if(!ma)throw'Mã máy chưa đúng, kiểm tra lại từng ký tự';if(!u)throw'Nhập tên tài khoản';const k=await khoa(f.k.value);f.k.hidden=true;f.k.required=false;f.k.value='';
  let han='0';if(+f.t.value){const d=new Date(),n=d.getDate();d.setMonth(d.getMonth()+ +f.t.value);if(d.getDate()!==n)d.setDate(0);han=iso(d).replace(/-/g,'')}
  const c=await bqKhKy(k,ma,u,han);$('bqCo').innerHTML=`<p>Mã kích hoạt cho <b>${esc(u)}</b>, máy ${bqHien(ma)}, hạn ${esc(d8(han))}:</p><textarea class="btn" readonly rows="2" style="width:100%;font-family:monospace">${esc(c)}</textarea><p><button type="button" class="btn" id="bqCc">Chép mã</button></p>`;bqChep($('bqCc'),c);
  if(SRV.tok)srv('bqcap',{of:u,ma,han}).catch(()=>{})});
 const L=$('bqL');let loc='',mo='';
 async function tai(){let r;try{r=await srv('bqds')}catch(e){L.textContent=e.ma==='quyen'?'Máy chủ chưa có phần bản quyền. Chạy lại cai-dat.sh trên máy chủ để cập nhật.':e.message;return}
  L.innerHTML=`<form id="bqD" class="row" style="gap:8px;align-items:center"><label><input type="checkbox" name="b" ${r.bat?'checked':''}> <b>Bật bản quyền theo máy</b></label><label>Mỗi tài khoản <input class="btn" name="s" type="number" min="1" max="50" value="${+r.so}" style="width:64px" required> máy</label><label>Mất mạng dùng tiếp <input class="btn" name="n" type="number" min="1" max="90" value="${+r.ngoai}" style="width:64px" required> ngày</label>${r.cc||OKEY?'':'<input class="btn" name="k" type="password" placeholder="Mã chủ (43 ký tự)" autocomplete="off">'}<button class="btn pri">Lưu</button></form>
  <p class="note">${r.bat?'Đang bật.':'Đang tắt, mọi tài khoản dùng như trước.'+(r.cc?'':' Lần bật đầu cần mã chủ để xác nhận khóa của máy chủ.')} Máy đầu tiên khách đăng nhập tự được ghi vào, đủ số máy thì máy sau chỉ xem được.</p>
  <h3>Tài khoản</h3><input class="btn" id="bqF" placeholder="Tìm tên, tài khoản, điện thoại" value="${esc(loc)}" style="width:100%;max-width:340px"><table class="tbl"><thead><tr><th>Tài khoản</th><th>Hạn dùng</th><th>Số máy</th><th>Gia hạn</th><th></th></tr></thead><tbody>${r.ds.map((x,i)=>`<tr data-r="${i}"><td><b>${esc(x.id)}</b><br>${esc(x.ten)}${x.lh?'<br>'+esc(x.lh):''}</td><td>${x.khoa?'Bị khóa':x.q==='nd'?esc(d8(x.han)):x.vt==='nd'?'Hết hạn '+esc(d8(x.han)):'Chờ duyệt'}</td>
   <td>${+x.may} / <input class="btn" data-so type="number" min="1" max="50" value="${x.rieng==null?'':+x.rieng}" placeholder="${+r.so}" title="Số máy riêng cho tài khoản này, để trống là theo mức chung" style="width:60px"></td>
   <td>${x.xin?`<b>Xin ${+x.xin.thang} tháng</b>, ${bqTg(x.xin.t)}<br>`:''}<div class="row" style="gap:4px">${bqThang('data-th').replace(/ selected/,'').replace(`value="${x.xin?+x.xin.thang:12}"`,'$& selected')}<button class="btn ${x.xin?'pri':''}" data-gh>${x.q==='nd'?'Gia hạn':'Duyệt'}</button></div></td><td><button class="btn" data-ds>Xem máy</button></td></tr><tr hidden data-c="${i}"><td colspan="5"></td></tr>`).join('')}</tbody></table>`;
  const F=$('bqF'),O=t=>r.ds[+t.closest('tr').dataset.r],viec=async(op,o,ok)=>{try{await srv(op,o);toast(ok);await tai()}catch(e){toast(e.message)}};
  F.oninput=()=>{loc=F.value;const k=norm(loc);L.querySelectorAll('[data-r]').forEach(t=>{const x=r.ds[+t.dataset.r];t.hidden=!!k&&!norm(x.id+' '+x.ten+' '+x.lh).includes(k);if(t.hidden)t.nextElementSibling.hidden=true})};F.oninput();
  bqForm('bqD',async f=>{let ky='';if(f.b.checked&&!r.cc){const k=await khoa(f.k?.value||'');ky=b64u(new Uint8Array(await crypto.subtle.sign(ES,await ownerPriv(k),enc8(`tuna-mc1|${r.khoa.x}|${r.khoa.y}`))))}
   await srv('bqdat',{bat:f.b.checked,so:+f.s.value,ngoai:+f.n.value,...(ky?{ky}:{})});toast(f.b.checked?'Đã bật bản quyền theo máy':'Đã lưu, bản quyền theo máy đang tắt');tai()});
  L.querySelectorAll('[data-so]').forEach(b=>b.onchange=()=>viec('bqquan',{of:O(b).id,viec:'so',so:+b.value||0},'Đã đặt số máy cho '+O(b).id));
  L.querySelectorAll('[data-gh]').forEach(b=>b.onclick=()=>{b.disabled=true;const x=O(b);viec('quanly',{of:x.id,viec:'duyet',thang:+b.parentNode.querySelector('[data-th]').value},'Đã gia hạn cho '+x.id).finally(()=>b.disabled=false)});
  const may=async i=>{const x=r.ds[i],t=L.querySelector(`[data-c="${i}"]`),td=t.firstElementChild;t.hidden=false;mo=x.id;td.textContent='Đang tải…';let d;try{d=(await srv('bqmay',{of:x.id})).ds}catch(e){td.textContent=e.message;return}
   td.innerHTML=d.length?`<table class="tbl"><tbody>${d.map(y=>`<tr><td>${esc(y.ten)}</td><td style="font-family:monospace">${bqHien(esc(y.ma))}</td><td>${bqTg(y.cuoi)}</td><td>${['Đang dùng','Đã gỡ','Bị chặn'][y.tt]}</td><td data-m="${esc(y.ma)}">${y.tt===0?'<button class="btn" data-v="go">Gỡ</button> ':''}${y.tt===2?'<button class="btn" data-v="bochan">Bỏ chặn</button>':'<button class="btn" data-v="chan">Chặn</button>'}</td></tr>`).join('')}</tbody></table>`:'Chưa có máy nào.';
   td.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>viec('bqquan',{of:x.id,viec:b.dataset.v,ma:b.parentNode.dataset.m},'Đã cập nhật máy của '+x.id))};
  L.querySelectorAll('[data-ds]').forEach(b=>b.onclick=()=>{const i=+b.closest('tr').dataset.r,t=L.querySelector(`[data-c="${i}"]`);if(t.hidden)may(i);else{t.hidden=true;mo=''}});
  const i=r.ds.findIndex(x=>x.id===mo);if(i>=0)may(i)}
 tai()}
/* --- màn hình đăng nhập: kích hoạt máy không có mạng --- */
{const _t=srvLoginText;srvLoginText=function(){_t();if(ACC.mode!=='srv'||$('bqLg'))return;const d=document.createElement('div');d.id='bqLg';d.className='small';d.innerHTML='<a href="#" style="color:#8fd0ff">Kích hoạt không cần mạng, xem mã máy</a><div id="bqLf" hidden></div>';$('llegal').before(d);
 d.firstChild.onclick=async e=>{e.preventDefault();const F=$('bqLf');if(!F.hidden){F.hidden=true;return}const m=await bqMa();F.hidden=false;
  F.innerHTML=bqMayHtml(m)+'<p>Gửi mã máy và tên tài khoản muốn dùng cho chủ phần mềm để nhận mã kích hoạt. Sau đó điền tài khoản, mật khẩu tự đặt ở trên, dán mã vào đây.</p><input id="bqLc" placeholder="Mã kích hoạt" autocomplete="off" spellcheck="false"><button type="button" class="btn" id="bqLb" style="margin-top:8px;color:#10202e">Kích hoạt máy này</button>';bqChep($('bqCp'),bqHien(m));
  $('bqLb').onclick=async()=>{const err=$('lerr'),u=uKey($('luser').value),p=$('lpass').value,c=$('bqLc').value.replace(/\s+/g,'');err.textContent='';$('bqLb').disabled=true;try{
   if(!u)throw'Nhập tên tài khoản';if(p.length<6)throw'Mật khẩu cần ít nhất 6 ký tự';const h=await bqKh(u,c);if(!h)throw'Mã kích hoạt không đúng, hoặc không dành cho máy và tài khoản này';if(h!=='0'&&h<today8())throw'Mã kích hoạt đã hết hạn ngày '+d8(h);
   if(!bqGio())throw'Đồng hồ máy đang chạy lùi, chỉnh lại ngày giờ rồi thử lại';
   const key=await srvKey(u,p),s=rnd();lsS('tuna-bq-kh:'+u,c);offS({id:u,user:u,name:offG(u)?.a?.name||u,role:'editor',exp:h,srv:true},{s,h:await pbk(key,s)});
   SRV.tok='';const a=await bqOff(offG(u));if(!a)throw'Trình duyệt không cho lưu dữ liệu trên máy này';ACC.list=[a];await unlock(a);if(me)toast('Đã kích hoạt máy này'+(h==='0'?'':', dùng đến hết '+d8(h)))}catch(x){err.textContent=String(x.message||x)}finally{$('bqLb').disabled=false}}}}}
{const g=RIB['Tệp'].find(x=>x[0]==='Người dùng');if(g)g[1].splice(1,0,['banquyen','Bản quyền, mã máy','user'])}
RO_OK.add('banquyen');{const _a=act;act=function(a){return a==='banquyen'?showBanQuyen():_a.apply(this,arguments)}}
