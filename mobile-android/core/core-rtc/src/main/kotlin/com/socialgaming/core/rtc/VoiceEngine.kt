package com.socialgaming.core.rtc

import kotlinx.coroutines.flow.StateFlow

/**
 * Vendor-agnostic voice room engine contract.
 * Implemented by ZEGO Express SDK (primary) or Agora SDK (fallback) in Phase 2.
 * Kept isolated from UI and game overlays so games never interrupt voice audio.
 */
enum class RtcConnectionState {
    DISCONNECTED,
    CONNECTING,
    CONNECTED,
    RECONNECTING,
}

enum class RtcRole {
    LISTENER,
    PUBLISHER,
}

interface VoiceEngine {
    val connectionState: StateFlow<RtcConnectionState>
    val speakingUserLevels: StateFlow<Map<String, Float>>

    suspend fun joinRoom(channelId: String, userId: String, token: String, role: RtcRole)
    suspend fun switchRole(role: RtcRole, newToken: String)
    suspend fun setLocalMicMuted(muted: Boolean)
    suspend fun setSpeakerMuted(muted: Boolean)
    suspend fun leaveRoom()
}
