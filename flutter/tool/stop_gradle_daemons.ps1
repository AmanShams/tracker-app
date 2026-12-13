# Stops only Gradle daemon JVMs (safe: no IDE or other Java process is touched).
# Run: powershell.exe -NoProfile -ExecutionPolicy Bypass -File tool/stop_gradle_daemons.ps1

$procs = Get-CimInstance Win32_Process | Where-Object {
  $_.Name -eq 'java.exe' -and $_.CommandLine -ne $null -and $_.CommandLine -match 'GradleDaemon'
}

if (-not $procs) {
  Write-Output 'No Gradle daemon found.'
  exit 0
}

foreach ($p in $procs) {
  Write-Output ("Stopping Gradle daemon PID {0}" -f $p.ProcessId)
  Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
}

Start-Sleep -Seconds 2
Write-Output 'Done.'
