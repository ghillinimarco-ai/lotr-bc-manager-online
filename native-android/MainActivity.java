package it.ghillinimarco.bcmanager.online;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {

        registerPlugin(SaveDocumentPlugin.class);
        registerPlugin(BattleInvitePlugin.class);

        super.onCreate(savedInstanceState);
    }
}
