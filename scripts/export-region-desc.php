<?php
/**
 * Export YZNCMS region descriptions to data/region-descriptions.json.
 *
 * Usage:
 *   php -d memory_limit=1G scripts/export-region-desc.php
 *   php scripts/export-region-desc.php --limit=1000 --out=/path/to/region-descriptions.json
 *
 * Env overrides:
 *   DB_HOST, DB_NAME, DB_USER, DB_PASS
 */

$opts = getopt("", ["host::", "db::", "user::", "pass::", "out::", "limit::", "min-chars::"]);

$host = $opts["host"] ?? getenv("DB_HOST") ?: "127.0.0.1";
$db = $opts["db"] ?? getenv("DB_NAME") ?: "www.yzn.com";
$user = $opts["user"] ?? getenv("DB_USER") ?: "root";
$pass = $opts["pass"] ?? getenv("DB_PASS") ?: "admin";
$out = $opts["out"] ?? __DIR__ . "/../data/region-descriptions.json";
$limit = isset($opts["limit"]) ? (int) $opts["limit"] : 0;
$minChars = isset($opts["min-chars"]) ? (int) $opts["min-chars"] : 10;

if ($limit < 0) {
    fwrite(STDERR, "--limit must be >= 0\n");
    exit(1);
}

try {
    $pdo = new PDO(
        "mysql:host={$host};dbname={$db};charset=utf8mb4",
        $user,
        $pass,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION],
    );
} catch (Throwable $e) {
    fwrite(STDERR, "DB connection failed: " . $e->getMessage() . "\n");
    exit(1);
}

$tables = [
    "tool_city" => "city",
    "tool_area" => "area",
    "tool_town" => "town",
];

$result = [
    "_meta" => [
        "source" => "YZNCMS region content tables",
        "exportedAt" => date(DATE_ATOM),
        "tables" => [],
        "minChars" => $minChars,
        "limit" => $limit,
    ],
];

foreach ($tables as $table => $level) {
    $sql = "SELECT `quhua`, `title`, `content` FROM `{$table}`
            WHERE `content` IS NOT NULL AND CHAR_LENGTH(`content`) >= :minChars";
    if ($limit > 0) {
        $sql .= " LIMIT {$limit}";
    }

    $stmt = $pdo->prepare($sql);
    $stmt->bindValue(":minChars", $minChars, PDO::PARAM_INT);
    $stmt->execute();

    $count = 0;
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $code = (string) ($row["quhua"] ?? "");
        if ($code === "") {
            continue;
        }

        $text = html_entity_decode((string) $row["content"], ENT_QUOTES | ENT_HTML5, "UTF-8");
        $text = strip_tags($text);
        $text = preg_replace('/\s+/u', " ", $text) ?? "";
        $text = trim($text);
        if (mb_strlen($text, "UTF-8") < $minChars) {
            continue;
        }

        // City/area/town codes have different lengths, so there is no key collision.
        $result[$code] = [
            "name" => (string) $row["title"],
            "content" => $text,
            "source" => "YZNCMS {$table}",
            "level" => $level,
        ];
        $count += 1;
    }

    $result["_meta"]["tables"][$table] = $count;
}

$dir = dirname($out);
if (!is_dir($dir)) {
    mkdir($dir, 0777, true);
}

$json = json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
if ($json === false) {
    fwrite(STDERR, "JSON encode failed\n");
    exit(1);
}

file_put_contents($out, $json);

echo "Exported " . (count($result) - 1) . " region descriptions to {$out}\n";
foreach ($result["_meta"]["tables"] as $table => $count) {
    echo "  {$table}: {$count}\n";
}
