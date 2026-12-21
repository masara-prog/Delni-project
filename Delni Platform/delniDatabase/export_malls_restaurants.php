<?php
// Malls and restaurants only (with their photos, services, features and branches).
// Usage: php export_malls_restaurants.php <out.sql>
$out = $argv[1];
$pdo = new PDO("sqlsrv:Server=localhost;Database=DelniDB;TrustServerCertificate=1;Encrypt=0");
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$skip = ['migrations'];

$tables = ['restaurants_cafes', 'restaurant_photos', 'restaurant_features', 'restaurant_branches', 'malls', 'mall_photos', 'mall_services'];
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

$total = 0;
$sql = "\xEF\xBB\xBF-- =====================================================================\n"
 . "-- Delni: malls and restaurants from Mohamed's DelniDB, " . date('Y-m-d H:i') . "\n"
 . "-- For Khansa: run in SSMS on DelniDB AFTER the upgrade_*.sql files (up to upgrade_2026-12-29.sql) and the migrations up to 2026_12_29.\n"
 . "-- Safe to run more than once: a row is inserted only if its primary key is not there yet.\n"
 . "-- Existing rows are never changed or deleted. A row that clashes (e.g. same email) is skipped\n"
 . "-- and printed in the Messages tab with the reason.\n"
 . "-- Only these tables: " . implode(', ', $tables) . ".\n"
 . "-- The pictures are in public/uploads/malls and public/uploads/restaurants (git pull brings them).\n"
 . "-- =====================================================================\n"
 . "SET NOCOUNT ON;\nSET XACT_ABORT OFF;\nSET QUOTED_IDENTIFIER ON;\nSET ANSI_NULLS ON;\nSET ANSI_PADDING ON;\nSET ANSI_WARNINGS ON;\nSET CONCAT_NULL_YIELDS_NULL ON;\nSET ARITHABORT ON;\n"
 . "IF DB_NAME() <> 'DelniDB' PRINT N'تنبيه: قاعدة البيانات الحالية ليست DelniDB';\n"
 . "IF OBJECT_ID('dbo.restaurant_branches') IS NULL OR OBJECT_ID('dbo.mall_services') IS NULL OR COL_LENGTH('restaurants_cafes', 'created_at') IS NULL OR COL_LENGTH('malls', 'closed_day') IS NOT NULL\nBEGIN\n"
 . "  RAISERROR(N'Run php artisan migrate first (up to 2026_12_29: created_at, and closed_day dropped from malls).', 16, 1);\n  SET NOEXEC ON;\nEND\n"
 . "DECLARE @added INT = 0, @skipped INT = 0;\n\n";

foreach ($order as $t) {
    $cols = $pdo->query("SELECT c.name, ty.name type, c.is_identity FROM sys.columns c JOIN sys.types ty ON ty.user_type_id=c.user_type_id WHERE c.object_id=OBJECT_ID('dbo.$t') AND c.is_computed=0 ORDER BY c.column_id")->fetchAll(PDO::FETCH_ASSOC);
    $pk = $pdo->query("SELECT c.name FROM sys.indexes i JOIN sys.index_columns ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id WHERE i.object_id=OBJECT_ID('dbo.$t') AND i.is_primary_key=1 ORDER BY ic.key_ordinal")->fetchAll(PDO::FETCH_COLUMN);
    $rows = $pdo->query("SELECT * FROM dbo.[$t] ORDER BY " . implode(',', array_map(fn($c) => "[$c]", $pk)))->fetchAll(PDO::FETCH_ASSOC);
    if (!$rows) continue;
    $types = array_column($cols, 'type', 'name');
    $ident = (bool) array_filter($cols, fn($c) => $c['is_identity']);
    $colList = implode(', ', array_map(fn($c) => "[$c[name]]", $cols));
    $sql .= "-- ---- $t (" . count($rows) . " rows)\nPRINT N'$t';\n";
    if ($ident) $sql .= "SET IDENTITY_INSERT dbo.[$t] ON;\n";
    foreach ($rows as $r) {
        $where = implode(' AND ', array_map(fn($k) => "[$k] = " . lit($r[$k], $types[$k]), $pk));
        $vals = implode(', ', array_map(fn($c) => lit($r[$c['name']], $c['type']), $cols));
        $key = str_replace("'", "''", implode('/', array_map(fn($k) => $r[$k], $pk)));
        $sql .= "IF NOT EXISTS (SELECT 1 FROM dbo.[$t] WHERE $where)\nBEGIN\n BEGIN TRY\n  INSERT INTO dbo.[$t] ($colList) VALUES ($vals);\n  SET @added += 1;\nEND TRY\nBEGIN CATCH\n  SET @skipped += 1; PRINT N'  skipped $t [$key]: ' + ERROR_MESSAGE();\n END CATCH\nEND\n";
        $total++;
    }
    if ($ident) $sql .= "SET IDENTITY_INSERT dbo.[$t] OFF;\n";
    $sql .= "\n";
}
$sql .= "PRINT N'Done. Added: ' + CAST(@added AS NVARCHAR(10)) + N', skipped (clash): ' + CAST(@skipped AS NVARCHAR(10)) + N', already there: the rest of $total.';\nSET NOEXEC OFF;\n";
file_put_contents($out, $sql);
echo "rows: $total, tables: " . count($order) . "\n";
