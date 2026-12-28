// Thử thật nhiều người cùng làm: chạy máy chủ PHP tạm và ba trình duyệt trên cùng một dự án.
//   node may-chu-inet/thu/nhieu-nguoi.mjs 1   (cùng sửa, mất mạng, lịch sử, khôi phục)
//   node may-chu-inet/thu/nhieu-nguoi.mjs 2 [thư mục lưu ảnh]   (sửa dồn dập, bản lưu, quyền, giao diện). Hai phần chạy song song được.
import {createRequire} from 'node:module';import {spawn,execFileSync} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import http from 'node:http';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright'),G=path.resolve(import.meta.dirname,'../..'),PHAN=+process.argv[2]||1,ANH=process.argv[3]||'',CG=8120+PHAN*10,D=fs.mkdtempSync(path.join(os.tmpdir(),'tuna-'));fs.mkdirSync(D+'/du-an');
const API=`http://127.0.0.1:${CG}/`,php=spawn('php',['-d','post_max_size=32M','-d','memory_limit=192M','-S','127.0.0.1:'+CG,G+'/may-chu-inet/api/index.php'],{env:{...process.env,TUNA_DATA:D,PHP_CLI_SERVER_WORKERS:'4'},stdio:['ignore','ignore',fs.openSync(D+'/php.log','w')]});
// lộ vài biến bên trong để thử, bỏ khung 3D cho nhanh; chỉ trong bản gửi cho trình duyệt thử
const html=fs.readFileSync(G+'/index.html','utf8').replace("setTool('select');init3D();",()=>"setTool('select');"),i=html.lastIndexOf('}\n</script>'),trang=html.slice(0,i)+'\nwindow.__t=x=>eval(x);\n'+html.slice(i);
const web=http.createServer((q,r)=>{r.setHeader('Content-Type','text/html; charset=utf-8');r.end(trang)}).listen(CG+1);
const sql=(...a)=>execFileSync('php',['-r','$d=new PDO("sqlite:".$argv[1]);$d->exec("PRAGMA busy_timeout=5000");echo json_encode($d->query($argv[2])->fetchAll(PDO::FETCH_ASSOC));',D+'/tuna.db',...a]).toString();
const cho=ms=>new Promise(r=>setTimeout(r,ms));let ok=0;const dat=t=>{ok++;console.log('  đạt:',t)};
const b=await chromium.launch(),loi=[];
async function mo(u,ten){const c=await b.newContext({viewport:{width:1440,height:860}});await c.addInitScript(a=>{localStorage.setItem('tuna-srv-url',a)},API);const p=await c.newPage();
 p.on('pageerror',e=>loi.push(u+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|favicon/.test(m.text()))loi.push(u+': '+m.text())});await p.goto(`http://127.0.0.1:${CG+1}/`,{waitUntil:'commit'});
 await p.waitForFunction(()=>window.__t&&__t('ACC.mode')==='srv');
 await p.evaluate(([u,ten])=>{const $=i=>document.getElementById(i);__t("loginMode('reg')");$('luser').value=u;$('lname').value=ten;$('lpass').value=$('lpass2').value='matkhau1';if($('llh'))$('llh').value=u+'@thu.vn';$('lcTos').checked=$('lcDp').checked=$('lcDrv').checked=true;$('lcard').requestSubmit()},[u,ten]);
 await p.waitForFunction(()=>__t('!!me'),null,{timeout:60000});sql(`UPDATE tk SET vt='nd',han='0' WHERE id='${u}'`);await p.evaluate(()=>__t('srvCheck()'));await p.waitForFunction(()=>__t('!RO()'));p.t=x=>p.evaluate(x=>__t(x),x);return p}
const doi=(p,x,n=30000)=>p.waitForFunction(x=>{try{return!!__t(x)}catch(e){return false}},x,{timeout:n,polling:200});
const van=p=>p.t("JSON.stringify([cgmChup().els.slice().sort((a,b)=>a.id-b.id),cgmChup().levels,cgmChup().info])");
const khop=async(...P)=>{for(let k=0;k<40;k++){await cho(500);const V=await Promise.all(P.map(p=>p.t('[CGM.da,CGM.rev,!!CGM.ban,CGM.dang].join()')));if(new Set(V).size===1&&!/true/.test(V[0])&&!V[0].startsWith('0'))break}
 const X=await Promise.all(P.map(async p=>JSON.parse(await van(p))));for(const x of X.slice(1))assert.deepEqual(x,X[0]);return X[0]};
try{
 const A=await mo('an','Nguyễn An'),B=await mo('binh','Trần Bình'),C=await mo('chi','Lê Chi');
 await A.t("mut(()=>{genHouse(TPLS.find(t=>t.id==='pho4m')||TPLS[0]);S.info.name='Nhà phố chung'},'Dựng mẫu')");await A.t('srvSave(false)');await doi(A,'CGM.da&&CGM.rev===1');
 const da=await A.t('CGM.da');await A.t(`srv('chia',{da:${da},of:'binh',q:'sua'})`);await A.t(`srv('chia',{da:${da},of:'chi',q:'xem'})`);
 const mo1=async p=>{const pb=await p.t(`srv('pb',{da:${da}}).then(r=>r.ds[0].id)`);await p.t(`srvOpen('${pb}')`);await doi(p,'CGM.da')};await mo1(B);await mo1(C);
 await doi(A,'cgmKhac().length===2');await khop(A,B,C);dat('ba người mở cùng một dự án, nội dung giống nhau');
 assert.equal(await C.t('CGM.k'),'xem');
 const w=JSON.parse(await A.t("JSON.stringify(S.els.filter(e=>e.t==='wall').slice(0,4).map(e=>e.id))")),cot=await A.t("S.els.find(e=>e.t==='col').id");
 if(PHAN===1){
 // sửa cùng lúc, khác chỗ và trùng chỗ
 await doi(A,'S.nid>=1e5');await doi(B,'S.nid>=1e5');assert.notEqual(await A.t('Math.floor(S.nid/1e5)'),await B.t('Math.floor(S.nid/1e5)'));
 await Promise.all([A.t(`mut(()=>{elOf(${w[0]}).th=0.33;NE({t:'col',lv:curLv,x:1,y:1,b:.3,d:.3})},'An sửa tường, thêm cột')`),B.t(`mut(()=>{elOf(${w[1]}).th=0.11;NE({t:'col',lv:curLv,x:2,y:2,b:.4,d:.4})},'Bình sửa tường, thêm cột')`)]);
 await khop(A,B,C);for(const p of[A,B,C]){assert.equal(await p.t(`elOf(${w[0]}).th`),.33);assert.equal(await p.t(`elOf(${w[1]}).th`),.11)}dat('hai người sửa hai chỗ cùng lúc, giữ đủ cả hai, người chỉ xem cũng thấy');
 await Promise.all([A.t(`mut(()=>{elOf(${w[2]}).th=0.23},'An')`),B.t(`mut(()=>{elOf(${w[2]}).th=0.24},'Bình')`)]);await khop(A,B,C);assert.ok([.23,.24].includes(await A.t(`elOf(${w[2]}).th`)));
 assert.ok((await A.t('LOG.map(x=>x.m).join()')+await B.t('LOG.map(x=>x.m).join()')).includes('cùng sửa'));dat('hai người sửa trùng một số liệu: mọi máy ra cùng kết quả và có báo');
 // hoàn tác chỉ lùi việc của mình
 await A.t(`mut(()=>{elOf(${cot}).b=0.77},'An sửa cột')`);await khop(A,B,C);await B.t(`mut(()=>{elOf(${w[3]}).th=0.44},'Bình sửa')`);await khop(A,B,C);await A.t('undo()');await khop(A,B,C);
 assert.notEqual(await B.t(`elOf(${cot}).b`),.77);assert.equal(await A.t(`elOf(${w[3]}).th`),.44);await A.t('redo()');await khop(A,B,C);assert.equal(await B.t(`elOf(${cot}).b`),.77);dat('hoàn tác, làm lại chỉ ảnh hưởng việc của mình');
 // mất mạng rồi có lại, tải lại trang giữa chừng
 await B.context().setOffline(true);await B.t(`mut(()=>{elOf(${w[0]}).th=0.55},'Bình sửa lúc mất mạng')`);await A.t(`mut(()=>{elOf(${w[1]}).th=0.66},'An sửa')`);await cho(4000);await B.context().setOffline(false);
 await B.reload({waitUntil:'commit'});await doi(B,'CGM.da&&!CGM.ban',60000);await khop(A,B,C);assert.equal(await A.t(`elOf(${w[0]}).th`),.55);assert.equal(await B.t(`elOf(${w[1]}).th`),.66);dat('sửa lúc mất mạng rồi tải lại trang vẫn ghép đủ');
 const r0=await A.t('CGM.rev');await C.reload({waitUntil:'commit'});await A.reload({waitUntil:'commit'});await doi(A,'CGM.da');await doi(C,'CGM.da');await cho(6000);await khop(A,B,C);assert.equal(await A.t('CGM.rev'),r0);dat('chỉ mở lại thì không sinh thay đổi');
 // nhật ký, đảo lại, đưa về thời điểm cũ
 await B.t("mut(()=>{S.els=S.els.filter(e=>e.t!=='col')},'Bình xóa hết cột')");const n0=await A.t("S.els.filter(e=>e.t==='col').length");await khop(A,B,C);assert.equal(await A.t("S.els.filter(e=>e.t==='col').length"),0);
 const ls=JSON.parse(await A.t(`srv('ls',{da:${da}}).then(r=>JSON.stringify(r.ds))`));assert.equal(ls[0].u,'binh');assert.ok(ls[0].tom.includes('xóa hết cột'));
 const el=JSON.parse(await A.t(`srv('ls',{da:${da},el:'${w[1]}'}).then(r=>JSON.stringify(r.ds))`));assert.ok(el.length>=2&&el.length<ls.length);dat('lịch sử ghi đúng ai sửa gì, lọc được theo cấu kiện');
 await A.t(`cgmTra(${JSON.stringify(ls[0])})`);await khop(A,B,C);assert.equal(await B.t("S.els.filter(e=>e.t==='col').length"),n0);dat('đảo lại đúng một thay đổi của người khác');
 const dau=ls.find(x=>x.rev===1);await A.t(`cgmVeLuc(${JSON.stringify(dau)})`);await khop(A,B,C);assert.notEqual(await B.t(`elOf(${w[0]}).th`),.55);await A.t('undo()');await khop(A,B,C);assert.equal(await B.t(`elOf(${w[0]}).th`),.55);dat('đưa cả dự án về lúc cũ, hoàn tác được');
 }else{
 // sửa dồn dập từ hai máy
 for(let k=0;k<12;k++){await Promise.all([A,B].map((p,j)=>p.t(`mut(()=>{NE({t:'col',lv:curLv,x:${k},y:${j},b:.2,d:.2});const e=S.els[(${k}*37+${j}*11)%S.els.length];if(e.t==='wall')e.th=${(k+1)/50}},'Dồn dập')`)));await cho(700)}
 const s={els:(await khop(A,B,C))[0]};assert.equal(new Set(s.els.map(e=>e.id)).size,s.els.length);dat('sửa dồn dập từ hai máy, không trùng mã, vẫn khớp');
 // bản lưu đầy đủ trên máy chủ dựng lại đúng
 await A.t('srvSave(false)');const t=JSON.parse(await C.t(`cgmTai(${da},0).then(r=>JSON.stringify(r.d.els.sort((a,b)=>a.id-b.id)))`));assert.deepEqual(t,s.els);dat('bản lưu trên máy chủ đúng bằng dự án đang mở');
 // mô hình 3D nhập từ ngoài: máy khác tự tải hình về
 await A.t("(async()=>{await m3Put('m3_thu1',m3Enc({parts:1,half:[1,1,1],two:0,tris:1,mats:[{n:'a',c:1,op:1,tex:null,pos:new Float32Array(9),nor:new Int8Array(12),uv:null}],tex:[]}));mut(()=>{S.m3d=[{id:1,k:'m3_thu1',name:'Khối',fmt:'STL',tris:1,half:[1,1,1],up:'z',s:1,x:0,y:0,z:0,rot:0,op:1,hide:false}]},'Nhập mô hình 3D')})()");
 await doi(C,"M3.mem.has('m3_thu1')");dat('mô hình 3D nhập từ ngoài hiện ở máy người khác');
 // dự án lớn
 await A.t("mut(()=>{for(let i=0;i<6000;i++)NE({t:'col',lv:'L1',x:i%80,y:i/80|0,b:.2,d:.2})},'Thêm 6.000 cột')");await khop(A,B,C);
 const ms=await A.t("(()=>{const t=performance.now();S.els.at(-1).x+=1;const M=cgmChup();cgmDiff(CGM.B,cgmGhepDA(CGM.L,M,CGM.B).d);S.els.at(-1).x-=1;return performance.now()-t|0})()");assert.ok(ms<800,ms+' ms');dat('dự án hơn 6.000 cấu kiện vẫn khớp, mỗi lần ghép '+ms+' ms');
 // quyền
 const cam=await C.t(`srv('gui',{da:${da},rev:CGM.rev,du:'[]'}).catch(e=>e.ma)`);assert.equal(cam,'quyen');
 await C.t(`mut(()=>{S.els.pop()},'Chi sửa thử')`);await doi(C,'!S.xem');assert.equal((await khop(A,B))[0].length,s.els.length+6000);dat('người chỉ xem không ghi được vào dự án chung');
 await B.t(`sel=${w[0]};curLv=elOf(${w[0]}).lv;changed()`);await A.t(`curLv=elOf(${w[0]}).lv;setView('split');changed()`);await cho(6000);
 if(ANH){fs.mkdirSync(ANH,{recursive:true});await A.t('fitPlan()');await cho(1500);assert.equal(await A.t('JSON.parse(cgmKhac()[0].vt).s'),w[0]);await A.screenshot({path:ANH+'/man-hinh.png'});await A.t('showCgm()');await A.waitForSelector('.cgR');await cho(500);await A.screenshot({path:ANH+'/lich-su.png'});await A.click('.cgR [data-n=ct]');await cho(800);await A.screenshot({path:ANH+'/chi-tiet.png'});await A.setViewportSize({width:390,height:800});await cho(500);await A.screenshot({path:ANH+'/dien-thoai.png'});await A.setViewportSize({width:1440,height:860});await A.t('closeModal()')}
 await A.t(`srv('chia',{da:${da},of:'binh',q:''})`);await doi(B,'!S.srv&&!CGM.da');dat('bỏ chia sẻ thì máy kia tách ra, giữ bản riêng');
 }
 assert.deepEqual(loi,[]);dat('không có lỗi trang');
 console.log('ĐẠT '+ok+' mục. Nhật ký máy chủ có lỗi: '+(fs.readFileSync(D+'/php.log','utf8').match(/tuna: .*|PHP .*/g)||['không']).join('\n'));
}catch(e){console.error(e);console.log('lỗi trang:',loi.slice(0,8));console.log((fs.readFileSync(D+'/php.log','utf8').match(/tuna: .*|PHP .*/g)||[]).slice(0,8));process.exitCode=1}
finally{await b.close();php.kill();web.close();fs.rmSync(D,{recursive:true,force:true})}
