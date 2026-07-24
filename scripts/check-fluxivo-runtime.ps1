$ErrorActionPreference = "Stop"

$ports = @(3000, 3100)
$connections = foreach ($port in $ports) {
  Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
    Select-Object LocalAddress, LocalPort, OwningProcess
}

if (-not $connections) {
  Write-Output "Fluxivo: nenhuma porta de aplicação está em escuta (3000/3100)."
  exit 0
}

$processes = foreach ($connection in $connections) {
  $process = Get-Process -Id $connection.OwningProcess -ErrorAction SilentlyContinue
  [PSCustomObject]@{
    Address = $connection.LocalAddress
    Port = $connection.LocalPort
    Pid = $connection.OwningProcess
    Process = if ($process) { $process.ProcessName } else { "desconhecido" }
    MemoryMB = if ($process) { [math]::Round($process.WorkingSet64 / 1MB, 1) } else { $null }
  }
}

$processes | Sort-Object Port, Pid | Format-Table -AutoSize

$distinctPids = @($processes | Select-Object -ExpandProperty Pid -Unique)
if ($distinctPids.Count -gt 1) {
  Write-Error "Mais de um processo está servindo o Fluxivo nas portas de teste. Encerre somente os processos identificados antes de medir performance."
  exit 2
}

Write-Output "Fluxivo: um único processo está servindo as portas detectadas."
