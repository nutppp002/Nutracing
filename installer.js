const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log("============================================================");
console.log("         MotoFix Shop Management System - Installer");
console.log("============================================================");
console.log("");

// Ensure administrator
try {
  execSync('net session', { stdio: 'ignore' });
} catch (e) {
  console.error("[ERROR] Please run this file as Administrator!");
  console.log("Right-click on setup.exe and select 'Run as administrator'");
  setTimeout(() => process.exit(1), 5000);
}

const installDir = 'C:\\MotoFixSystem';

if (!fs.existsSync(installDir)) {
  try {
    fs.mkdirSync(installDir, { recursive: true });
  } catch(e) {}
}

const exeDataPath = path.join(__dirname, 'MotoFix_Setup', 'MotoFixHost.exe');

try {
  console.log("[1/4] Checking system requirements...");
  // Test if we can read the file
  const exeData = fs.readFileSync(exeDataPath);
  
  console.log("[2/4] Copying system files...");
  try {
    execSync('taskkill /F /IM MotoFixHost.exe', { stdio: 'ignore' });
  } catch (e) {}

  fs.writeFileSync(path.join(installDir, 'MotoFixHost.exe'), exeData);

  const vbsContent = `Set WshShell = CreateObject("WScript.Shell")\r\nWshShell.Run chr(34) & "C:\\MotoFixSystem\\MotoFixHost.exe" & Chr(34), 0\r\nSet WshShell = Nothing\r\n`;
  fs.writeFileSync(path.join(installDir, 'RunMotoFix.vbs'), vbsContent);

  const stopBatContent = `@echo off\r\necho Stopping MotoFix System...\r\ntaskkill /F /IM MotoFixHost.exe\r\necho Done.\r\npause\r\n`;
  fs.writeFileSync(path.join(installDir, 'StopMotoFix.bat'), stopBatContent);

  console.log("[3/4] Configuring Windows Firewall (Port 3000)...");
  try {
    execSync('netsh advfirewall firewall delete rule name="MotoFix Host (Port 3000)"', { stdio: 'ignore' });
  } catch (e) {}
  try {
    execSync('netsh advfirewall firewall add rule name="MotoFix Host (Port 3000)" dir=in action=allow protocol=TCP localport=3000', { stdio: 'ignore' });
  } catch (e) {}

  console.log("[4/4] Creating Desktop Shortcut...");
  const desktopDir = path.join(process.env.USERPROFILE, 'Desktop');
  const shortcutScript = path.join(process.env.TEMP, 'CreateShortcut.vbs');
  const shortcutVbs = `
Set oWS = WScript.CreateObject("WScript.Shell")
sLinkFile = "${desktopDir.replace(/\\/g, '\\\\')}\\MotoFix Shop System.lnk"
Set oLink = oWS.CreateShortcut(sLinkFile)
oLink.TargetPath = "wscript.exe"
oLink.Arguments = """C:\\MotoFixSystem\\RunMotoFix.vbs"""
oLink.WorkingDirectory = "C:\\MotoFixSystem"
oLink.Description = "MotoFix Shop Management System"
oLink.IconLocation = "C:\\MotoFixSystem\\MotoFixHost.exe, 0"
oLink.Save
  `;
  fs.writeFileSync(shortcutScript, shortcutVbs);
  try {
    execSync(`cscript /nologo "${shortcutScript}"`, { stdio: 'ignore' });
  } catch (e) {}
  try {
    fs.unlinkSync(shortcutScript);
  } catch (e) {}

  console.log("");
  console.log("Starting MotoFix System in the background...");
  try {
    execSync(`cscript /nologo "C:\\MotoFixSystem\\RunMotoFix.vbs"`, { stdio: 'ignore' });
  } catch (e) {}

  console.log("");
  console.log("============================================================");
  console.log("  Installation Successful!");
  console.log("============================================================");
  console.log("");
  console.log("You can now open the system from the 'MotoFix Shop System' shortcut on your Desktop.");
  console.log("The system is currently running in the background (No CMD window).");
  console.log("To stop it completely, run 'StopMotoFix.bat' in C:\\MotoFixSystem.");
  console.log("");
  console.log("Closing in 5 seconds...");

  setTimeout(() => process.exit(0), 5000);

} catch (err) {
  console.error("Installation Error:", err.message);
  setTimeout(() => process.exit(1), 5000);
}
