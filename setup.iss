[Setup]
AppName=MotoFix System
AppVersion=1.0
DefaultDirName=C:\MotoFixSystem
DefaultGroupName=MotoFix System
OutputDir=D:\NUT\TEST\frontend
OutputBaseFilename=MotoFix_Setup
Compression=lzma
SolidCompression=yes
PrivilegesRequired=admin

[Files]
Source: "D:\NUT\TEST\frontend\dist\*"; DestDir: "{app}\dist"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "D:\NUT\TEST\frontend\node_modules\*"; DestDir: "{app}\node_modules"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "D:\NUT\TEST\frontend\host-server.cjs"; DestDir: "{app}"; Flags: ignoreversion
Source: "D:\NUT\TEST\frontend\package.json"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\Program Files\nodejs\node.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "D:\NUT\TEST\frontend\RunMotoFixSilent.vbs"; DestDir: "{app}"; Flags: ignoreversion
Source: "D:\NUT\TEST\frontend\StopMotoFix.bat"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{commondesktop}\Start MotoFix System"; Filename: "{app}\RunMotoFixSilent.vbs"; IconFilename: "{sys}\wscript.exe"
Name: "{commondesktop}\Stop MotoFix System"; Filename: "{app}\StopMotoFix.bat"
Name: "{group}\Start MotoFix System"; Filename: "{app}\RunMotoFixSilent.vbs"
Name: "{group}\Stop MotoFix System"; Filename: "{app}\StopMotoFix.bat"
Name: "{group}\Uninstall MotoFix System"; Filename: "{uninstallexe}"
Name: "{commonstartup}\Start MotoFix System"; Filename: "{app}\RunMotoFixSilent.vbs"

[Run]
Filename: "{app}\RunMotoFixSilent.vbs"; Description: "Launch MotoFix System now"; Flags: shellexec postinstall nowait
