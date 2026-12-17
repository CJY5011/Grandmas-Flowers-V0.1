package com.grandmasflowers.app;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.ConsoleMessage;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.util.Log;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Grandma's Flowers: a thin native shell around the web game in
 * assets/index.html. The game itself is unchanged (the same files that run
 * by double-clicking index.html), so localStorage saves, touch controls,
 * landscape sizing and music all behave as they do in a desktop browser.
 */
public class MainActivity extends Activity {

    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#172416"));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        // The game is served from file:///android_asset/, so its scripts,
        // styles and audio must be allowed to load as file subresources.
        settings.setAllowFileAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                Log.e("GrandmasFlowers", "JS: " + message.message()
                        + " @" + message.sourceId() + ":" + message.lineNumber());
                return true;
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                Log.e("GrandmasFlowers", "Load error " + error.getErrorCode() + ": "
                        + error.getDescription() + " (" + request.getUrl() + ")");
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                Log.e("GrandmasFlowers", "Page finished: " + url
                        + " inner=" + view.getWidth() + "x" + view.getHeight());
            }
        });
        webView.addJavascriptInterface(new SaveFileBridge(this), "AndroidSave");
        webView.loadUrl("file:///android_asset/index.html");
        setContentView(webView);
        hideSystemBars();
    }

    @Override
    protected void onPause() {
        // Save the farm when the app leaves the screen, so progress is
        // safe even if Android closes the app in the background.
        if (webView != null) {
            webView.evaluateJavascript(
                    "if (typeof saveGameState === 'function') { saveGameState(); mirrorSaveToDeviceFile(); }", null);
        }
        super.onPause();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemBars();
        }
    }

    private void hideSystemBars() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    /**
     * Device-file save. The game writes its save JSON here (throttled, and
     * on every exit) and reads it back at boot when localStorage has nothing
     * newer, e.g. after the app was uninstalled and reinstalled, where
     * WebView storage is gone but the Downloads file survives. The file is
     * only removed by the game's CLEAR SAVE DATA option.
     */
    private static class SaveFileBridge {
        private static final String FILE_NAME = "GrandmasFlowers-save.json";
        private final Context context;

        SaveFileBridge(Context context) {
            this.context = context;
        }

        @JavascriptInterface
        public synchronized boolean write(String json) {
            if (json == null || json.isEmpty()) return false;
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    return writeToDownloads(json);
                }
                return writeToAppExternal(json);
            } catch (Exception e) {
                Log.e("GrandmasFlowers", "Save file write failed", e);
                return false;
            }
        }

        @JavascriptInterface
        public synchronized String read() {
            try {
                String text = null;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    text = readFromDownloads();
                }
                if (text == null) {
                    text = readFromAppExternal();
                }
                return text == null ? "" : text;
            } catch (Exception e) {
                Log.e("GrandmasFlowers", "Save file read failed", e);
                return "";
            }
        }

        @JavascriptInterface
        public synchronized boolean clear() {
            boolean ok = true;
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = context.getContentResolver();
                    Uri existing = findDownloadsUri(resolver);
                    if (existing != null) {
                        // Empty the file first, so the save cannot come back
                        // even if the delete is refused.
                        writeBytes(resolver, existing, "");
                        resolver.delete(existing, null, null);
                    }
                }
            } catch (Exception e) {
                Log.e("GrandmasFlowers", "Save file clear failed", e);
                ok = false;
            }
            try {
                File file = appExternalFile();
                if (file != null && file.exists()) {
                    writeFileText(file, "");
                    if (!file.delete()) ok = false;
                }
            } catch (Exception e) {
                Log.e("GrandmasFlowers", "Save file clear failed", e);
                ok = false;
            }
            return ok;
        }

        private Uri findDownloadsUri(ContentResolver resolver) {
            Uri collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
            Cursor cursor = resolver.query(collection,
                    new String[]{MediaStore.MediaColumns._ID},
                    MediaStore.MediaColumns.DISPLAY_NAME + "=?",
                    new String[]{FILE_NAME}, null);
            try {
                if (cursor != null && cursor.moveToFirst()) {
                    return ContentUris.withAppendedId(collection, cursor.getLong(0));
                }
            } finally {
                if (cursor != null) cursor.close();
            }
            return null;
        }

        private boolean writeToDownloads(String json) throws Exception {
            ContentResolver resolver = context.getContentResolver();
            Uri existing = findDownloadsUri(resolver);
            if (existing != null) {
                // Overwrite in place, so the previous copy stays intact
                // if this write fails.
                return writeBytes(resolver, existing, json);
            }
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, FILE_NAME);
            values.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            values.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) return false;
            if (!writeBytes(resolver, uri, json)) return false;
            values.clear();
            values.put(MediaStore.MediaColumns.IS_PENDING, 0);
            resolver.update(uri, values, null, null);
            return true;
        }

        private boolean writeBytes(ContentResolver resolver, Uri uri, String text) throws Exception {
            OutputStream out = resolver.openOutputStream(uri, "wt");
            if (out == null) return false;
            try {
                out.write(text.getBytes(StandardCharsets.UTF_8));
                out.flush();
            } finally {
                out.close();
            }
            return true;
        }

        private String readFromDownloads() throws Exception {
            ContentResolver resolver = context.getContentResolver();
            Uri uri = findDownloadsUri(resolver);
            if (uri == null) return null;
            java.io.InputStream in = resolver.openInputStream(uri);
            if (in == null) return null;
            try {
                return readAll(in);
            } finally {
                in.close();
            }
        }

        private File appExternalFile() {
            File dir = context.getExternalFilesDir(null);
            return dir == null ? null : new File(dir, FILE_NAME);
        }

        private boolean writeToAppExternal(String json) throws Exception {
            File file = appExternalFile();
            if (file == null) return false;
            return writeFileText(file, json);
        }

        private boolean writeFileText(File file, String text) throws Exception {
            FileOutputStream out = new FileOutputStream(file, false);
            try {
                out.write(text.getBytes(StandardCharsets.UTF_8));
                out.flush();
            } finally {
                out.close();
            }
            return true;
        }

        private String readFromAppExternal() throws Exception {
            File file = appExternalFile();
            if (file == null || !file.exists()) return null;
            FileInputStream in = new FileInputStream(file);
            try {
                return readAll(in);
            } finally {
                in.close();
            }
        }

        private String readAll(java.io.InputStream in) throws Exception {
            java.io.ByteArrayOutputStream buffer = new java.io.ByteArrayOutputStream();
            byte[] chunk = new byte[4096];
            int n;
            while ((n = in.read(chunk)) != -1) {
                buffer.write(chunk, 0, n);
            }
            return new String(buffer.toByteArray(), StandardCharsets.UTF_8);
        }
    }
}
