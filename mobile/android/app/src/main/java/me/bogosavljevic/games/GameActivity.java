package me.bogosavljevic.games;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.view.Gravity;
import android.widget.Button;
import android.widget.FrameLayout;
import android.webkit.RenderProcessGoneDetail;
import android.view.KeyEvent;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class GameActivity extends Activity {
    private static final String PAGE = "https://appassets.androidplatform.net/index.html";
    private WebView web;
    private Store store;
    private boolean active;
    private boolean ready;
    // Immutable snapshots shared with the JavascriptInterface thread.
    private volatile Rect safePixels = new Rect();

    private boolean reloadOnResume;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        store = new Store(this);
        attachGame();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void attachGame() {
        reloadOnResume = false;
        ready = false;
        web = new WebView(this);
        web.setSaveEnabled(false);
        web.setBackgroundColor(Color.rgb(16, 27, 36));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
        }
        if (Build.VERSION.SDK_INT >= 28) {
            var layout = getWindow().getAttributes();
            layout.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(layout);
            web.setOnApplyWindowInsetsListener(this::applyInsets);
        }
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        CookieManager.getInstance().setAcceptCookie(false);
        web.setWebViewClient(new LocalGame());
        web.addJavascriptInterface(new Bridge(), "Native1876");
        setContentView(web);
        web.loadUrl(PAGE);
    }

    private WindowInsets applyInsets(View view, WindowInsets insets) {
        // WebView padding does not constrain its fixed-position HTML viewport.
        // Keep the canvas edge to edge and move the HUD inside the safe rectangle.
        Rect next = new Rect();
        if (Build.VERSION.SDK_INT >= 30) {
            var safe = insets.getInsetsIgnoringVisibility(WindowInsets.Type.displayCutout());
            next.set(safe.left, safe.top, safe.right, safe.bottom);
        } else if (Build.VERSION.SDK_INT >= 28) {
            var cutout = insets.getDisplayCutout();
            if (cutout != null) next.set(cutout.getSafeInsetLeft(), cutout.getSafeInsetTop(),
                cutout.getSafeInsetRight(), cutout.getSafeInsetBottom());
        }
        if (view == web && !next.equals(safePixels)) {
            safePixels = next;
            if (ready) send("safe-area", safeArea());
        }
        // Recent WebViews also expose env(safe-area-inset-*). CSS takes the
        // greater of the two values, so the same cutout is only counted once.
        return view.onApplyWindowInsets(insets);
    }

    private JSONArray safeArea() {
        Rect r = safePixels;
        return new JSONArray().put(r.top).put(r.right).put(r.bottom).put(r.left);
    }

    private class LocalGame extends WebViewClient {
        // Android can reclaim a background renderer separately from the
        // activity. Never reuse that WebView, or keep a broken one on screen.
        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (web != view) return true;
            web = null;
            ready = false;
            if (view.getParent() instanceof ViewGroup parent) parent.removeView(view);
            view.destroy();
            if (isFinishing() || isDestroyed()) return true;
            if (!detail.didCrash()) {
                if (active) attachGame(); else reloadOnResume = true;
                return true;
            }
            // If the page itself failed, avoid an automatic restart loop.
            var frame = new FrameLayout(GameActivity.this);
            frame.setBackgroundColor(Color.rgb(16, 27, 36));
            var again = new Button(GameActivity.this);
            boolean english = "\"en\"".equals(
                getSharedPreferences("progress", MODE_PRIVATE).getString("1876.language", ""));
            again.setText(english ? R.string.retry_en : R.string.retry);
            again.setOnClickListener(v -> attachGame());
            frame.addView(again, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
            setContentView(frame);
            return true;
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            // The signed game never navigates away from its bundled page.
            if (v == web && r.isForMainFrame() && r.hasGesture()
                    && "https://privacy-1876.bogosavljevic.me/".equals(r.getUrl().toString())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                } catch (ActivityNotFoundException ignored) {
                    // The complete notice is already visible offline.
                }
            }
            return true;
        }
        @Override public void onPageFinished(WebView v, String url) {
            if (v != web || !PAGE.equals(url)) return;
            ready = true;
            // Insets may have changed between initialState() and page load.
            send("safe-area", safeArea());
            if (!active) event("suspend");
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
            String url = req.getUrl().toString();
            if (PAGE.equals(url) && req.isForMainFrame() && "GET".equals(req.getMethod())) {
                try {
                    Map<String, String> headers = new HashMap<>();
                    String api = BuildConfig.FLAVOR.endsWith("3d") ? "data: blob:" : BuildConfig.SERVICE.isEmpty() ? "'none'" : BuildConfig.SERVICE;
                    headers.put("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; "
                        + "style-src 'unsafe-inline'; font-src data:; img-src data:; media-src data: blob:; "
                        + "base-uri 'none'; form-action 'none'; connect-src " + api);
                    headers.put("Cache-Control", "no-store");
                    return new WebResourceResponse("text/html","UTF-8",200,"OK",headers,getAssets().open("index.html"));
                } catch (IOException ignored) { /* The build guards against missing assets. */ }
            }
            if (!BuildConfig.SERVICE.isEmpty() && !req.isForMainFrame()
                && url.startsWith(BuildConfig.SERVICE + "/v1/")) return null;
            return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",null,new ByteArrayInputStream(new byte[0]));
        }
    }

    public final class Bridge {
        @JavascriptInterface public String initialState() {
            try {
                return new JSONObject().put("store", BuildConfig.STORE)
                    .put("safeArea", safeArea())
                    .put("mirror", new JSONObject(getSharedPreferences("progress", MODE_PRIVATE).getAll()))
                    .put("owned", new JSONArray(getPreferences(MODE_PRIVATE).getStringSet("owned", java.util.Collections.emptySet())))
                    .put("service", BuildConfig.SERVICE).toString();
            } catch (JSONException impossible) { return "{}"; }
        }
        @JavascriptInterface public void postMessage(String text) {
            if (text == null || text.length() > 524288) return;
            try {
                JSONObject message = new JSONObject(text);
                String type = message.getString("type"), value = message.optString("value");
                if ("save".equals(type)) {
                    String key = message.optString("key");
                    if (!key.matches("[a-z0-9A-Z.:-]{1,96}")) return;
                    // JavascriptInterface callbacks run on a dedicated WebView thread.
                    // Finish this small write before returning to the game, even if
                    // the OS stops the process immediately after going home.
                    boolean saved = getSharedPreferences("progress", MODE_PRIVATE).edit().putString(key, value).commit();
                    if (!saved) runOnUiThread(() -> event("storage-error"));
                    return;
                }
                runOnUiThread(() -> {
                    if (web == null || !PAGE.equals(web.getUrl())) return;
                    switch (type) {
                        case "haptic" -> {
                            if (!active) return;
                            int kind = "soft".equals(value) ? HapticFeedbackConstants.CLOCK_TICK
                                : "win".equals(value) && Build.VERSION.SDK_INT >= 30 ?
                                  HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.LONG_PRESS;
                            web.performHapticFeedback(kind);
                        }
                        case "reload" -> {
                            ready = false;
                            web.loadUrl(PAGE);
                        }
                        case "exit" -> moveTaskToBack(true);
                        case "buy", "inventory", "restore" -> store.handle(type, value);
                    }
                });
            } catch (JSONException ignored) { /* Ignore unknown commands. */ }
        }
    }

    void owned(Set<String> ids) {
        getPreferences(MODE_PRIVATE).edit().putStringSet("owned",ids).apply();
        send("owned",new JSONArray(ids));
    }
    void event(String type) { send(type,null); }
    private void send(String type, JSONArray payload) {
        if (web == null) return;
        try {
            JSONObject data = new JSONObject().put("type",type).put("payload",payload);
            web.evaluateJavascript("window.onMountainEvent?.(" + data + ")",null);
        } catch (JSONException ignored) {}
    }
    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) return;
        if (Build.VERSION.SDK_INT >= 30) {
            var ctrl = getWindow().getInsetsController();
            if (ctrl != null) {
                ctrl.hide(WindowInsets.Type.systemBars());
                ctrl.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }
    private void goBack() {
        if (ready) event("back"); else moveTaskToBack(true);
    }
    // Tiramisu and newer use the registered predictive back callback.
    @Override public boolean onKeyUp(int code, KeyEvent event) {
        if (Build.VERSION.SDK_INT < 33 && code == KeyEvent.KEYCODE_BACK && !event.isCanceled()) {
            goBack();
            return true;
        }
        return super.onKeyUp(code, event);
    }
    @Override protected void onPause() {
        active = false;
        event("suspend");
        if (web != null) web.onPause();
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        active = true;
        if (reloadOnResume) attachGame();
        if (web != null) web.onResume();
        if (ready) {
            event("resume");
            store.handle("inventory", "");
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
    @Override protected void onDestroy() {
        store.close();
        if (web != null) {
            web.removeJavascriptInterface("Native1876");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
