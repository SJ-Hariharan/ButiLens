package in.butilens.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.util.Base64;
import android.view.HapticFeedbackConstants;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** A single, packaged UI with no network permission and a small native bridge. */
public final class MainActivity extends Activity {
    private static final int PICK = 10, CAMERA = 11, EXPORT = 12, PERMISSION = 13;
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private WebView view;
    private boolean hindi;
    private String pendingReport;
    private TextToSpeech speech;
    private boolean ttsReady;
    private boolean loaded;

    @Override @SuppressLint("SetJavaScriptEnabled")
    public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = Edge.root(this, 0xFFFBF8F1);
        view = new WebView(this);
        root.addView(view, new FrameLayout.LayoutParams(-1,-1));
        view.setBackgroundColor(0xFFFBF8F1);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                // Everything needed by the UI is embedded. Block all subresource fetches.
                return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView v, String url) {
                loaded = true;
            }
        });
        view.addJavascriptInterface(new Phone(), "ButiNative");
        io.execute(() -> {
            try (InputStream stream = getAssets().open("index.html")) {
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                byte[] buffer = new byte[16384];
                int n;
                while ((n = stream.read(buffer)) > 0) bytes.write(buffer, 0, n);
                String html = new String(bytes.toByteArray(), StandardCharsets.UTF_8);
                runOnUiThread(() -> {
                    if (view != null) view.loadDataWithBaseURL(ORIGIN, html, "text/html", null, ORIGIN);
                });
            } catch (IOException e) {
                runOnUiThread(this::finish);
            }
        });
    }

    private void event(String kind) { event(kind, ""); }
    private void event(String kind, String value) {
        runOnUiThread(() -> {
            if (view == null || isFinishing()) return;
            String js = "window.butiEvent && window.butiEvent(" + JSONObject.quote(kind) + ","
                    + JSONObject.quote(value) + ")";
            view.evaluateJavascript(js, null);
        });
    }

    public final class Phone {
        @JavascriptInterface public void close() { runOnUiThread(MainActivity.this::finish); }
        @JavascriptInterface public void capture(boolean useHindi) {
            runOnUiThread(() -> {
                hindi = useHindi;
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED)
                    openCamera();
                else requestPermissions(new String[]{Manifest.permission.CAMERA}, PERMISSION);
            });
        }
        @JavascriptInterface public void selectPhoto() {
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                            .addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                    intent.putExtra(Intent.EXTRA_LOCAL_ONLY,true);
                    startActivityForResult(intent, PICK);
                } catch (RuntimeException e) { event("storage"); }
            });
        }
        @JavascriptInterface public void saveImage(String data, String name) {
            save(data,name,"image/jpeg",6000000);
        }
        @JavascriptInterface public void savePdf(String data, String name) {
            save(data,name,"application/pdf",24000000);
        }
        private void save(String data, String name, String mime, int limit) {
            if (name == null || data == null || data.length() > limit || !data.startsWith("data:"+mime+";base64,")) {
                event("exportError");
                return;
            }
            runOnUiThread(() -> {
                if (pendingReport != null) return;
                pendingReport = data.substring(data.indexOf(',')+1);
                try {
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                            .addCategory(Intent.CATEGORY_OPENABLE).setType(mime);
                    intent.putExtra(Intent.EXTRA_TITLE, name.replaceAll("[^A-Za-z0-9_.-]", "_"));
                    startActivityForResult(intent, EXPORT);
                } catch (RuntimeException e) { pendingReport=null; event("exportError"); }
            });
        }
        @JavascriptInterface public void buzz(int kind) {
            runOnUiThread(() -> {
                if (view == null) return;
                view.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                if (kind == 2) view.postDelayed(() -> {
                    if (view != null) view.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                }, 130);
            });
        }
        @JavascriptInterface public void speak(String words, boolean hi) {
            if (words == null || words.length() > 3000) return;
            runOnUiThread(() -> {
                if (ttsReady) { read(words,hi); return; }
                if (speech != null) speech.shutdown();
                speech = new TextToSpeech(MainActivity.this, status -> {
                    ttsReady = status == TextToSpeech.SUCCESS;
                    if (ttsReady) read(words,hi);
                    else event("noVoice");
                });
            });
        }
    }

    private void read(String words, boolean hi) {
        if (speech == null) return;
        Set<Voice> voices = speech.getVoices();
        Voice chosen = null;
        if (voices != null) for (Voice voice: voices) {
            if (!voice.isNetworkConnectionRequired()
                    && !voice.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)
                    && (hi ? "hi" : "en").equals(voice.getLocale().getLanguage())) {
                chosen=voice;
                if ("IN".equalsIgnoreCase(voice.getLocale().getCountry())) break;
            }
        }
        if (chosen == null || speech.setVoice(chosen) == TextToSpeech.ERROR ||
                speech.speak(words,TextToSpeech.QUEUE_FLUSH,null,"findings") == TextToSpeech.ERROR)
            event("noVoice");
    }

    private void openCamera() {
        Intent intent = new Intent(this, CaptureActivity.class);
        intent.putExtra("hi", hindi);
        startActivityForResult(intent, CAMERA);
    }

    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results) {
        super.onRequestPermissionsResult(code,permissions,results);
        if (code == PERMISSION) {
            if (results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED) openCamera();
            else event("cameraUnavailable");
        }
    }

    @Override protected void onActivityResult(int code,int result,Intent intent) {
        super.onActivityResult(code,result,intent);
        final Uri uri = intent == null ? null : intent.getData();
        if (code == EXPORT) {
            String image = pendingReport;
            pendingReport = null;
            if (result != RESULT_OK || uri == null || image == null) return;
            io.execute(() -> {
                try (OutputStream out=getContentResolver().openOutputStream(uri)) {
                    if (out == null) throw new IOException();
                    out.write(Base64.decode(image, Base64.NO_WRAP));
                    out.flush();
                    event("exported");
                } catch(IOException|RuntimeException e) {event("exportError");}
            });
        } else if (code == PICK && result == RESULT_OK && uri != null) {
            io.execute(() -> {
                try {
                    if (!"content".equals(uri.getScheme())) throw new IOException();
                    Bitmap image = ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(),uri),
                        (decoder,info,source) -> {
                            int width=info.getSize().getWidth(),height=info.getSize().getHeight();
                            double k=Math.min(1,1440.0/Math.max(width,height));
                            decoder.setTargetSize(Math.max(1,(int)(width*k)),Math.max(1,(int)(height*k)));
                            decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                        });
                    ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                    image.compress(Bitmap.CompressFormat.JPEG,94,bytes);
                    image.recycle();
                    event("photo",Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP));
                } catch(IOException|RuntimeException e) {event("storage");}
            });
        } else if (code == CAMERA) {
            byte[] jpeg=CaptureActivity.takeFrame();
            if (result == RESULT_OK && jpeg != null)
                io.execute(() -> event("camera", Base64.encodeToString(jpeg,Base64.NO_WRAP)));
            else if (result != RESULT_CANCELED) event("cameraUnavailable");
        }
    }

    @Override public void onBackPressed() {
        if (!loaded || view == null) { finish(); return; }
        view.evaluateJavascript("typeof window.butiEvent === 'function' && (window.butiEvent('back'),true)",
                handled -> { if (!"true".equals(handled)) finish(); });
    }

    @Override protected void onPause() {
        if (view != null) view.onPause();
        if (speech != null) speech.stop();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (view != null) view.onResume();
    }
    @Override protected void onDestroy() {
        io.shutdownNow();
        if (speech != null) { speech.shutdown(); speech=null; }
        if (view != null) {
            view.removeJavascriptInterface("ButiNative");
            view.destroy();
            view=null;
        }
        super.onDestroy();
    }
}
