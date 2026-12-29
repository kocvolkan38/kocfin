package com.kocfin.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        final String url = call.getString("url", "");
        if (url == null || (!url.startsWith("http://") && !url.startsWith("https://"))) {
            call.reject("Geçersiz URL adresi.");
            return;
        }
        try {
            Intent viewIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            viewIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(viewIntent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Tarayıcı açılamadı: " + e.getMessage());
        }
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        final String downloadUrl = call.getString("url");
        final String rawName = call.getString("fileName", "KocFin-update.apk");

        if (downloadUrl == null || downloadUrl.trim().isEmpty()) {
            call.reject("Güncelleme APK URL adresi eksik.");
            return;
        }

        final Context ctx = getContext();

        // Android 8+ requires user permission to install APKs from this app
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (!ctx.getPackageManager().canRequestPackageInstalls()) {
                Intent permIntent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + ctx.getPackageName())
                );
                permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(permIntent);

                JSObject res = new JSObject();
                res.put("installed", false);
                res.put("status", "permission_required");
                call.resolve(res);
                return;
            }
        }

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                File updatesDir = new File(ctx.getCacheDir(), "updates");
                if (!updatesDir.exists()) {
                    updatesDir.mkdirs();
                }

                String safeName = rawName.replaceAll("[^a-zA-Z0-9._-]", "_");
                if (!safeName.toLowerCase().endsWith(".apk")) {
                    safeName = safeName + ".apk";
                }
                File outFile = new File(updatesDir, safeName);
                if (outFile.exists()) {
                    outFile.delete();
                }

                // Follow up to 6 redirects (GitHub Releases redirects to objects.githubusercontent.com)
                String currentUrl = downloadUrl;
                int redirects = 0;
                while (redirects < 6) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "KocFin-Android-Updater");
                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM
                        || code == HttpURLConnection.HTTP_MOVED_TEMP
                        || code == HttpURLConnection.HTTP_SEE_OTHER
                        || code == 307
                        || code == 308) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null) break;
                        currentUrl = loc;
                        redirects++;
                    } else {
                        break;
                    }
                }

                if (conn == null) {
                    call.reject("Bağlantı kurulamadı.");
                    return;
                }

                int status = conn.getResponseCode();
                if (status < 200 || status >= 300) {
                    call.reject("APK indirilemedi (HTTP " + status + ")");
                    return;
                }

                long totalBytes = conn.getContentLengthLong();
                long downloaded = 0;
                int lastReportedPercent = -1;

                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(outFile)) {
                    byte[] buffer = new byte[16384];
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        out.write(buffer, 0, read);
                        downloaded += read;

                        int percent = totalBytes > 0
                            ? (int) Math.min(100, (downloaded * 100L) / totalBytes)
                            : 0;

                        if (percent != lastReportedPercent) {
                            lastReportedPercent = percent;
                            JSObject ev = new JSObject();
                            ev.put("percent", percent);
                            ev.put("downloadedBytes", downloaded);
                            ev.put("totalBytes", Math.max(totalBytes, downloaded));
                            ev.put("status", "downloading");
                            notifyListeners("downloadProgress", ev);
                        }
                    }
                    out.flush();
                }

                JSObject doneEv = new JSObject();
                doneEv.put("percent", 100);
                doneEv.put("downloadedBytes", downloaded);
                doneEv.put("totalBytes", Math.max(totalBytes, downloaded));
                doneEv.put("status", "installing");
                notifyListeners("downloadProgress", doneEv);

                // Launch Android APK installer via FileProvider
                Uri apkUri = FileProvider.getUriForFile(
                    ctx,
                    ctx.getPackageName() + ".fileprovider",
                    outFile
                );
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(installIntent);

                JSObject res = new JSObject();
                res.put("installed", true);
                res.put("status", "installing");
                call.resolve(res);
            } catch (Exception e) {
                call.reject("Güncelleme hatası: " + e.getMessage());
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }
}
