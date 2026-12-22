package com.socialgaming.app.ui.room

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.slideInHorizontally
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.socialgaming.app.R
import com.socialgaming.app.model.ChatMessageUi
import com.socialgaming.app.model.GameType
import com.socialgaming.app.model.MicSeatUi
import com.socialgaming.app.net.RealtimeClient
import com.socialgaming.app.ui.games.ActiveGameOverlay
import com.socialgaming.app.ui.theme.VoxaColors
import com.socialgaming.app.ui.theme.rememberSpeakingPulse
import java.util.UUID

@Composable
fun VoiceRoomScreen(
    roomId: String = "demo-room-1",
    roomName: String,
    currentUserId: String = "demo-user-1",
    currentNickname: String = "Tariq",
    coinBalance: Long,
    onSpendCoins: (Long) -> Boolean,
    isRtl: Boolean,
    onToggleRtl: () -> Unit,
    onBack: () -> Unit,
) {
    val realtime = remember { RealtimeClient() }
    val pulse = rememberSpeakingPulse()

    val seats = remember {
        mutableStateListOf<MicSeatUi>().apply {
            repeat(20) { i ->
                add(
                    MicSeatUi(
                        index = i,
                        occupantName = when (i) {
                            0 -> "Tariq"
                            1 -> "Layla"
                            2 -> "Zaid"
                            3 -> "Noor"
                            4 -> "Omar"
                            else -> null
                        },
                        isSpeaking = i == 0 || i == 1 || i == 3,
                        isMuted = i == 2,
                        isLocked = i == 19,
                    ),
                )
            }
        }
    }
    val chat = remember {
        mutableStateListOf(
            ChatMessageUi("System", "Noor joined the room"),
            ChatMessageUi("Lv.24 Noor", "Sent Golden Crown x1 to Tariq!"),
            ChatMessageUi("Lv.18 Layla", "Great fork on e5! Who wants Ludo next?"),
        )
    }

    var chatDraft by remember { mutableStateOf("") }
    var micMuted by remember { mutableStateOf(false) }
    var showGamePicker by remember { mutableStateOf(false) }
    var showGiftSheet by remember { mutableStateOf(false) }
    var activeGame by remember { mutableStateOf<GameType?>(null) }
    var isGameMinimized by remember { mutableStateOf(false) }
    var activeSessionId by remember { mutableStateOf<String?>(null) }
    var giftBanner by remember { mutableStateOf<String?>(null) }
    var showVipEntry by remember { mutableStateOf(true) }

    DisposableEffect(roomId, currentUserId) {
        realtime.connect()
        realtime.joinRoom(roomId, currentUserId)
        onDispose {
            activeSessionId?.let { realtime.leaveGame(it, currentUserId) }
            realtime.leaveRoom(roomId, currentUserId)
            realtime.disconnect()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 12.dp, vertical = 10.dp),
    ) {
        // Top header matching reference UI (heat, listener count, EN/AR, exit)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(roomName, fontWeight = FontWeight.Bold, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("🔥 98.4K", fontSize = 11.sp, color = VoxaColors.AccentGoldBright, fontWeight = FontWeight.SemiBold)
                    Text("● 142", fontSize = 11.sp, color = VoxaColors.AccentEmerald, fontWeight = FontWeight.SemiBold)
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                TextButton(onClick = onToggleRtl) { Text(if (isRtl) "EN" else "AR", fontSize = 12.sp) }
                TextButton(onClick = onBack) { Text(if (isRtl) "خروج" else "Exit", fontSize = 12.sp) }
            }
        }

        // Announcement marquee
        Surface(
            modifier = Modifier.fillMaxWidth().padding(bottom = 6.dp),
            shape = CircleShape,
            color = VoxaColors.SurfaceCard,
        ) {
            Text(
                text = if (isRtl) "📢 أهلاً بكم! جولات شطرنج ولودو مستمرة في الغرفة." else "📢 Welcome! Friendly Chess & Ludo rounds running live.",
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                fontSize = 11.sp,
                color = VoxaColors.TextSecondary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }

        // Animated VIP Entrance Banner (never blocks mic controls)
        AnimatedVisibility(
            visible = showVipEntry,
            enter = slideInHorizontally { -it } + fadeIn(),
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 6.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Brush.horizontalGradient(listOf(Color(0x55F59E0B), Color(0x33151C2E))))
                    .border(1.dp, Color(0x88F59E0B), RoundedCornerShape(14.dp))
                    .padding(horizontal = 12.dp, vertical = 7.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Image(
                    painter = painterResource(id = R.drawable.sheikh_tariq_guide),
                    contentDescription = "VIP Entry",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.size(34.dp).clip(CircleShape).border(1.5.dp, VoxaColors.AccentGoldBright, CircleShape),
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(if (isRtl) "دخول ملكي VIP" else "VIP FALCON ENTRY", fontSize = 10.sp, color = VoxaColors.AccentGoldBright, fontWeight = FontWeight.ExtraBold)
                    Text(if (isRtl) "$currentNickname دخل بموكب الصقر الذهبي" else "$currentNickname arrived with Golden Falcon FX", fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                TextButton(onClick = { showVipEntry = false }, contentPadding = PaddingValues(horizontal = 8.dp)) {
                    Text("OK", fontSize = 11.sp, color = VoxaColors.AccentGoldBright)
                }
            }
        }

        giftBanner?.let { banner ->
            Surface(
                modifier = Modifier.fillMaxWidth().padding(bottom = 6.dp),
                shape = RoundedCornerShape(10.dp),
                color = Color(0xFF78350F),
            ) {
                Text(banner, modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp), fontSize = 12.sp, color = Color(0xFFFDE68A), fontWeight = FontWeight.SemiBold)
            }
        }

        // Collapsible Active Game Mini-Bar Pill
        if (activeGame != null && isGameMinimized) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 6.dp)
                    .clip(CircleShape)
                    .background(Brush.horizontalGradient(listOf(VoxaColors.PrimaryViolet, VoxaColors.PrimaryIndigo)))
                    .clickable { isGameMinimized = false }
                    .padding(horizontal = 14.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = if (isRtl) "🎮 ${activeGame!!.labelAr} • دورك الآن" else "🎮 ${activeGame!!.labelEn} • Active",
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                )
                Text(if (isRtl) "توسيع" else "Expand →", fontSize = 11.sp, fontWeight = FontWeight.Bold)
            }
        }

        if (activeGame != null && !isGameMinimized) {
            ActiveGameOverlay(
                gameType = activeGame!!,
                isRtl = isRtl,
                onMinimize = { isGameMinimized = true },
                onLeaveGame = {
                    activeSessionId?.let { realtime.leaveGame(it, currentUserId) }
                    activeSessionId = null
                    activeGame = null
                    isGameMinimized = false
                },
                onSendAction = { payloadJson ->
                    val sid = activeSessionId ?: "local-$roomId-${activeGame?.name}"
                    realtime.sendGameAction(sid, currentUserId, UUID.randomUUID().toString(), payloadJson)
                },
            )
            Spacer(Modifier.weight(1f))
        } else {
            // 20-seat responsive microphone grid (5x4) with pulsing emerald speaking rings
            LazyVerticalGrid(
                columns = GridCells.Fixed(5),
                modifier = Modifier.height(255.dp).padding(vertical = 4.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                items(seats, key = { it.index }) { seat ->
                    MicSeatTile(seat = seat, pulseAlpha = pulse) {
                        if (!seat.isLocked) {
                            val idx = seat.index
                            seats[idx] = if (seat.occupantName == currentNickname) {
                                seat.copy(occupantName = null, isSpeaking = false)
                            } else if (seat.occupantName == null) {
                                seat.copy(occupantName = currentNickname, isSpeaking = true)
                            } else seat
                        }
                    }
                }
            }

            // Live scrolling chat overlay
            LazyColumn(
                modifier = Modifier.weight(1f).fillMaxWidth().padding(vertical = 4.dp),
                verticalArrangement = Arrangement.spacedBy(5.dp),
            ) {
                items(chat) { m ->
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = Color(0x88151C2E),
                    ) {
                        Text(
                            text = "${m.sender}: ${m.text}",
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                            fontSize = 12.sp,
                            color = if (m.sender == "System") VoxaColors.TextSecondary else VoxaColors.TextPrimary,
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth().padding(bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                OutlinedTextField(
                    value = chatDraft,
                    onValueChange = { chatDraft = it },
                    placeholder = { Text(if (isRtl) "اكتب رسالة..." else "Say something...", fontSize = 12.sp) },
                    singleLine = true,
                    shape = CircleShape,
                    modifier = Modifier.weight(1f),
                )
                Button(
                    shape = CircleShape,
                    onClick = {
                        val t = chatDraft.trim()
                        if (t.isNotEmpty()) {
                            chat.add(ChatMessageUi(currentNickname, t))
                            realtime.sendChat(roomId, currentUserId, t)
                            chatDraft = ""
                        }
                    },
                ) { Text(if (isRtl) "إرسال" else "Send", fontSize = 12.sp) }
            }
        }

        // Bottom control bar matching reference UI
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(18.dp))
                .background(VoxaColors.SurfaceCard)
                .border(1.dp, VoxaColors.BorderSubtle, RoundedCornerShape(18.dp))
                .padding(horizontal = 10.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            FilledTonalButton(shape = CircleShape, onClick = { micMuted = !micMuted }) {
                Icon(if (micMuted) Icons.Rounded.MicOff else Icons.Rounded.Mic, contentDescription = "Mic", modifier = Modifier.size(18.dp))
            }
            Button(shape = CircleShape, onClick = { showGamePicker = true }) {
                Icon(Icons.Rounded.SportsEsports, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(5.dp))
                Text(if (isRtl) "الألعاب (6)" else "Games (6)", fontSize = 12.sp, fontWeight = FontWeight.Bold)
            }
            Button(
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(containerColor = VoxaColors.AccentGold, contentColor = Color(0xFF0F172A)),
                onClick = { showGiftSheet = true },
            ) {
                Icon(Icons.Rounded.CardGiftcard, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(5.dp))
                Text(if (isRtl) "هدايا" else "Gifts", fontSize = 12.sp, fontWeight = FontWeight.Bold)
            }
        }
    }

    if (showGamePicker) {
        AlertDialog(
            onDismissRequest = { showGamePicker = false },
            containerColor = VoxaColors.SurfaceCard,
            title = { Text(if (isRtl) "اختر لعبة داخل الغرفة" else "Play Inside Voice Room") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    GameType.entries.forEach { game ->
                        Surface(
                            modifier = Modifier.fillMaxWidth().clickable {
                                activeGame = game
                                isGameMinimized = false
                                showGamePicker = false
                                realtime.createGame(roomId, currentUserId, currentNickname, game.name.lowercase())
                            },
                            shape = RoundedCornerShape(12.dp),
                            color = VoxaColors.SurfaceCardAlt,
                        ) {
                            Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(if (isRtl) game.labelAr else game.labelEn, fontWeight = FontWeight.SemiBold)
                                Text(game.playersHint, fontSize = 12.sp, color = VoxaColors.AccentEmerald)
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showGamePicker = false }) { Text(if (isRtl) "إغلاق" else "Close") } },
        )
    }

    if (showGiftSheet) {
        val gifts = listOf(
            Triple("🌹 Rose", 10L, "Rose"),
            Triple("☕ Arabic Coffee", 50L, "Arabic Coffee"),
            Triple("🦅 Golden Falcon", 500L, "Golden Falcon"),
            Triple("🏰 Royal Castle", 2500L, "Royal Castle"),
        )
        AlertDialog(
            onDismissRequest = { showGiftSheet = false },
            containerColor = VoxaColors.SurfaceCard,
            title = { Text(if (isRtl) "الهدايا (عملات تجريبية: $coinBalance)" else "Send Gift (Coins: $coinBalance)") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    gifts.forEach { (label, cost, name) ->
                        Surface(
                            modifier = Modifier.fillMaxWidth().clickable {
                                if (onSpendCoins(cost)) {
                                    giftBanner = "🎁 $currentNickname sent $name (-$cost coins)"
                                    chat.add(ChatMessageUi("Gift", "$currentNickname sent $name!"))
                                } else {
                                    giftBanner = "Insufficient test coins!"
                                }
                                showGiftSheet = false
                            },
                            shape = RoundedCornerShape(12.dp),
                            color = VoxaColors.SurfaceCardAlt,
                        ) {
                            Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(label, fontWeight = FontWeight.Medium)
                                Text("$cost coins", color = VoxaColors.AccentGoldBright, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showGiftSheet = false }) { Text(if (isRtl) "إغلاق" else "Close") } },
        )
    }
}

@Composable
private fun MicSeatTile(seat: MicSeatUi, pulseAlpha: Float, onClick: () -> Unit) {
    val ringColor = when {
        seat.isLocked -> VoxaColors.AccentGold
        seat.isMuted -> VoxaColors.AccentDanger
        seat.isSpeaking -> VoxaColors.AccentEmerald.copy(alpha = pulseAlpha)
        else -> VoxaColors.BorderSubtle
    }
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.clickable(onClick = onClick)) {
        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(CircleShape)
                .background(if (seat.occupantName != null) Color(0xFF28315A) else VoxaColors.SurfaceCardAlt)
                .border(width = if (seat.isSpeaking) 2.5.dp else 1.dp, color = ringColor, shape = CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            when {
                seat.isLocked -> Icon(Icons.Rounded.Lock, contentDescription = "Locked", tint = VoxaColors.AccentGoldBright, modifier = Modifier.size(18.dp))
                seat.occupantName != null -> Text(seat.occupantName.take(1), fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Color.White)
                else -> Icon(Icons.Rounded.Add, contentDescription = "Join", tint = VoxaColors.TextMuted, modifier = Modifier.size(18.dp))
            }
        }
        Spacer(Modifier.height(2.dp))
        Text(
            text = seat.occupantName ?: if (seat.isLocked) "Locked" else "${seat.index + 1}",
            fontSize = 10.sp,
            color = VoxaColors.TextSecondary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}
