package com.gravitymaster.game;

import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private int previousOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
    private boolean hasCapturedPreviousOrientation = false;
    private boolean hasRestoredOrientation = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        captureAndForceSensorLandscape();
        super.onCreate(savedInstanceState);

        configureEdgeToEdgeWindow();
        enableImmersiveStickyMode();
        configureWebViewSurface();
        installLegacySystemUiListener();
    }

    @Override
    public void onResume() {
        super.onResume();
        hasRestoredOrientation = false;
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        enableImmersiveStickyMode();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveStickyMode();
        }
    }

    @Override
    public void finish() {
        restorePreviousOrientation();
        super.finish();
    }

    @Override
    public void onDestroy() {
        if (!isChangingConfigurations()) {
            restorePreviousOrientation();
        }
        super.onDestroy();
    }

    private void captureAndForceSensorLandscape() {
        if (!hasCapturedPreviousOrientation) {
            previousOrientation = getRequestedOrientation();
            hasCapturedPreviousOrientation = true;
        }
        // Forces landscape-left & landscape-right via sensor even when system Auto Rotate is OFF
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
    }

    private void restorePreviousOrientation() {
        if (hasCapturedPreviousOrientation && !hasRestoredOrientation) {
            hasRestoredOrientation = true;
            setRequestedOrientation(previousOrientation);
        }
    }

    private void configureEdgeToEdgeWindow() {
        Window window = getWindow();
        if (window == null) return;

        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams params = window.getAttributes();
            params.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(params);
        }
    }

    private void enableImmersiveStickyMode() {
        Window window = getWindow();
        if (window == null) return;
        View decorView = window.getDecorView();

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
        if (controller != null) {
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            @SuppressWarnings("deprecation")
            int flags =
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN;
            decorView.setSystemUiVisibility(flags);
        }
    }

    @SuppressWarnings("deprecation")
    private void installLegacySystemUiListener() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) return;
        Window window = getWindow();
        if (window == null) return;
        window.getDecorView().setOnSystemUiVisibilityChangeListener(visibility -> {
            if ((visibility & View.SYSTEM_UI_FLAG_FULLSCREEN) == 0) {
                enableImmersiveStickyMode();
            }
        });
    }

    private void configureWebViewSurface() {
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(Color.parseColor("#060A12"));
        }
    }
}
