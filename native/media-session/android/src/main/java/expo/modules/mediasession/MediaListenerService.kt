package expo.modules.mediasession

import android.service.notification.NotificationListenerService

/** Intentionally empty: holding notification access is what authorises MediaSessionManager.getActiveSessions(). */
class MediaListenerService : NotificationListenerService()
