// Thử bản quyền theo máy: máy chủ PHP tạm, nhiều trình duyệt giả làm nhiều máy, có mạng và mất mạng.
//   node may-chu-inet/thu/ban-quyen.mjs 1 [thư mục lưu ảnh]   (bật, giới hạn số máy, gỡ, chặn)
//   node may-chu-inet/thu/ban-quyen.mjs 2 [thư mục lưu ảnh]   (mất mạng, gia hạn, mã kích hoạt, tắt). Hai phần chạy song song được.
import {createRequire} from 'node:module';import {spawn,execFileSync} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import http from 'node:http';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright'),G=path.resolve(import.meta.dirname,'../..'),PHAN=+process.argv[2]||1,ANH=process.argv[3]||'',CG=8150+PHAN*10,D=fs.mkdtempSync(path.join(os.tmpdir(),'tuna-'));fs.mkdirSync(D+'/du-an');
const K=crypto.generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey.export({format:'jwk'}); // mã chủ giả, chỉ dùng trong lần thử này
const php=spawn('php',['-d','post_max_size=32M','-S','127.0.0.1:'+CG,G+'/may-chu-inet/api/index.php'],{env:{...process.env,TUNA_DATA:D,TUNA_CHU_X:K.x,TUNA_CHU_Y:K.y,PHP_CLI_SERVER_WORKERS:'4'},stdio:['ignore','ignore',fs.openSync(D+'/php.log','w')]});
const API=`http://127.0.0.1:${CG}/`,html=fs.readFileSync(G+'/index.html','utf8').replace("setTool('select');init3D();",()=>"setTool('select');").replace(/const OWNER_PUB=\{[^}]*\}/,()=>`const OWNER_PUB={x:'${K.x}',y:'${K.y}'}`),i=html.lastIndexOf('}\n</script>'),trang=html.slice(0,i)+'\nwindow.__t=x=>eval(x);\n'+html.slice(i);
const web=http.createServer((q,r)=>{r.setHeader('Content-Type','text/html; charset=utf-8');r.end(trang)}).listen(CG+1);
const sql=s=>JSON.parse(execFileSync('php',['-r','$d=new PDO("sqlite:".$argv[1]);$d->exec("PRAGMA busy_timeout=5000");echo json_encode($d->query($argv[2])->fetchAll(PDO::FETCH_ASSOC));',D+'/tuna.db',s]));
const cho=ms=>new Promise(r=>setTimeout(r,ms));let ok=0;const dat=t=>{ok++;console.log('  đạt:',t)};
const b=await chromium.launch(),loi=[];
async function may(ten,{khung}={}){const c=await b.newContext({viewport:{width:1366,height:768}});await c.addInitScript(a=>localStorage.setItem('tuna-srv-url',a),API);
 if(khung)await c.addInitScript(k=>{window.go={main:{Khung:{MaMay:async()=>k}}}},khung);
 // chặn riêng máy chủ tài khoản để giả mất mạng mà vẫn tải lại được trang
 let mat=false;await c.route(API+'**',r=>mat?r.abort():r.continue());const p=await c.newPage();p.mang=v=>{mat=!v};
 p.on('pageerror',e=>loi.push(ten+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|favicon/.test(m.text()))loi.push(ten+': '+m.text())});
 p.t=x=>p.evaluate(x=>__t(x),x);p.doi=(x,n=30000)=>p.waitForFunction(x=>{try{return!!__t(x)}catch(e){return false}},x,{timeout:n,polling:100});
 p.mo=async()=>{await p.goto(`http://127.0.0.1:${CG+1}/`,{waitUntil:'commit'});await p.waitForFunction(()=>window.__t&&__t('ACC.mode')==='srv'&&!document.getElementById('lnote').textContent.startsWith('Đang kiểm tra'))};await p.mo();return p}
const dien=(p,che,u,ma='')=>p.evaluate(([che,u,ma])=>{const $=i=>document.getElementById(i);__t(`loginMode('${che}')`);$('luser').value=u;$('lpass').value=$('lpass2').value='matkhau1';$('lname').value='Người '+u;$('llh').value=u+'@thu.vn';$('lkey').value=ma;$('lcTos').checked=$('lcDp').checked=true;$('lcard').requestSubmit()},[che,u,ma]);
const vao=async(p,che,u,ma)=>{await dien(p,che,u,ma);await p.waitForFunction(()=>__t('!!me')||document.getElementById('lerr').textContent,null,{timeout:60000});const e=await p.t("$('lerr').textContent");if(e)throw new Error(e)};
const dongY=p=>p.evaluate(()=>{const g=document.getElementById('lgGate');if(!g.hidden){g.querySelectorAll('input[type=checkbox]').forEach(x=>{x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))});document.getElementById('lgOk').click()}});
const loiVao=async(p,che,u)=>{await dien(p,che,u);await p.doi("$('lerr').textContent");return p.t("$('lerr').textContent")};
const chup=async(p,t)=>{if(ANH){fs.mkdirSync(ANH,{recursive:true});await cho(400);await p.screenshot({path:`${ANH}/${t}.png`})}};
const api=async o=>(await fetch(API,{method:'POST',body:JSON.stringify(o)})).json();
try{
 for(let k=0;k<50;k++){try{await fetch(API);break}catch(e){await cho(100)}}
 const A=await may('A'),chu=await may('chu');await vao(A,'reg','an');const mA=await A.t('bqMa()');assert.match(mA,/^T[0-9A-Z]{15}$/);
 sql("UPDATE tk SET vt='nd',han='20991231' WHERE id='an'");await A.t('srvCheck()');assert.equal(await A.t('RO()'),false);
 assert.equal(sql('SELECT COUNT(*) n FROM bqmay')[0].n,0);dat('chủ chưa bật: tài khoản dùng như trước, máy chủ không ghi mã máy');
 A.mang(false);await A.t('logout()');await vao(A,'in','an');assert.equal(await A.t('me.role'),'editor');A.mang(true);await A.t('logout()');await vao(A,'in','an');dat('chủ chưa bật: mất mạng vẫn vào như trước');

 // chủ bật, đặt 2 máy
 await vao(chu,'own','chu1',K.d);await chu.t('OKEY=null');
 assert.equal((await chu.t("srv('bqdat',{bat:true,so:2,ngoai:7}).catch(e=>e.ma)")),'cc');
 assert.equal((await chu.t("srv('bqdat',{bat:true,so:2,ngoai:7,ky:'A'.repeat(86)}).catch(e=>e.ma)")),'sai');
 await chu.t('showBanQuyen()');await chu.doi("$('bqD')?.k");await chu.evaluate(()=>{const f=document.getElementById('bqD');f.b.checked=true;f.s.value=2});await chu.fill('#bqD [name=k]','sai');await chu.click('#bqD button');await cho(800);assert.equal(sql("SELECT COUNT(*) n FROM bqdat WHERE k='bat'")[0].n,0);
 await chu.fill('#bqD [name=k]',K.d);await chu.click('#bqD button');await chu.doi("$('bqD')?.b.checked&&!$('bqD').k");dat('chủ bật bằng mã chủ; mã sai hoặc chữ ký giả thì không bật được');

 await A.t('srvCheck()');assert.equal(await A.t('RO()'),false);assert.equal(await A.t("bqGp('an').then(g=>g.ma)"),mA);
 const B=await may('B');await vao(B,'in','an');assert.equal(await B.t('RO()'),false);
 if(PHAN===1){
 const C=await may('C');await vao(C,'in','an');assert.equal(await C.t('RO()'),true);assert.match(await C.t("$('userBox').textContent"),/chỉ xem/);assert.equal(await C.t("me.acc.hethan"),false);
 assert.equal(await C.t("srv('luu',{p:'x',data:'{}'}).catch(e=>e.ma)"),'quyen');await chup(C,'1-may-thu-ba');dat('đủ 2 máy: máy thứ ba chỉ xem được, máy chủ cũng từ chối lưu');
 const tok=await A.t('SRV.tok');assert.equal((await api({op:'toi',token:tok})).tk.vt,'xem');assert.equal((await api({op:'luu',token:tok,p:'x',data:'{}'})).ma,'quyen');dat('phần mềm cũ hoặc gọi thẳng máy chủ mà không có mã máy thì không thao tác được');

 const N=await may('N');await vao(N,'reg','moi');assert.equal(await N.t('me.user'),'moi');dat('đăng ký tài khoản mới khi đã bật');
 // tự gỡ máy
 await C.t("srv('bqgo',{ma:'"+mA+"'})");await C.t('srvCheck()');assert.equal(await C.t('RO()'),false);await A.t('srvCheck()');assert.equal(await A.t('RO()'),true);await A.t('showBanQuyen()');await A.doi("document.querySelector('#bqX')");await chup(A,'2-muc-ban-quyen');dat('tự gỡ máy cũ thì máy mới dùng được, máy cũ chỉ còn xem');
 A.mang(false);await A.t('logout()');assert.match(await loiVao(A,'in','an'),/quá hạn dùng khi mất mạng/);A.mang(true);dat('máy đã gỡ không dùng được khi ngắt mạng');
 const mB=await B.t('bqMa()'),mC=await C.t('bqMa()');for(const[x,y]of[[C,mB],[B,mC]]){await x.t(`srv('bqgo',{ma:'${y}'})`);await(x===C?B:C).t('srvCheck()')}
 assert.equal(await B.t(`srv('bqgo',{ma:'${await B.t('bqMa()')}'}).catch(e=>e.ma)`),'cho');dat('quá 3 lần gỡ trong 30 ngày thì phải nhờ chủ');
 await chu.t("srv('bqquan',{of:'an',viec:'so',so:5})");for(const p of[B,C]){await p.t('srvCheck()');assert.equal(await p.t('RO()'),false)}await vao(A,'in','an');assert.equal(await A.t('RO()'),false);dat('chủ đặt riêng 5 máy cho một tài khoản, các máy tự mở lại');
 await chu.t(`srv('bqquan',{of:'an',viec:'chan',ma:'${mB}'})`);await B.t('srvCheck()');assert.equal(await B.t('RO()'),true);assert.equal(await B.t(`srv('bqgo',{ma:'${mA}'}).catch(e=>e.ma)`),'quyen');dat('chủ chặn một máy: máy đó chỉ xem, không gỡ được máy khác');
 // hai máy vào cùng lúc khi chỉ còn một chỗ
 await chu.t("srv('bqquan',{of:'an',viec:'so',so:3})");const ma16=async s=>A.t(`bqBam('T','${s}')`),M=await Promise.all([...'abcdefgh'].map(ma16));await Promise.all(M.map(mm=>api({op:'toi',token:tok,mm,mt:'x'})));assert.ok(sql("SELECT COUNT(*) n FROM bqmay WHERE u='an' AND tt=0")[0].n<=3);dat('nhiều máy vào cùng lúc không vượt số máy');
 }else{

 // mất mạng, sửa giấy phép, chép sang máy khác, vặn đồng hồ
 A.mang(false);await A.t('logout()');await vao(A,'in','an');assert.equal(await A.t('me.role'),'editor');assert.equal(await A.t('me.acc.exp'),'20991231');dat('máy hợp lệ dùng tiếp khi mất mạng');
 const luu=await A.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/^tuna-(srv-off|bq-gp)/.test(k))));
 const E=await may('E');await E.evaluate(o=>{for(const k in o)localStorage.setItem(k,o[k])},luu);E.mang(false);assert.match(await loiVao(E,'in','an'),/quá hạn dùng khi mất mạng/);dat('chép dữ liệu đăng nhập sang máy khác không dùng được');
 await A.t('logout()');await A.evaluate(()=>{const k='tuna-bq-gp:an',o=JSON.parse(localStorage[k]),[p,s]=o.gp.split('.'),g=JSON.parse(atob(p.replace(/-/g,'+').replace(/_/g,'/')));g.den+=9e8;g.vt='chu';o.gp=btoa(JSON.stringify(g)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')+'.'+s;localStorage[k]=JSON.stringify(o)});
 assert.match(await loiVao(A,'in','an'),/quá hạn/);dat('sửa hạn, sửa quyền trong giấy phép thì bị từ chối');
 await A.evaluate(o=>{for(const k in o)localStorage.setItem(k,o[k])},luu);const lech=n=>A.evaluate(n=>{const g=window.__dn||(window.__dn=Date.now.bind(Date));Date.now=()=>g()+n*864e5},n);
 await lech(6);await vao(A,'in','an');assert.equal(await A.t('me.role'),'editor');await A.t('logout()');await lech(8);assert.match(await loiVao(A,'in','an'),/quá hạn/);await lech(1);assert.match(await loiVao(A,'in','an'),/quá hạn/);dat('quá 7 ngày không mạng thì dừng, vặn lùi đồng hồ cũng không được');
 await A.evaluate(()=>{Date.now=window.__dn;localStorage.removeItem('tuna-bq-gio')});A.mang(true);await vao(A,'in','an');

 // gia hạn trực tuyến
 sql("UPDATE tk SET han='20200101' WHERE id='an'");await A.t('srvCheck()');assert.equal(await A.t('RO()'),true);assert.equal(await A.t('me.acc.hethan'),true);
 await A.t('showBanQuyen()');await A.doi("document.querySelector('#bqX')");await A.selectOption('#bqX select','6');await A.click('#bqX button');await A.doi("/Đã gửi yêu cầu 6 tháng/.test($('bqL').textContent)");
 await chu.t('showBanQuyen()');await chu.doi("/Xin 6 tháng/.test($('bqL')?.textContent||'')");assert.equal(await chu.evaluate(()=>document.querySelector('#bqL [data-r] [data-th]').value),'6');await chu.click('#bqL [data-ds]');await chu.doi("document.querySelector('#bqL [data-m]')");await chup(chu,'3-chu-quan-ly');
 await chu.click('#bqL [data-gh]');await chu.doi("!/Xin 6 tháng/.test($('bqL')?.textContent||'')");await A.t('srvCheck()');assert.equal(await A.t('RO()'),false);assert.ok(await A.t('me.acc.exp>today8()'));dat('khách gửi yêu cầu, chủ bấm một lần, máy khách tự nhận hạn mới');

 // máy không bao giờ có mạng, dùng mã phần cứng
 const F=await may('F',{khung:'guid-1|bios-1'});F.mang(false);await F.click('#bqLg a');const mF=await F.t('bqMa()');assert.match(mF,/^W/);
 await chu.fill('#bqC [name=m]',mF.slice(0,15)+(mF[15]==='0'?'1':'0'));await chu.fill('#bqC [name=u]','khach');await chu.click('#bqC button');await cho(600);assert.equal(await chu.t("$('bqCo').textContent"),'');
 await chu.fill('#bqC [name=m]',mF.replace(/(.{4})(?=.)/g,'$1-').toLowerCase());await chu.click('#bqC button');await chu.doi("$('bqCo').querySelector('textarea')");const kh=await chu.t("$('bqCo').querySelector('textarea').value");
 const kich=async(p,c)=>{await p.fill('#luser','khach');await p.fill('#lpass','matkhau9');await p.fill('#bqLc',c);await p.click('#bqLb');await p.waitForFunction(()=>document.getElementById('lerr').textContent||!document.getElementById('lgGate').hidden||__t('!!me'));return p.t("$('lerr').textContent")};
 assert.match(await kich(F,'0'+kh.slice(8)),/không đúng/);await chup(F,'4-kich-hoat-khong-mang');assert.equal(await kich(F,kh),'');await dongY(F);await F.doi('!!me');assert.equal(await F.t('RO()'),false);await F.t('srvCheck()');assert.equal(await F.t('RO()'),false);
 await F.mo();await F.fill('#luser','khach');await F.fill('#lpass','matkhau9');await F.click('#lgo');await F.doi('!!me');assert.equal(await F.t('RO()'),false);dat('máy không mạng: kích hoạt bằng mã, mở lại vẫn vào được; mã bị sửa hạn thì từ chối');
 F.mang(true);await F.t('logout()');await F.fill('#luser','khach');await F.fill('#lpass','matkhau9');await F.click('#lgo');await F.doi('!!me');assert.equal(await F.t('RO()'),false);dat('sau này có mạng mà tài khoản chưa có trên máy chủ vẫn dùng được mã kích hoạt');
 const H=await may('H',{khung:'guid-1|bios-2'});H.mang(false);await H.click('#bqLg a');assert.match(await kich(H,kh),/không đúng/);dat('nhân bản ổ đĩa sang máy khác phần cứng thì mã kích hoạt không chạy');

 // tắt lại
 await chu.t("srv('bqdat',{bat:false,so:2,ngoai:7})");await B.t('srvCheck()');assert.equal(await B.t('RO()'),false);assert.equal(await B.t("lsG('tuna-bq-gp:an','')"),'');dat('chủ tắt: mọi máy trở lại như trước');
 }
 assert.deepEqual(loi,[]);dat('không có lỗi trang');
 console.log('ĐẠT '+ok+' mục. Nhật ký máy chủ có lỗi: '+(fs.readFileSync(D+'/php.log','utf8').match(/tuna: .*|PHP .*/g)||['không']).join('\n'));
}catch(e){console.error(e);console.log('lỗi trang:',loi.slice(0,8));console.log((fs.readFileSync(D+'/php.log','utf8').match(/tuna: .*|PHP .*/g)||[]).slice(0,8));process.exitCode=1}
finally{await b.close();php.kill();web.close();fs.rmSync(D,{recursive:true,force:true})}
