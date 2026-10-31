param(
  [Parameter(Mandatory = $true)][string]$LibraryDir,
  [Parameter(Mandatory = $true)][string]$LiteDbDll,
  [Parameter(Mandatory = $true)][string]$OutFile,
  [Parameter(Mandatory = $true)][string]$TempDir
)
# Exporta la biblioteca de Playnite (LiteDB) a un JSON plano que Arcalis puede leer.
$ErrorActionPreference = 'Stop'
Add-Type -Path $LiteDbDll
New-Item -ItemType Directory -Force -Path $TempDir | Out-Null

$result = @{}
foreach ($file in Get-ChildItem -Path $LibraryDir -Filter *.db) {
  # Se copia antes de abrir: Playnite puede tener el archivo bloqueado.
  $copy = Join-Path $TempDir $file.Name
  Copy-Item $file.FullName $copy -Force
  $db = New-Object LiteDB.LiteDatabase("Filename=$copy;Mode=ReadOnly")
  try {
    $items = New-Object System.Collections.Generic.List[string]
    foreach ($name in $db.GetCollectionNames()) {
      foreach ($doc in $db.GetCollection($name).FindAll()) {
        $items.Add([LiteDB.JsonSerializer]::Serialize($doc, $false, $false))
      }
    }
    $result[$file.BaseName] = $items
  } finally {
    $db.Dispose()
  }
}

$sb = New-Object System.Text.StringBuilder
[void]$sb.Append('{')
$first = $true
foreach ($key in $result.Keys) {
  if (-not $first) { [void]$sb.Append(',') }
  $first = $false
  [void]$sb.Append('"' + $key + '":[' + ($result[$key] -join ',') + ']')
}
[void]$sb.Append('}')
[System.IO.File]::WriteAllText($OutFile, $sb.ToString(), (New-Object System.Text.UTF8Encoding($false)))
Write-Output "OK"
