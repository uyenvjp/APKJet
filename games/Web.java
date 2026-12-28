package studio.apkjet.web;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.view.View;
public final class MainActivity extends Activity {
    private WebView view;
    @Override protected void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        view = new WebView(this);
        view.setBackgroundColor(0xff090d1c);
        view.getSettings().setJavaScriptEnabled(true);
        view.getSettings().setAllowFileAccess(false);
        view.getSettings().setAllowContentAccess(false);
        view.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        setContentView(view);
        view.loadUrl("file:///android_asset/www/index.html");
    }
    @Override protected void onPause(){ super.onPause(); view.onPause(); view.pauseTimers(); }
    @Override protected void onResume(){ super.onResume(); view.resumeTimers(); view.onResume(); }
}
