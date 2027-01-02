/* ===== máy chủ tài khoản và dự án (iNET, 23/12/2026) =====
 SRV_URL rỗng thì phần mềm chạy như cũ (tài khoản trên từng máy, kho Google Drive). Có địa chỉ thì bản web và bản cài đặt dùng tài khoản chung:
 chủ duyệt, gia hạn, khóa từ xa; dự án lưu trên máy chủ, chia sẻ được cho người khác. Bản claude.ai chặn kết nối ra ngoài nên giữ kho riêng của nó.
 Mã phía máy chủ: thư mục may-chu-inet trong kho mã. */
const SRV_URL='';
const SRVK='tuna-srv-tok',SRV_OFF=7; /* số ngày được dùng tiếp khi mất mạng, tính từ lần kiểm tra quyền gần nhất */
const SRV={tok:'',at:0,last:'',lastDa:0,warned:'',n:0};
const srvUrl=()=>{const u=lsG('tuna-srv-url','')||SRV_URL;return /^https:\/\/|^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(u)?u:''};
const ssG=k=>{try{return sessionStorage.getItem(k)||''}catch(e){return''}},ssS=(k,v)=>{try{v?sessionStorage.setItem(k,v):sessionStorage.removeItem(k)}catch(e){}};
const srvKey=(u,p)=>pbk(p,'tuna-srv|'+uKey(u));
const srvErr=(m,ma,j)=>Object.assign(new Error(m),{ma},j);
async function srv(op,o={}){let r,j;try{r=await fetch(srvUrl(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({op,...(SRV.tok?{token:SRV.tok}:{}),...o})})}catch(e){throw srvErr('Không nối được tới máy chủ. Kiểm tra mạng rồi thử lại.','mang')}
 try{j=await r.json()}catch(e){throw srvErr(r.status===413?'Dự án quá lớn, máy chủ không nhận':'Máy chủ đang bận hoặc bảo trì, thử lại sau ít phút','mang')}
 if(!j.ok)throw srvErr(j.loi||'Máy chủ báo lỗi',j.ma,{j});return j}
const srvAcc=t=>({id:t.id,user:t.id,name:t.ten,lh:t.lh,role:{chu:'owner',nd:'editor'}[t.vt]||'viewer',exp:t.han,hethan:!!t.hethan,thu:!!t.thu,muon:t.muon||'',created:String(t.tao||'').slice(0,10),consent:t.dongy||null,srv:true});
/* bản ghi ngoại tuyến: đăng nhập được khi mất mạng trong SRV_OFF ngày, chỉ trên máy đã đăng nhập trước đó */
const offG=u=>{try{return JSON.parse(lsG('tuna-srv-off:'+u,'null'))}catch(e){return null}};
function offS(a,extra){const o={...(offG(a.id)||{}),...extra,a,at:Date.now()};lsS('tuna-srv-off:'+a.id,JSON.stringify(o))}
const offOK=o=>!!o&&Date.now()-o.at<SRV_OFF*864e5&&Date.now()>=o.at-3e5;
const offRole=a=>a.role==='editor'&&a.exp&&a.exp!=='0'&&a.exp<today8()?{...a,role:'viewer',hethan:true}:a;
async function srvLoad(){ACC={mode:'srv',list:[]};SRV.tok=ssG(SRVK);
 const g=RIB['Tệp'].find(x=>x[0]==='Google Drive');if(g){g[0]='Máy chủ';g[1].forEach(b=>b[1]={drvsave:'Lưu lên máy chủ',drvopen:'Mở từ máy chủ',drv:'Dự án trên máy chủ'}[b[0]]||b[1])}
 document.querySelectorAll('#lcDrv+span,#lgDrv+span').forEach(s=>s.textContent='Tùy chọn: đồng ý lưu dự án lên máy chủ của Bên cung cấp khi tôi bấm Lưu lên máy chủ.');
 thuHoi();if(!SRV.tok)return;
 try{const a=srvAcc((await srv('toi')).tk);SRV.at=Date.now();offS(a);ACC.list=[a]}
 catch(e){const o=e.ma==='mang'&&offG(ssG('tuna-me'));if(offOK(o))ACC.list=[offRole(o.a)];else{SRV.tok='';if(e.ma!=='mang')ssS(SRVK,'')}}}
function srvLoginText(){if(ACC.mode!=='srv')return;$('llhW').hidden=LM!=='reg';
 if(SRV.thu){document.querySelector('#ltabs [data-lm="reg"]').textContent='Dùng thử';if(LM==='reg')$('lgo').textContent='Dùng thử miễn phí '+SRV.thu+' ngày'}
 document.querySelector('#llhW label').textContent='Điện thoại hoặc email'+(SRV.thu?'':' (không bắt buộc)');
 $('lhint').textContent=LM==='reg'?'Tài khoản tạo trên máy chủ, dùng được ở mọi máy. '+(SRV.thu?'Dùng thử miễn phí '+SRV.thu+' ngày, đủ chức năng, bản xuất ra có dấu “BẢN DÙNG THỬ”. Hết hạn thì chuyển sang chỉ xem, không tự tính phí.':'Chủ phần mềm duyệt xong mới được thao tác.'):LM==='own'?'Nhập mã chủ (43 ký tự) để tạo tài khoản chủ, hoặc đặt lại mật khẩu tài khoản chủ khi quên.':'';
 $('lnote').textContent='Tài khoản dùng chung trên máy chủ của phần mềm.'+(LM==='in'&&localList().some(a=>!a.srv)?' Tài khoản tạo trên máy này trước đây cần đăng ký lại một lần; giữ nguyên tên tài khoản thì dự án trên máy vẫn còn.':'')}
async function srvSubmit(){const u=uKey($('luser').value),p=$('lpass').value,err=$('lerr');err.textContent='';
 if(!crypto?.subtle){err.textContent='Trình duyệt không hỗ trợ mã hóa mật khẩu';return}
 if(!u){err.textContent='Nhập tên tài khoản (chữ, số)';return}
 $('lgo').disabled=true;try{
  const may=(navigator.userAgentData?.platform||navigator.platform||'').slice(0,60);let j;
  if(LM!=='in'){if(!legalFormOK()){$('lcons').scrollIntoView({block:'nearest'});throw'Anh/chị cần đánh dấu đồng ý Điều khoản sử dụng và Chính sách bảo vệ dữ liệu cá nhân'}
   if(p.length<6)throw'Mật khẩu cần ít nhất 6 ký tự';if(p!==$('lpass2').value)throw'Hai lần nhập mật khẩu chưa khớp'}
  if(LM==='reg'&&SRV.thu&&!$('llh').value.trim()){$('llh').focus();throw'Nhập điện thoại hoặc email để nhận bản dùng thử'}
  const key=await srvKey(u,p),ten=$('lname').value.trim();SRV.tok='';
  if(LM==='reg'){const dongy={...LEGAL_PEND,v:LEGAL_V,t:new Date().toISOString()};j=await srv('dangky',{u,key,ten,lh:$('llh').value.trim(),dongy,may,thu:!!SRV.thu})}
  else if(LM==='own'){const d=$('lkey').value.trim();if(!await checkOwnerKey(d)){await wait(600);throw'Mã chủ không đúng'}
   const n=(await srv('thach')).n,s=await crypto.subtle.sign(ES,await ownerPriv(d),enc8(`tuna-chu|${n}|${u}|${key}`));
   j=await srv('nhanchu',{u,key,ten,n,ky:b64u(new Uint8Array(s)),may});OKEY=d;$('lkey').value=''}
  else try{j=await srv('dangnhap',{u,key,may})}catch(e){if(e.ma!=='mang')throw e;const o=offG(u);
   if(!offOK(o)||!o.h||await pbk(key,o.s)!==o.h)throw e;
   const a=offRole(o.a);ACC.list=[a];await unlock(a);if(me)toast('Đang mất mạng: dùng tạm quyền đã kiểm tra lần trước. Có mạng thì đăng nhập lại để lưu lên máy chủ.');return}
  const a=srvAcc(j.tk),s=rnd();SRV.tok=j.token;SRV.at=Date.now();offS(a,{s,h:await pbk(key,s)});ACC.list=[a];
  await unlock(a);if(!me){srvOut();return}
  ssS(SRVK,SRV.tok);
  if(LM==='reg'){toast(a.thu?'Đã mở bản dùng thử, dùng đến hết ngày '+d8(a.exp)+'.':(j.thulap?'Số điện thoại hoặc email này đã dùng thử trước đây. ':'Đã đăng ký. ')+'Tài khoản đang ở chế độ chỉ xem, chờ chủ phần mềm duyệt.');const c=codes()[u];if(c)srvCode(c).catch(()=>{})}
  if(a.role==='owner')srvUsers().catch(()=>{})
 }catch(x){err.textContent=String(x.message||x)}finally{$('lgo').disabled=false}}
function srvOut(){if(ACC.mode!=='srv')return;cgmRoi();if(SRV.tok)srv('thoat').catch(()=>{});SRV.tok='';SRV.last='';SRV.lastDa=0;SRV.warned='';ssS(SRVK,'');ACC.list=[]}
/* áp quyền mới do máy chủ báo về */
function srvApply(a){if(!me)return;const old=me.role,thu0=me.acc.thu;const i=ACC.list.findIndex(x=>x.id===a.id);if(i<0)ACC.list.push(a);else ACC.list[i]=a;me.acc=a;me.role=a.role;
 $('userBox').textContent=(a.name||a.user)+' · '+srvTT(a);thuNut();
 if(old===a.role&&thu0&&!a.thu&&a.role==='editor')toast('Tài khoản đã chuyển sang bản đầy đủ, bản xuất không còn dấu dùng thử.');
 if(old!==a.role){applyRO();toast(a.role==='viewer'?a.thu?'Đã hết thời gian dùng thử, tài khoản chuyển sang chỉ xem. Dự án vẫn được giữ.':'Tài khoản chuyển sang chế độ chỉ xem'+(a.hethan?' vì đã hết hạn':'')+'. Liên hệ chủ phần mềm.':'Tài khoản đã được duyệt, dùng được các thanh công cụ.')}}
const srvTT=a=>a.role==='owner'?'chủ phần mềm':a.role==='editor'?a.thu?'dùng thử':'được thao tác':a.hethan?a.thu?'hết dùng thử, chỉ xem':'hết hạn, chỉ xem':'chỉ xem, chờ duyệt';
async function srvCheck(){if(ACC.mode!=='srv'||!me||locked)return;
 if(!SRV.tok){const o=offG(me.user);if(!offOK(o))srvApply({...me.acc,role:'viewer'});return}
 const tok=SRV.tok;try{const a=srvAcc((await srv('toi')).tk);if(SRV.tok!==tok||!me)return;SRV.at=Date.now();offS(a);srvApply(a)}
 catch(e){if(SRV.tok!==tok||!me)return;if(e.ma==='phien'||e.ma==='khoa'){if(e.ma==='khoa')lsS('tuna-srv-off:'+me.user,null);SRV.tok='';logout();$('lerr').textContent=e.message}
  else if(Date.now()-SRV.at>SRV_OFF*864e5)srvApply({...me.acc,role:'viewer'})}}
setInterval(srvCheck,300000);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-SRV.at>60000)srvCheck()});
async function srvCode(c){const a=srvAcc((await srv('maduyet',{ma:String(c).replace(/\s+/g,'')})).tk);offS(a);srvApply(a);return a}
/* --- lưu, mở dự án --- S.srv={da: mã dự án, pb: phiên bản đang dựa vào, rev: số thứ tự thay đổi đã khớp}; S.xem như S.srv nhưng chỉ có quyền xem */
const srvKeep=f=>{const o=S.srv,x=S.xem,nid=S.nid,luu=CGM.luu;f();const c=S.srv;if(o&&(c?c.da===o.da:luu===o.da&&!S.xem)){cgmBu(c);S.srv=o;S.nid=Math.max(S.nid||1,nid||1)}else if(x&&S.xem?.da===x.da){cgmBu(S.xem);S.xem=x}};
async function srvSave(quiet,o={}){if(!me)return;if(RO()){if(!quiet)roMsg();return}if(DRV.busy){if(!quiet)toast('Đang lưu lên máy chủ, chờ chút');return}
 if(quiet&&(!S.srv||CGMK.ho===1&&CGM.da===S.srv.da))return; /* đang cùng làm thì thay đổi đã tự gửi */
 if(!SRV.tok){if(!quiet)toast('Đang dùng khi mất mạng. Đăng xuất rồi đăng nhập lại để lưu lên máy chủ.');return}
 if(quiet){const c=consGet(me.user);if(!legalSkip(me.acc)&&!(c&&c.drv))return}else if(!drvConsent(()=>srvSave(false,o)))return;
 const S0=S,p=projName(),txt=JSON.stringify(S),lk=o.moi?null:S.srv;DRV.busy=true;drvBadge('Đang lưu lên máy chủ…');let hoi=null;
 if(lk&&!o.ep)try{const r=await cgmLuu();if(r){DRV.ok=true;DRV.lastAt=Date.now();DRV.err='';DRV.busy=false;drvBadge('Đã lưu lên máy chủ lúc '+ts2vn(nowTs()).slice(0,5));if(!quiet){toast('Đã lưu “'+p+'” lên máy chủ ('+kb(r.size)+')');log('Đã lưu dự án chung lên máy chủ.','ok')}return}}
  catch(e){if(e.ma!=='quyen'&&e.ma!=='het'){DRV.busy=false;DRV.err=e.message;drvBadge('Chưa lưu được lên máy chủ: '+e.message);if(e.ma==='phien'||e.ma==='khoa')setTimeout(srvCheck,0);if(!quiet&&e.ma!=='hoi')toast(e.message);return}}
 try{const[full,no3]=await m3Json(JSON.parse(txt),0,8e6);if(no3&&!quiet)log('Có '+no3+' mô hình 3D quá nặng (trên 8 MB) nên bản trên máy chủ chỉ lưu vị trí. Anh giữ thêm tệp .json (Lưu dự án) hoặc tệp 3D gốc.','warn');
  const gui=x=>srv('luu',{p,data:full,...(lk?{da:lk.da,goc:lk.pb}:{}),...x});let r;
  try{r=await gui(o.ep?{ep:true}:{})}catch(e){
   if(e.ma==='xungdot'&&e.j.pb===SRV.last)r=await gui({ep:true}); /* bản mới nhất chính là bản mình vừa lưu (sau khi hoàn tác) */
   else if(e.ma==='xungdot'||e.ma==='trung'){hoi=e;throw e}
   else if(e.ma==='quyen'&&lk&&!RO()){if(S===S0)delete S.srv;hoi={ma:'mat'};throw e}else throw e}
  const s={da:r.da,pb:r.id,...(r.rev?{rev:r.rev}:{})},moi=S===S0&&r.rev?[cgmCat(JSON.parse(full)),cgmCat(JSON.parse(txt)),JSON.stringify(cgmCat(S))]:null;SRV.last=r.id;SRV.lastDa=r.da;SRV.warned='';if(S===S0||(S.info?.name===S0.info?.name&&(!S.srv||S.srv.da===r.da)))S.srv=s;delete S.xem;if(moi){cgmMo(r.da,r.rev,moi[0]);CGM.L=moi[1];CGM.luu=r.da;if(moi[2]!==JSON.stringify(moi[1]))CGM.ban=Date.now()}persist();
  DRV.ok=true;DRV.lastTxt=JSON.stringify({...JSON.parse(txt),srv:s});DRV.lastAt=Date.now();DRV.err='';drvBadge('Đã lưu lên máy chủ lúc '+ts2vn(r.ts).slice(0,5));
  if(!quiet){toast('Đã lưu “'+p+'” lên máy chủ ('+kb(r.size)+')');log('Đã lưu dự án lên máy chủ, phiên bản '+ts2vn(r.ts)+'.','ok')}}
 catch(e){DRV.err=e.message;drvBadge('Chưa lưu được lên máy chủ: '+e.message);if(e.ma==='phien'||e.ma==='khoa')setTimeout(srvCheck,0);if(!hoi&&!quiet)toast(e.message)}finally{DRV.busy=false}
 if(!hoi)return;if(quiet){const k=hoi.ma+(hoi.j?.pb||'');if(SRV.warned!==k){SRV.warned=k;toast('Chưa tự lưu được: '+DRV.err+'. Bấm Lưu lên máy chủ để chọn cách xử lý.')}return}
 srvAsk(hoi,p)}
function srvAsk(e,p){const x=e.ma==='xungdot',m=e.ma==='mat';
 modal(x?'Dự án đã có bản mới hơn':m?'Dự án không còn thuộc quyền của anh/chị':'Đã có dự án cùng tên',`<p>${x?`Tài khoản <b>${esc(e.j.boi)}</b> đã lưu dự án “${esc(p)}” lúc ${esc(ts2vn(e.j.ts))}, sau bản anh/chị đang mở.`:m?'Dự án gốc đã bị xóa, thu lại quyền sửa hoặc thuộc tài khoản khác. Anh/chị lưu được thành dự án riêng của mình.':`Trên máy chủ đã có dự án “${esc(p)}” của anh/chị.`}</p>
 <p>${x?'<button class="btn pri" id="saO">Mở bản mới của họ</button> <button class="btn" id="saE">Vẫn lưu bản của tôi thành bản mới nhất</button>':m?'<button class="btn pri" id="saN">Lưu thành dự án của tôi</button>':'<button class="btn pri" id="saE">Lưu thành phiên bản mới của dự án đó</button>'} <button class="btn" id="saC">Để sau</button></p>
 <p class="note">${x?'Bản nào cũng còn trong lịch sử phiên bản (30 bản gần nhất). Mở bản của họ thì phần anh/chị sửa chưa lưu sẽ bị thay; bấm Hoàn tác để lấy lại.':m?'':'Nếu đây là công trình khác, bấm Để sau, đổi tên công trình rồi lưu lại.'}</p>`);
 $('saC').onclick=()=>closeModal();if($('saO'))$('saO').onclick=()=>srvOpen(e.j.pb);if($('saE'))$('saE').onclick=()=>{closeModal();srvSave(false,{ep:true})};if($('saN'))$('saN').onclick=()=>{closeModal();srvSave(false,{moi:true})}}
async function srvOpen(id){try{const r=await srv('mo',{id});let d;try{d=JSON.parse(r.data)}catch(e){throw new Error('Tệp trên máy chủ không đúng định dạng dự án')}
  if(!d.levels||!d.els)throw new Error('Không phải tệp dự án TUNA BUILDER ALL IN ONE');delete d.srv;delete d.xem;const goc=r.rev?cgmCat(JSON.parse(r.data)):null,cu=!!r.rev&&!r.cuoi;if(!cu){if(r.k!=='xem')d.srv={da:r.da,pb:r.id,...(r.rev?{rev:r.rev}:{})};else if(r.rev)d.xem={da:r.da,rev:r.rev}}
  mut(()=>{S=Object.assign(blank(),m3Take(d));roofFix();curLv=lvSorted()[0].id;sel=null},'Đã mở dự án “'+r.p+'”'+(r.u!==me.user?' của tài khoản '+r.u:'')+' (bản '+ts2vn(r.ts)+') từ máy chủ'+(cu?'. Đây là bản cũ, mở thành bản sao riêng; muốn cả nhóm về bản này thì vào Cùng làm, Lịch sử':r.k==='xem'?r.rev?'. Anh/chị có quyền xem, dự án tự cập nhật theo người đang làm':'. Anh/chị chỉ có quyền xem, lưu lên sẽ thành dự án riêng':''));if(goc&&!cu)cgmMo(r.da,r.rev,goc);
  DRV.ok=true;DRV.lastTxt=JSON.stringify(S);fitPlan();if(R)R.fitted=false;closeModal()}catch(e){toast(e.message)}}
async function showSrv(){if(!me)return;const own=isOwnerMe();let scope='me';
 modal('Dự án trên máy chủ',`<p>Mỗi lần lưu là một phiên bản, giữ 30 phiên bản gần nhất. Đăng nhập trên máy nào cũng mở lại được, chia sẻ được cho tài khoản khác cùng làm một lúc.</p>
 <div class="row" style="gap:8px;margin:8px 0;align-items:center">${RO()?'':'<button class="btn pri" id="svS">Lưu dự án đang mở</button>'}<label class="note"><input type="checkbox" id="svA" ${drvAuto()?'checked':''}> Tự gửi thay đổi lên máy chủ với dự án đã có trên máy chủ</label></div>
 ${own?'<div class="row" style="gap:6px"><button class="btn" data-sc="me">Của tôi và được chia sẻ</button><button class="btn" data-sc="*">Của mọi người</button></div>':''}<div id="svL" class="note"></div>`,true);
 const L=$('svL');$('svA').onchange=e=>lsS('tuna-drv-auto',e.target.checked?'1':'0');if($('svS'))$('svS').onclick=async()=>{await srvSave(false);if($('svL')===L)load()};
 $('mcont').querySelectorAll('[data-sc]').forEach(b=>b.onclick=()=>{scope=b.dataset.sc;load()});
 async function load(){L.textContent='Đang tải danh sách…';try{const ds=(await srv('ds',scope==='*'?{of:'*'}:{})).ds;if(!ds.length){L.textContent='Chưa có dự án nào.';return}
   L.innerHTML=`<table class="tbl"><thead><tr><th>Dự án</th><th>Người tạo</th><th>Số phiên bản</th><th>Sửa gần nhất</th><th></th></tr></thead><tbody>${ds.map((d,i)=>`<tr><td>${esc(d.p)}</td><td>${d.u===me.user?'Tôi':esc(d.ten)+(d.q?d.q==='sua'?' · cho tôi sửa':' · cho tôi xem':'')}</td><td>${d.n}</td><td>${d.sua?esc(cgmGio(d.sua))+' · '+esc(cgmTenU(d.suau,d.suau))+(d.dang>0?'<br><b>'+(+d.dang)+' người đang mở</b>':''):esc(ts2vn(d.last))}</td><td><button class="btn" data-ct="${i}">${d.u===me.user?'Mở, chia sẻ…':'Phiên bản…'}</button></td></tr><tr hidden><td colspan="5"></td></tr>`).join('')}</tbody></table>`;
   L.querySelectorAll('[data-ct]').forEach(b=>b.onclick=()=>{const row=b.closest('tr').nextElementSibling;row.hidden=!row.hidden;if(!row.hidden)chi(ds[+b.dataset.ct],row.firstElementChild)})}catch(e){L.textContent=e.message}}
 async function chi(d,td){td.textContent='Đang tải…';try{const r=await srv('pb',{da:d.da}),mine=r.k==='chu';
   td.innerHTML=r.ds.map((v,j)=>`<div class="row" style="gap:8px;align-items:center"><span>${esc(ts2vn(v.ts))} · ${kb(v.size)}${v.u!==d.u?' · '+esc(v.u)+' lưu':''}${j?'':' · mới nhất'}</span><button class="btn" data-mo="${esc(v.id)}">Mở</button></div>`).join('')
    +(mine?`<h3>Chia sẻ</h3>${r.chia.map(c=>`<div class="row" style="gap:8px;align-items:center"><span>${esc(c.ten)} (${esc(c.u)}) · ${c.q==='sua'?'được sửa':'chỉ xem'}</span><button class="btn" data-bo="${esc(c.u)}">Bỏ chia sẻ</button></div>`).join('')}
     <form class="row" style="gap:6px"><input class="btn" name="u" placeholder="Tên tài khoản người nhận" required autocomplete="off"><select class="btn" name="q"><option value="sua">Được sửa</option><option value="xem">Chỉ xem</option></select><button class="btn pri">Chia sẻ</button></form>
     <p><button class="btn" data-xoa>Xóa dự án khỏi máy chủ</button></p>`:'');
   const viec=async(op,o)=>{try{await srv(op,o);return true}catch(e){toast(e.message)}};
   td.querySelectorAll('[data-mo]').forEach(b=>b.onclick=()=>RO()?roMsg():srvOpen(b.dataset.mo));
   td.querySelectorAll('[data-bo]').forEach(b=>b.onclick=async()=>{if(await viec('chia',{da:d.da,of:b.dataset.bo,q:''}))chi(d,td)});
   const f=td.querySelector('form');if(f)f.onsubmit=async e=>{e.preventDefault();if(await viec('chia',{da:d.da,of:uKey(f.u.value),q:f.q.value})){toast('Đã chia sẻ');chi(d,td)}};
   const x=td.querySelector('[data-xoa]');if(x)x.onclick=async()=>{if(x.dataset.cf!=='1'){x.dataset.cf='1';x.textContent='Bấm lần nữa để xóa cả các phiên bản';return}if(await viec('xoada',{da:d.da})){if(S.srv?.da===d.da)delete S.srv;load()}}}
  catch(e){td.textContent=e.message}}
 load()}
/* --- tài khoản --- */
async function srvUsers(){const r=await srv('nd');if(me&&isOwnerMe())ACC.list=[me.acc,...r.ds.filter(x=>x.id!==me.user).map(x=>({...srvAcc({...x,vt:x.q}),req:(x.vt==='xem'||!!x.muon)&&!x.khoa}))];return r}
async function showSrvAcc(){if(!me)return;const own=isOwnerMe(),a=me.acc;
 modal(own?'Quản lý tài khoản':'Tài khoản',`${own?'<div id="saL" class="note">Đang tải danh sách…</div>':`<p>Tài khoản <b>${esc(a.user)}</b>. Quyền: <b>${a.thu&&a.role==='editor'?'dùng thử đến hết ngày '+esc(d8(a.exp)):a.role==='editor'?'được thao tác, hạn dùng: '+esc(d8(a.exp)):a.hethan?(a.thu?'đã hết thời gian dùng thử ngày ':'đã hết hạn ngày ')+esc(d8(a.exp))+', chỉ xem':'chỉ xem, chờ duyệt'}</b>. <button class="btn" id="saK">Kiểm tra lại quyền</button> ${a.thu||RO()?'<button class="btn pri" id="saB">Đăng ký bản đầy đủ</button>':''}</p>${RO()?'<h3>Nhập mã duyệt</h3><p class="note">Dành cho người đã được cấp mã duyệt trước đây.</p><form id="saM" class="row"><input class="btn" name="c" placeholder="Mã duyệt" autocomplete="off" style="flex:1;min-width:240px" required><button class="btn pri">Xác nhận</button></form>':''}`}
 <h3>Đổi mật khẩu của tôi</h3><form id="saP" class="row"><input class="btn" name="o" type="password" placeholder="Mật khẩu cũ" autocomplete="current-password" required><input class="btn" name="n" type="password" placeholder="Mật khẩu mới (≥ 6 ký tự)" autocomplete="new-password" required><button class="btn pri">Đổi</button></form>
 ${own?'':'<h3>Xóa tài khoản</h3><p class="note">Xóa tài khoản và mọi dự án của anh/chị trên máy chủ. Dự án trên máy này không bị xóa.</p><form id="saX" class="row"><input class="btn" name="p" type="password" placeholder="Nhập mật khẩu để xóa" autocomplete="current-password" required><button class="btn">Xóa tài khoản của tôi</button></form>'}`,own);
 const M=$('mcont'),fo=(id,fn)=>{const f=$(id);if(f)f.onsubmit=async e=>{e.preventDefault();try{await fn(f)}catch(x){toast(x.message||String(x))}}};
 fo('saP',async f=>{if(f.n.value.length<6)throw'Mật khẩu mới cần ít nhất 6 ký tự';const key=await srvKey(me.user,f.o.value),moi=await srvKey(me.user,f.n.value);await srv('doimk',{key,moi});const s=rnd();offS(me.acc,{s,h:await pbk(moi,s)});f.reset();toast('Đã đổi mật khẩu. Các máy khác phải đăng nhập lại.')});
 fo('saM',async f=>{await srvCode(f.c.value);closeModal();toast('Đã nhận quyền thao tác')});
 fo('saX',async f=>{const b=f.querySelector('button');if(b.dataset.cf!=='1'){b.dataset.cf='1';b.textContent='Bấm lần nữa để xóa hẳn';return}await srv('xoatoi',{key:await srvKey(me.user,f.p.value)});lsS('tuna-srv-off:'+me.user,null);SRV.tok='';closeModal();logout();toast('Đã xóa tài khoản trên máy chủ')});
 if($('saB'))$('saB').onclick=showThu;
 if($('saK'))$('saK').onclick=async()=>{await srvCheck();if(me)showSrvAcc()};
 if(!own)return;const L=$('saL');let loc='';
 async function tai(){try{const r=await srvUsers();if(!M.contains(L))return;ve(r)}catch(e){L.textContent=e.message}}
 function ve(r){const T=x=>x.vt==='chu'?'Chủ phần mềm':x.khoa?'Bị khóa':x.thu==1?(x.q==='nd'?'Dùng thử đến ':'Hết dùng thử ')+d8(x.han):x.q==='nd'?'Được thao tác, hạn '+d8(x.han):x.vt==='nd'?'Hết hạn '+d8(x.han):'Chờ duyệt (chỉ xem)';
  const cho=r.ds.filter(x=>x.vt==='xem'&&!x.khoa).length;
  L.innerHTML=`<p class="note">${r.ds.length} tài khoản, <b>${cho}</b> chờ duyệt. Ổ đĩa máy chủ còn trống ${(r.trong/1073741824).toFixed(1)} GB. Khóa, thu hồi có hiệu lực trên máy người dùng trong vòng 5 phút khi họ có mạng.</p>
  ${r.thu_ngay==null?'':`<form id="saD" class="row" style="gap:6px;align-items:center;margin:6px 0"><label class="note" for="saDn">Tự mở dùng thử cho người mới đăng ký</label><input class="btn" id="saDn" name="n" type="number" min="0" max="90" value="${r.thu_ngay}" style="width:70px" required><span class="note">ngày (0 = tắt, chờ duyệt)</span><button class="btn">Lưu</button></form>`}
  <input class="btn" id="saF" placeholder="Tìm tên, tài khoản, điện thoại" value="${esc(loc)}" style="width:100%;max-width:340px"><table class="tbl"><thead><tr><th>Tài khoản</th><th>Liên hệ</th><th>Trạng thái</th><th>Dự án</th><th>Lần cuối</th><th>Ghi chú (thu phí…)</th><th></th></tr></thead><tbody>${r.ds.map((x,i)=>`<tr data-r="${i}"><td><b>${esc(x.id)}</b><br>${esc(x.ten)}</td><td>${esc(x.lh)}</td><td>${esc(T(x))}${x.muon?'<br><b style="color:#c2410c">Muốn mua, báo ngày '+esc(vnD(String(x.muon).slice(0,10)))+'</b>':''}</td><td>${x.sda} · ${kb(x.dl)}</td><td>${esc(vnD(String(x.cuoi).slice(0,10)))}</td>${x.vt==='chu'?'<td></td><td></td>':`<td><input class="btn" data-gc value="${esc(x.ghichu)}" style="width:150px"></td>
   <td><div class="row" style="gap:4px"><select class="btn" data-th><option value="1">1 tháng</option><option value="6">6 tháng</option><option value="12" selected>12 tháng</option><option value="24">24 tháng</option><option value="0">Không thời hạn</option></select><button class="btn pri" data-v="duyet">${x.q==='nd'&&x.thu!=1?'Gia hạn':'Duyệt'}</button>${r.thu_ngay!=null&&(x.q!=='nd'||x.thu==1)?`<button class="btn" data-v="dungthu">${x.thu==1?'Dùng thử lại':'Cho dùng thử'} ${r.thu_ngay||14} ngày</button>`:''}
   ${x.khoa?'<button class="btn" data-v="mokhoa">Mở khóa</button>':'<button class="btn" data-v="khoa">Khóa</button>'}${x.vt==='nd'?'<button class="btn" data-v="thuhoi">Thu hồi quyền</button>':''}<button class="btn" data-v="datmk">Đặt lại mật khẩu</button><button class="btn" data-v="xoa">Xóa</button></div></td>`}</tr>`).join('')}</tbody></table>
  <h3>Thêm tài khoản</h3><form id="saT" class="row"><input class="btn" name="u" placeholder="Tài khoản" required autocomplete="off"><input class="btn" name="t" placeholder="Họ tên"><input class="btn" name="p" type="password" placeholder="Mật khẩu (≥ 6 ký tự)" autocomplete="new-password" required><button class="btn pri">Thêm</button></form>
  <p><button class="btn" id="saNK">Xem nhật ký</button></p><div id="saNKo"></div>`;
  const F=$('saF'),fil=()=>{loc=F.value;const k=norm(loc);L.querySelectorAll('[data-r]').forEach(t=>{const x=r.ds[+t.dataset.r];t.hidden=!!k&&!norm(x.id+' '+x.ten+' '+x.lh+' '+x.ghichu).includes(k)})};F.oninput=fil;fil();
  L.querySelectorAll('[data-gc]').forEach(b=>b.onchange=()=>srv('quanly',{of:r.ds[+b.closest('tr').dataset.r].id,viec:'ghichu',ghichu:b.value}).then(()=>toast('Đã lưu ghi chú'),e=>toast(e.message)));
  L.querySelectorAll('[data-v]').forEach(b=>b.onclick=async()=>{const t=b.closest('tr'),x=r.ds[+t.dataset.r],v=b.dataset.v,o={of:x.id,viec:v};
   if(v==='duyet')o.thang=+t.querySelector('[data-th]').value;
   if(v==='xoa'&&b.dataset.cf!=='1'){b.dataset.cf='1';b.textContent='Bấm lần nữa để xóa cả dự án';return}
   if(v==='datmk'){const td=b.closest('td');td.innerHTML='<form class="row" style="gap:4px"><input class="btn" name="p" type="password" placeholder="Mật khẩu mới (≥ 6 ký tự)" autocomplete="new-password" required><button class="btn pri">Đặt</button></form>';td.firstChild.onsubmit=async e=>{e.preventDefault();const p=e.target.p.value;if(p.length<6)return toast('Mật khẩu cần ít nhất 6 ký tự');try{await srv('quanly',{...o,key:await srvKey(x.id,p)});toast('Đã đặt mật khẩu mới cho '+x.id);tai()}catch(z){toast(z.message)}};return}
   b.disabled=true;try{await srv('quanly',o);await tai();toast('Đã cập nhật tài khoản '+x.id)}catch(e){toast(e.message);b.disabled=false}});
  fo('saD',async f=>{r.thu_ngay=(await srv('datthu',{ngay:+f.n.value})).thu_ngay;SRV.thu=r.thu_ngay;toast(r.thu_ngay?'Người mới đăng ký được dùng thử '+r.thu_ngay+' ngày':'Đã tắt tự mở dùng thử');ve(r)});
  fo('saT',async f=>{const u=uKey(f.u.value);if(!u)throw'Tên tài khoản chưa hợp lệ';if(f.p.value.length<6)throw'Mật khẩu cần ít nhất 6 ký tự';await srv('them',{of:u,ten:f.t.value,key:await srvKey(u,f.p.value)});toast('Đã thêm tài khoản '+u);tai()});
  $('saNK').onclick=async()=>{const N=$('saNKo');try{N.innerHTML='<table class="tbl"><tbody>'+(await srv('nk')).ds.map(x=>`<tr><td>${esc(String(x.t).slice(0,16).replace('T',' '))}</td><td>${esc(x.u)}</td><td>${esc(x.viec.replace(/_/g,' '))}</td><td>${esc(x.ct)}</td></tr>`).join('')+'</tbody></table>'}catch(e){N.textContent=e.message}}}
 tai()}
/* ===== dùng thử (26/12/2026) =====
 Máy chủ tự mở quyền thao tác có hạn khi đăng ký (số ngày do chủ đặt, 0 = tắt). Trong lúc dùng thử, và khi tài khoản chỉ được xem, mọi tệp xuất ra đều
 qua saveFile() để đóng dấu: ảnh, PDF, Word, Excel, DXF, kể cả tệp nằm trong .zip; video đóng dấu lúc vẽ khung hình. Tệp dự án .json và hai văn bản pháp lý thì không.
 Chức năng xuất tệp mới chỉ cần gọi saveFile(tên, dữ liệu); định dạng mới thì thêm vào thuTem(). */
/* hỏi máy chủ số ngày dùng thử; máy chủ bản cũ không trả lời mục này thì đăng ký vẫn chờ duyệt như trước */
async function thuHoi(){try{const j=await(await fetch(srvUrl())).json();SRV.thu=Math.max(0,+j.thu||0)}catch(e){SRV.thu=0}if(!me)srvLoginText()}
const thuDau=()=>ACC.mode==='srv'&&!!me&&me.role!=='owner'&&(!!me.acc.thu||me.role==='viewer');
const thuChu=()=>me.acc.thu?'BẢN DÙNG THỬ':'BẢN CHỈ XEM';
const thuCon=a=>Math.max(0,Math.round((Date.parse(a.exp.replace(/(\d{4})(\d\d)(\d\d)/,'$1-$2-$3'))-Date.parse(today()))/864e5));
function thuNut(){const b=$('thuBtn'),a=me&&me.acc,on=ACC.mode==='srv'&&!!a&&a.thu&&me.role==='editor';b.hidden=!on;if(on){const n=thuCon(a);b.textContent=n?'Còn '+n+' ngày':'Ngày cuối'}
 $('roBtn').textContent=a&&a.thu&&a.hethan?'🔒 Hết dùng thử':'🔒 Chỉ xem'}
function showThu(){if(!me||ACC.mode!=='srv')return;const a=me.acc,con=me.role==='editor';
 modal(a.thu?'Bản dùng thử':'Đăng ký bản đầy đủ',`${a.thu?`<p>${con?`Anh/chị dùng thử đến hết ngày <b>${esc(d8(a.exp))}</b>, còn <b>${thuCon(a)}</b> ngày.`:`Thời gian dùng thử đã hết ngày <b>${esc(d8(a.exp))}</b>. Tài khoản đang ở chế độ chỉ xem.`}</p>`:''}
 <table class="tbl"><thead><tr><th>Nội dung</th><th>Dùng thử</th><th>Bản đầy đủ</th></tr></thead><tbody>
 <tr><td>Vẽ, tính toán, dự toán, tiến độ, hồ sơ</td><td>Đủ chức năng</td><td>Đủ chức năng</td></tr>
 <tr><td>Bản vẽ, ảnh, video, Word, Excel xuất ra</td><td>Có dấu “BẢN DÙNG THỬ”</td><td>Không có dấu</td></tr>
 <tr><td>Lưu trên máy chủ</td><td>5 dự án, 50 MB</td><td>100 dự án, 300 MB</td></tr>
 <tr><td>Khi hết hạn</td><td>Chuyển sang chỉ xem</td><td>Gia hạn để dùng tiếp</td></tr></tbody></table>
 <p class="note">Dự án làm trong thời gian dùng thử được giữ nguyên khi chuyển sang bản đầy đủ. Mở lại và xuất lần nữa thì bản vẽ không còn dấu.</p>
 ${a.muon?`<p>Đã gửi đăng ký mua ngày <b>${esc(vnD(String(a.muon).slice(0,10)))}</b>. Bên cung cấp sẽ liên hệ theo ${esc(a.lh||'thông tin đã đăng ký')}.</p>`
  :`<form id="thM" class="row" style="gap:6px">${a.lh?'':'<input class="btn" name="lh" placeholder="Điện thoại hoặc email" autocomplete="tel" maxlength="80" required>'}<button class="btn pri">Gửi đăng ký mua</button></form><p class="note">Bên cung cấp nhận được yêu cầu và liên hệ lại${a.lh?' theo '+esc(a.lh):''} để báo giá, hướng dẫn thanh toán.</p>`}
 <p><a href="${esc(LEGAL_INFO.web)}gioi-thieu/#bang-gia" target="_blank" rel="noopener">Xem trang giới thiệu và bảng giá</a></p>`);
 const f=$('thM');if(f)f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;try{const n=srvAcc((await srv('muon',f.lh?{lh:f.lh.value}:{})).tk);offS(n);srvApply(n);toast('Đã gửi đăng ký mua');showThu()}catch(x){toast(x.message);b.disabled=false}}}
RO_OK.add('thu');{const _a=act;act=function(a){return a==='thu'?showThu():_a(a)}}
/* dấu chìm chéo phủ kín khung, đậm vừa đủ thấy mà vẫn đọc được bản vẽ */
function thuVe(x,W,H){const h=Math.max(12,Math.min(W,H)/17),s=thuChu(),n='TUNA BUILDER ALL IN ONE';x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.setLineDash([]);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
 x.translate(W/2,H/2);x.rotate(-Math.PI/7);const L=Math.hypot(W,H)/2;x.font=`800 ${h}px Arial,sans-serif`;const dx=x.measureText(s).width+h*4,dy=h*5.2;
 for(let j=-Math.ceil(L/dy);j*dy<=L;j++)for(let i=-Math.ceil(L/dx)-1;i*dx<=L+dx;i++){const X=i*dx+(j%2?dx/2:0),Y=j*dy;x.font=`800 ${h}px Arial,sans-serif`;x.lineWidth=h/9;x.strokeStyle='rgba(255,255,255,.34)';x.strokeText(s,X,Y);x.fillStyle='rgba(176,42,30,.28)';x.fillText(s,X,Y);
  x.font=`600 ${h*.36}px Arial,sans-serif`;x.fillText(n,X,Y+h*.86)}x.restore()}
async function thuAnh(ten,data){const png=/\.png$/i.test(ten),im=await createImageBitmap(data instanceof Blob?data:new Blob([data],{type:png?'image/png':'image/jpeg'})),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);im.close();thuVe(x,c.width,c.height);
 const b=await new Promise(r=>c.toBlob(r,png?'image/png':'image/jpeg',.93));if(!b)throw new Error('không tạo được ảnh');return b}
/* PDF: đóng dấu mọi trang ngay trước khi lấy dữ liệu ra */
function thuPdf(d){if(d.thuXong)return;d.thuXong=true;const k={};for(let i=1;i<=d.getNumberOfPages();i++){d.setPage(i);const w=d.internal.pageSize.getWidth(),h=d.internal.pageSize.getHeight(),r=(w/h).toFixed(2);
  if(!k[r]){const c=document.createElement('canvas');c.width=w>=h?1800:Math.round(1800*w/h);c.height=Math.round(c.width*h/w);thuVe(c.getContext('2d'),c.width,c.height);k[r]=c.toDataURL('image/png')}
  d.addImage(k[r],'PNG',0,0,w,h,'thu'+r,'FAST')}}
if(window.jspdf)jspdf.jsPDF.API.events.push(['initialized',function(){const o=this.output;this.output=function(...a){if(thuDau())thuPdf(this);return o.apply(this,a)}}]);
/* DXF: chữ thật trên lớp BAN_DUNG_THU, rải theo khổ bản vẽ */
{const _d=dxfDoc;dxfDoc=function(E){if(!thuDau()||!E.length)return _d(E);let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(const s of E){const m=/\n10\n(\S+)\n20\n(\S+)/.exec(s);if(!m)continue;const x=+m[1],y=+m[2];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const w=x1-x0,h=y1-y0;if(!(w>=0&&h>=0&&w+h>0))return _d(E);const B=Math.max(Math.min(w,h),Math.max(w,h)/60),t=B/18,nx=Math.max(1,Math.round(w/B/.8)),ny=Math.max(1,Math.round(h/B/.8))*2,R=[],s=dxs(thuChu()+' - TUNA BUILDER ALL IN ONE');
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const X=f6(x0+w*(i+.5)/nx),Y=f6(y0+h*(j+.5)/ny);R.push(`0\nTEXT\n8\nBAN_DUNG_THU\n10\n${X}\n20\n${Y}\n30\n0\n40\n${f6(t)}\n1\n${s}\n50\n25\n7\nTUNA_DAM\n72\n1\n11\n${X}\n21\n${Y}\n31\n0\n73\n2\n`)}
  return _d([...E,...R])}}
{const _c=clipDraw;clipDraw=function(x,W,H,...a){_c(x,W,H,...a);if(thuDau())thuVe(x,W,H)}}
/* Word: chữ chìm trong đầu trang (cả trang đầu). Excel: đầu trang khi in và một dòng cuối bảng */
function thuDocx(z){const T=new TextDecoder(),g=n=>{const f=z.find(f=>f.name===n);return f&&T.decode(f.data)},st=(n,d)=>{const f=z.find(f=>f.name===n);if(f)f.data=d;else z.push({name:n,data:d})};
 let d=g('word/document.xml'),r=g('word/_rels/document.xml.rels'),c=g('[Content_Types].xml');if(!d||!r||!c)throw new Error('tệp Word không đúng cấu trúc');
 const wm=i=>`<w:p><w:r><w:pict xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><v:shapetype id="_x0000_t136" coordsize="21600,21600" o:spt="136" adj="10800" path="m@7,l@8,m@5,21600l@6,21600e"><v:formulas><v:f eqn="sum #0 0 10800"/><v:f eqn="prod #0 2 1"/><v:f eqn="sum 21600 0 @1"/><v:f eqn="sum 0 0 @2"/><v:f eqn="sum 21600 0 @3"/><v:f eqn="if @0 @3 0"/><v:f eqn="if @0 21600 @1"/><v:f eqn="if @0 0 @2"/><v:f eqn="if @0 @4 21600"/></v:formulas><v:path textpathok="t" o:connecttype="none"/><v:textpath on="t" fitshape="t"/></v:shapetype><v:shape id="ThuDau${i}" o:spid="_x0000_s${2049+i}" type="#_x0000_t136" style="position:absolute;margin-left:0;margin-top:0;width:500pt;height:72pt;rotation:315;z-index:-251658752;mso-position-horizontal:center;mso-position-horizontal-relative:margin;mso-position-vertical:center;mso-position-vertical-relative:margin" o:allowincell="f" fillcolor="#d08a80" stroked="f"><v:fill opacity=".45"/><v:textpath style="font-family:&quot;Arial&quot;;font-size:1pt;font-weight:bold" string="${thuChu()}"/></v:shape></w:pict></w:r></w:p>`;
 let h=0;for(const f of z)if(/^word\/header\d*\.xml$/.test(f.name)){f.data=T.decode(f.data).replace('</w:hdr>',wm(h++)+'</w:hdr>')}
 const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',loai=/<w:titlePg\/>/.test(d)?['first','default']:['default'];
 d=d.replace(/<w:sectPr\b[^>]*>/g,m=>m+'@@THU@@').split('@@THU@@').map((p,i)=>{if(!i)return p;const se=p.slice(0,p.indexOf('</w:sectPr>'));return loai.filter(k=>!se.includes(`<w:headerReference w:type="${k}"`)).map(k=>`<w:headerReference w:type="${k}" r:id="rIdThu"/>`).join('')+p}).join('');
 if(d.includes('rIdThu')){st('word/headerThu.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>${wm(h)}</w:hdr>`);
  r=r.replace('</Relationships>','<Relationship Id="rIdThu" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="headerThu.xml"/></Relationships>');
  c=c.replace('</Types>','<Override PartName="/word/headerThu.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>')}
 st('word/document.xml',d);st('word/_rels/document.xml.rels',r);st('[Content_Types].xml',c)}
function thuXlsx(z){const T=new TextDecoder(),s=thuChu()+' - TUNA BUILDER ALL IN ONE';for(const f of z){if(!/^xl\/worksheets\/[^/]+\.xml$/.test(f.name))continue;let d=T.decode(f.data);
  const n=Math.max(0,...[...d.matchAll(/<row\b[^>]*?\br="(\d+)"/g)].map(m=>+m[1]))+2,row=`<row r="${n}"><c r="A${n}" t="inlineStr"><is><t>${s}</t></is></c></row>`;
  d=/<sheetData\s*\/>/.test(d)?d.replace(/<sheetData\s*\/>/,`<sheetData>${row}</sheetData>`):d.replace('</sheetData>',row+'</sheetData>');
  const hd=`<oddHeader>&amp;C&amp;"Arial,Bold"&amp;18${s}</oddHeader>`;
  if(/<headerFooter\b/.test(d))d=d.replace(/<oddHeader>[\s\S]*?<\/oddHeader>/,'').replace(/<headerFooter\b([^>]*?)(\/?)>/,(m,a,x)=>`<headerFooter${a}>${hd}`+(x?'</headerFooter>':''));
  else{const sau=['rowBreaks','colBreaks','customProperties','cellWatches','ignoredErrors','smartTags','drawing','legacyDrawing','legacyDrawingHF','picture','oleObjects','controls','webPublishItems','tableParts','extLst'],p=d.lastIndexOf('</sheetData>'),v=sau.map(t=>d.slice(p).search(new RegExp('<'+t+'[\\s/>]'))).filter(i=>i>=0),q=v.length?p+Math.min(...v):d.lastIndexOf('</worksheet>');d=d.slice(0,q)+`<headerFooter>${hd}</headerFooter>`+d.slice(q)}
  f.data=d}}
/* tệp mẫu trống để điền rồi nhập lại thì không đóng dấu, kẻo dòng dấu lọt vào số liệu nhập; trừ khi dự án đặt tên trùng tệp mẫu */
const THU_MAU=new Set(['mau_dinh_muc.xlsx','mau_bao_gia.xlsx','mau_cong_bo_gia_vat_lieu.xlsx','bo_tep_mau_nhap_lieu.zip']);
const thuMien=ten=>Object.values(LEGAL_FILE).some(x=>ten.startsWith(x))||THU_MAU.has(ten)&&ten!==fname('xlsx')&&ten!==fname('zip');
async function thuTem(ten,data){if(thuMien(ten))return data;const e=(/\.(\w+)$/.exec(ten)||[])[1]?.toLowerCase();if(/^(png|jpe?g)$/.test(e))return thuAnh(ten,data);if(!/^(docx|xlsx|zip|bcfzip)$/.test(e))return data;
 const L=unzipList(data instanceof Uint8Array?data:new Uint8Array(data instanceof Blob?await data.arrayBuffer():data)),z=[];for(const n of Object.keys(L))if(!n.endsWith('/'))z.push({name:n,data:await unzipGet(L[n])});
 if(L['word/document.xml'])thuDocx(z);else if(L['xl/workbook.xml'])thuXlsx(z);
 else for(const f of z){const r=await thuTem(f.name,f.data);if(r!==f.data)f.data=r instanceof Blob?new Uint8Array(await r.arrayBuffer()):r}
 return zip(z)}
{const _s=saveFile;saveFile=async function(ten,data){if(thuDau())try{data=await thuTem(ten,data)}catch(e){console.warn(e);toast('Chưa xuất được tệp: '+(e.message||e));return true}return _s(ten,data)}}
