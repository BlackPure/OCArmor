Option Explicit
Dim fso, sh, rootDir, cliPath, nodePath, cfgPath, port, re, m, txt
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")

rootDir = fso.GetParentFolderName(fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName)))
cliPath = fso.BuildPath(rootDir, "bin\ocarmor.mjs")
cfgPath = fso.BuildPath(rootDir, "ocarmor.config.json")
port = "50200"

If fso.FileExists(cfgPath) Then
  On Error Resume Next
  txt = fso.OpenTextFile(cfgPath, 1, False).ReadAll
  Set re = New RegExp
  re.Pattern = """port""\s*:\s*(\d+)"
  Set m = re.Execute(txt)
  If m.Count > 0 Then port = m(0).SubMatches(0)
  On Error GoTo 0
End If

nodePath = "node"
If fso.FileExists("D:\Programmki\nodejs\node.exe") Then nodePath = "D:\Programmki\nodejs\node.exe"
sh.CurrentDirectory = rootDir
sh.Run """" & nodePath & """ """ & cliPath & """ divert run --port=" & port, 0, False
