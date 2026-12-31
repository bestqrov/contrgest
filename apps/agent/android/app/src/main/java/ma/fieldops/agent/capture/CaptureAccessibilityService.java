package ma.fieldops.agent.capture;

import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.accessibilityservice.AccessibilityService;
import android.text.TextUtils;

import java.util.List;

/**
 * Reads on-screen text in the watched chat apps. Its job the notification
 * listener cannot do: capture what the employee TYPES and SENDS (OUTBOUND),
 * which is the strongest signal of a vendor diverting a client.
 *
 * This is a deliberately simple reader: when the foreground app is a watched
 * chat and its send button is pressed, it grabs the text in the message input
 * box. Per-app view ids differ and change across versions, so treat the ids
 * below as a starting point to tune on real devices. It never reads password
 * fields (isPassword) and never touches non-watched apps.
 */
public class CaptureAccessibilityService extends AccessibilityService {

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null) return;
        CharSequence pkgSeq = event.getPackageName();
        if (pkgSeq == null) return;
        String pkg = pkgSeq.toString();
        if (!CaptureModule.isWatched(pkg)) return;

        // We only act on a click/content change; reading the whole tree on every
        // event would be heavy.
        int type = event.getEventType();
        if (type != AccessibilityEvent.TYPE_VIEW_CLICKED
                && type != AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED) return;

        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return;
        try {
            String outgoing = findEditableText(root);
            if (!TextUtils.isEmpty(outgoing) && type == AccessibilityEvent.TYPE_VIEW_CLICKED) {
                // A click while the input box holds text is very likely a send.
                CaptureModule.emit(pkg, CaptureModule.channelFor(pkg), "OUTBOUND", null,
                        outgoing, System.currentTimeMillis());
            }
        } finally {
            root.recycle();
        }
    }

    /** Returns the text of the first editable, non-password field found. */
    private String findEditableText(AccessibilityNodeInfo node) {
        if (node == null) return null;
        if (node.isEditable() && !node.isPassword() && node.getText() != null) {
            String t = node.getText().toString().trim();
            if (!t.isEmpty()) return t;
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo child = node.getChild(i);
            if (child == null) continue;
            try {
                String t = findEditableText(child);
                if (t != null) return t;
            } finally {
                child.recycle();
            }
        }
        return null;
    }

    @Override
    public void onInterrupt() { /* required override */ }
}
