#!/usr/bin/env python3
"""Ghép srv.js, ban-quyen.js, cong-tac.js vào index.html của phần mềm. Chạy: patch.py <index.html> [địa chỉ máy chủ].
Chạy lại được: lần sau chỉ thay khối của các tệp này và địa chỉ."""
import re, sys, pathlib

f = pathlib.Path(sys.argv[1]); url = sys.argv[2] if len(sys.argv) > 2 else None
s = f.read_text(encoding='utf-8'); js = ''.join((pathlib.Path(__file__).parent / t).read_text(encoding='utf-8') for t in ('srv.js', 'ban-quyen.js', 'cong-tac.js'))
A, Z = '/* ===== máy chủ tài khoản và dự án (iNET', '/* hết khối máy chủ */\n'

def thay(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90])
    s = s.replace(a, b)

if A in s:
    cu = re.search(r"const SRV_URL='([^']*)'", s).group(1)
    i, j = s.index(A), s.index(Z) + len(Z)
    s = s[:i] + js + Z + s[j:]
    url = cu if url is None else url
else:
    # đặt trước hộp thoại kho Google Drive: đã có lsG, DRV, kb, ts2vn
    thay('/* --- hộp thoại Kho Google Drive --- */', js + Z + '/* --- hộp thoại Kho Google Drive --- */')
    thay('<div id="lnameW" hidden><label for="lname">Họ tên</label><input id="lname" autocomplete="name"></div>',
         '<div id="lnameW" hidden><label for="lname">Họ tên</label><input id="lname" autocomplete="name"></div>\n <div id="llhW" hidden><label for="llh">Điện thoại hoặc email (không bắt buộc)</label><input id="llh" autocomplete="tel" maxlength="80"></div>')
    thay(' ACC={mode:\'local\',list:localList()}}\nfunction localList', ' if(!cl&&srvUrl())return srvLoad();\n ACC={mode:\'local\',list:localList()}}\nfunction localList')
    thay("' (Bản này chưa cài khóa chủ.)');legalForm()}", "' (Bản này chưa cài khóa chủ.)');srvLoginText();legalForm()}")
    thay("$('lcard').addEventListener('submit',async e=>{e.preventDefault();", "$('lcard').addEventListener('submit',async e=>{e.preventDefault();if(ACC.mode==='srv')return srvSubmit();")
    thay("async function effRole(a){", "async function effRole(a){if(a.srv)return a.role;")
    thay("function logout(){try{sessionStorage.removeItem('tuna-me')}catch(e){}persist();", "function logout(){try{sessionStorage.removeItem('tuna-me')}catch(e){}persist();srvOut();")
    thay("async function showAccounts(){", "async function showAccounts(){if(ACC.mode==='srv')return showSrvAcc();")
    thay("function showApprove(){", "function showApprove(){if(ACC.mode==='srv')return showSrvAcc();")
    thay("async function saveAccount(a){", "async function saveAccount(a){if(ACC.mode==='srv'){if(SRV.tok)await srv('dongy',{dongy:a.consent||null});return}")
    thay("const drvMode=()=>ACC.mode==='db'?'mcp':'gas';", "const drvMode=()=>ACC.mode==='db'?'mcp':ACC.mode==='srv'?'srv':'gas';")
    thay("async function drvSave(quiet){", "async function drvSave(quiet){if(drvMode()==='srv')return srvSave(quiet);")
    thay("async function showDrive(focus){", "async function showDrive(focus){if(drvMode()==='srv')return showSrv();")
    thay("redoS.push(JSON.stringify(S));S=JSON.parse(undoS.pop());", "redoS.push(JSON.stringify(S));srvKeep(()=>{S=JSON.parse(undoS.pop())});")
    thay("undoS.push(JSON.stringify(S));S=JSON.parse(redoS.pop());", "undoS.push(JSON.stringify(S));srvKeep(()=>{S=JSON.parse(redoS.pop())});")
    thay(":['Lưu lên Kho Google Drive',", ":drvMode()==='srv'?['Lưu dự án lên máy chủ','Dự án anh/chị chọn lưu được gửi qua kết nối mã hóa tới máy chủ của Bên cung cấp đặt tại Việt Nam, giữ tối đa 30 phiên bản mỗi dự án. Chủ phần mềm mở xem được khi cần hỗ trợ, mỗi lần mở đều ghi nhật ký. Khi anh/chị chia sẻ dự án hoặc được chia sẻ, thay đổi tự gửi lên và những người cùng làm thấy tên tài khoản, lúc đang mở, lịch sử sửa của nhau.']:['Lưu lên Kho Google Drive',")
    thay("<tr><td>Lưu dự án lên Kho Google Drive (tùy chọn)</td>", "<tr><td>${drvMode()==='srv'?'Lưu dự án lên máy chủ':'Lưu dự án lên Kho Google Drive'} (tùy chọn)</td>")
    thay("const B={\n async hello(maKho){", "const B={\n async hello(maKho){if(drvMode()==='srv')return{vt:'chu'};")
    thay(" async list(all){", " async list(all){if(drvMode()==='srv')return(await srv('ds',all?{of:'*'}:{})).ds;")
    thay("'Google Drive','Dự án có thay đổi chưa lưu lên Drive hơn 1 ngày'", "drvMode()==='srv'?'Máy chủ':'Google Drive','Dự án có thay đổi chưa lưu lên '+(drvMode()==='srv'?'máy chủ':'Drive')+' hơn 1 ngày'")
    thay("dsCard('Dự án của từng người trên kho Google Drive',", "dsCard('Dự án của từng người trên '+(drvMode()==='srv'?'máy chủ':'kho Google Drive'),")
    thay("đã lưu lên Drive của Anh", "đã lưu lên '+(drvMode()==='srv'?'máy chủ':'Drive của Anh')+'")
    thay("r='Mở kho Google Drive'", "r=drvMode()==='srv'?'Mở kho dự án trên máy chủ':'Mở kho Google Drive'")
    thay("r='Đang lưu dự án lên Google Drive'", "r='Đang lưu dự án lên '+(drvMode()==='srv'?'máy chủ':'Google Drive')")
    thay("/drive|dam may/.test(s)", "/drive|dam may|may chu/.test(s)")
if url is not None:
    assert url == '' or re.fullmatch(r'https://[a-z0-9.-]+/api/', url), url
    s = re.sub(r"const SRV_URL='[^']*'", "const SRV_URL='%s'" % url, s, count=1)
f.write_text(s, encoding='utf-8'); print('ok', len(s))
