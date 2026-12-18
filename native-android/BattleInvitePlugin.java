package it.ghillinimarco.bcmanager.online;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "BattleInvite")
public class BattleInvitePlugin extends Plugin {
    private String pending;

    private String invitation(Intent intent) {
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) return null;
        Uri uri = intent.getData();
        if (uri == null || !"bcmanageronline".equals(uri.getScheme()) || !"join".equals(uri.getHost())
                || uri.getQuery() != null || uri.getFragment() != null || uri.getPort() != -1) return null;
        String path = uri.getPath();
        if (path == null || !path.matches("/[0-9A-HJKMNP-TV-Z]{16}")) return null;
        return "bcmanageronline://join" + path;
    }

    @Override public void load() {
        pending = invitation(getActivity().getIntent());
    }

    @Override protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        String url = invitation(intent);
        if (url == null) return;
        JSObject data = new JSObject();
        data.put("url", url);
        notifyListeners("invite", data, true);
    }

    @PluginMethod public void takeInvite(PluginCall call) {
        JSObject result = new JSObject();
        if (pending != null) result.put("url", pending);
        pending = null;
        call.resolve(result);
    }

    @PluginMethod public void readClipboard(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                ClipboardManager clipboard = (ClipboardManager)getActivity().getSystemService(Context.CLIPBOARD_SERVICE);
                ClipData clip = clipboard.getPrimaryClip();
                JSObject result = new JSObject();
                result.put("text", clip == null || clip.getItemCount() == 0 ? "" : clip.getItemAt(0).coerceToText(getActivity()).toString());
                call.resolve(result);
            } catch (Exception e) { call.reject("Appunti non disponibili"); }
        });
    }

    @PluginMethod public void writeClipboard(PluginCall call) {
        String text = call.getString("text");
        if (text == null || text.length() > 300) { call.reject("Invito non valido"); return; }
        getActivity().runOnUiThread(() -> {
            try {
                ClipboardManager clipboard = (ClipboardManager)getActivity().getSystemService(Context.CLIPBOARD_SERVICE);
                clipboard.setPrimaryClip(ClipData.newPlainText("Invito battaglia", text));
                call.resolve();
            } catch (Exception e) { call.reject("Appunti non disponibili"); }
        });
    }
}
