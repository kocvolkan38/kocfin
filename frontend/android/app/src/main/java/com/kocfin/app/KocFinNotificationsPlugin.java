package com.kocfin.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "KocFinNotifications")
public class KocFinNotificationsPlugin extends Plugin {
    private static final String CHANNEL_ID = "kocfin_alerts";
    private static final String EXTRA_ROUTE = "kocfin_route_json";
    private static final int REQ_CODE_NOTIF = 4201;

    private String pendingRouteJson = null;
    private volatile boolean isAppForeground = true;

    @Override
    public void load() {
        super.load();
        isAppForeground = true;
        if (getActivity() != null && getActivity().getIntent() != null) {
            String route = getActivity().getIntent().getStringExtra(EXTRA_ROUTE);
            if (route != null && !route.isEmpty()) {
                pendingRouteJson = route;
                getActivity().getIntent().removeExtra(EXTRA_ROUTE);
            }
        }
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        isAppForeground = true;
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        isAppForeground = false;
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (intent == null) return;
        String route = intent.getStringExtra(EXTRA_ROUTE);
        if (route != null && !route.isEmpty()) {
            intent.removeExtra(EXTRA_ROUTE);
            pendingRouteJson = route;
            JSObject ev = new JSObject();
            ev.put("routeJson", route);
            notifyListeners("notificationTapped", ev, true);
        }
    }

    private void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && nm.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "KocFin Piyasa & Portföy Bildirimleri",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setDescription("Sıcak haberler, sinyal değişimleri ve portföy işlemleri için anlık bildirimler.");
                ch.enableVibration(true);
                nm.createNotificationChannel(ch);
            }
        }
    }

    @PluginMethod
    public void getPendingRoute(PluginCall call) {
        JSObject res = new JSObject();
        res.put("routeJson", pendingRouteJson);
        pendingRouteJson = null;
        call.resolve(res);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        Context ctx = getContext();
        ensureChannel(ctx);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            boolean granted = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
            if (!granted && getActivity() != null) {
                ActivityCompat.requestPermissions(
                    getActivity(),
                    new String[]{Manifest.permission.POST_NOTIFICATIONS},
                    REQ_CODE_NOTIF
                );
            }
            JSObject res = new JSObject();
            res.put("granted", granted);
            call.resolve(res);
            return;
        }

        JSObject res = new JSObject();
        res.put("granted", true);
        call.resolve(res);
    }

    @PluginMethod
    public void notify(PluginCall call) {
        // Suppress OS status-bar push notifications while the app is open in foreground;
        // in-app toast already displays the notification inside KocFin!
        if (isAppForeground) {
            JSObject res = new JSObject();
            res.put("sent", false);
            res.put("suppressed", "foreground");
            call.resolve(res);
            return;
        }

        Context ctx = getContext();
        ensureChannel(ctx);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                JSObject res = new JSObject();
                res.put("sent", false);
                call.resolve(res);
                return;
            }
        }

        int id = call.getInt("id", (int) (System.currentTimeMillis() % 100000));
        String title = call.getString("title", "KocFin Bildirimi");
        String body = call.getString("body", "");
        String routeJson = call.getString("routeJson", "{\"tab\":\"dashboard\"}");

        Intent openIntent = new Intent(ctx, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        openIntent.putExtra(EXTRA_ROUTE, routeJson);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingIntent = PendingIntent.getActivity(ctx, id, openIntent, flags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent);

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(id, builder.build());
        }

        JSObject res = new JSObject();
        res.put("sent", true);
        call.resolve(res);
    }
}
