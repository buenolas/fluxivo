param(
  [string]$EnvFile = "supabase/functions/.env",
  [switch]$ValidateOnly
)

$ErrorActionPreference = "Stop"
$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$resolvedEnvFile = Join-Path $repositoryRoot $EnvFile
$requiredVariables = @(
  "BREVO_API_KEY",
  "EMAIL_FROM",
  "APP_URL",
  "SEND_EMAIL_HOOK_SECRET"
)

if (-not (Test-Path -LiteralPath $resolvedEnvFile -PathType Leaf)) {
  Write-Error "Arquivo ausente: $EnvFile. Copie supabase/functions/.env.example e preencha as credenciais do Brevo."
}

$configured = @{}
foreach ($line in Get-Content -LiteralPath $resolvedEnvFile) {
  if ($line -match '^\s*#' -or $line -notmatch '^\s*([^=\s]+)\s*=(.*)$') { continue }
  $value = $Matches[2].Trim()
  if (
    $value.Length -ge 2 -and
    (($value.StartsWith('"') -and $value.EndsWith('"')) -or
      ($value.StartsWith("'") -and $value.EndsWith("'")))
  ) {
    $value = $value.Substring(1, $value.Length - 2)
  }
  $configured[$Matches[1]] = $value
}
$missing = @($requiredVariables | Where-Object {
  -not $configured.ContainsKey($_) -or [string]::IsNullOrWhiteSpace($configured[$_])
})
if ($missing.Count -gt 0) {
  Write-Error "Configuração Brevo incompleta. Variáveis ausentes ou vazias: $($missing -join ', ')."
}
if ($configured["APP_URL"] -notmatch '^https?://') {
  Write-Error "APP_URL deve ser uma URL HTTP(S) absoluta."
}
$hookSecret = $configured["SEND_EMAIL_HOOK_SECRET"]
if ($hookSecret -notmatch '^v1,whsec_[A-Za-z0-9+/]+={0,2}$') {
  Write-Error "SEND_EMAIL_HOOK_SECRET deve usar o formato v1,whsec_<segredo_base64>."
}
try {
  $decodedHookSecret = [Convert]::FromBase64String($hookSecret.Substring(9))
} catch {
  Write-Error "SEND_EMAIL_HOOK_SECRET contém um segredo Base64 inválido."
}
if ($decodedHookSecret.Length -lt 32) {
  Write-Error "SEND_EMAIL_HOOK_SECRET deve conter pelo menos 32 bytes aleatórios."
}

if ($ValidateOnly) {
  Write-Host "Configuração Brevo validada; runtime não iniciado e segredos não exibidos."
  exit 0
}
Write-Host "Configuração Brevo validada. Iniciando Edge Functions locais (segredos não serão exibidos)."
& npx supabase functions serve --env-file $resolvedEnvFile
exit $LASTEXITCODE
