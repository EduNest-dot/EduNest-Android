
package com.fazlerabbi.silicon;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.res.Configuration;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.DisplayMetrics;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceResponse;
import android.webkit.WebViewClient;

import java.io.IOException;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * EduNest branded WebView application.
 * Existing native features preserved.
 */
public class MainActivity extends Activity {

    private static final int REQ_MEDIA = 1001;
    private static final int REQ_LOCATION = 1002;
    private static final int REQ_FILE = 1003;
    private static final int REQ_NOTIFY = 1004;
    private static final int REQ_DOWNLOAD = 1005;

    private static final String CHANNEL_ID = "silicon_default";
    private static final String PREFS = "silicon_prefs";

    private static final String HOME_URL =
            "https://appassets.androidplatform.net/assets/index.html";

    private WebView webView;
    private TextView browserSubtitle;

    private PermissionRequest pendingMediaRequest;
    private GeolocationPermissions.Callback pendingGeoCallback;
    private String pendingGeoOrigin;
    private ValueCallback<Uri[]> fileCallback;

    private String pendingNotifyTitle;
    private String pendingNotifyBody;
    private String pendingDownloadUrl;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        applySystemBars();

        webView = (WebView) findViewById(R.id.web);
        browserSubtitle = (TextView) findViewById(R.id.browserSubtitle);
        browserSubtitle.setVisibility(View.GONE);

        TextView backButton = (TextView) findViewById(R.id.browserBack);
        TextView homeButton = (TextView) findViewById(R.id.browserHome);
        TextView reloadButton = (TextView) findViewById(R.id.browserReload);

        backButton.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                if (webView.canGoBack()) {
                    webView.goBack();
                } else {
                    webView.loadUrl(HOME_URL);
                }
            }
        });

        homeButton.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                webView.loadUrl(HOME_URL);
            }
        });

        reloadButton.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                webView.reload();
            }
        });

        WebView.setWebContentsDebuggingEnabled(true);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setGeolocationEnabled(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);

        webView.setBackgroundColor(0xFFF5F0E7);
        webView.addJavascriptInterface(new Bridge(), "Native");
        webView.setWebChromeClient(new ChromeClient());

        webView.setWebViewClient(new WebViewClient() {

            @Override
            public boolean shouldOverrideUrlLoading(
                    WebView view, String url) {
                return false;
            }

            @Override
            public boolean shouldOverrideUrlLoading(
                    WebView view, WebResourceRequest request) {
                return false;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {

                Uri u = request.getUrl();

                if (!"appassets.androidplatform.net".equals(u.getHost()))
                    return null;

                String path = u.getPath();

                if (path == null || !path.startsWith("/assets/"))
                    return null;

                String assetPath = path.substring("/assets/".length());

                if (assetPath.isEmpty()) return null;

                try {
                    String ext =
                            MimeTypeMap.getFileExtensionFromUrl(assetPath);

                    String mime =
                            MimeTypeMap.getSingleton()
                                    .getMimeTypeFromExtension(ext);

                    if (mime == null)
                        mime = "application/octet-stream";

                    return new WebResourceResponse(
                            mime, "UTF-8", getAssets().open(assetPath));

                } catch (IOException e) {
                    return null;
                }
            }
        });

        webView.setDownloadListener(
                new android.webkit.DownloadListener() {
            @Override
            public void onDownloadStart(
                    String url, String userAgent,
                    String contentDisposition,
                    String mimetype, long contentLength) {

                if (Build.VERSION.SDK_INT <= 28
                        && !has(Manifest.permission.WRITE_EXTERNAL_STORAGE)) {

                    pendingDownloadUrl = url;

                    requestPermissions(
                            new String[]{
                                Manifest.permission.WRITE_EXTERNAL_STORAGE
                            }, REQ_DOWNLOAD);

                    return;
                }

                enqueueDownload(url);
            }
        });

        webView.loadUrl(HOME_URL);
    }

    private void applySystemBars() {
        Window w = getWindow();
        w.addFlags(
                WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);

        int bg = 0xFF292A27;

        w.setStatusBarColor(bg);
        w.setNavigationBarColor(bg);

        int flags = w.getDecorView().getSystemUiVisibility();
        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;

        w.getDecorView().setSystemUiVisibility(flags);
    }

    private boolean has(String permission) {
        return checkSelfPermission(permission)
                == PackageManager.PERMISSION_GRANTED;
    }

    private void enqueueDownload(String url) {
        try {
            DownloadManager.Request req =
                    new DownloadManager.Request(Uri.parse(url));

            req.setNotificationVisibility(
                    DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);

            req.setDestinationInExternalPublicDir(
                    Environment.DIRECTORY_DOWNLOADS,
                    "edunest-" + System.currentTimeMillis());

            DownloadManager dm =
                    (DownloadManager) getSystemService(
                            Context.DOWNLOAD_SERVICE);

            if (dm != null) dm.enqueue(req);

            toast("Download queued");

        } catch (Exception e) {
            toast("Download failed: " + e.getMessage());
        }
    }

    private static String errorJson(Exception e) {
        try {
            JSONObject o = new JSONObject();
            o.put("error",
                    e.getClass().getSimpleName() + ": " + e.getMessage());
            return o.toString();
        } catch (Exception ignored) {
            return "{\"error\":\"unknown\"}";
        }
    }

    private void toast(final String message) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                showToast(message);
            }
        });
    }

    private void showToast(String message) {
        try {
            Toast t = new Toast(this);

            View v = getLayoutInflater()
                    .inflate(R.layout.toast_custom, null);

            ((ImageView) v.findViewById(R.id.toast_icon))
                    .setImageResource(R.mipmap.ic_launcher);

            ((TextView) v.findViewById(R.id.toast_text))
                    .setText(message);

            t.setView(v);
            t.setDuration(Toast.LENGTH_SHORT);
            t.show();

        } catch (Exception e) {
            Toast.makeText(this, message, Toast.LENGTH_SHORT).show();
        }
    }

    private void emitToJs(final String js) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                webView.evaluateJavascript(js, null);
            }
        });
    }

    private void openExternal(Uri uri) {
        if ("intent".equals(uri.getScheme())) {
            try {
                Intent parsed = Intent.parseUri(
                        uri.toString(), Intent.URI_INTENT_SCHEME);

                parsed.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(parsed);
                return;

            } catch (Exception ignored) {
            }
        }

        Intent direct = new Intent(Intent.ACTION_VIEW, uri);
        direct.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

        String[] prefer = preferredPackages(uri.getHost());

        if (prefer != null) {
            for (String pkg : prefer) {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, uri);
                    i.setPackage(pkg);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

                    if (getPackageManager().resolveActivity(
                            i, PackageManager.MATCH_DEFAULT_ONLY) != null) {

                        startActivity(i);
                        return;
                    }

                } catch (Exception ignored) {
                }
            }
        }

        List<String> browsers = browserPackages();

        List<ResolveInfo> candidates =
                getPackageManager().queryIntentActivities(direct, 0);

        if (candidates != null) {
            for (ResolveInfo ri : candidates) {
                if (ri.activityInfo == null) continue;

                String pkg = ri.activityInfo.packageName;

                if (browsers.contains(pkg)
                        || getPackageName().equals(pkg)) continue;

                Intent appIntent = new Intent(Intent.ACTION_VIEW, uri);
                appIntent.setPackage(pkg);
                appIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

                try {
                    startActivity(appIntent);
                    return;
                } catch (Exception ignored) {
                }
            }
        }

        startActivity(direct);
    }

    private static String[] preferredPackages(String host) {
        if (host == null) return null;

        String h = host.toLowerCase(java.util.Locale.US);

        if (h.equals("wa.me")
                || h.equals("api.whatsapp.com")
                || h.endsWith(".whatsapp.com")) {
            return new String[]{"com.whatsapp", "com.whatsapp.w4b"};
        }

        if (h.equals("t.me")
                || h.equals("telegram.me")
                || h.equals("telegram.org")
                || h.endsWith(".telegram.org")) {
            return new String[]{
                    "org.telegram.messenger",
                    "org.telegram.messenger.web"
            };
        }

        return null;
    }

    private List<String> browserPackages() {
        List<String> out = new ArrayList<String>();

        Intent probe = new Intent(
                Intent.ACTION_VIEW, Uri.parse("https://example.com/"));

        List<ResolveInfo> list =
                getPackageManager().queryIntentActivities(probe, 0);

        if (list != null) {
            for (ResolveInfo ri : list) {
                if (ri.activityInfo != null)
                    out.add(ri.activityInfo.packageName);
            }
        }

        return out;
    }

    private class ChromeClient extends WebChromeClient {

        @Override
        public void onReceivedTitle(WebView view, String title) {
            super.onReceivedTitle(view, title);

            if (browserSubtitle != null
                    && title != null && !title.trim().isEmpty()) {
                browserSubtitle.setText(title);
            }
        }

        @Override
        public void onPermissionRequest(
                final PermissionRequest request) {

            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    pendingMediaRequest = request;

                    List<String> need = new ArrayList<String>();

                    for (String res : request.getResources()) {

                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE
                                .equals(res)
                                && !has(Manifest.permission.CAMERA)) {
                            need.add(Manifest.permission.CAMERA);
                        }

                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE
                                .equals(res)
                                && !has(Manifest.permission.RECORD_AUDIO)) {
                            need.add(Manifest.permission.RECORD_AUDIO);
                        }
                    }

                    if (need.isEmpty()) {
                        request.grant(request.getResources());
                        pendingMediaRequest = null;
                    } else {
                        requestPermissions(
                                need.toArray(new String[0]), REQ_MEDIA);
                    }
                }
            });
        }

        @Override
        public void onPermissionRequestCanceled(
                PermissionRequest request) {
            pendingMediaRequest = null;
        }

        @Override
        public void onGeolocationPermissionsShowPrompt(
                String origin,
                GeolocationPermissions.Callback callback) {

            if (has(Manifest.permission.ACCESS_FINE_LOCATION)) {
                callback.invoke(origin, true, false);
                return;
            }

            pendingGeoCallback = callback;
            pendingGeoOrigin = origin;

            requestPermissions(
                    new String[]{
                        Manifest.permission.ACCESS_FINE_LOCATION,
                        Manifest.permission.ACCESS_COARSE_LOCATION
                    }, REQ_LOCATION);
        }

        @Override
        public boolean onShowFileChooser(
                WebView view,
                ValueCallback<Uri[]> callback,
                FileChooserParams params) {

            if (fileCallback != null)
                fileCallback.onReceiveValue(null);

            fileCallback = callback;

            try {
                startActivityForResult(
                        params.createIntent(), REQ_FILE);
                return true;

            } catch (Exception e) {
                fileCallback = null;
                return false;
            }
        }

        @Override
        public boolean onJsAlert(
                WebView view, String url,
                String message, final JsResult result) {

            new AlertDialog.Builder(MainActivity.this)
                    .setTitle("EduNest")
                    .setMessage(message)
                    .setPositiveButton("OK",
                            new DialogInterface.OnClickListener() {
                        @Override
                        public void onClick(DialogInterface d, int w) {
                            result.confirm();
                        }
                    })
                    .setOnCancelListener(
                            new DialogInterface.OnCancelListener() {
                        @Override
                        public void onCancel(DialogInterface d) {
                            result.cancel();
                        }
                    })
                    .show();

            return true;
        }

        @Override
        public boolean onJsConfirm(
                WebView view, String url,
                String message, final JsResult result) {

            new AlertDialog.Builder(MainActivity.this)
                    .setTitle("EduNest")
                    .setMessage(message)
                    .setPositiveButton("OK",
                            new DialogInterface.OnClickListener() {
                        @Override
                        public void onClick(DialogInterface d, int w) {
                            result.confirm();
                        }
                    })
                    .setNegativeButton("Cancel",
                            new DialogInterface.OnClickListener() {
                        @Override
                        public void onClick(DialogInterface d, int w) {
                            result.cancel();
                        }
                    })
                    .setOnCancelListener(
                            new DialogInterface.OnCancelListener() {
                        @Override
                        public void onCancel(DialogInterface d) {
                            result.cancel();
                        }
                    })
                    .show();

            return true;
        }
    }

    @Override
    protected void onActivityResult(
            int requestCode, int resultCode, Intent data) {

        if (requestCode == REQ_FILE) {
            if (fileCallback == null) return;

            Uri[] results = null;

            if (resultCode == RESULT_OK && data != null) {

                if (data.getClipData() != null) {
                    int count = data.getClipData().getItemCount();

                    results = new Uri[count];

                    for (int i = 0; i < count; i++) {
                        results[i] =
                                data.getClipData().getItemAt(i).getUri();
                    }

                } else if (data.getData() != null) {
                    results = new Uri[]{data.getData()};
                }
            }

            fileCallback.onReceiveValue(results);
            fileCallback = null;
            return;
        }

        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onRequestPermissionsResult(
            int requestCode, String[] permissions, int[] grantResults) {

        if (requestCode == REQ_MEDIA) {

            
            if (pendingMediaRequest != null) {
                boolean granted = true;

                for (int result : grantResults) {
                    if (result != PackageManager.PERMISSION_GRANTED) {
                        granted = false;
                        break;
                    }
                }

                if (granted) {
                    pendingMediaRequest.grant(
                            pendingMediaRequest.getResources());
                } else {
                    pendingMediaRequest.deny();
                }

                pendingMediaRequest = null;
            }

        } else if (requestCode == REQ_LOCATION) {

            if (pendingGeoCallback != null) {
                boolean granted =
                        has(Manifest.permission.ACCESS_FINE_LOCATION)
                        || has(Manifest.permission.ACCESS_COARSE_LOCATION);

                pendingGeoCallback.invoke(
                        pendingGeoOrigin, granted, false);

                pendingGeoCallback = null;
                pendingGeoOrigin = null;
            }

        } else if (requestCode == REQ_DOWNLOAD) {

            if (grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED
                    && pendingDownloadUrl != null) {
                enqueueDownload(pendingDownloadUrl);
            } else {
                toast("Storage permission denied");
            }

            pendingDownloadUrl = null;
        }

        super.onRequestPermissionsResult(
                requestCode, permissions, grantResults);
    }

    private class Bridge {

        @JavascriptInterface
        public void vibrate(int durationMs) {
            try {
                Vibrator vibrator =
                        (Vibrator) getSystemService(VIBRATOR_SERVICE);

                if (vibrator == null || !vibrator.hasVibrator()) {
                    return;
                }

                long duration = Math.max(1, Math.min(durationMs, 1000));

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(
                            VibrationEffect.createOneShot(
                                    duration,
                                    VibrationEffect.DEFAULT_AMPLITUDE
                            )
                    );
                } else {
                    vibrator.vibrate(duration);
                }

            } catch (Exception ignored) {
            }
        }
    }
}

