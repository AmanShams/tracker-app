# Lists java.exe processes with the start of their command line.
$procs = Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'java.exe' }
foreach ($p in $procs) {
  $cmd = 'unknown'
  if ($p.CommandLine) {
    $len = [Math]::Min(150, $p.CommandLine.Length)
    $cmd = $p.CommandLine.Substring(0, $len)
  }
  Write-Output ("{0} | {1}" -f $p.ProcessId, $cmd)
}
