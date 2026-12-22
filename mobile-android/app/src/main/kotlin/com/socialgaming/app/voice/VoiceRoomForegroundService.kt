package com.socialgaming.app.voice

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder

/**
 * Isolated voice-room audio lifecycle service (modeled after SUGO's PTStreamService).
 * Stays running uninterrupted while users launch, minimize, spectate, or leave any of the 6 games.
 */
class VoiceRoomForegroundService : Service() {

    companion object {
        const val CHANNEL_ID = "voice_room_active"
        const val NOTIFICATION_ID = 4101
        const val EXTRA_ROOM_NAME = "extra_room_name"
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        ensureChannel()
        val roomName = intent?.getStringExtra(EXTRA_ROOM_NAME) ?: "Live Voice Room"
        val notification = Notification.Builder(this, CHANNEL_ID)
            .setContentTitle(roomName)
            .setContentText("Voice room active — games will not interrupt audio")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .build()
        startForeground(NOTIFICATION_ID, notification)
        return START_STICKY
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = getSystemService(NotificationManager::class.java)
            mgr.createNotificationChannel(
                NotificationChannel(
                    CHANNEL_ID,
                    "Active Voice Room",
                    NotificationManager.IMPORTANCE_LOW,
                ),
            )
        }
    }
}
