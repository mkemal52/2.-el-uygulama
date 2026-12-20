<#
.SYNOPSIS
    Öğrencidenn veritabanı şemasını, başlangıç kategorilerini, stored procedure'leri,
    trigger'ları, indeksleri ve 001..015 migrasyonlarını Azure SQL (veya yerel SQL Server)
    üzerine tek seferde ve idempotent olarak kurar.

.EXAMPLE
    # Azure SQL:
    .\Scripts\Deploy-AzureSql.ps1 -Server "ogrencidenn-sql.database.windows.net" -Database "OgrencidennDB" -Username "sqladmin" -Password "GucluSifre!"

.EXAMPLE
    # Yerel dry-run:
    .\Scripts\Deploy-AzureSql.ps1 -Server "(localdb)\MSSQLLocalDB" -Database "MakuPazar_AzureDryRun"
#>
param(
    [Parameter(Mandatory = $true)]
    [string]$Server,

    [Parameter(Mandatory = $true)]
    [string]$Database,

    [string]$Username = "",

    [string]$Password = ""
)

$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

$sqlFiles = New-Object System.Collections.Generic.List[string]
$sqlFiles.Add((Join-Path $repoRoot "Database\Scripts\01_VeritabaniOlustur.sql"))
$sqlFiles.Add((Join-Path $repoRoot "Database\Scripts\02_BaslangicVerileri.sql"))

Get-ChildItem (Join-Path $repoRoot "Database\StoredProcedures") -Filter "*.sql" |
    Sort-Object Name |
    ForEach-Object { $sqlFiles.Add($_.FullName) }

$sqlFiles.Add((Join-Path $repoRoot "Database\Triggers\01_MakupazarTriggerlari.sql"))
$sqlFiles.Add((Join-Path $repoRoot "Database\Indexes\01_PerformansIndeksleri.sql"))

Get-ChildItem (Join-Path $repoRoot "Database\Migrations") -Filter "*.sql" |
    Sort-Object Name |
    ForEach-Object { $sqlFiles.Add($_.FullName) }

$authArgs = @("-S", $Server, "-d", $Database, "-I", "-b", "-f", "65001")
if (-not [string]::IsNullOrWhiteSpace($Username)) {
    if ([string]::IsNullOrWhiteSpace($Password)) {
        throw "Username verildiğinde Password parametresi zorunludur."
    }
    $authArgs += @("-U", $Username, "-P", $Password, "-N", "-l", "30")
}
else {
    $authArgs += @("-E")
}

$tempFile = Join-Path ([System.IO.Path]::GetTempPath()) ("ogrencidenn-azure-sql-" + [Guid]::NewGuid().ToString("N") + ".sql")

try {
    foreach ($file in $sqlFiles) {
        if (-not (Test-Path $file)) {
            throw "SQL dosyası bulunamadı: $file"
        }

        $relative = $file.Substring($repoRoot.Length).TrimStart('\', '/')
        Write-Host ">> Uygulanıyor: $relative" -ForegroundColor Cyan

        $content = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)

        # Azure SQL veritabanı içinde CREATE DATABASE ve USE komutlarını yasaklar.
        $content = [System.Text.RegularExpressions.Regex]::Replace(
            $content,
            '(?is)IF\s+DB_ID\s*\(\s*N?''[^'']+''\s*\)\s+IS\s+NULL\s+BEGIN\s+CREATE\s+DATABASE\s+[^;]+;\s*END\s*GO',
            ''
        )
        $content = [System.Text.RegularExpressions.Regex]::Replace(
            $content,
            '(?im)^\s*USE\s+\[?[^\];\s]+\]?\s*;?\s*$',
            ''
        )

        # Her dosya için güvenli oturum ayarlarını garanti et.
        $wrapped = "SET ANSI_NULLS ON;`r`nGO`r`nSET QUOTED_IDENTIFIER ON;`r`nGO`r`n" + $content + "`r`nGO`r`n"
        [System.IO.File]::WriteAllText($tempFile, $wrapped, $utf8NoBom)

        $cmdArgs = $authArgs + @("-i", $tempFile)
        & sqlcmd @cmdArgs
        if ($LASTEXITCODE -ne 0) {
            throw "SQL betiği başarısız oldu: $relative (ExitCode: $LASTEXITCODE)"
        }
    }

    Write-Host "`n>> Doğrulama özeti alınıyor..." -ForegroundColor Green
    $summarySql = @"
SELECT
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE') AS TabloSayisi,
    (SELECT COUNT(*) FROM dbo.Kategoriler) AS KategoriSayisi,
    (SELECT COUNT(*) FROM sys.sql_modules WHERE uses_quoted_identifier = 0 OR uses_ansi_nulls = 0) AS HataliSpSayisi;
"@
    $summaryArgs = $authArgs + @("-Q", $summarySql)
    & sqlcmd @summaryArgs
    if ($LASTEXITCODE -ne 0) {
        throw "Doğrulama sorgusu başarısız oldu."
    }

    Write-Host "`nKurulum başarıyla tamamlandı: $Server / $Database" -ForegroundColor Green
}
finally {
    if (Test-Path $tempFile) {
        Remove-Item $tempFile -Force -ErrorAction SilentlyContinue
    }
}
