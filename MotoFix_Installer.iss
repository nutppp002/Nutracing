[Setup]
; NOTE: The value of AppId uniquely identifies this application.
AppId={{9A9A9A9A-9A9A-9A9A-9A9A-9A9A9A9A9A9A}
AppName=MotoFix Shop Management System
AppVersion=1.0
AppPublisher=MotoFix
DefaultDirName=C:\MotoFixSystem
DisableProgramGroupPage=yes
OutputDir=.\
OutputBaseFilename=MotoFix_Setup_Final
Compression=lzma
SolidCompression=yes
PrivilegesRequired=admin
SetupIconFile=compiler:SetupClassicIcon.ico

[Files]
Source: "MotoFixHost.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\MotoFixSystem\RunMotoFix.vbs"; DestDir: "{app}"; Flags: ignoreversion
Source: "C:\MotoFixSystem\StopMotoFix.bat"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autodesktop}\MotoFix Shop System"; Filename: "wscript.exe"; Parameters: """{app}\RunMotoFix.vbs"""; WorkingDir: "{app}"; IconFilename: "{app}\MotoFixHost.exe"; IconIndex: 0
Name: "{commonprograms}\MotoFix Shop System"; Filename: "wscript.exe"; Parameters: """{app}\RunMotoFix.vbs"""; WorkingDir: "{app}"; IconFilename: "{app}\MotoFixHost.exe"; IconIndex: 0
Name: "{commonprograms}\Stop MotoFix System"; Filename: "{app}\StopMotoFix.bat"; WorkingDir: "{app}"; IconFilename: "cmd.exe"

[Run]
Filename: "netsh"; Parameters: "advfirewall firewall delete rule name=""MotoFix Host (Port 3000)"""; Flags: runhidden; StatusMsg: "Configuring Firewall..."
Filename: "netsh"; Parameters: "advfirewall firewall add rule name=""MotoFix Host (Port 3000)"" dir=in action=allow protocol=TCP localport=3000"; Flags: runhidden; StatusMsg: "Configuring Firewall..."
Filename: "taskkill"; Parameters: "/F /IM MotoFixHost.exe"; Flags: runhidden; StatusMsg: "Stopping existing instances..."
Filename: "wscript.exe"; Parameters: """{app}\RunMotoFix.vbs"""; Description: "Launch MotoFix Shop System"; Flags: postinstall nowait runhidden
[UninstallRun]
Filename: "taskkill"; Parameters: "/F /IM MotoFixHost.exe"; Flags: runhidden; RunOnceId: "StopMotoFix"
Filename: "netsh"; Parameters: "advfirewall firewall delete rule name=""MotoFix Host (Port 3000)"""; Flags: runhidden; RunOnceId: "RemoveFirewall"
