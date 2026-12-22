package com.socialgaming.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.socialgaming.app.ui.theme.AnimatedXpBar
import com.socialgaming.app.ui.theme.VoxaCard
import com.socialgaming.app.ui.theme.VoxaColors

@Composable
fun ProfileScreen(
    nickname: String,
    publicId: Int,
    level: Int = 28,
    coinBalance: Long,
    earningBalance: Long = 8340L,
    isRtl: Boolean,
    onClaimDailyReward: () -> Unit,
    onSignOut: () -> Unit,
) {
    var claimedToday by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        contentPadding = PaddingValues(vertical = 14.dp),
    ) {
        item {
            VoxaCard(borderColor = Color(0xFF334369)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Box(
                        modifier = Modifier
                            .size(64.dp)
                            .clip(CircleShape)
                            .background(Color(0xFF312E81))
                            .border(2.dp, VoxaColors.AccentGoldBright, CircleShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(nickname.take(1).uppercase(), fontSize = 24.sp, fontWeight = FontWeight.Bold)
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(nickname, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                            Surface(shape = CircleShape, color = Color(0x33F59E0B)) {
                                Text("VIP 3", modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp), fontSize = 10.sp, color = VoxaColors.AccentGoldBright, fontWeight = FontWeight.Bold)
                            }
                        }
                        Text("ID: $publicId • Host & Strategist", fontSize = 12.sp, color = VoxaColors.TextSecondary)
                    }
                }
                Spacer(Modifier.height(12.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Level $level", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    Text("7,420 / 10,000 XP", fontSize = 12.sp, color = Color(0xFFA5B4FC))
                }
                Spacer(Modifier.height(6.dp))
                AnimatedXpBar(0.74f)
            }
        }

        // Social Stats Row
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                StatChip("1,420", if (isRtl) "متابع" else "Followers", Modifier.weight(1f))
                StatChip("184", if (isRtl) "يتابع" else "Following", Modifier.weight(1f))
                StatChip("62", if (isRtl) "أصدقاء" else "Friends", Modifier.weight(1f))
            }
        }

        // Dual Wallet Card
        item {
            VoxaCard {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text(if (isRtl) "المحفظة" else "Wallet", fontWeight = FontWeight.Bold)
                    Surface(shape = CircleShape, color = Color(0x2810B981)) {
                        Text(if (isRtl) "وضع تجريبي" else "Demo / Test Coins", modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp), fontSize = 10.sp, color = VoxaColors.AccentEmerald)
                    }
                }
                Spacer(Modifier.height(10.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    VoxaCard(modifier = Modifier.weight(1f), backgroundColor = VoxaColors.SurfaceCardAlt) {
                        Text(if (isRtl) "العملات" else "Spendable Coins", fontSize = 11.sp, color = VoxaColors.TextSecondary)
                        Text(coinBalance.toString(), fontSize = 20.sp, fontWeight = FontWeight.ExtraBold, color = VoxaColors.AccentGoldBright)
                    }
                    VoxaCard(modifier = Modifier.weight(1f), backgroundColor = VoxaColors.SurfaceCardAlt) {
                        Text(if (isRtl) "أرباح المضيف" else "Host Earnings", fontSize = 11.sp, color = VoxaColors.TextSecondary)
                        Text(earningBalance.toString(), fontSize = 20.sp, fontWeight = FontWeight.ExtraBold, color = VoxaColors.AccentEmerald)
                    }
                }
            }
        }

        // Weekly Rewards / Daily Streak
        item {
            VoxaCard(borderColor = Color(0x55F59E0B)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        Text(if (isRtl) "المكافآت الأسبوعية" else "Weekly Rewards", fontWeight = FontWeight.Bold)
                        Text(if (isRtl) "سلسلة 3 أيام • +15 عملة" else "Streak: Day 3 • +15 Test Coins", fontSize = 12.sp, color = VoxaColors.TextSecondary)
                    }
                    Button(
                        enabled = !claimedToday,
                        onClick = {
                            claimedToday = true
                            onClaimDailyReward()
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = VoxaColors.AccentGold, contentColor = Color(0xFF0F172A)),
                    ) {
                        Text(if (claimedToday) (if (isRtl) "تم الاستلام" else "Claimed") else (if (isRtl) "استلام" else "Claim"), fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Agency & Host Hub
        item {
            VoxaCard {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(if (isRtl) "مركز الوكالة والمضيف" else "Agency & Host Hub", fontWeight = FontWeight.Bold)
                    Surface(shape = CircleShape, color = Color(0x286366F1)) {
                        Text("70/30 Split", modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp), fontSize = 10.sp, color = Color(0xFFA5B4FC))
                    }
                }
                Spacer(Modifier.height(6.dp))
                Text("Gulf Star Agency • Code: GULF01 • 14 Active Hosts", fontSize = 12.sp, color = VoxaColors.TextSecondary)
                Text(if (isRtl) "السحب الحقيقي يُفعّل مع بوابات الدفع في المرحلة النهائية." else "Live withdrawals activate with payment gateways in launch phase.", fontSize = 11.sp, color = VoxaColors.TextMuted)
            }
        }

        // Competitive Game Stats
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                StatChip("1,640", "Chess ELO", Modifier.weight(1f))
                StatChip("48", "Ludo Wins", Modifier.weight(1f))
                StatChip("89%", "Quiz Acc.", Modifier.weight(1f))
            }
        }

        item {
            OutlinedButton(
                onClick = onSignOut,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = CircleShape,
            ) {
                Text(if (isRtl) "تسجيل الخروج" else "Sign Out", color = VoxaColors.AccentDanger, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun StatChip(value: String, label: String, modifier: Modifier = Modifier) {
    VoxaCard(modifier = modifier, cornerRadius = 14.dp) {
        Column(modifier = Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(value, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = Color.White)
            Text(label, fontSize = 11.sp, color = VoxaColors.TextSecondary)
        }
    }
}

@Composable
fun DmInboxScreen(isRtl: Boolean) {
    var activeChat by remember { mutableStateOf<String?>(null) }
    val conversations = listOf(
        Triple("VoxaPlay Official", "Weekend Cup rewards credited!", "12:04"),
        Triple("Layla Al-Harbi", "Ready for Ludo 4P squad tonight?", "2m"),
        Triple("Zaid_Gaming", "Sent you a Golden Crown x1", "18m"),
    )

    if (activeChat != null) {
        var draft by remember { mutableStateOf("") }
        val thread = remember(activeChat) { mutableStateListOf("Hey! Ready to join the 20-seat room?", "Yes, let's play Chess or Ludo!") }
        Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                TextButton(onClick = { activeChat = null }) { Text(if (isRtl) "رجوع →" else "← Back") }
                Text(activeChat!!, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            }
            LazyColumn(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(thread) { msg ->
                    VoxaCard(cornerRadius = 14.dp) { Text(msg, fontSize = 13.sp) }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(value = draft, onValueChange = { draft = it }, placeholder = { Text("Message...") }, singleLine = true, modifier = Modifier.weight(1f))
                Button(onClick = { if (draft.isNotBlank()) { thread.add(draft.trim()); draft = "" } }) { Text("Send") }
            }
        }
        return
    }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text(if (isRtl) "الرسائل" else "Chats", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            Surface(shape = CircleShape, color = Color(0x33F43F5E)) {
                Text(if (isRtl) "طلبات (2)" else "Requests 2", modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp), fontSize = 11.sp, color = Color(0xFFFDA4AF), fontWeight = FontWeight.SemiBold)
            }
        }
        Spacer(Modifier.height(12.dp))
        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(conversations) { (name, preview, time) ->
                VoxaCard(modifier = Modifier.fillMaxWidth().clickable { activeChat = name }) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(name, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Text(preview, color = VoxaColors.TextSecondary, fontSize = 12.sp)
                        }
                        Text(time, color = VoxaColors.TextMuted, fontSize = 11.sp)
                    }
                }
            }
        }
    }
}

@Composable
fun LeaderboardsScreen(isRtl: Boolean) {
    var category by remember { mutableStateOf("Senders") }
    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(if (isRtl) "لوحة الصدارة" else "Leaderboards", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("Senders", "Receivers", "Hosts").forEach { c ->
                Button(
                    onClick = { category = c },
                    shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (category == c) VoxaColors.PrimaryViolet else VoxaColors.SurfaceCardAlt,
                    ),
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                ) { Text(c, fontSize = 12.sp) }
            }
        }

        // Podium #2 / #1 / #3 matching reference UI
        VoxaCard {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly, verticalAlignment = Alignment.Bottom) {
                PodiumAvatar("#2", "Layla", "142,800", Color(0xFF94A3B8), 52)
                PodiumAvatar("#1", "Tariq", "218,450", VoxaColors.AccentGoldBright, 68)
                PodiumAvatar("#3", "Zaid", "98,120", Color(0xFFD97706), 52)
            }
        }

        listOf("4. Nora_Chess — 74,300", "5. Khalid_VIP — 61,900", "6. Sara_Host — 52,140").forEach { row ->
            VoxaCard(cornerRadius = 12.dp) {
                Text(row, fontWeight = FontWeight.Medium, fontSize = 13.sp)
            }
        }
    }
}

@Composable
private fun PodiumAvatar(rank: String, name: String, score: String, ring: Color, sizeDp: Int) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            modifier = Modifier.size(sizeDp.dp).clip(CircleShape).background(VoxaColors.SurfaceCardAlt).border(2.dp, ring, CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            Text(name.take(1), fontWeight = FontWeight.ExtraBold, fontSize = 20.sp)
        }
        Spacer(Modifier.height(4.dp))
        Text(rank, fontSize = 11.sp, color = ring, fontWeight = FontWeight.Bold)
        Text(name, fontSize = 13.sp, fontWeight = FontWeight.Bold)
        Text(score, fontSize = 11.sp, color = VoxaColors.AccentGoldBright)
    }
}
