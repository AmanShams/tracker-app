# Prints the full command line for one process id. Usage: -Id 1234
param([Parameter(Mandatory = $true)][int]$Id)
$p = Get-CimInstance Win32_Process -Filter ("ProcessId = {0}" -f $Id)
if (-not $p) { Write-Output 'Process not found.'; exit 1 }
Write-Output ("PPID: {0}" -f $p.ParentProcessId)
Write-Output ("CMD : {0}" -f $p.CommandLine)
