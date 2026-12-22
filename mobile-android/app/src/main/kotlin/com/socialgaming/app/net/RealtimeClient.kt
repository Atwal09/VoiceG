package com.socialgaming.app.net

import android.util.Log
import com.socialgaming.app.BuildConfig
import io.socket.client.IO
import io.socket.client.Socket
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import org.json.JSONObject

/**
 * Single multiplexed Socket.IO client shared by:
 *  - Voice Room membership, chat & 20+ mic seat updates (`room:*`, `seat:*`)
 *  - All 6 authoritative multiplayer games (`game:*`)
 *
 * Leaving or minimizing a game ONLY emits `game:leave` — never disconnects the room or audio!
 */
class RealtimeClient(
    private val wsUrl: String = BuildConfig.WS_URL,
) {
    private var socket: Socket? = null

    private val _connected = MutableStateFlow(false)
    val connected: StateFlow<Boolean> = _connected

    private val _chatMessages = MutableSharedFlow<JSONObject>(extraBufferCapacity = 64)
    val chatMessages: SharedFlow<JSONObject> = _chatMessages

    private val _seatUpdates = MutableSharedFlow<JSONObject>(extraBufferCapacity = 64)
    val seatUpdates: SharedFlow<JSONObject> = _seatUpdates

    private val _gameUpdates = MutableSharedFlow<JSONObject>(extraBufferCapacity = 64)
    val gameUpdates: SharedFlow<JSONObject> = _gameUpdates

    fun connect(accessToken: String? = null) {
        if (socket?.connected() == true) return
        try {
            val opts = IO.Options.builder()
                .setReconnection(true)
                .setReconnectionAttempts(Int.MAX_VALUE)
                .setReconnectionDelay(1000)
                .build()
            if (!accessToken.isNullOrBlank()) {
                opts.auth = mapOf("token" to accessToken)
            }
            socket = IO.socket(wsUrl, opts).apply {
                on(Socket.EVENT_CONNECT) { _connected.value = true }
                on(Socket.EVENT_DISCONNECT) { _connected.value = false }
                on("room:chat_message") { args ->
                    (args.firstOrNull() as? JSONObject)?.let { _chatMessages.tryEmit(it) }
                }
                on("seat:updated") { args ->
                    (args.firstOrNull() as? JSONObject)?.let { _seatUpdates.tryEmit(it) }
                }
                on("game:started") { args ->
                    (args.firstOrNull() as? JSONObject)?.let { _gameUpdates.tryEmit(it) }
                }
                on("game:state_updated") { args ->
                    (args.firstOrNull() as? JSONObject)?.let { _gameUpdates.tryEmit(it) }
                }
                on("game:finished") { args ->
                    (args.firstOrNull() as? JSONObject)?.let { _gameUpdates.tryEmit(it) }
                }
                connect()
            }
        } catch (e: Exception) {
            Log.e("RealtimeClient", "Failed to initialize Socket.IO", e)
        }
    }

    fun joinRoom(roomId: String, userId: String) {
        socket?.emit("room:join", JSONObject().put("roomId", roomId).put("userId", userId))
    }

    fun leaveRoom(roomId: String, userId: String) {
        socket?.emit("room:leave", JSONObject().put("roomId", roomId).put("userId", userId))
    }

    fun sendChat(roomId: String, userId: String, text: String) {
        socket?.emit(
            "room:chat_send",
            JSONObject().put("roomId", roomId).put("userId", userId).put("text", text),
        )
    }

    fun createGame(roomId: String, userId: String, nickname: String, gameType: String) {
        socket?.emit(
            "game:create",
            JSONObject()
                .put("roomId", roomId)
                .put("userId", userId)
                .put("nickname", nickname)
                .put("gameType", gameType),
        )
    }

    fun sendGameAction(sessionId: String, userId: String, actionId: String, payloadJson: String) {
        socket?.emit(
            "game:action",
            JSONObject()
                .put("sessionId", sessionId)
                .put("userId", userId)
                .put("actionId", actionId)
                .put("payload", JSONObject(payloadJson)),
        )
    }

    fun leaveGame(sessionId: String, userId: String) {
        // Intentionally does NOT emit room:leave so voice stays connected.
        socket?.emit("game:leave", JSONObject().put("sessionId", sessionId).put("userId", userId))
    }

    fun disconnect() {
        socket?.disconnect()
        socket?.off()
        socket = null
        _connected.value = false
    }
}
