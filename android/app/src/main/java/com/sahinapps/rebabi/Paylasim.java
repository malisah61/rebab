package com.sahinapps.rebabi;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Paylaşılacak dosyayı (nota, ses) yalnız kullanıcının seçtiği uygulamaya okutur. */
public class Paylasim extends ContentProvider {
  static File klasor(Context c) {
    File k = new File(c.getCacheDir(), "paylas");
    k.mkdirs();
    return k;
  }

  static String tur(String ad) {
    String a = ad.toLowerCase(java.util.Locale.ROOT);
    if (a.endsWith(".pdf")) return "application/pdf";
    if (a.endsWith(".png")) return "image/png";
    if (a.endsWith(".wav")) return "audio/wav";
    return "application/octet-stream";
  }

  private File bul(Uri u) throws FileNotFoundException {
    String ad = u.getLastPathSegment();
    if (ad == null) throw new FileNotFoundException();
    File f = new File(klasor(getContext()), new File(ad).getName());
    if (!f.isFile()) throw new FileNotFoundException(ad);
    return f;
  }

  @Override public boolean onCreate() { return true; }

  @Override public ParcelFileDescriptor openFile(Uri u, String mod) throws FileNotFoundException {
    return ParcelFileDescriptor.open(bul(u), ParcelFileDescriptor.MODE_READ_ONLY);
  }

  @Override public Cursor query(Uri u, String[] alan, String s, String[] a, String sira) {
    if (alan == null) alan = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
    MatrixCursor c = new MatrixCursor(alan);
    try {
      File f = bul(u);
      Object[] satir = new Object[alan.length];
      for (int i = 0; i < alan.length; i++) {
        if (OpenableColumns.DISPLAY_NAME.equals(alan[i])) satir[i] = f.getName();
        else if (OpenableColumns.SIZE.equals(alan[i])) satir[i] = f.length();
      }
      c.addRow(satir);
    } catch (FileNotFoundException e) { /* boş döner */ }
    return c;
  }

  @Override public String getType(Uri u) { String ad = u.getLastPathSegment(); return tur(ad == null ? "" : ad); }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
