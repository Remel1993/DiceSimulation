import fs from 'fs';
import path from 'path';

export function buildJavaMainActivity(packageName) {
  return `package ${packageName};

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        enableImmersiveFullscreen();
    }

    @Override
    public void onResume() {
        super.onResume();
        enableImmersiveFullscreen();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveFullscreen();
        }
    }

    private void enableImmersiveFullscreen() {
        if (getWindow() == null) {
            return;
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setKeepScreenOn(true);
        }
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            } else {
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            }
            getWindow().setAttributes(lp);
        }
        View decorView = getWindow().getDecorView();
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), decorView);
        if (controller != null) {
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            decorView.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        }
    }
}
`;
}

export function buildKotlinMainActivity(packageName) {
  return `package ${packageName}

import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableImmersiveFullscreen()
    }

    override fun onResume() {
        super.onResume()
        enableImmersiveFullscreen()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            enableImmersiveFullscreen()
        }
    }

    private fun enableImmersiveFullscreen() {
        val w = window ?: return
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        bridge?.webView?.keepScreenOn = true
        WindowCompat.setDecorFitsSystemWindows(w, false)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val lp = w.attributes
            lp.layoutInDisplayCutoutMode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
            } else {
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
            w.attributes = lp
        }
        val decorView = w.decorView
        val controller = WindowCompat.getInsetsController(w, decorView)
        if (controller != null) {
            controller.systemBarsBehavior =
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            controller.hide(WindowInsetsCompat.Type.systemBars())
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            @Suppress("DEPRECATION")
            decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    or View.SYSTEM_UI_FLAG_FULLSCREEN
            )
        }
    }
}
`;
}

export function patchStylesXml(stylesXml) {
  const fullscreenItems = [
    '<item name="android:windowFullscreen">true</item>',
    '<item name="android:windowContentOverlay">@null</item>',
    '<item name="android:statusBarColor">@android:color/transparent</item>',
    '<item name="android:navigationBarColor">@android:color/transparent</item>',
    '<item name="android:windowBackground">#041109</item>',
  ];

  let next = stylesXml;
  for (const styleName of ['AppTheme.NoActionBar', 'AppTheme.NoActionBarLaunch']) {
    const styleRegex = new RegExp(`(<style\\s+name="${styleName}"[^>]*>)([\\s\\S]*?)(</style>)`);
    next = next.replace(styleRegex, (_full, openTag, body, closeTag) => {
      let updatedBody = body;
      for (const item of fullscreenItems) {
        const nameMatch = item.match(/name="([^"]+)"/);
        if (!nameMatch) continue;
        const propName = nameMatch[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const existingItemRegex = new RegExp(`\\s*<item\\s+name="${propName}"[^>]*>[\\s\\S]*?</item>`, 'g');
        updatedBody = updatedBody.replace(existingItemRegex, '');
        updatedBody = `${updatedBody.trimEnd()}\n        ${item}`;
      }
      return `${openTag}${updatedBody}\n    ${closeTag}`;
    });
  }
  return next;
}

export const VALUES_V28_STYLES_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowContentOverlay">@null</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowBackground">#041109</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowContentOverlay">@null</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowBackground">#041109</item>
    </style>
</resources>
`;

function findMainActivity(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry.name === 'MainActivity.java' || entry.name === 'MainActivity.kt') {
      return full;
    }
  }
  return null;
}

export function patchAndroidManifest(xml) {
  let next = xml;
  const attrs = [
    ['android:enableOnBackInvokedCallback', 'false'],
    ['android:allowBackup', 'false'],
    ['android:usesCleartextTraffic', 'false'],
  ];

  for (const [attr, value] of attrs) {
    const attrRegex = new RegExp(`\\s*${attr.replace(':', '\\:')}\\s*=\\s*"[^"]*"`, 'g');
    if (attrRegex.test(next)) {
      next = next.replace(attrRegex, (match) => {
        const leading = match.match(/^\s*/)?.[0] ?? ' ';
        return `${leading}${attr}="${value}"`;
      });
    } else {
      next = next.replace('<application', `<application\n        ${attr}="${value}"`);
    }
  }
  return next;
}

export function patchAppBuildGradle(gradleContent) {
  if (/\blint\s*\{|\blintOptions\s*\{/.test(gradleContent)) {
    return gradleContent;
  }
  const lintBlock = `\n    lint {\n        checkReleaseBuilds = false\n        abortOnError = false\n    }\n`;
  if (/android\s*\{/.test(gradleContent)) {
    return gradleContent.replace(/android\s*\{/, (match) => `${match}${lintBlock}`);
  }
  return gradleContent;
}

export function configureAndroidFullscreen(rootDir = process.cwd()) {
  const androidAppDir = path.join(rootDir, 'android', 'app');
  const androidMainDir = path.join(androidAppDir, 'src', 'main');
  if (!fs.existsSync(androidMainDir)) {
    return { configured: false, reason: 'android directory not found' };
  }

  for (const gradleName of ['build.gradle', 'build.gradle.kts']) {
    const gradlePath = path.join(androidAppDir, gradleName);
    if (fs.existsSync(gradlePath)) {
      const gradle = fs.readFileSync(gradlePath, 'utf8');
      fs.writeFileSync(gradlePath, patchAppBuildGradle(gradle), 'utf8');
    }
  }

  const manifestPath = path.join(androidMainDir, 'AndroidManifest.xml');
  if (fs.existsSync(manifestPath)) {
    const xml = fs.readFileSync(manifestPath, 'utf8');
    fs.writeFileSync(manifestPath, patchAndroidManifest(xml), 'utf8');
  }

  const javaRoot = path.join(androidMainDir, 'java');
  const mainActivityPath = findMainActivity(javaRoot);
  if (mainActivityPath) {
    const existing = fs.readFileSync(mainActivityPath, 'utf8');
    const pkgMatch = existing.match(/^\s*package\s+([^\s;]+)\s*;?/m);
    const pkgName = pkgMatch ? pkgMatch[1] : 'com.simulacionhub.dicefootball';
    const nextSource = mainActivityPath.endsWith('.kt')
      ? buildKotlinMainActivity(pkgName)
      : buildJavaMainActivity(pkgName);
    fs.writeFileSync(mainActivityPath, nextSource, 'utf8');
  }

  const stylesPath = path.join(androidMainDir, 'res', 'values', 'styles.xml');
  if (fs.existsSync(stylesPath)) {
    const existingStyles = fs.readFileSync(stylesPath, 'utf8');
    fs.writeFileSync(stylesPath, patchStylesXml(existingStyles), 'utf8');
  }

  const v28Dir = path.join(androidMainDir, 'res', 'values-v28');
  fs.mkdirSync(v28Dir, { recursive: true });
  fs.writeFileSync(path.join(v28Dir, 'styles.xml'), VALUES_V28_STYLES_XML, 'utf8');

  return { configured: true, mainActivityPath };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = configureAndroidFullscreen(process.cwd());
  console.log('Android fullscreen configuration:', result);
}
