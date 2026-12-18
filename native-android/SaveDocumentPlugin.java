package it.ghillinimarco.bcmanager.online;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.ActivityCallback;

import java.io.File;
import java.io.FileInputStream;
import java.io.OutputStream;

@CapacitorPlugin(name = "SaveDocument")
public class SaveDocumentPlugin extends Plugin {

    private void choiceResult(
        PluginCall call, String action
    ) {
        JSObject result = new JSObject();
        result.put("action", action);
        call.resolve(result);
    }

        @PluginMethod
    public void choose(PluginCall call) {

        Activity activity = getActivity();

        if (activity == null ||
            activity.isFinishing() ||
            activity.isDestroyed()) {

            call.reject(
                "Interfaccia Android non disponibile"
            );

            return;
        }

        activity.runOnUiThread(() -> {

            try {

                if (activity.isFinishing() ||
                    activity.isDestroyed()) {

                    call.reject(
                        "Interfaccia Android non disponibile"
                    );

                    return;
                }

                new AlertDialog.Builder(activity)

                    .setTitle("Esporta file")

                    .setItems(

                        new String[]{
                            "Salva sul dispositivo",
                            "Condividi"
                        },

                        (dialog, which) ->

                            choiceResult(
                                call,
                                which == 0 ?
                                    "save" : "share"
                            )
                    )

                    .setNegativeButton(

                        "Annulla",

                        (dialog, which) ->

                            choiceResult(
                                call, "cancel"
                            )
                    )

                    .setOnCancelListener(

                        dialog ->

                            choiceResult(
                                call, "cancel"
                            )
                    )

                    .show();

            } catch (Exception e) {

                call.reject(
                    "Impossibile aprire il menu: " +
                    e.getMessage()
                );
            }
        });
    }

    @PluginMethod
    public void saveFile(PluginCall call) {

        String filename = call.getString("filename");
        String mimeType = call.getString(
            "mimeType", "application/octet-stream"
        );

        if (filename == null ||
            filename.isEmpty() ||
            filename.contains("/") ||
            filename.contains("\\") ||
            filename.equals(".") ||
            filename.equals("..")) {

            call.reject("Nome file non valido");
            return;
        }

        File source = new File(
            getContext().getCacheDir(), filename
        );

        if (!source.isFile()) {

            call.reject("File temporaneo non trovato");
            return;
        }

        Intent intent = new Intent(
            Intent.ACTION_CREATE_DOCUMENT
        );

        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(mimeType);
        intent.putExtra(Intent.EXTRA_TITLE, filename);

        try {

    startActivityForResult(
        call, intent, "saveResult"
    );

} catch (Exception e) {

    call.reject(
        "Impossibile aprire la destinazione: " +
        e.getMessage()
    );
}
    }

    @ActivityCallback
    private void saveResult(
        PluginCall call, ActivityResult result
    ) {

        if (call == null) return;

        if (result.getResultCode() != Activity.RESULT_OK ||
            result.getData() == null ||
            result.getData().getData() == null) {

            JSObject response = new JSObject();
            response.put("saved", false);
            call.resolve(response);
            return;
        }

        Uri uri = result.getData().getData();

        File source = new File(
            getContext().getCacheDir(),
            call.getString("filename")
        );

        try (
            FileInputStream input =
                new FileInputStream(source);

            OutputStream output =
                getContext()
                    .getContentResolver()
                    .openOutputStream(uri, "w")
        ) {

            if (output == null) {
                throw new Exception(
                    "Destinazione non disponibile"
                );
            }

            byte[] buffer = new byte[16384];
            int length;

            while ((length = input.read(buffer)) != -1) {

                output.write(buffer, 0, length);
            }

            output.flush();

        } catch (Exception e) {

            call.reject(
                "Salvataggio non riuscito: " +
                e.getMessage()
            );

            return;
        }

        JSObject response = new JSObject();
        response.put("saved", true);
        response.put("uri", uri.toString());

        call.resolve(response);
    }
}
