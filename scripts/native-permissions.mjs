import fs from 'node:fs';
const manifest='android/app/src/main/AndroidManifest.xml';
if(fs.existsSync(manifest)){let s=fs.readFileSync(manifest,'utf8');s=s.replace('</manifest>','<uses-permission android:name="android.permission.CAMERA"/><uses-permission android:name="android.permission.RECORD_AUDIO"/><uses-feature android:name="android.hardware.camera" android:required="false"/></manifest>');fs.writeFileSync(manifest,s)}
const plist='ios/App/App/Info.plist';
if(fs.existsSync(plist)){let s=fs.readFileSync(plist,'utf8');s=s.replace('</dict>','<key>NSCameraUsageDescription</key><string>Scan product barcodes and record the counter when requested.</string><key>NSMicrophoneUsageDescription</key><string>Record voice messages when requested.</string></dict>');fs.writeFileSync(plist,s)}
