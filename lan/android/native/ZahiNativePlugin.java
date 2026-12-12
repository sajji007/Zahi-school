package pk.zahi.school.lan;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.WebView;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;

// Phone features for Zahi School LAN: send a picture to a parent's WhatsApp, print, find the WiFi
// address (to look for the school computer), save backup files, open links in their own apps.
@CapacitorPlugin(name = "ZahiNative")
public class ZahiNativePlugin extends Plugin {

    private File writeCache(String name, byte[] data) throws Exception {
        File dir = new File(getContext().getCacheDir(), "share");
        dir.mkdirs();
        File f = new File(dir, name);
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(data); }
        return f;
    }

    @PluginMethod
    public void shareWhatsApp(PluginCall call) {
        try {
            String phone = call.getString("phone", "");
            String text = call.getString("text", "");
            byte[] png = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
            File f = writeCache("zahi-" + System.currentTimeMillis() + ".png", png);
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("image/png");
            i.putExtra(Intent.EXTRA_STREAM, uri);
            if (text != null && !text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            boolean sent = false;
            // Straight to this parent's chat in WhatsApp (or WhatsApp Business), when installed.
            for (String pkg : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) {
                try {
                    Intent w = new Intent(i);
                    w.setPackage(pkg);
                    if (phone != null && !phone.isEmpty()) w.putExtra("jid", phone + "@s.whatsapp.net");
                    w.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(w);
                    sent = true;
                    break;
                } catch (Exception ignored) { }
            }
            if (!sent) {
                Intent c = Intent.createChooser(i, "Send");
                c.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getContext().startActivity(c);
            }
            call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void print(PluginCall call) {
        final String name = call.getString("name", "Zahi School");
        getActivity().runOnUiThread(() -> {
            try {
                WebView wv = getBridge().getWebView();
                PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                PrintDocumentAdapter a = wv.createPrintDocumentAdapter(name);
                pm.print(name, a, new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                call.resolve();
            } catch (Exception e) { call.reject(e.getMessage()); }
        });
    }

    @PluginMethod
    public void wifiIp(PluginCall call) {
        JSObject r = new JSObject();
        String ip = null;
        try {
            WifiManager wm = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            int a = wm != null ? wm.getConnectionInfo().getIpAddress() : 0;
            if (a != 0) ip = (a & 0xff) + "." + (a >> 8 & 0xff) + "." + (a >> 16 & 0xff) + "." + (a >> 24 & 0xff);
        } catch (Exception ignored) { }
        if (ip == null) {
            try {
                for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                    String nm = n.getName();
                    if (!n.isUp() || n.isLoopback() || !(nm.startsWith("wlan") || nm.startsWith("ap") || nm.startsWith("eth"))) continue;
                    for (InetAddress ad : Collections.list(n.getInetAddresses())) if (ad instanceof Inet4Address) { ip = ad.getHostAddress(); break; }
                    if (ip != null) break;
                }
            } catch (Exception ignored) { }
        }
        r.put("ip", ip);
        call.resolve(r);
    }

    @PluginMethod
    public void saveText(PluginCall call) {
        try {
            File dir = new File(getContext().getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS), "Zahi School Backup");
            dir.mkdirs();
            File f = new File(dir, call.getString("name", "backup.json").replaceAll("[^A-Za-z0-9._-]", "_"));
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(call.getString("text", "").getBytes("UTF-8")); }
            JSObject r = new JSObject(); r.put("path", f.getAbsolutePath()); call.resolve(r);
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void saveImage(PluginCall call) {
        try {
            byte[] png = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
            File f = writeCache(call.getString("name", "zahi.png").replaceAll("[^A-Za-z0-9._-]", "_"), png);
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_SEND); i.setType("image/png"); i.putExtra(Intent.EXTRA_STREAM, uri);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent c = Intent.createChooser(i, "Save / Send"); c.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getContext().startActivity(c);
            call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void openUrl(PluginCall call) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(call.getString("url", "")));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { call.reject(e.getMessage()); }
    }
}
