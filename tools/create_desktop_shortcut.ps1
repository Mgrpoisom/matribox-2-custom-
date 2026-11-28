$WshShell = New-Object -ComObject WScript.Shell
$desktopPath = [Environment]::GetFolderPath('Desktop')
$shortcutPath = Join-Path $desktopPath "Simulador Matribox II.lnk"

$Shortcut = $WshShell.CreateShortcut($shortcutPath)
$Shortcut.TargetPath = "F:\a-projetos\matribox 2 custom\abrir_simulador.bat"
$Shortcut.WorkingDirectory = "F:\a-projetos\matribox 2 custom"
$Shortcut.WindowStyle = 1
$Shortcut.Description = "Simulador Oficial Sonicake Matribox II"
$Shortcut.IconLocation = "shell32.dll,238"
$Shortcut.Save()

Write-Host "Atalho criado com sucesso em: $shortcutPath"
