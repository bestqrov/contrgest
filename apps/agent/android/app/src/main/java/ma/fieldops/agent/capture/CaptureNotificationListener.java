package ma.fieldops.agent.capture;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.text.TextUtils;

/**
 * Reads the text of incoming notifications. This catches INCOMING messages from
 * any messaging app (Messenger, Telegram, Instagram, SMS, ...) without a
 * per-app integration, because every one of them posts a notification.
 *
 * Limits (be honest in the product): it sees only what the notification shows,
 * so it misses what the employee SENDS (that is the Accessibility service's job)
 * and misses a message that is deleted before its notification arrives.
 */
public class CaptureNotificationListener extends NotificationListenerService {

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;
        String pkg = sbn.getPackageName();
        if (!CaptureModule.isWatched(pkg)) return;

        Notification n = sbn.getNotification();
        if (n == null) return;
        Bundle extras = n.extras;
        if (extras == null) return;

        CharSequence title = extras.getCharSequence(Notification.EXTRA_TITLE);     // usually the contact
        CharSequence text = extras.getCharSequence(Notification.EXTRA_TEXT);       // the message
        CharSequence bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence body = !TextUtils.isEmpty(bigText) ? bigText : text;
        if (TextUtils.isEmpty(body)) return;

        // Skip the app's own "X new messages" summaries and typing indicators
        String s = body.toString();
        if (s.matches("(?i)\\d+ (new messages|nouveaux messages|messages).*")) return;

        CaptureModule.emit(
            pkg,
            CaptureModule.channelFor(pkg),
            "INBOUND",
            title != null ? title.toString() : null,
            s,
            sbn.getPostTime() > 0 ? sbn.getPostTime() : System.currentTimeMillis()
        );
    }

    @Override
    public void onNotificationRemoved(StatusBarNotification sbn) { /* not needed */ }
}
