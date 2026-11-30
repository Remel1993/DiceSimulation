import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  buildJavaMainActivity,
  buildKotlinMainActivity,
  configureAndroidFullscreen,
  patchAndroidManifest,
  patchAppBuildGradle,
  patchStylesXml,
} from '../../scripts/configure-android-fullscreen.mjs';

test('buildJavaMainActivity enables sticky immersive fullscreen, cutout edge-to-edge, and keep screen on without forcing brightness', () => {
  const src = buildJavaMainActivity('com.simulacionhub.dicefootball');
  assert.match(src, /package com\.simulacionhub\.dicefootball;/);
  assert.match(src, /WindowManager\.LayoutParams\.FLAG_KEEP_SCREEN_ON/);
  assert.match(src, /setKeepScreenOn\(true\)/);
  assert.doesNotMatch(src, /screenBrightness/);
  assert.match(src, /WindowCompat\.setDecorFitsSystemWindows\(getWindow\(\), false\)/);
  assert.match(src, /LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS/);
  assert.match(src, /LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES/);
  assert.match(src, /BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE/);
  assert.match(src, /WindowInsetsCompat\.Type\.systemBars\(\)/);
  assert.match(src, /onWindowFocusChanged\(boolean hasFocus\)/);
});

test('buildKotlinMainActivity enables sticky immersive fullscreen, cutout edge-to-edge, and keep screen on without forcing brightness', () => {
  const src = buildKotlinMainActivity('com.simulacionhub.dicefootball');
  assert.match(src, /package com\.simulacionhub\.dicefootball/);
  assert.match(src, /WindowManager\.LayoutParams\.FLAG_KEEP_SCREEN_ON/);
  assert.match(src, /keepScreenOn = true/);
  assert.doesNotMatch(src, /screenBrightness/);
  assert.match(src, /BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE/);
  assert.match(src, /onWindowFocusChanged\(hasFocus: Boolean\)/);
});

test('patchStylesXml configures AppTheme.NoActionBar and NoActionBarLaunch cleanly and idempotently', () => {
  const input = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">false</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
    </style>
</resources>
`;
  const once = patchStylesXml(input);
  const twice = patchStylesXml(once);
  assert.equal(once, twice);
  assert.match(once, /<item name="android:windowFullscreen">true<\/item>/);
  assert.match(once, /<item name="android:statusBarColor">@android:color\/transparent<\/item>/);
  assert.match(once, /<item name="android:navigationBarColor">@android:color\/transparent<\/item>/);
  assert.match(once, /<item name="android:windowBackground">#041109<\/item>/);
  assert.doesNotMatch(once, /<item name="android:windowFullscreen">false<\/item>/);
});

test('configureAndroidFullscreen patches generated Capacitor Android directory cleanly', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cap-fullscreen-'));
  try {
    const mainDir = path.join(tmpDir, 'android', 'app', 'src', 'main');
    const pkgDir = path.join(mainDir, 'java', 'com', 'simulacionhub', 'dicefootball');
    const valuesDir = path.join(mainDir, 'res', 'values');
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.mkdirSync(valuesDir, { recursive: true });

    fs.writeFileSync(
      path.join(mainDir, 'AndroidManifest.xml'),
      '<manifest><application android:label="Dice Football"></application></manifest>',
      'utf8'
    );
    fs.writeFileSync(
      path.join(pkgDir, 'MainActivity.java'),
      'package com.simulacionhub.dicefootball;\nimport com.getcapacitor.BridgeActivity;\npublic class MainActivity extends BridgeActivity {}\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(valuesDir, 'styles.xml'),
      '<resources><style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar"><item name="windowNoTitle">true</item></style></resources>',
      'utf8'
    );

    const res = configureAndroidFullscreen(tmpDir);
    assert.equal(res.configured, true);

    const manifest = fs.readFileSync(path.join(mainDir, 'AndroidManifest.xml'), 'utf8');
    assert.match(manifest, /android:enableOnBackInvokedCallback="false"/);
    assert.match(manifest, /android:allowBackup="false"/);
    assert.match(manifest, /android:usesCleartextTraffic="false"/);

    const mainActivity = fs.readFileSync(path.join(pkgDir, 'MainActivity.java'), 'utf8');
    assert.match(mainActivity, /BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE/);

    const v28Styles = fs.readFileSync(path.join(mainDir, 'res', 'values-v28', 'styles.xml'), 'utf8');
    assert.match(v28Styles, /windowLayoutInDisplayCutoutMode">shortEdges/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('patchAndroidManifest overrides allowBackup/cleartext flags safely and idempotently', () => {
  const raw = `<manifest><application android:allowBackup="true" android:usesCleartextTraffic="true" android:label="Dice Football"></application></manifest>`;
  const once = patchAndroidManifest(raw);
  const twice = patchAndroidManifest(once);
  assert.equal(once, twice);
  assert.match(once, /android:allowBackup="false"/);
  assert.match(once, /android:usesCleartextTraffic="false"/);
  assert.match(once, /android:enableOnBackInvokedCallback="false"/);
  assert.doesNotMatch(once, /android:allowBackup="true"/);
  assert.doesNotMatch(once, /android:usesCleartextTraffic="true"/);
});

test('patchAppBuildGradle disables release lintVital aborts cleanly and idempotently', () => {
  const raw = `apply plugin: 'com.android.application'\n\nandroid {\n    namespace = "com.simulacionhub.dicefootball"\n    compileSdk = 36\n}\n`;
  const once = patchAppBuildGradle(raw);
  const twice = patchAppBuildGradle(once);
  assert.equal(once, twice);
  assert.match(once, /checkReleaseBuilds\s*=\s*false/);
  assert.match(once, /abortOnError\s*=\s*false/);
});
