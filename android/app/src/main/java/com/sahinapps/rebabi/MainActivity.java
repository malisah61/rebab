package com.sahinapps.rebabi;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Collections;
import org.json.JSONObject;

/** www/ klasöründeki uygulamayı telefonun içinden açar. İnternet izni yoktur; sesler telefondan çıkmaz. */
public class MainActivity extends Activity {
  static final String HOST = "rebabi.local";
  static final int SEC = 1, KAYDET = 2, MIK = 3;
  WebView web;
  ValueCallback<Uri[]> secici;
  PermissionRequest mikIstek;
  File gelen, cikan;
  String gelenAd, gelenTur = "audio/mpeg";
  OutputStream yazici;
  boolean hazir;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(Color.parseColor("#dce7de"));
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    web.addJavascriptInterface(new Kopru(), "Android");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!HOST.equals(u.getHost())) return null;
        String p = u.getPath() == null || u.getPath().length() < 2 ? "index.html" : u.getPath().substring(1);
        try {
          if (p.equals("__gelen") && gelen != null) return new WebResourceResponse(gelenTur, null, new FileInputStream(gelen));
          return new WebResourceResponse(tur(p), metin(p) ? "utf-8" : null, getAssets().open(p));
        } catch (Exception e) {
          return new WebResourceResponse("text/plain", "utf-8", 404, "Yok", Collections.emptyMap(), null);
        }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
        soyle("Bellek yetmedi, uygulama yeniden açılıyor");
        recreate();
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (secici != null) secici.onReceiveValue(null);
        secici = cb;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"audio/*", "video/*", "application/ogg"});
        try { startActivityForResult(i, SEC); } catch (Exception e) { secici = null; soyle("Dosya seçici bulunamadı"); return false; }
        return true;
      }
      @Override public void onPermissionRequest(PermissionRequest r) {
        boolean ses = false;
        for (String k : r.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(k)) ses = true;
        if (!ses || !HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); return; }
        mikIstek = r;
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIK);
      }
    });
    if (b == null) paylasilan(getIntent());
    web.loadUrl("https://" + HOST + "/index.html");
  }

  static boolean metin(String p) { return p.endsWith(".html") || p.endsWith(".js") || p.endsWith(".css") || p.endsWith(".webmanifest"); }

  static String tur(String p) {
    if (p.endsWith(".html")) return "text/html";
    if (p.endsWith(".js")) return "text/javascript";
    if (p.endsWith(".css")) return "text/css";
    if (p.endsWith(".png")) return "image/png";
    if (p.endsWith(".woff")) return "font/woff";
    return "application/json";
  }

  void soyle(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }

  // ---- Başka uygulamadan "Rebabî'ye gönder" ----
  @SuppressWarnings("deprecation")
  void paylasilan(Intent i) {
    if (i == null) return;
    Uri u = null;
    if (Intent.ACTION_SEND.equals(i.getAction())) u = i.getParcelableExtra(Intent.EXTRA_STREAM);
    else if (Intent.ACTION_VIEW.equals(i.getAction())) u = i.getData();
    if (u == null || !"content".equals(u.getScheme())) return;
    final Uri kaynak = u;
    final String tur = i.getType();
    new Thread(() -> {
      File f = new File(getCacheDir(), "gelen");
      try (InputStream in = getContentResolver().openInputStream(kaynak); OutputStream o = new FileOutputStream(f)) {
        byte[] t = new byte[65536];
        for (int n; (n = in.read(t)) > 0; ) o.write(t, 0, n);
      } catch (Exception e) {
        runOnUiThread(() -> soyle("Paylaşılan ses okunamadı"));
        return;
      }
      String ad = "";
      try (Cursor c = getContentResolver().query(kaynak, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
        if (c != null && c.moveToFirst() && c.getString(0) != null) ad = c.getString(0);
      } catch (Exception e) { /* adsız kalır */ }
      String gt = getContentResolver().getType(kaynak);
      final String sonAd = ad;
      runOnUiThread(() -> {
        gelen = f;
        gelenAd = sonAd;
        gelenTur = gt != null ? gt : tur != null && !tur.contains("*") ? tur : "audio/mpeg";
        ilet();
      });
    }).start();
  }

  void ilet() {
    if (!hazir || gelenAd == null) return;
    String ad = gelenAd;
    gelenAd = null;
    web.evaluateJavascript("gelenSes('__gelen?" + System.currentTimeMillis() + "'," + JSONObject.quote(ad) + ")", null);
  }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); paylasilan(i); }

  @Override public void onRequestPermissionsResult(int k, String[] p, int[] s) {
    super.onRequestPermissionsResult(k, p, s);
    if (k != MIK || mikIstek == null) return;
    if (s.length > 0 && s[0] == PackageManager.PERMISSION_GRANTED) mikIstek.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
    else mikIstek.deny();
    mikIstek = null;
  }

  class Kopru {
    @JavascriptInterface public void hazir() { runOnUiThread(() -> { hazir = true; ilet(); }); }

    @JavascriptInterface public void ekranAcik(boolean acik) {
      runOnUiThread(() -> {
        if (acik) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
      });
    }

    @SuppressWarnings("deprecation")
    @JavascriptInterface public void cubuk(String renk, boolean acikZemin) {
      runOnUiThread(() -> {
        int r = Color.parseColor(renk);
        getWindow().setStatusBarColor(r);
        getWindow().setNavigationBarColor(r);
        web.setBackgroundColor(r);
        getWindow().getDecorView().setSystemUiVisibility(acikZemin ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
      });
    }

    // Büyük dosyalar (ses, PDF) parça parça gelir.
    @JavascriptInterface public synchronized void dosyaBasla(String ad, String tur) {
      try {
        File k = Paylasim.klasor(MainActivity.this);
        File[] eski = k.listFiles();
        if (eski != null) for (File f : eski) f.delete();
        cikan = new File(k, new File(ad).getName());
        yazici = new FileOutputStream(cikan);
      } catch (Exception e) { cikan = null; }
    }

    @JavascriptInterface public synchronized void dosyaEkle(String b64) {
      try { if (yazici != null) yazici.write(Base64.decode(b64, Base64.DEFAULT)); } catch (Exception e) { cikan = null; }
    }

    @JavascriptInterface public synchronized void dosyaBitir(boolean kaydet) {
      try { if (yazici != null) yazici.close(); } catch (Exception e) { cikan = null; }
      yazici = null;
      final File f = cikan;
      runOnUiThread(() -> {
        if (f == null) { soyle("Dosya hazırlanamadı"); return; }
        String t = Paylasim.tur(f.getName());
        try {
          if (kaydet) {
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(t).putExtra(Intent.EXTRA_TITLE, f.getName()), KAYDET);
          } else {
            Uri u = new Uri.Builder().scheme("content").authority("com.sahinapps.rebabi.paylasim").appendPath(f.getName()).build();
            Intent g = new Intent(Intent.ACTION_SEND).setType(t).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            g.setClipData(ClipData.newRawUri(f.getName(), u));
            startActivity(Intent.createChooser(g, "Paylaş"));
          }
        } catch (Exception e) { soyle("Bu dosyayı alacak uygulama bulunamadı"); }
      });
    }
  }

  @Override protected void onActivityResult(int k, int s, Intent d) {
    super.onActivityResult(k, s, d);
    Uri u = s == RESULT_OK && d != null ? d.getData() : null;
    if (k == SEC && secici != null) { secici.onReceiveValue(u == null ? null : new Uri[]{u}); secici = null; }
    if (k == KAYDET && u != null && cikan != null) {
      final File f = cikan;
      new Thread(() -> {
        String m = "Telefona kaydedildi";
        try (InputStream in = new FileInputStream(f); OutputStream o = getContentResolver().openOutputStream(u, "wt")) {
          byte[] t = new byte[65536];
          for (int n; (n = in.read(t)) > 0; ) o.write(t, 0, n);
        } catch (Exception e) { m = "Kaydedilemedi"; }
        final String son = m;
        runOnUiThread(() -> soyle(son));
      }).start();
    }
  }

  @Override protected void onPause() { super.onPause(); web.evaluateJavascript("window.duraklat&&duraklat()", null); }

  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    web.evaluateJavascript("window.geri&&geri()", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
  }
}
