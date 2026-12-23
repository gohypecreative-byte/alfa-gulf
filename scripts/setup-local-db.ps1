$ErrorActionPreference = 'Stop'
$projectDirectory = Split-Path -Parent $PSScriptRoot
$environmentPath = Join-Path $projectDirectory '.env.local'
$existing = if (Test-Path -LiteralPath $environmentPath) { [System.IO.File]::ReadAllText($environmentPath) } else { '' }
if ($existing -match '(?m)^\s*DATABASE_URL\s*=') {
    $answer = Read-Host 'Replace the existing local DATABASE_URL with the VPS tunnel connection? Type yes to continue'
    if ($answer -ne 'yes') { Write-Host 'No changes made.'; exit 0 }
}
Write-Host 'This connects to the LIVE Alfa Gulf database. Dashboard saves will change live content.'
$securePassword = Read-Host 'Enter the PostgreSQL password for alfagulf_blog (not your SSH password)' -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    if ([string]::IsNullOrWhiteSpace($plainPassword)) { throw 'A database password is required.' }
    $encodedPassword = [Uri]::EscapeDataString($plainPassword)
    $setting = 'DATABASE_URL=postgresql://alfagulf_blog:' + $encodedPassword + '@127.0.0.1:5433/alfagulf'
    $lines = $existing -split '\r?\n' | Where-Object { $_ -notmatch '^\s*DATABASE_URL\s*=' }
    $updated = (($lines -join "`n").TrimEnd() + "`n" + $setting + "`n").TrimStart("`r", "`n")
    [System.IO.File]::WriteAllText($environmentPath, $updated, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host 'Saved .env.local without displaying the password. This file is ignored by Git.'
    Write-Host 'Next: run npm run db:tunnel in a separate terminal and keep it open.'
    Write-Host 'Then run npm run db:check and restart npm run dev.'
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    $plainPassword = $null
    $encodedPassword = $null
    $securePassword.Dispose()
}
