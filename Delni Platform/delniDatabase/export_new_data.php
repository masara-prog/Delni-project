<?php
// Only the rows added to DelniDB since the earlier exports (rows whose key is in none of the given .sql files).
// Usage: php export_new_data.php [--public] <out.sql> <earlier1.sql> [earlier2.sql ...]
// --public: for the GitHub repository, which anyone can open. The accounts' password, e-mail, phone, birth date and
// licence documents are replaced or left empty; without it the file is complete and is handed over privately.
$public = ($argv[1] ?? '') === '--public';
if ($public) array_splice($argv, 1, 1);
$out = $argv[1];
$earlier = array_slice($argv, 2);
$pdo = new PDO("sqlsrv:Server=localhost;Database=DelniDB;TrustServerCertificate=1;Encrypt=0");
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
// Not data: sign-in tokens, sessions, cache and queues stay on each machine
$skip = ['migrations', 'personal_access_tokens', 'sessions', 'cache', 'cache_locks', 'jobs', 'job_batches', 'failed_jobs', 'password_reset_tokens'];

$sent = [];
foreach ($earlier as $f)
    foreach (file($f) as $line)
        if (preg_match('/^IF NOT EXISTS \(SELECT 1 FROM dbo\.\[(\w+)\] WHERE (.*)\)\s*$/u', $line, $m)) $sent[$m[1] . '|' . $m[2]] = 1;

$tables = array_values(array_diff($pdo->query("SELECT name FROM sys.tables ORDER BY name")->fetchAll(PDO::FETCH_COLUMN), $skip));
$deps = array_fill_keys($tables, []);
foreach ($pdo->query("SELECT DISTINCT OBJECT_NAME(parent_object_id) c, OBJECT_NAME(referenced_object_id) p FROM sys.foreign_keys") as $r)
    if (isset($deps[$r['c']]) && $r['c'] !== $r['p'] && in_array($r['p'], $tables)) $deps[$r['c']][] = $r['p'];
$order = []; $done = [];
while (count($order) < count($tables)) {
    $progress = false;
    foreach ($tables as $t) if (!isset($done[$t]) && !array_diff($deps[$t], array_keys($done))) { $order[] = $t; $done[$t] = 1; $progress = true; }
    if (!$progress) die("FK cycle\n");
}

function lit($v, $type) {
    if ($v === null) return 'NULL';
    switch ($type) {
        case 'int': case 'bigint': case 'smallint': case 'tinyint': case 'bit': case 'decimal': return $v;
        case 'date': return "'" . str_replace('-', '', substr($v, 0, 10)) . "'";
        case 'datetime': case 'datetime2': return "'" . str_replace(' ', 'T', $v) . "'";
        case 'varchar': return "'" . str_replace("'", "''", $v) . "'";
        default: return "N'" . str_replace("'", "''", $v) . "'";
    }
}

// The private columns of one account row, made safe for a public file (e-mail and phone stay unique, as the tables require)
function hidePrivate(array $r, string $table, string $key): array {
    if (!array_key_exists('password', $r) && !in_array($table, ['drivers', 'transportation_companies'])) return $r;
    $n = sprintf('%08d', crc32("$table|$key") % 100000000);
    foreach ($r as $c => $v) {
        if ($v === null) continue;
        if ($c === 'password') $r[$c] = password_hash(bin2hex(random_bytes(24)), PASSWORD_BCRYPT);
        elseif ($c === 'email') $r[$c] = "hidden-$n@example.invalid";
        elseif (in_array($c, ['phone_number', 'contact_phone'])) $r[$c] = '0900' . substr($n, -6); // no real line starts with 0900
        elseif (in_array($c, ['birth_date', 'digital_certificate_file', 'pending_certificate_file'])) $r[$c] = null;
    }
    return $r;
}

$body = ''; $total = 0; $summary = [];
foreach ($order as $t) {
    $cols = $pdo->query("SELECT c.name, ty.name type, c.is_identity FROM sys.columns c JOIN sys.types ty ON ty.user_type_id=c.user_type_id WHERE c.object_id=OBJECT_ID('dbo.$t') AND c.is_computed=0 ORDER BY c.column_id")->fetchAll(PDO::FETCH_ASSOC);
    $pk = $pdo->query("SELECT c.name FROM sys.indexes i JOIN sys.index_columns ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id WHERE i.object_id=OBJECT_ID('dbo.$t') AND i.is_primary_key=1 ORDER BY ic.key_ordinal")->fetchAll(PDO::FETCH_COLUMN);
    if (!$pk) continue;
    $types = array_column($cols, 'type', 'name');
    $rows = [];
    foreach ($pdo->query("SELECT * FROM dbo.[$t] ORDER BY " . implode(',', array_map(fn($c) => "[$c]", $pk)))->fetchAll(PDO::FETCH_ASSOC) as $r) {
        $where = implode(' AND ', array_map(fn($k) => "[$k] = " . lit($r[$k], $types[$k]), $pk));
        if (!isset($sent["$t|$where"])) $rows[] = [$r, $where];
    }
    if (!$rows) continue;
    $ident = (bool) array_filter($cols, fn($c) => $c['is_identity']);
    $colList = implode(', ', array_map(fn($c) => "[$c[name]]", $cols));
    $summary[] = "$t " . count($rows);
    $body .= "-- ---- $t (" . count($rows) . " rows)\nPRINT N'$t';\n";
    if ($ident) $body .= "SET IDENTITY_INSERT dbo.[$t] ON;\n";
    foreach ($rows as [$r, $where]) {
        if ($public) $r = hidePrivate($r, $t, $where);
        $vals = implode(', ', array_map(fn($c) => lit($r[$c['name']], $c['type']), $cols));
        $key = str_replace("'", "''", implode('/', array_map(fn($k) => $r[$k], $pk)));
        $body .= "IF NOT EXISTS (SELECT 1 FROM dbo.[$t] WHERE $where)\nBEGIN\n BEGIN TRY\n  INSERT INTO dbo.[$t] ($colList) VALUES ($vals);\n  SET @added += 1;\nEND TRY\nBEGIN CATCH\n  SET @skipped += 1; PRINT N'  skipped $t [$key]: ' + ERROR_MESSAGE();\n END CATCH\nEND\n";
        $total++;
    }
    if ($ident) $body .= "SET IDENTITY_INSERT dbo.[$t] OFF;\n";
    $body .= "\n";
}

$sql = "\xEF\xBB\xBF-- =====================================================================\n"
 . "-- Delni: only the NEW data added to Mohamed's DelniDB since the earlier files (" . implode(', ', array_map('basename', $earlier)) . "), " . date('Y-m-d H:i') . "\n"
 . "-- For Khansa: git pull, run the upgrade_*.sql files up to upgrade_2027-01-07.sql (or php artisan migrate), then run this file in SSMS on DelniDB.\n"
 . "-- Safe to run more than once: a row is inserted only if its primary key is not there yet. Existing rows are never changed or deleted.\n"
 . "-- A row that clashes (e.g. same email) is skipped and printed in the Messages tab with the reason.\n"
 . "-- Tables: " . implode(', ', $summary) . ".\n"
 . ($public ? "-- Public copy: passwords, e-mails, phones, birth dates and licence documents of the accounts are not in it.\n" : "-- PRIVATE copy with personal data: hand it over directly, never upload it.\n")
 . "-- The pictures are in public/uploads (git pull brings them).\n"
 . "-- =====================================================================\n"
 . "SET NOCOUNT ON;\nSET XACT_ABORT OFF;\nSET QUOTED_IDENTIFIER ON;\nSET ANSI_NULLS ON;\nSET ANSI_PADDING ON;\nSET ANSI_WARNINGS ON;\nSET CONCAT_NULL_YIELDS_NULL ON;\nSET ARITHABORT ON;\n"
 . "IF DB_NAME() <> 'DelniDB' PRINT N'تنبيه: قاعدة البيانات الحالية ليست DelniDB';\n"
 . "IF COL_LENGTH('restaurant_branches', 'address') IS NOT NULL OR COL_LENGTH('restaurant_branches', 'working_hours') IS NOT NULL OR COL_LENGTH('beaches', 'contract_end_date') IS NULL OR COL_LENGTH('restaurants_cafes', 'working_hours') IS NOT NULL OR COL_LENGTH('malls', 'closed_day') IS NOT NULL OR COL_LENGTH('users', 'remember_token') IS NOT NULL OR COL_LENGTH('handicrafts', 'craft_type') IS NULL OR COL_LENGTH('hotels', 'email') IS NULL OR COL_LENGTH('tour_guides', 'pending_licence_at') IS NULL OR COL_LENGTH('bookings_daily', 'senior_ack_at') IS NULL\nBEGIN\n"
 . "  RAISERROR(N'Run the upgrade files up to upgrade_2027-01-07.sql (or php artisan migrate) first.', 16, 1);\n  SET NOEXEC ON;\nEND\n"
 . "DECLARE @added INT = 0, @skipped INT = 0;\n\n" . $body
 . "PRINT N'Done. Added: ' + CAST(@added AS NVARCHAR(10)) + N', skipped (clash): ' + CAST(@skipped AS NVARCHAR(10)) + N', already there: the rest of $total.';\nSET NOEXEC OFF;\n";
file_put_contents($out, $sql);
echo "rows: $total\n" . implode("\n", $summary) . "\n";
