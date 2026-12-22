package com.socialgaming.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.socialgaming.app.ui.room.VoiceRoomScreen
import com.socialgaming.app.ui.screens.DmInboxScreen
import com.socialgaming.app.ui.screens.LeaderboardsScreen
import com.socialgaming.app.ui.screens.OnboardingAuthFlow
import com.socialgaming.app.ui.screens.ProfileScreen
import com.socialgaming.app.ui.theme.AmbientStarryBackground
import com.socialgaming.app.ui.theme.SgpTheme
import com.socialgaming.app.ui.theme.VoxaCard
import com.socialgaming.app.ui.theme.VoxaColors

private enum class HomeTab { HOME, RANKS, CHATS, PROFILE }

private data class RoomCardData(
    val title: String,
    val meta: String,
    val listeners: Int,
    val coverRes: Int,
    val tag: String,
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            var isRtl by remember { mutableStateOf(false) }
            var loggedInUser by remember { mutableStateOf<String?>(null) }
            var publicId by remember { mutableStateOf(100001) }
            var coinBalance by remember { mutableStateOf(24850L) }
            var activeRoom by remember { mutableStateOf<String?>(null) }
            var tab by remember { mutableStateOf(HomeTab.HOME) }
            var showCreateRoom by remember { mutableStateOf(false) }

            SgpTheme(isRtl = isRtl) {
                AmbientStarryBackground {
                    AnimatedContent(
                        targetState = Triple(loggedInUser == null, activeRoom != null, tab),
                        label = "root_nav",
                    ) { (needsAuth, inRoom, currentTab) ->
                        when {
                            needsAuth -> OnboardingAuthFlow(
                                isRtl = isRtl,
                                onToggleRtl = { isRtl = !isRtl },
                                onAuthenticated = { name, id, coins ->
                                    loggedInUser = name
                                    publicId = id
                                    coinBalance = coins
                                },
                            )

                            inRoom -> VoiceRoomScreen(
                                roomName = activeRoom ?: "Midnight Chess Lounge",
                                currentNickname = loggedInUser ?: "Tariq",
                                coinBalance = coinBalance,
                                onSpendCoins = { cost ->
                                    if (coinBalance >= cost) {
                                        coinBalance -= cost
                                        true
                                    } else false
                                },
                                isRtl = isRtl,
                                onToggleRtl = { isRtl = !isRtl },
                                onBack = { activeRoom = null },
                            )

                            else -> Scaffold(
                                containerColor = Color.Transparent,
                                bottomBar = {
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .background(Color(0xF20D1221))
                                            .border(1.dp, VoxaColors.BorderSubtle)
                                            .padding(horizontal = 12.dp, vertical = 8.dp),
                                        horizontalArrangement = Arrangement.SpaceAround,
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        NavSlot(Icons.Rounded.Home, if (isRtl) "الرئيسية" else "Home", currentTab == HomeTab.HOME) { tab = HomeTab.HOME }
                                        NavSlot(Icons.Rounded.Leaderboard, if (isRtl) "الصدارة" else "Ranks", currentTab == HomeTab.RANKS) { tab = HomeTab.RANKS }
                                        Box(
                                            modifier = Modifier
                                                .size(50.dp)
                                                .clip(CircleShape)
                                                .background(Brush.linearGradient(listOf(VoxaColors.PrimaryViolet, VoxaColors.PrimaryIndigo)))
                                                .clickable { showCreateRoom = true },
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            Icon(Icons.Rounded.Add, contentDescription = "Create Room", tint = Color.White, modifier = Modifier.size(28.dp))
                                        }
                                        NavSlot(Icons.Rounded.ChatBubble, if (isRtl) "الرسائل" else "Chats", currentTab == HomeTab.CHATS) { tab = HomeTab.CHATS }
                                        NavSlot(Icons.Rounded.Person, if (isRtl) "حسابي" else "Profile", currentTab == HomeTab.PROFILE) { tab = HomeTab.PROFILE }
                                    }
                                },
                            ) { pad ->
                                Box(modifier = Modifier.padding(pad).fillMaxSize()) {
                                    when (currentTab) {
                                        HomeTab.HOME -> HomeDiscoveryScreen(
                                            isRtl = isRtl,
                                            coinBalance = coinBalance,
                                            onToggleRtl = { isRtl = !isRtl },
                                            onEnterRoom = { activeRoom = it },
                                            onQuickRanks = { tab = HomeTab.RANKS },
                                            onQuickFriends = { tab = HomeTab.CHATS },
                                        )
                                        HomeTab.RANKS -> LeaderboardsScreen(isRtl = isRtl)
                                        HomeTab.CHATS -> DmInboxScreen(isRtl = isRtl)
                                        HomeTab.PROFILE -> ProfileScreen(
                                            nickname = loggedInUser ?: "Tariq",
                                            publicId = publicId,
                                            coinBalance = coinBalance,
                                            isRtl = isRtl,
                                            onClaimDailyReward = { coinBalance += 15L },
                                            onSignOut = { loggedInUser = null },
                                        )
                                    }
                                }
                            }
                        }
                    }

                    if (showCreateRoom) {
                        var roomTitle by remember { mutableStateOf("My 20-Seat Voice Lounge") }
                        AlertDialog(
                            onDismissRequest = { showCreateRoom = false },
                            containerColor = VoxaColors.SurfaceCard,
                            title = { Text(if (isRtl) "إنشاء غرفة صوتية (20 مقعد)" else "Create 20-Seat Voice Room") },
                            text = { OutlinedTextField(value = roomTitle, onValueChange = { roomTitle = it }, label = { Text(if (isRtl) "اسم الغرفة" else "Room Name") }, singleLine = true) },
                            confirmButton = {
                                Button(onClick = { showCreateRoom = false; activeRoom = roomTitle.ifBlank { "New Voice Room" } }) {
                                    Text(if (isRtl) "إنشاء ودخول" else "Create & Join")
                                }
                            },
                            dismissButton = { TextButton(onClick = { showCreateRoom = false }) { Text(if (isRtl) "إلغاء" else "Cancel") } },
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun NavSlot(icon: ImageVector, label: String, selected: Boolean, onClick: () -> Unit) {
    val tint = if (selected) VoxaColors.PrimaryViolet else VoxaColors.TextMuted
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.clickable(onClick = onClick).padding(horizontal = 6.dp),
    ) {
        Icon(icon, contentDescription = label, tint = tint, modifier = Modifier.size(22.dp))
        Spacer(Modifier.height(2.dp))
        Text(label, fontSize = 10.sp, fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal, color = tint)
    }
}

@Composable
private fun HomeDiscoveryScreen(
    isRtl: Boolean,
    coinBalance: Long,
    onToggleRtl: () -> Unit,
    onEnterRoom: (String) -> Unit,
    onQuickRanks: () -> Unit,
    onQuickFriends: () -> Unit,
) {
    val rooms = listOf(
        RoomCardData("Midnight Chess Lounge", "Tariq • 14/20 seats", 142, R.drawable.cover_chess, "Chess Live"),
        RoomCardData("Ludo Squad Night", "Layla • 18/20 seats", 96, R.drawable.cover_ludo, "Ludo 4P"),
        RoomCardData("Late Night Quiz & Beats", "Zaid • 20/20 seats", 215, R.drawable.cover_quiz_music, "Quiz"),
        RoomCardData("Gold VIP Majlis", "Noor • 9/20 seats", 88, R.drawable.cover_vip_majlis, "VIP"),
    )
    var category by remember { mutableStateOf("All") }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 14.dp, vertical = 10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        // Top Header with real Material Icons
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Image(
                    painter = painterResource(id = R.drawable.sheikh_tariq_guide),
                    contentDescription = "Avatar",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.size(34.dp).clip(CircleShape).border(1.5.dp, VoxaColors.AccentGoldBright, CircleShape),
                )
                Surface(shape = CircleShape, color = VoxaColors.SurfaceCard, modifier = Modifier.border(1.dp, Color(0x55F59E0B), CircleShape)) {
                    Row(modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Icon(Icons.Rounded.MonetizationOn, contentDescription = null, tint = VoxaColors.AccentGoldBright, modifier = Modifier.size(16.dp))
                        Text(coinBalance.toString(), color = VoxaColors.AccentGoldBright, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }
                }
            }
            TextButton(onClick = onToggleRtl) {
                Text(if (isRtl) "EN" else "AR", color = VoxaColors.AccentGoldBright, fontWeight = FontWeight.Bold)
            }
        }

        // Featured Hero Banner with REAL Royal Majlis artwork
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(140.dp)
                .clip(RoundedCornerShape(18.dp))
                .border(1.dp, Color(0x556366F1), RoundedCornerShape(18.dp))
                .clickable { onEnterRoom("Midnight Chess Lounge") },
        ) {
            Image(
                painter = painterResource(id = R.drawable.hero_royal_majlis),
                contentDescription = "Grand Voice Arena",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )
            Box(Modifier.fillMaxSize().background(Brush.horizontalGradient(listOf(Color(0xDD0A0D18), Color(0x330A0D18)))))
            Column(modifier = Modifier.align(Alignment.BottomStart).padding(14.dp)) {
                Surface(shape = CircleShape, color = VoxaColors.AccentGold) {
                    Text(if (isRtl) "كأس نهاية الأسبوع" else "Weekend Cup", modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp), fontSize = 10.sp, color = Color(0xFF0F172A), fontWeight = FontWeight.ExtraBold)
                }
                Spacer(Modifier.height(4.dp))
                Text(if (isRtl) "ساحة الصوت الكبرى" else "Grand Voice Arena", fontWeight = FontWeight.ExtraBold, fontSize = 19.sp, color = Color.White)
                Text(if (isRtl) "20 مقعد صوتي • 6 ألعاب مباشرة الآن" else "20 Mic Seats • 6 Multiplayer Games Live", fontSize = 11.sp, color = Color(0xFFE2E8F0))
            }
        }

        // Quick Actions (Ranking / Tasks / Friends) with crisp Material Icons
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            QuickTile(Icons.Rounded.EmojiEvents, VoxaColors.AccentGoldBright, if (isRtl) "التصنيف" else "Ranking", Modifier.weight(1f), onQuickRanks)
            QuickTile(Icons.Rounded.TaskAlt, VoxaColors.AccentEmerald, if (isRtl) "المهام" else "Tasks", Modifier.weight(1f), onQuickRanks)
            QuickTile(Icons.Rounded.Groups, VoxaColors.PrimaryViolet, if (isRtl) "الأصدقاء" else "Friends", Modifier.weight(1f), onQuickFriends)
        }

        // Category chips
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            listOf("All", "Games", "Music", "VIP").forEach { c ->
                Surface(
                    shape = CircleShape,
                    color = if (category == c) VoxaColors.PrimaryViolet else VoxaColors.SurfaceCardAlt,
                    modifier = Modifier.clickable { category = c },
                ) {
                    Text(c, modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp), fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text(if (isRtl) "غرف الصوت المباشرة" else "Live Voice Rooms", fontWeight = FontWeight.Bold, fontSize = 16.sp)
            Text(if (isRtl) "128 غرفة نشطة" else "128 Active", fontSize = 11.sp, color = VoxaColors.AccentEmerald)
        }

        // 2-Column Rich Cover-Art Room Cards
        LazyVerticalGrid(
            columns = GridCells.Fixed(2),
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            items(rooms) { room ->
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(162.dp)
                        .clip(RoundedCornerShape(16.dp))
                        .border(1.dp, VoxaColors.BorderSubtle, RoundedCornerShape(16.dp))
                        .clickable { onEnterRoom(room.title) },
                ) {
                    Image(
                        painter = painterResource(id = room.coverRes),
                        contentDescription = room.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize(),
                    )
                    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0x330A0D18), Color(0xEE0A0D18)))))
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Surface(shape = CircleShape, color = Color(0xAA0B0F1A)) {
                            Text("● ${room.listeners}", modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp), fontSize = 10.sp, color = VoxaColors.AccentEmerald, fontWeight = FontWeight.Bold)
                        }
                        Surface(shape = CircleShape, color = VoxaColors.PrimaryViolet) {
                            Text(room.tag, modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp), fontSize = 9.sp, color = Color.White, fontWeight = FontWeight.Bold)
                        }
                    }
                    Column(modifier = Modifier.align(Alignment.BottomStart).padding(10.dp)) {
                        Text(room.title, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = Color.White, maxLines = 2)
                        Text(room.meta, fontSize = 10.sp, color = Color(0xFFCBD5E1))
                    }
                }
            }
        }
    }
}

@Composable
private fun QuickTile(icon: ImageVector, tint: Color, label: String, modifier: Modifier = Modifier, onClick: () -> Unit) {
    VoxaCard(modifier = modifier.clickable(onClick = onClick), cornerRadius = 14.dp) {
        Column(modifier = Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(icon, contentDescription = label, tint = tint, modifier = Modifier.size(22.dp))
            Spacer(Modifier.height(4.dp))
            Text(label, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
        }
    }
}
