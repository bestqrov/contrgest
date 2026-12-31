package ma.fieldops.agent.capture;

import android.content.Context;
import android.content.Intent;
import android.provider.Settings;
import android.text.TextUtils;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

import java.util.HashMap;
import java.util.Map;

/**
 * JS-facing module "FieldOpsCapture".
 *
 * It holds the watched-app map, reports the two special permissions, opens the
 * settings screens to grant them, and relays captured messages from the two
 * services to JS as the "FieldOpsCapture" event.
 *
 * Legitimate use only: company-owned devices, monitoring disclosed in the
 * employment contract. The listeners read message text; they do not read
 * passwords fields and do not record calls.
 */
public class CaptureModule extends ReactContextBaseJavaModule {
    private static CaptureModule instance;
    private final Map<String, String> watchedApps = new HashMap<>();

    public CaptureModule(ReactApplicationContext context) {
        super(context);
        instance = this;
    }

    @NonNull
    @Override
    public String getName() {
        return "FieldOpsCapture";
    }

    /** Channel label for a package, or "OTHER" for any other messaging app. */
    static String channelFor(String pkg) {
        if (instance == null || pkg == null) return "OTHER";
        String c = instance.watchedApps.get(pkg);
        return c != null ? c : "OTHER";
    }

    static boolean isWatched(String pkg) {
        return instance != null && pkg != null && instance.watchedApps.containsKey(pkg);
    }

    /** Called by the two services to push one captured message up to JS. */
    static void emit(String appPackage, String channel, String direction, String contactName, String text, long timestamp) {
        if (instance == null) return;
        ReactApplicationContext ctx = instance.getReactApplicationContextIfActiveOrWarn();
        if (ctx == null) return;
        WritableMap m = Arguments.createMap();
        m.putString("appPackage", appPackage);
        m.putString("channel", channel);
        m.putString("direction", direction);
        if (contactName != null) m.putString("contactName", contactName);
        m.putString("text", text);
        m.putDouble("timestamp", (double) timestamp);
        ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
            .emit("FieldOpsCapture", m);
    }

    @ReactMethod
    public void setWatchedApps(ReadableMap map) {
        watchedApps.clear();
        for (Map.Entry<String, Object> e : map.toHashMap().entrySet()) {
            watchedApps.put(e.getKey(), String.valueOf(e.getValue()));
        }
    }

    @ReactMethod
    public void isNotificationAccessGranted(Promise promise) {
        Context ctx = getReactApplicationContext();
        String flat = Settings.Secure.getString(ctx.getContentResolver(), "enabled_notification_listeners");
        String me = ctx.getPackageName();
        promise.resolve(!TextUtils.isEmpty(flat) && flat.contains(me));
    }

    @ReactMethod
    public void openNotificationAccessSettings() {
        Intent intent = new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS");
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getReactApplicationContext().startActivity(intent);
    }

    @ReactMethod
    public void isAccessibilityGranted(Promise promise) {
        Context ctx = getReactApplicationContext();
        String enabled = Settings.Secure.getString(ctx.getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        String me = ctx.getPackageName();
        promise.resolve(!TextUtils.isEmpty(enabled) && enabled.contains(me));
    }

    @ReactMethod
    public void openAccessibilitySettings() {
        Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getReactApplicationContext().startActivity(intent);
    }

    // Required by RN when using NativeEventEmitter; no-ops are fine here.
    @ReactMethod public void addListener(String eventName) {}
    @ReactMethod public void removeListeners(double count) {}
}
