<?php
/**
 * TUNA BUILDER ALL IN ONE - MÁY CHỦ TÀI KHOẢN VÀ DỰ ÁN (PHP 8.3 + SQLite)
 *
 * Mọi yêu cầu là POST, thân JSON {op, ...}; trả về {ok:true,...} hoặc {ok:false, ma, loi}.
 * - Mật khẩu không gửi lên: phần mềm gửi khóa PBKDF2 (64 ký tự hex), máy chủ chỉ giữ giá trị băm của khóa đó.
 * - Chủ phần mềm chứng minh quyền chủ bằng chữ ký của "mã chủ" (ECDSA P-256); ở đây chỉ có khóa công khai.
 * - Quyền: chu (chủ), nd (được thao tác, có hạn), xem (chỉ xem, chờ duyệt); khoa = 1 thì không vào được.
 * - Cột thu: 0 = chưa dùng thử, 1 = đang (hoặc vừa hết) dùng thử, 2 = đã qua dùng thử, chủ đã duyệt hoặc thu hồi.
 * Tệp này công khai trong kho mã: không ghi mật khẩu, mã bí mật vào đây.
 */
declare(strict_types=1);

const PHIEN_BAN = 2;
const CHU_X = 'BBBmERktUTwa7B9FsfKjvtIc6_7jP5madVHM3orTggI';
const CHU_Y = 'Z14xZJV0Ci6CcR7ZQlIUx_VvtbIL11sxXnSFu-Ah8IQ';
const GIU = 30;                    // số phiên bản giữ cho mỗi dự án
const MAX_LUU = 25 * 1048576;      // dung lượng tối đa một lần lưu
const MAX_DA = 100;                // số dự án tối đa của một tài khoản
const MAX_TK_BYTE = 300 * 1048576; // tổng dung lượng (đã nén) của một tài khoản
const MAX_TK = 2000;               // số tài khoản tối đa
const TRONG_TOI_THIEU = 1500 * 1048576; // ổ đĩa còn ít hơn mức này thì ngừng nhận lưu
const THU_NGAY = 14;                // số ngày dùng thử khi chủ chưa đặt số khác (0 = không tự mở dùng thử)
const THU_DA = 5;                  // số dự án tối đa của tài khoản dùng thử
const THU_BYTE = 50 * 1048576;     // tổng dung lượng (đã nén) của tài khoản dùng thử
const PHIEN_NGAY = 30;             // số ngày không dùng thì phải đăng nhập lại
const CONG_TAC = 1;                // phiên bản phần nhiều người cùng làm; phần mềm hỏi số này để biết máy chủ có hỗ trợ
const MAX_GUI = 12 * 1048576;      // dung lượng tối đa một lần gửi thay đổi
const GIU_TD = 3000;               // số thay đổi giữ cho mỗi dự án
const CO_MAT = 40;                 // quá số giây này không thấy hỏi thì coi như đã rời dự án
const CHUP_SAU = 40;               // đủ số thay đổi này thì nhờ phần mềm chụp lại toàn bộ dự án

date_default_timezone_set('Asia/Ho_Chi_Minh');

final class Loi extends Exception
{
    public function __construct(string $loi, public string $ma = 'loi', public array $them = [])
    {
        parent::__construct($loi);
    }
}

function thuMuc(): string
{
    return rtrim(getenv('TUNA_DATA') ?: '/var/lib/tuna', '/');
}

function khoaCong(): array
{
    // Hai biến môi trường chỉ dùng khi chạy thử tự động.
    return [getenv('TUNA_CHU_X') ?: CHU_X, getenv('TUNA_CHU_Y') ?: CHU_Y];
}

function db(): PDO
{
    static $d = null;
    if ($d) return $d;
    $d = new PDO('sqlite:' . thuMuc() . '/tuna.db', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $d->exec('PRAGMA busy_timeout=8000');
    $d->exec('PRAGMA journal_mode=WAL');
    $d->exec('PRAGMA foreign_keys=ON');
    if ((int)$d->query('PRAGMA user_version')->fetchColumn() < 1) {
        $d->exec("
        BEGIN IMMEDIATE;
        CREATE TABLE IF NOT EXISTS tk(id TEXT PRIMARY KEY, ten TEXT NOT NULL, lh TEXT NOT NULL DEFAULT '', h TEXT NOT NULL,
          vt TEXT NOT NULL DEFAULT 'xem', han TEXT NOT NULL DEFAULT '0', khoa INTEGER NOT NULL DEFAULT 0,
          ghichu TEXT NOT NULL DEFAULT '', dongy TEXT NOT NULL DEFAULT '', madung TEXT NOT NULL DEFAULT '', tao TEXT NOT NULL, cuoi TEXT NOT NULL DEFAULT '');
        CREATE TABLE IF NOT EXISTS phien(h TEXT PRIMARY KEY, u TEXT NOT NULL REFERENCES tk(id) ON DELETE CASCADE, cuoi INTEGER NOT NULL, may TEXT NOT NULL DEFAULT '');
        CREATE INDEX IF NOT EXISTS phien_u ON phien(u);
        CREATE TABLE IF NOT EXISTS da(id INTEGER PRIMARY KEY AUTOINCREMENT, u TEXT NOT NULL, ten TEXT NOT NULL, xoa TEXT);
        CREATE INDEX IF NOT EXISTS da_u ON da(u);
        CREATE TABLE IF NOT EXISTS pb(stt INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, da INTEGER NOT NULL REFERENCES da(id) ON DELETE CASCADE,
          ts TEXT NOT NULL, u TEXT NOT NULL, size INTEGER NOT NULL, gz INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS pb_da ON pb(da, stt);
        CREATE TABLE IF NOT EXISTS chia(da INTEGER NOT NULL REFERENCES da(id) ON DELETE CASCADE, u TEXT NOT NULL REFERENCES tk(id) ON DELETE CASCADE, q TEXT NOT NULL, PRIMARY KEY(da,u));
        CREATE TABLE IF NOT EXISTS nk(t TEXT NOT NULL, u TEXT NOT NULL, viec TEXT NOT NULL, ct TEXT NOT NULL DEFAULT '');
        CREATE TABLE IF NOT EXISTS dy(t TEXT NOT NULL, u TEXT NOT NULL, ct TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS gh(k TEXT PRIMARY KEY, n INTEGER NOT NULL, den INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS thach(n TEXT PRIMARY KEY, den INTEGER NOT NULL);
        PRAGMA user_version=1;
        COMMIT;");
    }
    if ((int)$d->query('PRAGMA user_version')->fetchColumn() < 2) {
        gd(function () use ($d) {
            // Yêu cầu khác có thể vừa nâng cấp xong trong lúc chờ khóa ghi.
            if ((int)$d->query('PRAGMA user_version')->fetchColumn() >= 2) return;
            $d->exec("ALTER TABLE tk ADD COLUMN thu INTEGER NOT NULL DEFAULT 0");
            $d->exec("ALTER TABLE tk ADD COLUMN muon TEXT NOT NULL DEFAULT ''");
            $d->exec("CREATE TABLE ch(k TEXT PRIMARY KEY, v TEXT NOT NULL)");
            $d->exec('PRAGMA user_version=2');
        });
    }
    if (!$d->query("SELECT 1 FROM sqlite_master WHERE name='td'")->fetchColumn()) {
        gd(function () use ($d) {
            // Yêu cầu khác có thể vừa nâng cấp xong trong lúc chờ khóa ghi.
            if ($d->query("SELECT 1 FROM sqlite_master WHERE name='td'")->fetchColumn()) return;
            // rev: số thứ tự thay đổi của dự án. pb.rev: bản lưu đầy đủ chụp ở số nào. td: từng thay đổi, ai làm, lúc nào.
            $d->exec('ALTER TABLE da ADD COLUMN rev INTEGER NOT NULL DEFAULT 0');
            $d->exec('ALTER TABLE pb ADD COLUMN rev INTEGER NOT NULL DEFAULT 0');
            $d->exec("CREATE TABLE td(da INTEGER NOT NULL REFERENCES da(id) ON DELETE CASCADE, rev INTEGER NOT NULL, t INTEGER NOT NULL, u TEXT NOT NULL,
              kieu TEXT NOT NULL, gz INTEGER NOT NULL DEFAULT 0, tom TEXT NOT NULL DEFAULT '', ids TEXT NOT NULL DEFAULT '', du BLOB, PRIMARY KEY(da, rev))");
            // mat: ai đang mở dự án; so: dải số riêng của từng người để cấu kiện hai người vẽ cùng lúc không trùng số.
            $d->exec("CREATE TABLE mat(da INTEGER NOT NULL REFERENCES da(id) ON DELETE CASCADE, so INTEGER NOT NULL, u TEXT NOT NULL REFERENCES tk(id) ON DELETE CASCADE,
              ma TEXT NOT NULL, t INTEGER NOT NULL, vt TEXT NOT NULL DEFAULT '', PRIMARY KEY(da, so))");
            $d->exec('CREATE TABLE m3(da INTEGER NOT NULL REFERENCES da(id) ON DELETE CASCADE, k TEXT NOT NULL, gz INTEGER NOT NULL, PRIMARY KEY(da, k))');
            $d->exec('UPDATE pb SET rev=(SELECT COUNT(*) FROM pb x WHERE x.da=pb.da AND x.stt<=pb.stt)');
            $d->exec('UPDATE da SET rev=(SELECT COALESCE(MAX(rev),0) FROM pb WHERE pb.da=da.id)');
            foreach ($d->query('SELECT da, rev, ts, u FROM pb')->fetchAll() as $p) {
                $t = DateTime::createFromFormat('Ymd-His', $p['ts']);
                $d->prepare("INSERT INTO td(da,rev,t,u,kieu) VALUES(?,?,?,?,'toan')")->execute([$p['da'], $p['rev'], $t ? $t->getTimestamp() : 0, $p['u']]);
            }
        });
    }
    return $d;
}

function q(string $sql, array $p = []): PDOStatement
{
    $s = db()->prepare($sql);
    $s->execute($p);
    return $s;
}
function mot(string $sql, array $p = []): ?array
{
    $r = q($sql, $p)->fetch();
    return $r ?: null;
}
function so(string $sql, array $p = []): int
{
    return (int)q($sql, $p)->fetchColumn();
}
/** Chạy trong một giao dịch ghi để hai người lưu cùng lúc không đè nhau. */
function gd(callable $f): mixed
{
    db()->exec('BEGIN IMMEDIATE');
    try {
        $r = $f();
        db()->exec('COMMIT');
        return $r;
    } catch (Throwable $e) {
        db()->exec('ROLLBACK');
        throw $e;
    }
}

function chuoi(array $r, string $k, int $n = 200): string
{
    $v = $r[$k] ?? '';
    if (!is_scalar($v)) throw new Loi('Dữ liệu gửi lên không đúng');
    return mb_substr(trim((string)preg_replace('/[\x00-\x1f\x7f]+/u', ' ', (string)$v)), 0, $n);
}
function tenTK(string $s): string
{
    $s = strtolower($s);
    if (!preg_match('/^[a-z0-9][a-z0-9._-]{0,39}$/', $s)) throw new Loi('Tên tài khoản chỉ gồm chữ không dấu, số, dấu chấm, gạch ngang, tối đa 40 ký tự');
    return $s;
}
function khoaMK(array $r, string $k = 'key'): string
{
    $v = $r[$k] ?? '';
    if (!is_string($v) || !preg_match('/^[0-9a-f]{64}$/', $v)) throw new Loi('Thiếu khóa đăng nhập');
    return $v;
}
function tenDA(array $r): string
{
    $s = trim((string)preg_replace('/\s+/u', ' ', (string)preg_replace('#[\\\\/:*?"<>|]#', ' ', chuoi($r, 'p', 200))));
    return mb_substr($s, 0, 80) ?: 'Du an';
}
function gio(): string { return date('c'); }
function ip(): string { return $_SERVER['REMOTE_ADDR'] ?? 'cli'; }
function nhatKy(string $u, string $viec, string $ct = ''): void
{
    q('INSERT INTO nk VALUES(?,?,?,?)', [gio(), $u, $viec, mb_substr($ct, 0, 300)]);
}

/** Giới hạn số lần: quá $max lần trong $giay giây thì báo chờ. */
function demLan(string $k, int $max, int $giay, bool $tang = true): void
{
    $t = time();
    $g = mot('SELECT n, den FROM gh WHERE k=?', [$k]);
    if ($g && $g['den'] <= $t) $g = null;
    if ($g && $g['n'] >= $max) throw new Loi('Thử quá nhiều lần. Chờ ' . max(1, (int)ceil(($g['den'] - $t) / 60)) . ' phút rồi thử lại.', 'cho');
    if ($tang) q('INSERT INTO gh VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN den<=? THEN 1 ELSE n+1 END, den=CASE WHEN den<=? THEN excluded.den ELSE den END', [$k, $t + $giay, $t, $t]);
}

/** Quyền đang có hiệu lực: chu, nd, xem. */
function quyen(array $a): string
{
    if ($a['vt'] === 'chu') return 'chu';
    return $a['vt'] === 'nd' && ($a['han'] === '0' || $a['han'] >= date('Ymd')) ? 'nd' : 'xem';
}
function hoSo(array $a): array
{
    return ['id' => $a['id'], 'ten' => $a['ten'], 'lh' => $a['lh'], 'vt' => quyen($a), 'han' => $a['han'], 'hethan' => $a['vt'] === 'nd' && quyen($a) === 'xem',
        'thu' => (int)$a['thu'] === 1, 'muon' => $a['muon'],
        'tao' => $a['tao'], 'dongy' => json_decode($a['dongy'] ?: 'null')];
}

/** Số ngày dùng thử tự mở khi đăng ký; 0 = tắt. */
function thuNgay(): int
{
    $v = mot("SELECT v FROM ch WHERE k='thu_ngay'");
    return $v ? (int)$v['v'] : THU_NGAY;
}
function hanThu(int $ngay): string { return date('Ymd', strtotime("+$ngay days")); }
/** Đưa điện thoại, email về một dạng để so trùng; chuỗi rỗng nếu không phải điện thoại hay email. */
function chuanLH(string $s): string
{
    $s = mb_strtolower(trim($s));
    if (preg_match('/^[^@\s]+@[^@\s]+\.[^@\s]+$/', $s)) return $s;
    if (!preg_match('/^[+\d\s().-]+$/', $s)) return '';
    $n = preg_replace('/^84(?=\d{9}$)/', '0', (string)preg_replace('/\D/', '', $s));
    return preg_match('/^0\d{9,10}$/', $n) ? $n : '';
}
function daDungThu(string $lh): bool
{
    foreach (q('SELECT lh FROM tk WHERE thu>0')->fetchAll(PDO::FETCH_COLUMN) as $x) if (chuanLH($x) === $lh) return true;
    return false;
}

function b64u(string $s): string { return (string)base64_decode(strtr($s, '-_', '+/'), true); }
/** Kiểm chữ ký ECDSA P-256 / SHA-256 dạng r||s (WebCrypto) bằng khóa công khai của chủ. */
function chuKyDung(string $noiDung, string $ky): bool
{
    $s = b64u($ky);
    [$x, $y] = array_map('b64u', khoaCong());
    if (strlen($s) !== 64 || strlen($x) !== 32 || strlen($y) !== 32) return false;
    $so = function (string $v): string {
        $v = ltrim($v, "\0");
        if ($v === '' || ord($v[0]) > 127) $v = "\0" . $v;
        return "\x02" . chr(strlen($v)) . $v;
    };
    $rs = $so(substr($s, 0, 32)) . $so(substr($s, 32));
    $der = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . "\x04" . $x . $y;
    $pem = "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
    return openssl_verify($noiDung, "\x30" . chr(strlen($rs)) . $rs, $pem, OPENSSL_ALGO_SHA256) === 1;
}

function moPhien(array $a, array $r): array
{
    $t = bin2hex(random_bytes(32));
    q('INSERT INTO phien VALUES(?,?,?,?)', [hash('sha256', $t), $a['id'], time(), chuoi($r, 'may', 120)]);
    q('UPDATE tk SET cuoi=? WHERE id=?', [gio(), $a['id']]);
    return ['ok' => true, 'token' => $t, 'tk' => hoSo($a)];
}
function aiDo(array $r): array
{
    $t = $r['token'] ?? '';
    if (!is_string($t) || !preg_match('/^[0-9a-f]{64}$/', $t)) throw new Loi('Cần đăng nhập', 'phien');
    $h = hash('sha256', $t);
    $p = mot('SELECT * FROM phien WHERE h=?', [$h]);
    if (!$p || $p['cuoi'] < time() - PHIEN_NGAY * 86400) throw new Loi('Phiên đăng nhập đã hết. Đăng nhập lại.', 'phien');
    $a = mot('SELECT * FROM tk WHERE id=?', [$p['u']]);
    if (!$a) throw new Loi('Phiên đăng nhập đã hết. Đăng nhập lại.', 'phien');
    if ($a['khoa']) throw new Loi('Tài khoản đã bị chủ phần mềm khóa', 'khoa');
    if ($p['cuoi'] < time() - 300) {
        q('UPDATE phien SET cuoi=? WHERE h=?', [time(), $h]);
        q('UPDATE tk SET cuoi=? WHERE id=?', [gio(), $a['id']]);
    }
    return $a;
}

function tepPB(int $da, string $id): string { return thuMuc() . "/du-an/$da/$id.json.gz"; }

/** Dự án và quyền của người gọi: sua, xem; không có quyền thì báo lỗi. */
function layDA(array $a, int $id, bool $canSua = false): array
{
    $d = mot('SELECT * FROM da WHERE id=? AND xoa IS NULL', [$id]);
    $k = $d ? ($d['u'] === $a['id'] ? 'chu' : ((string)q('SELECT q FROM chia WHERE da=? AND u=?', [$id, $a['id']])->fetchColumn() ?: ($a['vt'] === 'chu' ? 'xem' : ''))) : '';
    if (!$k || ($canSua && $k === 'xem')) throw new Loi('Không có quyền với dự án này', 'quyen');
    return $d + ['k' => $k];
}
function xoaDuLieu(string $u, string $boi): void
{
    // Dự án chuyển sang chờ xóa, tách khỏi tên tài khoản để người đăng ký lại tên này không nhìn thấy.
    q("INSERT INTO dy(t,u,ct) SELECT ?,id,dongy FROM tk WHERE id=? AND dongy<>''", [gio(), $u]);
    q("UPDATE da SET xoa=COALESCE(xoa,?), u=? WHERE u=?", [gio(), '_xoa:' . $u . ':' . time(), $u]);
    // Thay đổi đã góp vào dự án của người khác thì giữ lại, bỏ tên người làm.
    q("UPDATE td SET u='_da_xoa' WHERE u=?", [$u]);
    q("UPDATE pb SET u='_da_xoa' WHERE u=?", [$u]);
    q('DELETE FROM tk WHERE id=?', [$u]);
    nhatKy($boi, 'xoa_tai_khoan', $u);
}

function xuLy(array $r): array
{
    $op = $r['op'] ?? '';
    switch ($op) {
        case 'dangky': {
            $u = tenTK(chuoi($r, 'u'));
            $key = khoaMK($r);
            demLan('dk:' . ip(), 10, 3600);
            if (so('SELECT COUNT(*) FROM tk') >= MAX_TK) throw new Loi('Máy chủ đã đủ số tài khoản');
            $dy = is_array($r['dongy'] ?? null) ? $r['dongy'] : [];
            if (empty($dy['tos']) || empty($dy['dp'])) throw new Loi('Cần đồng ý Điều khoản sử dụng và Chính sách bảo vệ dữ liệu cá nhân');
            $h = password_hash($key, PASSWORD_DEFAULT);
            $j = json_encode($dy, JSON_UNESCAPED_UNICODE);
            if (strlen($j) > 20000) throw new Loi('Dữ liệu gửi lên không đúng');
            // Bản phần mềm cũ không biết đóng dấu dùng thử nên không gửi 'thu'; tài khoản đó vẫn chờ duyệt như trước.
            $ngay = empty($r['thu']) ? 0 : thuNgay();
            $lh = chuanLH(chuoi($r, 'lh', 80));
            if ($ngay && $lh === '') throw new Loi('Nhập đúng số điện thoại hoặc email để nhận bản dùng thử');
            return gd(function () use ($u, $h, $r, $j, $ngay, $lh) {
                if (mot('SELECT 1 FROM tk WHERE id=?', [$u])) throw new Loi('Tên tài khoản này đã có, chọn tên khác', 'trung');
                $lap = $ngay && daDungThu($lh);
                $mo = $ngay && !$lap;
                q('INSERT INTO tk(id,ten,lh,h,dongy,tao,vt,han,thu) VALUES(?,?,?,?,?,?,?,?,?)', [$u, chuoi($r, 'ten', 60) ?: $u, chuoi($r, 'lh', 80), $h, $j, gio(),
                    $mo ? 'nd' : 'xem', $mo ? hanThu($ngay) : '0', $mo ? 1 : 0]);
                nhatKy($u, $mo ? 'dang_ky_dung_thu' : 'dang_ky', $lap ? 'liên hệ này đã dùng thử' : '');
                return moPhien(mot('SELECT * FROM tk WHERE id=?', [$u]), $r) + ['thulap' => $lap];
            });
        }
        case 'dangnhap': {
            $u = tenTK(chuoi($r, 'u'));
            $key = khoaMK($r);
            $k1 = 'dn:' . $u . ':' . ip();
            $k2 = 'dn:' . ip();
            demLan($k1, 8, 900, false);
            demLan($k2, 40, 900, false);
            $a = mot('SELECT * FROM tk WHERE id=?', [$u]);
            // Vẫn băm khi không có tài khoản để thời gian trả lời không lộ tên nào tồn tại.
            $dung = password_verify($key, $a['h'] ?? '$2y$12$usesomesillystringforsaltuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu');
            if (!$a || !$dung) {
                demLan($k1, 8, 900);
                demLan($k2, 40, 900);
                throw new Loi('Sai tài khoản hoặc mật khẩu', 'sai');
            }
            if ($a['khoa']) throw new Loi('Tài khoản đã bị chủ phần mềm khóa', 'khoa');
            q('DELETE FROM gh WHERE k=?', [$k1]);
            return moPhien($a, $r);
        }
        case 'thach': {
            demLan('th:' . ip(), 30, 3600);
            $n = bin2hex(random_bytes(24));
            q('DELETE FROM thach WHERE den<?', [time()]);
            q('INSERT INTO thach VALUES(?,?)', [$n, time() + 300]);
            return ['ok' => true, 'n' => $n];
        }
        case 'nhanchu': {
            // Tạo tài khoản chủ, hoặc đặt lại mật khẩu của chủ khi quên: người gọi phải ký được bằng mã chủ.
            $u = tenTK(chuoi($r, 'u'));
            $key = khoaMK($r);
            $n = chuoi($r, 'n');
            if (!q('DELETE FROM thach WHERE n=? AND den>=?', [$n, time()])->rowCount()) throw new Loi('Yêu cầu đã hết hạn, bấm lại');
            if (!chuKyDung("tuna-chu|$n|$u|$key", chuoi($r, 'ky'))) throw new Loi('Mã chủ không đúng', 'sai');
            $h = password_hash($key, PASSWORD_DEFAULT);
            return gd(function () use ($u, $h, $r) {
                $a = mot('SELECT * FROM tk WHERE id=?', [$u]);
                if ($a && $a['vt'] !== 'chu') throw new Loi('Tên này đang là tài khoản người dùng. Chọn tên khác cho tài khoản chủ.', 'trung');
                if ($a) {
                    q('UPDATE tk SET h=?, khoa=0 WHERE id=?', [$h, $u]);
                    q('DELETE FROM phien WHERE u=?', [$u]);
                } else {
                    q("INSERT INTO tk(id,ten,h,vt,tao) VALUES(?,?,?,'chu',?)", [$u, chuoi($r, 'ten', 60) ?: $u, $h, gio()]);
                }
                nhatKy($u, 'nhan_quyen_chu');
                return moPhien(mot('SELECT * FROM tk WHERE id=?', [$u]), $r);
            });
        }
    }

    $a = aiDo($r);
    $u = $a['id'];
    switch ($op) {
        case 'toi':
            return ['ok' => true, 'tk' => hoSo($a), 'ct' => CONG_TAC];
        case 'thoat':
            q('DELETE FROM phien WHERE h=?', [hash('sha256', $r['token'])]);
            return ['ok' => true];
        case 'doimk': {
            demLan("mk:$u", 8, 900);
            if (!password_verify(khoaMK($r), $a['h'])) throw new Loi('Mật khẩu cũ chưa đúng', 'sai');
            q('UPDATE tk SET h=? WHERE id=?', [password_hash(khoaMK($r, 'moi'), PASSWORD_DEFAULT), $u]);
            q('DELETE FROM phien WHERE u=? AND h<>?', [$u, hash('sha256', $r['token'])]);
            nhatKy($u, 'doi_mat_khau');
            return ['ok' => true];
        }
        case 'dongy': {
            $j = json_encode($r['dongy'] ?? null, JSON_UNESCAPED_UNICODE);
            if (strlen($j) > 20000) throw new Loi('Dữ liệu gửi lên không đúng');
            q('UPDATE tk SET dongy=? WHERE id=?', [$j, $u]);
            return ['ok' => true];
        }
        case 'maduyet': {
            // Mã duyệt chủ đã cấp trước khi có máy chủ; mỗi mã dùng một lần để thu hồi rồi thì không dán lại được.
            demLan("md:$u", 10, 900);
            if (!preg_match('/^(\d{1,8})\.([A-Za-z0-9_-]{80,90})$/', chuoi($r, 'ma'), $m) || !chuKyDung("tuna1|$u|$m[1]", $m[2])) throw new Loi('Mã duyệt không đúng hoặc không dành cho tài khoản này', 'sai');
            if ($m[1] !== '0' && $m[1] < date('Ymd')) throw new Loi('Mã duyệt đã hết hạn');
            $dau = substr(hash('sha256', $m[1]), 0, 16);
            if (str_contains($a['madung'], $dau)) throw new Loi('Mã duyệt này đã dùng');
            if ($a['vt'] !== 'chu') q("UPDATE tk SET vt='nd', han=?, thu=CASE WHEN thu=1 THEN 2 ELSE thu END, muon='', madung=madung||? WHERE id=?", [$m[1], $dau . ' ', $u]);
            nhatKy($u, 'dung_ma_duyet', $m[1]);
            return ['ok' => true, 'tk' => hoSo(mot('SELECT * FROM tk WHERE id=?', [$u]))];
        }
        case 'muon': {
            // Người dùng báo muốn mua bản đầy đủ; chủ thấy trong danh sách tài khoản rồi liên hệ lại.
            demLan("mu:$u", 5, 86400);
            if ($a['vt'] === 'chu') throw new Loi('Tài khoản chủ không cần đăng ký mua');
            $lh = chuoi($r, 'lh', 80);
            if ($a['lh'] === '' && chuanLH($lh) === '') throw new Loi('Nhập đúng số điện thoại hoặc email để được liên hệ lại');
            q("UPDATE tk SET muon=?, lh=CASE WHEN lh='' THEN ? ELSE lh END WHERE id=?", [gio(), $lh, $u]);
            nhatKy($u, 'dang_ky_mua');
            return ['ok' => true, 'tk' => hoSo(mot('SELECT * FROM tk WHERE id=?', [$u]))];
        }
        case 'xoatoi': {
            demLan("mk:$u", 8, 900);
            if ($a['vt'] === 'chu') throw new Loi('Không xóa được tài khoản chủ');
            if (!password_verify(khoaMK($r), $a['h'])) throw new Loi('Mật khẩu chưa đúng', 'sai');
            gd(fn() => xoaDuLieu($u, $u));
            return ['ok' => true];
        }

        /* ----- dự án ----- */
        case 'luu': {
            if (quyen($a) === 'xem') throw new Loi('Tài khoản đang ở chế độ chỉ xem, cần chủ phần mềm duyệt hoặc gia hạn', 'quyen');
            $data = $r['data'] ?? '';
            if (!is_string($data) || $data === '' || !in_array($data[0], ['{'], true)) throw new Loi('Không có dữ liệu dự án');
            if (strlen($data) > MAX_LUU) throw new Loi('Dự án lớn hơn ' . (MAX_LUU / 1048576) . ' MB');
            if (disk_free_space(thuMuc()) < TRONG_TOI_THIEU) throw new Loi('Máy chủ gần đầy ổ đĩa, báo chủ phần mềm', 'day');
            $gz = gzencode($data, 6);
            $ten = tenDA($r);
            $id = bin2hex(random_bytes(12));
            $tep = '';
            try {
                [$kq, $bo] = gd(function () use ($a, $u, $r, $gz, $ten, $id, $data, &$tep) {
                    if (!empty($r['da'])) {
                        $d = layDA($a, (int)$r['da'], true);
                    } else {
                        $d = mot('SELECT * FROM da WHERE u=? AND ten=? AND xoa IS NULL', [$u, $ten]);
                        if ($d && empty($r['ep'])) throw new Loi('Trên máy chủ đã có dự án “' . $ten . '”', 'trung', ['da' => (int)$d['id']]);
                        if (!$d) {
                            if (so('SELECT COUNT(*) FROM da WHERE u=? AND xoa IS NULL', [$u]) >= ($a['thu'] == 1 ? THU_DA : MAX_DA)) throw new Loi($a['thu'] == 1 ? 'Bản dùng thử lưu được ' . THU_DA . ' dự án trên máy chủ. Xóa bớt hoặc đăng ký bản đầy đủ.' : 'Tài khoản đã có đủ ' . MAX_DA . ' dự án trên máy chủ');
                            q('INSERT INTO da(u,ten) VALUES(?,?)', [$u, $ten]);
                            $d = ['id' => (int)db()->lastInsertId(), 'u' => $u, 'ten' => $ten];
                        }
                    }
                    $da = (int)$d['id'];
                    $cu = mot('SELECT id, ts, u, rev FROM pb WHERE da=? ORDER BY stt DESC LIMIT 1', [$da]);
                    // Sau bản lưu cuối có thể còn thay đổi người khác gửi từng phần: cũng tính là bản mới hơn.
                    $gan = $cu ? mot("SELECT rev, u, t FROM td WHERE da=? AND rev>? ORDER BY rev DESC LIMIT 1", [$da, $cu['rev']]) : null;
                    if ($gan) $cu = ['u' => $gan['u'], 'ts' => date('Ymd-His', (int)$gan['t'])] + $cu;
                    if ($cu && !empty($r['da']) && empty($r['ep']) && ($gan || $cu['id'] !== ($r['goc'] ?? ''))) {
                        throw new Loi('Dự án đã có bản mới hơn do ' . $cu['u'] . ' lưu', 'xungdot', ['boi' => $cu['u'], 'ts' => $cu['ts'], 'pb' => $cu['id'], 'da' => $da]);
                    }
                    $dung = so('SELECT COALESCE(SUM(pb.gz),0) FROM pb JOIN da ON da.id=pb.da WHERE da.u=? AND da.xoa IS NULL', [$d['u']]);
                    $toida = so('SELECT thu FROM tk WHERE id=?', [$d['u']]) === 1 ? THU_BYTE : MAX_TK_BYTE;
                    if ($dung + strlen($gz) > $toida) throw new Loi('Tài khoản đã dùng hết ' . ($toida / 1048576) . ' MB trên máy chủ. Xóa bớt dự án cũ.', 'day');
                    $tep = tepPB($da, $id);
                    if (!is_dir(dirname($tep)) && !mkdir(dirname($tep), 0750, true) && !is_dir(dirname($tep))) throw new RuntimeException('mkdir');
                    if (file_put_contents($tep, $gz) !== strlen($gz)) throw new RuntimeException('ghi tep');
                    $ts = date('Ymd-His');
                    $rev = tangRev($da, $u, 'toan');
                    q('INSERT INTO pb(id,da,ts,u,size,gz,rev) VALUES(?,?,?,?,?,?,?)', [$id, $da, $ts, $u, strlen($data), strlen($gz), $rev]);
                    if ($d['u'] === $u && $d['ten'] !== $ten && !mot('SELECT 1 FROM da WHERE u=? AND ten=? AND xoa IS NULL', [$u, $ten])) q('UPDATE da SET ten=? WHERE id=?', [$ten, $da]);
                    return [['ok' => true, 'da' => $da, 'id' => $id, 'ts' => $ts, 'size' => strlen($data), 'rev' => $rev], boPBCu($da)];
                });
            } catch (Throwable $e) {
                if ($tep) @unlink($tep);
                throw $e;
            }
            foreach ($bo as $x) @unlink($x);
            return $kq;
        }
        case 'ds': {
            $tat = $a['vt'] === 'chu' && ($r['of'] ?? '') === '*';
            $s = q("SELECT da.id AS da, da.u, COALESCE(tk.ten, da.u) AS ten, da.ten AS p, COUNT(pb.id) AS n, MAX(pb.ts) AS last, chia.q AS q,
                      (SELECT MAX(t) FROM td WHERE td.da=da.id) AS sua, (SELECT u FROM td WHERE td.da=da.id ORDER BY rev DESC LIMIT 1) AS suau,
                      (SELECT COUNT(*) FROM chia c WHERE c.da=da.id) AS nchia, (SELECT COUNT(*) FROM mat WHERE mat.da=da.id AND mat.t>?) AS dang
                    FROM da JOIN pb ON pb.da=da.id LEFT JOIN tk ON tk.id=da.u LEFT JOIN chia ON chia.da=da.id AND chia.u=?
                    WHERE da.xoa IS NULL AND (da.u=? OR chia.u IS NOT NULL OR ?=1) GROUP BY da.id ORDER BY COALESCE(sua,0) DESC, last DESC LIMIT 1000", [time() - CO_MAT, $u, $u, (int)$tat]);
            return ['ok' => true, 'ds' => $s->fetchAll()];
        }
        case 'pb': {
            $d = layDA($a, (int)($r['da'] ?? 0));
            return ['ok' => true, 'k' => $d['k'], 'ds' => q('SELECT id, ts, u, size FROM pb WHERE da=? ORDER BY stt DESC', [$d['id']])->fetchAll(),
                'chia' => $d['k'] === 'chu' ? q('SELECT chia.u, chia.q, tk.ten FROM chia JOIN tk ON tk.id=chia.u WHERE da=?', [$d['id']])->fetchAll() : []];
        }
        case 'mo': {
            $p = mot('SELECT * FROM pb WHERE id=?', [chuoi($r, 'id')]);
            if (!$p) throw new Loi('Không còn phiên bản này');
            $d = layDA($a, (int)$p['da']);
            $z = @file_get_contents(tepPB((int)$p['da'], $p['id']));
            $data = $z === false ? false : gzdecode($z);
            if ($data === false) throw new RuntimeException('doc tep ' . $p['id']);
            if ($a['vt'] === 'chu' && $d['u'] !== $u) nhatKy($u, 'chu_mo_du_an', $d['u'] . ' / ' . $d['ten']);
            return ['ok' => true, 'data' => $data, 'da' => (int)$d['id'], 'p' => $d['ten'], 'u' => $d['u'], 'k' => $d['k'], 'ts' => $p['ts'], 'id' => $p['id'],
                'rev' => (int)$p['rev'], 'cuoi' => !so('SELECT COUNT(*) FROM pb WHERE da=? AND stt>?', [$d['id'], $p['stt']])];
        }
        case 'xoada': {
            $d = layDA($a, (int)($r['da'] ?? 0));
            if ($d['k'] !== 'chu') throw new Loi('Chỉ người tạo dự án xóa được', 'quyen');
            q('UPDATE da SET xoa=? WHERE id=?', [gio(), $d['id']]);
            nhatKy($u, 'xoa_du_an', $d['ten']);
            return ['ok' => true];
        }
        case 'chia': {
            $d = layDA($a, (int)($r['da'] ?? 0));
            if ($d['k'] !== 'chu') throw new Loi('Chỉ người tạo dự án chia sẻ được', 'quyen');
            $v = tenTK(chuoi($r, 'of'));
            $k = chuoi($r, 'q');
            if ($k === '') {
                q('DELETE FROM chia WHERE da=? AND u=?', [$d['id'], $v]);
            } else {
                demLan("ch:$u", 60, 3600);
                if (!in_array($k, ['xem', 'sua'], true)) throw new Loi('Quyền chia sẻ không đúng');
                if ($v === $u || !mot('SELECT 1 FROM tk WHERE id=?', [$v])) throw new Loi('Không có tài khoản “' . $v . '” để chia sẻ');
                q('INSERT INTO chia VALUES(?,?,?) ON CONFLICT(da,u) DO UPDATE SET q=excluded.q', [$d['id'], $v, $k]);
            }
            nhatKy($u, 'chia_se', $d['ten'] . " / $v / $k");
            return ['ok' => true];
        }
    }

    $kq = congTac($op, $a, $r);
    if ($kq !== null) return $kq;

    /* ----- phần của chủ phần mềm ----- */
    if ($a['vt'] !== 'chu') throw new Loi('Yêu cầu không hợp lệ hoặc chỉ dành cho chủ phần mềm', 'quyen');
    switch ($op) {
        case 'nd': {
            $L = q("SELECT tk.id, tk.ten, tk.lh, tk.vt, tk.han, tk.khoa, tk.ghichu, tk.tao, tk.cuoi, tk.thu, tk.muon,
                      (SELECT COUNT(*) FROM da WHERE da.u=tk.id AND da.xoa IS NULL) AS sda,
                      (SELECT COALESCE(SUM(pb.gz),0) FROM pb JOIN da ON da.id=pb.da WHERE da.u=tk.id) AS dl,
                      (SELECT COUNT(*) FROM phien WHERE phien.u=tk.id) AS may
                    FROM tk ORDER BY tk.muon<>'' DESC, tk.tao DESC")->fetchAll();
            foreach ($L as &$x) $x['q'] = quyen($x);
            return ['ok' => true, 'ds' => $L, 'trong' => disk_free_space(thuMuc()), 'thu_ngay' => thuNgay()];
        }
        case 'datthu': {
            $n = filter_var($r['ngay'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 90]]);
            if ($n === false) throw new Loi('Số ngày dùng thử từ 0 đến 90');
            q("INSERT INTO ch VALUES('thu_ngay',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", [(string)$n]);
            nhatKy($u, 'dat_ngay_dung_thu', (string)$n);
            return ['ok' => true, 'thu_ngay' => $n];
        }
        case 'them': {
            $v = tenTK(chuoi($r, 'of'));
            if (mot('SELECT 1 FROM tk WHERE id=?', [$v])) throw new Loi('Tài khoản đã có', 'trung');
            q('INSERT INTO tk(id,ten,h,tao) VALUES(?,?,?,?)', [$v, chuoi($r, 'ten', 60) ?: $v, password_hash(khoaMK($r), PASSWORD_DEFAULT), gio()]);
            nhatKy($u, 'them_tai_khoan', $v);
            return ['ok' => true];
        }
        case 'quanly': {
            $v = tenTK(chuoi($r, 'of'));
            $t = mot('SELECT * FROM tk WHERE id=?', [$v]);
            if (!$t) throw new Loi('Không có tài khoản này');
            if ($t['vt'] === 'chu') throw new Loi('Không đổi được tài khoản chủ');
            $viec = chuoi($r, 'viec');
            $ct = $v;
            switch ($viec) {
                case 'duyet': {
                    // Duyệt hoặc gia hạn: cộng tháng vào hạn đang còn; hết hạn hoặc đang dùng thử thì tính từ hôm nay; 0 = không thời hạn.
                    $th = (int)($r['thang'] ?? -1);
                    if ($th < 0 || $th > 120) throw new Loi('Thời hạn không đúng');
                    $moc = $t['vt'] === 'nd' && $t['thu'] != 1 && $t['han'] !== '0' && $t['han'] > date('Ymd') ? $t['han'] : date('Ymd');
                    $han = $th ? congThang($moc, $th) : '0';
                    q("UPDATE tk SET vt='nd', han=?, khoa=0, muon='', thu=CASE WHEN thu=1 THEN 2 ELSE thu END WHERE id=?", [$han, $v]);
                    $ct .= " / $han";
                    break;
                }
                case 'dungthu': {
                    if ($t['vt'] === 'nd' && $t['thu'] != 1 && quyen($t) === 'nd') throw new Loi('Tài khoản này đang dùng bản đầy đủ');
                    $han = hanThu(thuNgay() ?: THU_NGAY);
                    q("UPDATE tk SET vt='nd', han=?, khoa=0, thu=1 WHERE id=?", [$han, $v]);
                    $ct .= " / $han";
                    break;
                }
                case 'thuhoi':
                    q("UPDATE tk SET vt='xem', han='0', thu=CASE WHEN thu=1 THEN 2 ELSE thu END WHERE id=?", [$v]);
                    break;
                case 'khoa':
                    q('UPDATE tk SET khoa=1 WHERE id=?', [$v]);
                    break;
                case 'mokhoa':
                    q('UPDATE tk SET khoa=0 WHERE id=?', [$v]);
                    break;
                case 'datmk':
                    q('UPDATE tk SET h=? WHERE id=?', [password_hash(khoaMK($r), PASSWORD_DEFAULT), $v]);
                    q('DELETE FROM phien WHERE u=?', [$v]);
                    break;
                case 'ghichu':
                    q('UPDATE tk SET ghichu=? WHERE id=?', [chuoi($r, 'ghichu', 300), $v]);
                    break;
                case 'xoa':
                    gd(fn() => xoaDuLieu($v, $u));
                    return ['ok' => true];
                default:
                    throw new Loi('Việc không hợp lệ');
            }
            nhatKy($u, $viec, $ct);
            return ['ok' => true];
        }
        case 'nk':
            return ['ok' => true, 'ds' => q('SELECT * FROM nk ORDER BY rowid DESC LIMIT 200')->fetchAll()];
    }
    throw new Loi('Yêu cầu không hợp lệ');
}

/* ===== NHIỀU NGƯỜI CÙNG LÀM MỘT DỰ ÁN =====
 * Mỗi lần sửa, phần mềm gửi riêng phần thay đổi kèm số thứ tự (rev) đang dựa vào. Máy chủ chỉ nhận khi rev đó là mới nhất;
 * không thì trả các thay đổi còn thiếu để phần mềm ghép vào rồi gửi lại. Nhờ vậy mọi máy áp cùng một dãy thay đổi theo cùng thứ tự.
 * Máy chủ không tự ghép: "du" là danh sách thay đổi có cả giá trị cũ và mới, "tom" là tóm tắt để hiện trong lịch sử. */

function tangRev(int $da, string $u, string $kieu, string $tom = '', string $ids = '', ?string $du = null): int
{
    q('UPDATE da SET rev=rev+1 WHERE id=?', [$da]);
    $rev = so('SELECT rev FROM da WHERE id=?', [$da]);
    $s = db()->prepare('INSERT INTO td(da,rev,t,u,kieu,gz,tom,ids,du) VALUES(?,?,?,?,?,?,?,?,?)');
    foreach ([$da, $rev, time(), $u, $kieu, strlen((string)$du), $tom, $ids] as $i => $v) $s->bindValue($i + 1, $v);
    $s->bindValue(9, $du, $du === null ? PDO::PARAM_NULL : PDO::PARAM_LOB);
    $s->execute();
    return $rev;
}
/** Bỏ các bản lưu quá số lượng giữ, trả về đường dẫn tệp cần xóa sau khi giao dịch xong. */
function boPBCu(int $da): array
{
    $bo = q('SELECT id FROM pb WHERE da=? ORDER BY stt DESC LIMIT -1 OFFSET ' . GIU, [$da])->fetchAll(PDO::FETCH_COLUMN);
    foreach ($bo as $x) q('DELETE FROM pb WHERE id=?', [$x]);
    q('DELETE FROM td WHERE da=? AND rev<=(SELECT rev FROM da WHERE id=?)-' . GIU_TD, [$da, $da]);
    return array_map(fn($x) => tepPB($da, $x), $bo);
}
/** Chặn khi ổ đĩa gần đầy hoặc chủ dự án hết dung lượng. */
function conCho(string $chu, int $them): void
{
    if (disk_free_space(thuMuc()) < TRONG_TOI_THIEU) throw new Loi('Máy chủ gần đầy ổ đĩa, báo chủ phần mềm', 'day');
    $dung = 0;
    foreach (['pb', 'td', 'm3'] as $b) $dung += so("SELECT COALESCE(SUM($b.gz),0) FROM $b JOIN da ON da.id=$b.da WHERE da.u=? AND da.xoa IS NULL", [$chu]);
    $toida = so('SELECT thu FROM tk WHERE id=?', [$chu]) === 1 ? THU_BYTE : MAX_TK_BYTE;
    if ($dung + $them > $toida) throw new Loi('Người tạo dự án đã dùng hết ' . ($toida / 1048576) . ' MB trên máy chủ. Xóa bớt dự án cũ.', 'day');
}
/** Các thay đổi sau $rev; $tai = true khi phải tải lại cả dự án (có bản lưu đầy đủ xen giữa, đã bỏ bớt, hoặc quá lớn). */
function thayDoiSau(int $da, int $rev, int $dau): array
{
    if ($rev >= $dau) return ['td' => [], 'tai' => $rev > $dau];
    $k = mot("SELECT COUNT(*) AS n, SUM(kieu<>'sua') AS toan, SUM(gz) AS gz FROM td WHERE da=? AND rev>? AND rev<=?", [$da, $rev, $dau]);
    if ((int)$k['n'] !== $dau - $rev || $k['toan'] > 0 || $k['gz'] > 2097152 || $k['n'] > 500) return ['td' => [], 'tai' => true];
    $L = q("SELECT td.rev, td.t, td.u, COALESCE(tk.ten,'') AS ten, td.tom, td.du FROM td LEFT JOIN tk ON tk.id=td.u WHERE da=? AND rev>? AND rev<=? ORDER BY rev", [$da, $rev, $dau])->fetchAll();
    foreach ($L as &$x) $x['du'] = (string)gzdecode((string)$x['du']);
    return ['td' => $L, 'tai' => false];
}
function nguoiMo(int $da): array
{
    return q('SELECT mat.so, mat.u, mat.ma, mat.vt, tk.ten FROM mat JOIN tk ON tk.id=mat.u WHERE da=? AND t>? ORDER BY mat.so', [$da, time() - CO_MAT])->fetchAll();
}
function maMay(array $r): string
{
    $m = chuoi($r, 'may', 40);
    if (!preg_match('/^[a-z0-9]{6,40}$/', $m)) throw new Loi('Dữ liệu gửi lên không đúng');
    return $m;
}
function congTac(string $op, array $a, array $r): ?array
{
    $u = $a['id'];
    $da = (int)($r['da'] ?? 0);
    $rev = (int)($r['rev'] ?? 0);
    $sua = fn(array $d) => $d['k'] !== 'xem' && quyen($a) !== 'xem';
    switch ($op) {
        case 'vao': {
            // Vào cùng làm: nhận dải số riêng, quyền, danh sách người được chia sẻ.
            $may = maMay($r);
            $d = layDA($a, $da);
            $so = gd(function () use ($da, $u, $may) {
                $x = mot('SELECT so FROM mat WHERE da=? AND u=? AND (ma=? OR t<?) ORDER BY ma=? DESC, so LIMIT 1', [$da, $u, $may, time() - 600, $may]);
                $so = $x ? (int)$x['so'] : so('SELECT COALESCE(MAX(so),0)+1 FROM mat WHERE da=?', [$da]);
                q("INSERT INTO mat VALUES(?,?,?,?,?,'') ON CONFLICT(da,so) DO UPDATE SET ma=excluded.ma, t=excluded.t", [$da, $so, $u, $may, time()]);
                return $so;
            });
            if ($a['vt'] === 'chu' && $d['u'] !== $u && !mot('SELECT 1 FROM chia WHERE da=? AND u=?', [$da, $u])) nhatKy($u, 'chu_mo_du_an', $d['u'] . ' / ' . $d['ten']);
            $goc = empty($r['pb']) ? null : mot('SELECT rev FROM pb WHERE id=? AND da=?', [chuoi($r, 'pb'), $da]);
            return ['ok' => true, 'k' => $sua($d) ? $d['k'] : 'xem', 'rev' => (int)$d['rev'], 'so' => $so, 'goc' => $goc ? (int)$goc['rev'] : 0, 'p' => $d['ten'],
                'chu' => ['u' => $d['u'], 'ten' => (string)q('SELECT ten FROM tk WHERE id=?', [$d['u']])->fetchColumn()],
                'chia' => q('SELECT chia.u, chia.q, tk.ten FROM chia JOIN tk ON tk.id=chia.u WHERE da=? ORDER BY tk.ten', [$da])->fetchAll(), 'nguoi' => nguoiMo($da)];
        }
        case 'theo': {
            // Hỏi định kỳ: có gì mới sau rev, ai đang mở.
            $may = maMay($r);
            $d = layDA($a, $da);
            $vt = json_encode(is_array($r['vt'] ?? null) ? $r['vt'] : [], JSON_UNESCAPED_UNICODE);
            if (strlen($vt) > 600) $vt = '[]';
            $co = q('UPDATE mat SET t=?, vt=? WHERE da=? AND u=? AND ma=?', [time(), $vt, $da, $u, $may])->rowCount();
            return ['ok' => true, 'k' => $sua($d) ? $d['k'] : 'xem', 'rev' => (int)$d['rev'], 'co' => $co > 0, 'nguoi' => nguoiMo($da)] + thayDoiSau($da, $rev, (int)$d['rev']);
        }
        case 'roi':
            q('UPDATE mat SET t=0 WHERE da=? AND u=? AND ma=?', [$da, $u, maMay($r)]);
            return ['ok' => true];
        case 'gui': {
            if (quyen($a) === 'xem') throw new Loi('Tài khoản đang ở chế độ chỉ xem, cần chủ phần mềm duyệt hoặc gia hạn', 'quyen');
            $du = $r['du'] ?? '';
            if (!is_string($du) || ($du[0] ?? '') !== '[') throw new Loi('Không có thay đổi để gửi');
            if (strlen($du) > MAX_GUI) throw new Loi('Phần thay đổi quá lớn', 'lon');
            $tom = json_encode(is_array($r['tom'] ?? null) ? $r['tom'] : (object)[], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            if (strlen($tom) > 8000) $tom = '{}';
            $ids = is_array($r['ids'] ?? null) ? array_filter($r['ids'], fn($x) => is_scalar($x) && preg_match('/^[\w-]{1,30}$/', (string)$x)) : [];
            $ids = $ids ? ' ' . implode(' ', array_slice($ids, 0, 2000)) . ' ' : '';
            $gz = (string)gzencode($du, 6);
            return gd(function () use ($a, $u, $da, $rev, $tom, $ids, $gz) {
                $d = layDA($a, $da, true);
                if ((int)$d['rev'] !== $rev) return ['ok' => true, 'cu' => true, 'rev' => (int)$d['rev']] + thayDoiSau($da, $rev, (int)$d['rev']);
                if (strlen($gz) > 65536 || $rev % 20 === 0) conCho($d['u'], strlen($gz));
                $moi = tangRev($da, $u, 'sua', $tom, $ids, $gz);
                return ['ok' => true, 'rev' => $moi, 'chup' => $moi - so('SELECT COALESCE(MAX(rev),0) FROM pb WHERE da=?', [$da]) >= CHUP_SAU];
            });
        }
        case 'chup': {
            // Bản đầy đủ của dự án đúng tại rev, để mở nhanh và làm mốc khôi phục.
            $data = $r['data'] ?? '';
            if (!is_string($data) || ($data[0] ?? '') !== '{') throw new Loi('Không có dữ liệu dự án');
            if (strlen($data) > MAX_LUU) throw new Loi('Dự án lớn hơn ' . (MAX_LUU / 1048576) . ' MB');
            $gz = (string)gzencode($data, 6);
            $id = bin2hex(random_bytes(12));
            $tep = '';
            try {
                [$kq, $bo] = gd(function () use ($a, $u, $r, $da, $rev, $data, $gz, $id, &$tep) {
                    if (quyen($a) === 'xem') throw new Loi('Tài khoản đang ở chế độ chỉ xem, cần chủ phần mềm duyệt hoặc gia hạn', 'quyen');
                    $d = layDA($a, $da, true);
                    $cu = mot('SELECT id, ts, size, rev FROM pb WHERE da=? ORDER BY rev DESC LIMIT 1', [$da]);
                    if ($rev > $d['rev']) throw new Loi('Dữ liệu gửi lên không đúng');
                    if ($cu && $cu['rev'] >= $rev) return [['ok' => true, 'id' => $cu['id'], 'ts' => $cu['ts'], 'size' => (int)$cu['size'], 'rev' => (int)$cu['rev']], []];
                    conCho($d['u'], strlen($gz));
                    $tep = tepPB($da, $id);
                    if (file_put_contents($tep, $gz) !== strlen($gz)) throw new RuntimeException('ghi tep');
                    $ts = date('Ymd-His');
                    q('INSERT INTO pb(id,da,ts,u,size,gz,rev) VALUES(?,?,?,?,?,?,?)', [$id, $da, $ts, $u, strlen($data), strlen($gz), $rev]);
                    $ten = tenDA($r);
                    if ($d['u'] === $u && $d['ten'] !== $ten && !mot('SELECT 1 FROM da WHERE u=? AND ten=? AND xoa IS NULL', [$u, $ten])) q('UPDATE da SET ten=? WHERE id=?', [$ten, $da]);
                    return [['ok' => true, 'id' => $id, 'ts' => $ts, 'size' => strlen($data), 'rev' => $rev], boPBCu($da)];
                });
            } catch (Throwable $e) {
                if ($tep) @unlink($tep);
                throw $e;
            }
            foreach ($bo as $x) @unlink($x);
            return $kq;
        }
        case 'dung': {
            // Dựng lại dự án tại một thời điểm: bản đầy đủ gần nhất trước đó và các thay đổi nối tiếp.
            $d = layDA($a, $da);
            $rev = $rev ?: (int)$d['rev'];
            if ($rev > $d['rev']) throw new Loi('Dữ liệu gửi lên không đúng');
            $p = mot('SELECT * FROM pb WHERE da=? AND rev<=? ORDER BY rev DESC LIMIT 1', [$da, $rev]);
            if (!$p) throw new Loi('Thời điểm này quá cũ, máy chủ không còn giữ để dựng lại', 'het');
            $z = @file_get_contents(tepPB($da, $p['id']));
            $data = $z === false ? false : gzdecode($z);
            if ($data === false) throw new RuntimeException('doc tep ' . $p['id']);
            $L = q('SELECT rev, kieu, du FROM td WHERE da=? AND rev>? AND rev<=? ORDER BY rev', [$da, $p['rev'], $rev])->fetchAll();
            if (count($L) !== $rev - $p['rev'] || array_filter($L, fn($x) => $x['kieu'] !== 'sua')) throw new Loi('Thời điểm này quá cũ, máy chủ không còn giữ để dựng lại', 'het');
            return ['ok' => true, 'data' => $data, 'rev' => $rev, 'pb' => $p['id'], 'td' => array_map(fn($x) => ['rev' => $x['rev'], 'du' => (string)gzdecode((string)$x['du'])], $L)];
        }
        case 'ls': {
            $d = layDA($a, $da);
            $w = 'td.da=?';
            $p = [$da];
            if (!empty($r['truoc'])) { $w .= ' AND td.rev<?'; $p[] = (int)$r['truoc']; }
            if (($x = chuoi($r, 'ai', 40)) !== '') { $w .= ' AND td.u=?'; $p[] = $x; }
            if (preg_match('/^[\w-]{1,30}$/', $x = chuoi($r, 'el', 30))) { $w .= " AND instr(td.ids, ?)>0"; $p[] = " $x "; }
            return ['ok' => true, 'k' => $sua($d) ? $d['k'] : 'xem', 'rev' => (int)$d['rev'], 'cu' => so('SELECT COALESCE(MIN(rev),0) FROM pb WHERE da=?', [$da]),
                'ds' => q("SELECT td.rev, td.t, td.u, COALESCE(tk.ten,'') AS ten, td.kieu, td.tom FROM td LEFT JOIN tk ON tk.id=td.u WHERE $w ORDER BY td.rev DESC LIMIT 60", $p)->fetchAll(),
                'ai' => q("SELECT DISTINCT td.u, COALESCE(tk.ten,'') AS ten FROM td LEFT JOIN tk ON tk.id=td.u WHERE td.da=?", [$da])->fetchAll()];
        }
        case 'tdct': {
            layDA($a, $da);
            $x = mot("SELECT du FROM td WHERE da=? AND rev=? AND kieu='sua'", [$da, $rev]);
            if (!$x) throw new Loi('Không còn chi tiết của thay đổi này');
            return ['ok' => true, 'du' => (string)gzdecode((string)$x['du'])];
        }
        case 'm3day': {
            // Hình của mô hình 3D nhập từ ngoài (SketchUp, IFC…), gửi một lần, các thay đổi chỉ nhắc tới mã k.
            $k = chuoi($r, 'k', 60);
            $b = $r['b'] ?? '';
            if (!preg_match('/^m3_[a-z0-9]+$/', $k) || !is_string($b) || $b === '' || strlen($b) > 8500000) throw new Loi('Mô hình 3D quá nặng để dùng chung (trên 8 MB)', 'lon');
            if (quyen($a) === 'xem') throw new Loi('Tài khoản đang ở chế độ chỉ xem', 'quyen');
            $d = layDA($a, $da, true);
            if (mot('SELECT 1 FROM m3 WHERE da=? AND k=?', [$da, $k])) return ['ok' => true];
            conCho($d['u'], strlen($b));
            if (file_put_contents(thuMuc() . "/du-an/$da/$k.m3", $b) !== strlen($b)) throw new RuntimeException('ghi tep');
            q('INSERT OR IGNORE INTO m3 VALUES(?,?,?)', [$da, $k, strlen($b)]);
            return ['ok' => true];
        }
        case 'm3lay': {
            layDA($a, $da);
            $k = chuoi($r, 'k', 60);
            if (!mot('SELECT 1 FROM m3 WHERE da=? AND k=?', [$da, $k])) return ['ok' => true, 'b' => ''];
            return ['ok' => true, 'b' => (string)@file_get_contents(thuMuc() . "/du-an/$da/$k.m3")];
        }
    }
    return null;
}

/** Cộng tháng, ngày 31 rơi vào tháng ngắn thì lấy ngày cuối tháng. */
function congThang(string $ymd, int $n): string
{
    [$y, $m, $d] = [(int)substr($ymd, 0, 4), (int)substr($ymd, 4, 2), (int)substr($ymd, 6, 2)];
    $m += $n - 1;
    $y += intdiv($m, 12);
    $m = $m % 12 + 1;
    return sprintf('%04d%02d%02d', $y, $m, min($d, (int)date('t', mktime(12, 0, 0, $m, 1, $y))));
}

/** Dọn hằng ngày: dự án xóa quá 30 ngày (5 ngày nếu xóa cả tài khoản, để kịp hạn 20 ngày kể cả bản sao lưu),
 *  phiên cũ, bộ đếm cũ, nhật ký quá 1 năm, bản ghi đồng ý của tài khoản đã xóa quá 5 năm. */
function donDep(): void
{
    $truoc = fn(int $ngay) => date('c', time() - $ngay * 86400);
    foreach (q("SELECT id FROM da WHERE xoa IS NOT NULL AND (xoa<? OR (substr(u,1,5)='_xoa:' AND xoa<?))", [$truoc(30), $truoc(5)])->fetchAll(PDO::FETCH_COLUMN) as $id) {
        $dir = thuMuc() . '/du-an/' . (int)$id;
        q('DELETE FROM da WHERE id=?', [$id]);
        array_map('unlink', array_merge(glob("$dir/*.json.gz") ?: [], glob("$dir/*.m3") ?: []));
        @rmdir($dir);
    }
    q('DELETE FROM phien WHERE cuoi<?', [time() - PHIEN_NGAY * 86400]);
    q('DELETE FROM mat WHERE t<?', [time() - 365 * 86400]);
    q('DELETE FROM gh WHERE den<?', [time()]);
    q('DELETE FROM thach WHERE den<?', [time()]);
    q('DELETE FROM nk WHERE t<?', [$truoc(365)]);
    q('DELETE FROM dy WHERE t<?', [$truoc(1826)]);
}

if (PHP_SAPI === 'cli') {
    if (($argv[1] ?? '') === 'don-dep') donDep();
    elseif (($argv[1] ?? '') === 'khoi-tao') db();
    return;
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
// Không dùng cookie, mỗi yêu cầu tự mang mã phiên nên cho phép mọi nguồn (bản web, bản cài đặt mở từ tệp).
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Max-Age: 86400');
try {
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        $kq = ['ok' => true, 'app' => 'TUNA BUILDER ALL IN ONE', 'v' => PHIEN_BAN, 'thu' => thuNgay()];
    } else {
        $r = json_decode((string)file_get_contents('php://input'), true, 32);
        if (!is_array($r)) throw new Loi('Dữ liệu gửi lên không đúng');
        $kq = xuLy($r);
    }
} catch (Loi $e) {
    $kq = ['ok' => false, 'ma' => $e->ma, 'loi' => $e->getMessage()] + $e->them;
} catch (Throwable $e) {
    error_log('tuna: ' . $e->getMessage() . ' @' . $e->getLine());
    http_response_code(500);
    $kq = ['ok' => false, 'ma' => 'maychu', 'loi' => 'Máy chủ gặp lỗi, thử lại sau ít phút'];
}
echo json_encode($kq, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
