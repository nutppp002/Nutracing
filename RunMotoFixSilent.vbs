Set fso = CreateObject("Scripting.FileSystemObject")
strPath = fso.GetParentFolderName(WScript.ScriptFullName)

Set objShell = CreateObject("WScript.Shell")

' Set environment variable for PORT
Set objEnv = objShell.Environment("PROCESS")
objEnv("PORT") = "5002"

objShell.CurrentDirectory = strPath
objShell.Run """" & strPath & "\node.exe"" """ & strPath & "\host-server.cjs""", 0, False
