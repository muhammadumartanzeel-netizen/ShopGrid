import fs from "node:fs";
const manifest = "android/app/src/main/AndroidManifest.xml";
if (fs.existsSync(manifest)) {
  let s = fs.readFileSync(manifest, "utf8");
  for (const permission of ["CAMERA", "RECORD_AUDIO"]) {
    if (!s.includes(`android.permission.${permission}`))
      s = s.replace(
        "</manifest>",
        `<uses-permission android:name="android.permission.${permission}"/></manifest>`,
      );
  }
  if (!s.includes("android.hardware.camera"))
    s = s.replace(
      "</manifest>",
      '<uses-feature android:name="android.hardware.camera" android:required="false"/></manifest>',
    );
  fs.writeFileSync(manifest, s);
}
const plist = "ios/App/App/Info.plist";
if (fs.existsSync(plist)) {
  let s = fs.readFileSync(plist, "utf8");
  for (const [key, value] of [
    ["NSCameraUsageDescription", "Scan product barcodes and record the counter when requested."],
    ["NSMicrophoneUsageDescription", "Record voice messages when requested."],
  ]) {
    if (!s.includes(`<key>${key}</key>`))
      s = s.replace(
        /<\/dict>\s*<\/plist>/,
        `<key>${key}</key><string>${value}</string></dict></plist>`,
      );
  }
  fs.writeFileSync(plist, s);
}

// Enforce supported OS minimums on freshly generated native projects.
const variables = "android/variables.gradle";
if (fs.existsSync(variables)) {
  const source = fs.readFileSync(variables, "utf8");
  if (!/minSdkVersion\s*=\s*\d+/.test(source))
    throw new Error("Android minimum SDK field not found");
  fs.writeFileSync(variables, source.replace(/minSdkVersion\s*=\s*\d+/, "minSdkVersion = 26"));
}
const project = "ios/App/App.xcodeproj/project.pbxproj";
if (fs.existsSync(project)) {
  fs.writeFileSync(
    project,
    fs
      .readFileSync(project, "utf8")
      .replace(/IPHONEOS_DEPLOYMENT_TARGET = [0-9.]+;/g, "IPHONEOS_DEPLOYMENT_TARGET = 14.0;"),
  );
}
const podfile = "ios/App/Podfile";
if (fs.existsSync(podfile)) {
  fs.writeFileSync(
    podfile,
    fs.readFileSync(podfile, "utf8").replace(/platform :ios, '[0-9.]+'/, "platform :ios, '14.0'"),
  );
}
