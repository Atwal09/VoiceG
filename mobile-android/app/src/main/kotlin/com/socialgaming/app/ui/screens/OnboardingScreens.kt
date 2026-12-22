package com.socialgaming.app.ui.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.*
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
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
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.socialgaming.app.R
import com.socialgaming.app.ui.theme.VoxaCard
import com.socialgaming.app.ui.theme.VoxaColors
import kotlinx.coroutines.delay

enum class AuthStep { GUIDE, HUB, PHONE_OTP, EMAIL_LOGIN, PROFILE_SETUP }

/**
 * VoxaPlay Onboarding & Auth flow matching the uploaded reference screens:
 * 00A. Animated Sheikh Tariq Talking Guide (with hero_royal_majlis + typewriter + bobbing motion!)
 * 01. Login Hub (Google, Phone OTP, Email & Password, Quick Demo)
 * 02. 6-Digit Phone OTP Verification
 * 03. Profile Setup (+150 bonus coins)
 */
@Composable
fun OnboardingAuthFlow(
    isRtl: Boolean,
    onToggleRtl: () -> Unit,
    onAuthenticated: (nickname: String, publicId: Int, bonusCoins: Long) -> Unit,
) {
    var step by remember { mutableStateOf(AuthStep.GUIDE) }
    var pendingName by remember { mutableStateOf("Tariq_VIP") }
    var pendingId by remember { mutableStateOf(100001) }

    AnimatedContent(targetState = step, label = "auth_step") { current ->
        when (current) {
            AuthStep.GUIDE -> SheikhGuideView(
                isRtl = isRtl,
                onToggleRtl = onToggleRtl,
                onFinish = { step = AuthStep.HUB },
            )

            AuthStep.HUB -> LoginHubView(
                isRtl = isRtl,
                onToggleRtl = onToggleRtl,
                onGoogle = {
                    pendingName = "Tariq (Google)"
                    pendingId = 100001
                    step = AuthStep.PROFILE_SETUP
                },
                onPhone = { step = AuthStep.PHONE_OTP },
                onEmail = { step = AuthStep.EMAIL_LOGIN },
                onQuickDemo = { name, id, coins -> onAuthenticated(name, id, coins) },
            )

            AuthStep.PHONE_OTP -> PhoneOtpView(
                isRtl = isRtl,
                onBack = { step = AuthStep.HUB },
                onVerified = { phone ->
                    pendingName = "User-${phone.takeLast(4)}"
                    pendingId = 100010
                    step = AuthStep.PROFILE_SETUP
                },
            )

            AuthStep.EMAIL_LOGIN -> EmailLoginView(
                isRtl = isRtl,
                onBack = { step = AuthStep.HUB },
                onSuccess = { name, id, coins -> onAuthenticated(name, id, coins) },
            )

            AuthStep.PROFILE_SETUP -> ProfileSetupView(
                isRtl = isRtl,
                defaultName = pendingName,
                onComplete = { finalName -> onAuthenticated(finalName, pendingId, 10150L) },
            )
        }
    }
}

@Composable
private fun SheikhGuideView(
    isRtl: Boolean,
    onToggleRtl: () -> Unit,
    onFinish: () -> Unit,
) {
    val tips = remember(isRtl) {
        if (isRtl) listOf(
            Triple("غرف الصوت الملكية", "20 مقعداً حياً وصوتاً نقياً وإدارة كاملة للمضيف.", "\"مرحباً يا صديقي! اضغط على أي مقعد من الـ 20 في المجلس للتحدث أو الاستضافة!\""),
            Triple("6 ألعاب داخل الغرفة", "شطرنج، لودو، تحدي المعلومات، تخمين الكلمة، حجر ورقة مقص، وإكس أو.", "\"العب دون أن تفقد الصوت! تحدَّ أصدقاءك في الشطرنج أو اللودو أثناء الدردشة.\""),
            Triple("هدايا VIP ومكافآت يومية", "تأثيرات دخول فاخرة، تصنيفات أسبوعية، ومركز وكالة متكامل.", "\"اجمع النقاط اليومية، ارتقِ لمستوى VIP، وتصدّر قائمة الأفضل!\""),
        ) else listOf(
            Triple("Royal Voice Rooms", "20 live mic seats, host controls & crystal-clear stage audio.", "\"Marhaba, friend! Tap any of the 20 seats in our Majlis to speak, host, or run your own party room!\""),
            Triple("6 Games Inside Rooms", "Chess 1v1, Ludo 2–4P, Quiz Battle, Word Guess, RPS & Tic-Tac-Toe.", "\"Never leave the mic! Challenge anyone to Chess or Ludo right inside the live voice room.\""),
            Triple("VIP Gifts & Daily Rewards", "Grand Falcon entries, animated frames, weekly streaks & leaderboards.", "\"Claim daily coins, unlock VIP perks, and rise to the top of the VoxaPlay podium!\""),
        )
    }
    var tipIndex by remember { mutableStateOf(0) }
    var replayKey by remember { mutableStateOf(0) }
    val (title, subtitle, speech) = tips[tipIndex]

    // Typewriter animation for Sheikh Tariq talking to user
    var typedLength by remember(tipIndex, replayKey, isRtl) { mutableStateOf(0) }
    LaunchedEffect(tipIndex, replayKey, isRtl) {
        typedLength = 0
        while (typedLength < speech.length) {
            delay(22L)
            typedLength += 1
        }
    }

    // Gentle floating bob animation for Sheikh Tariq character
    val infinite = rememberInfiniteTransition(label = "sheikh_bob")
    val bobOffset by infinite.animateFloat(
        initialValue = -5f,
        targetValue = 5f,
        animationSpec = infiniteRepeatable(tween(1700, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "bob_y",
    )
    val barPulse by infinite.animateFloat(
        initialValue = 0.3f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(tween(420), RepeatMode.Reverse),
        label = "eq_bar",
    )

    Column(
        modifier = Modifier.fillMaxSize().padding(18.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        // Top progress + AR/EN + Skip
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                repeat(tips.size) { i ->
                    Box(
                        modifier = Modifier
                            .height(5.dp)
                            .width(if (i == tipIndex) 32.dp else 18.dp)
                            .clip(CircleShape)
                            .background(if (i <= tipIndex) VoxaColors.AccentGoldBright else VoxaColors.BorderSubtle),
                    )
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Surface(
                    shape = CircleShape,
                    color = VoxaColors.SurfaceCardAlt,
                    modifier = Modifier.clickable { onToggleRtl() },
                ) {
                    Text(if (isRtl) "EN" else "AR / EN", modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp), fontSize = 11.sp, color = VoxaColors.AccentGoldBright, fontWeight = FontWeight.Bold)
                }
                TextButton(onClick = onFinish) {
                    Text(if (isRtl) "تخطي" else "Skip", color = VoxaColors.TextSecondary, fontSize = 12.sp)
                }
            }
        }

        // Hero Majlis Banner Artwork
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(210.dp)
                .clip(RoundedCornerShape(22.dp))
                .border(1.dp, Color(0x55F59E0B), RoundedCornerShape(22.dp)),
        ) {
            Image(
                painter = painterResource(
                    id = when (tipIndex) {
                        0 -> R.drawable.hero_royal_majlis
                        1 -> R.drawable.cover_chess
                        else -> R.drawable.cover_vip_majlis
                    },
                ),
                contentDescription = title,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Brush.verticalGradient(listOf(Color(0x220A0D18), Color(0xDD0A0D18)))),
            )
            Column(modifier = Modifier.align(Alignment.BottomStart).padding(16.dp)) {
                Surface(shape = CircleShape, color = VoxaColors.AccentGold) {
                    Text(
                        text = if (isRtl) "مجلس 20 مقعداً" else "20-Seat Live Majlis",
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp),
                        fontSize = 10.sp,
                        color = Color(0xFF0F172A),
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
                Spacer(Modifier.height(6.dp))
                Text(title, fontSize = 22.sp, fontWeight = FontWeight.ExtraBold, color = Color.White)
                Text(subtitle, fontSize = 12.sp, color = Color(0xFFE2E8F0))
            }
        }

        // Sheikh Tariq Talking Guide Card (Clash Royale Style matching screenshot 00A!)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(22.dp))
                .background(Color(0xEE131B2E))
                .border(1.dp, Color(0x66F59E0B), RoundedCornerShape(22.dp))
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(modifier = Modifier.size(8.dp).clip(CircleShape).background(VoxaColors.AccentEmerald))
                    Text("Sheikh Tariq", fontWeight = FontWeight.ExtraBold, fontSize = 12.sp, color = VoxaColors.AccentEmerald)
                    // Animated equalizer bars
                    Row(
                        verticalAlignment = Alignment.Bottom,
                        horizontalArrangement = Arrangement.spacedBy(2.dp),
                        modifier = Modifier.clickable { replayKey += 1 },
                    ) {
                        Box(Modifier.width(3.dp).height((6 + 8 * barPulse).dp).background(VoxaColors.AccentGoldBright, CircleShape))
                        Box(Modifier.width(3.dp).height((12 - 5 * barPulse).dp).background(VoxaColors.AccentGoldBright, CircleShape))
                        Box(Modifier.width(3.dp).height((5 + 9 * barPulse).dp).background(VoxaColors.AccentGoldBright, CircleShape))
                        Text(if (isRtl) " إعادة" else " Replay", fontSize = 10.sp, color = VoxaColors.AccentGoldBright, fontWeight = FontWeight.Bold)
                    }
                }
                Text(
                    text = speech.take(typedLength),
                    fontSize = 13.sp,
                    lineHeight = 19.sp,
                    fontWeight = FontWeight.Medium,
                    color = Color.White,
                    minLines = 3,
                )
            }
            Image(
                painter = painterResource(id = R.drawable.sheikh_tariq_guide),
                contentDescription = "Sheikh Tariq Guide",
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .size(104.dp)
                    .offset(y = bobOffset.dp)
                    .clip(RoundedCornerShape(18.dp))
                    .border(1.5.dp, Color(0x88F59E0B), RoundedCornerShape(18.dp)),
            )
        }

        // Bottom Back / Next Tip buttons
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            OutlinedButton(
                onClick = { if (tipIndex > 0) tipIndex -= 1 },
                enabled = tipIndex > 0,
                modifier = Modifier.height(50.dp),
                shape = CircleShape,
            ) {
                Text(if (isRtl) "السابق" else "Back")
            }
            Box(
                modifier = Modifier
                    .weight(1f)
                    .height(50.dp)
                    .clip(CircleShape)
                    .background(Brush.horizontalGradient(listOf(VoxaColors.AccentGold, VoxaColors.AccentGoldBright)))
                    .clickable {
                        if (tipIndex < tips.lastIndex) tipIndex += 1 else onFinish()
                    },
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = if (tipIndex < tips.lastIndex)
                        (if (isRtl) "النصيحة التالية ←" else "Next Tip →")
                    else
                        (if (isRtl) "ابدأ الآن" else "Start Playing →"),
                    color = Color(0xFF0F172A),
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 15.sp,
                )
            }
        }
    }
}

@Composable
private fun LoginHubView(
    isRtl: Boolean,
    onToggleRtl: () -> Unit,
    onGoogle: () -> Unit,
    onPhone: () -> Unit,
    onEmail: () -> Unit,
    onQuickDemo: (String, Int, Long) -> Unit,
) {
    Column(
        modifier = Modifier.fillMaxSize().padding(20.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
            TextButton(onClick = onToggleRtl) {
                Text(if (isRtl) "EN" else "AR / EN", color = VoxaColors.AccentGoldBright, fontWeight = FontWeight.Bold)
            }
        }

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(220.dp)
                .clip(RoundedCornerShape(22.dp))
                .border(1.dp, Color(0x446366F1), RoundedCornerShape(22.dp)),
        ) {
            Image(
                painter = painterResource(id = R.drawable.hero_royal_majlis),
                contentDescription = "VoxaPlay Hero",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )
            Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color(0x220A0D18), Color(0xEE0A0D18)))))
            Column(modifier = Modifier.align(Alignment.BottomStart).padding(18.dp)) {
                Text(
                    text = if (isRtl) "تحدث، العب واربح معاً" else "Talk, Play &\nWin Together",
                    fontSize = 28.sp,
                    lineHeight = 32.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = Color.White,
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = if (isRtl) "20 مقعد صوتي • 6 ألعاب • هدايا فاخرة" else "20 Mic Seats • 6 Games • Animated Gifts",
                    color = Color(0xFFE2E8F0),
                    fontSize = 12.sp,
                )
            }
        }

        VoxaCard(cornerRadius = 22.dp) {
            Button(
                onClick = onGoogle,
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color(0xFF0F172A)),
            ) {
                Icon(Icons.Rounded.AccountCircle, contentDescription = null, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(8.dp))
                Text(if (isRtl) "المتابعة باستخدام Google" else "Continue with Google", fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(10.dp))
            Button(
                onClick = onPhone,
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(containerColor = VoxaColors.PrimaryViolet),
            ) {
                Icon(Icons.Rounded.PhoneAndroid, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text(if (isRtl) "المتابعة برقم الهاتف" else "Continue with Phone OTP", fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(10.dp))
            OutlinedButton(
                onClick = onEmail,
                modifier = Modifier.fillMaxWidth().height(46.dp),
                shape = CircleShape,
            ) {
                Icon(Icons.Rounded.Email, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text(if (isRtl) "البريد الإلكتروني وكلمة المرور" else "Email & Password")
            }
            Spacer(Modifier.height(10.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = { onQuickDemo("Tariq Al-Mansoor", 100001, 24850L) }, modifier = Modifier.weight(1f), shape = CircleShape) {
                    Text("Host Account", fontSize = 11.sp, color = VoxaColors.AccentGoldBright)
                }
                OutlinedButton(onClick = { onQuickDemo("Layla Al-Harbi", 100002, 8500L) }, modifier = Modifier.weight(1f), shape = CircleShape) {
                    Text("Player Account", fontSize = 11.sp, color = VoxaColors.AccentEmerald)
                }
            }
        }
    }
}

@Composable
private fun PhoneOtpView(isRtl: Boolean, onBack: () -> Unit, onVerified: (String) -> Unit) {
    var phone by remember { mutableStateOf("50 842 1930") }
    var otp by remember { mutableStateOf("592047") }
    var error by remember { mutableStateOf<String?>(null) }

    Column(modifier = Modifier.fillMaxSize().padding(22.dp), verticalArrangement = Arrangement.SpaceBetween) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            TextButton(onClick = onBack) { Text(if (isRtl) "رجوع →" else "← Back") }
            Text(if (isRtl) "تحقق من رقم الهاتف" else "Verify Mobile Number", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            VoxaCard {
                Text(if (isRtl) "الدولة والرقم" else "Country & Number", fontSize = 12.sp, color = VoxaColors.TextSecondary)
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Surface(shape = RoundedCornerShape(10.dp), color = VoxaColors.SurfaceCardAlt) {
                        Text("+971 UAE", modifier = Modifier.padding(horizontal = 12.dp, vertical = 14.dp), fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    }
                    OutlinedTextField(value = phone, onValueChange = { phone = it }, singleLine = true, modifier = Modifier.weight(1f))
                }
            }
            VoxaCard {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(if (isRtl) "رمز التحقق (6 أرقام)" else "6-Digit OTP Code", fontSize = 12.sp, color = VoxaColors.TextSecondary)
                    Text(if (isRtl) "إعادة الإرسال" else "Resend Code", fontSize = 12.sp, color = VoxaColors.AccentEmerald, fontWeight = FontWeight.SemiBold)
                }
                Spacer(Modifier.height(10.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (i in 0..5) {
                        val ch = otp.getOrNull(i)?.toString() ?: ""
                        Box(
                            modifier = Modifier.weight(1f).height(48.dp).clip(RoundedCornerShape(12.dp)).background(VoxaColors.SurfaceCardAlt)
                                .border(1.dp, if (ch.isNotEmpty()) VoxaColors.PrimaryViolet else VoxaColors.BorderSubtle, RoundedCornerShape(12.dp)),
                            contentAlignment = Alignment.Center,
                        ) { Text(ch, fontSize = 18.sp, fontWeight = FontWeight.Bold) }
                    }
                }
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(value = otp, onValueChange = { otp = it.filter { c -> c.isDigit() }.take(6) }, singleLine = true, modifier = Modifier.fillMaxWidth())
            }
            error?.let { Text(it, color = VoxaColors.AccentDanger, fontSize = 12.sp) }
        }
        Button(
            onClick = { if (otp.length == 6) onVerified("+971$phone") else error = "Enter 6 digits" },
            modifier = Modifier.fillMaxWidth().height(52.dp),
            shape = CircleShape,
        ) { Text(if (isRtl) "تحقق ومتابعة" else "Verify & Continue", fontWeight = FontWeight.Bold) }
    }
}

@Composable
private fun EmailLoginView(isRtl: Boolean, onBack: () -> Unit, onSuccess: (String, Int, Long) -> Unit) {
    var email by remember { mutableStateOf("host@demo.local") }
    var password by remember { mutableStateOf("DemoPass123!") }
    var error by remember { mutableStateOf<String?>(null) }

    Column(modifier = Modifier.fillMaxSize().padding(22.dp), verticalArrangement = Arrangement.Center) {
        TextButton(onClick = onBack) { Text(if (isRtl) "رجوع →" else "← Back") }
        Spacer(Modifier.height(8.dp))
        Text(if (isRtl) "تسجيل الدخول بالبريد" else "Email Sign In", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(14.dp))
        VoxaCard {
            OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(value = password, onValueChange = { password = it }, label = { Text("Password") }, visualTransformation = PasswordVisualTransformation(), singleLine = true, modifier = Modifier.fillMaxWidth())
            error?.let { Text(it, color = VoxaColors.AccentDanger, fontSize = 12.sp, modifier = Modifier.padding(top = 6.dp)) }
            Spacer(Modifier.height(14.dp))
            Button(
                onClick = {
                    when {
                        email.trim().equals("host@demo.local", true) && password == "DemoPass123!" -> onSuccess("Tariq Al-Mansoor", 100001, 24850L)
                        email.trim().equals("layla@demo.local", true) && password == "DemoPass123!" -> onSuccess("Layla Al-Harbi", 100002, 8500L)
                        else -> error = "Use host@demo.local or layla@demo.local / DemoPass123!"
                    }
                },
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = CircleShape,
            ) { Text(if (isRtl) "دخول" else "Sign In", fontWeight = FontWeight.Bold) }
        }
    }
}

@Composable
private fun ProfileSetupView(isRtl: Boolean, defaultName: String, onComplete: (String) -> Unit) {
    var nickname by remember { mutableStateOf(defaultName) }
    var gender by remember { mutableStateOf("Male") }
    Column(modifier = Modifier.fillMaxSize().padding(22.dp), verticalArrangement = Arrangement.SpaceBetween) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Surface(shape = CircleShape, color = Color(0x28F59E0B)) {
                Text(if (isRtl) "الخطوة 2 من 2" else "Step 2 of 2", modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp), fontSize = 11.sp, color = VoxaColors.AccentGoldBright)
            }
            Text(if (isRtl) "مرحباً بك في VoxaPlay!" else "Welcome to VoxaPlay!", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            Image(
                painter = painterResource(id = R.drawable.sheikh_tariq_guide),
                contentDescription = "Avatar",
                contentScale = ContentScale.Crop,
                modifier = Modifier.size(86.dp).clip(CircleShape).border(2.dp, VoxaColors.AccentGoldBright, CircleShape),
            )
            VoxaCard(modifier = Modifier.fillMaxWidth()) {
                OutlinedTextField(value = nickname, onValueChange = { nickname = it }, label = { Text(if (isRtl) "الاسم المستعار" else "Nickname") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(10.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("Male", "Female").forEach { g ->
                        Button(
                            onClick = { gender = g },
                            modifier = Modifier.weight(1f),
                            shape = CircleShape,
                            colors = ButtonDefaults.buttonColors(containerColor = if (gender == g) VoxaColors.PrimaryViolet else VoxaColors.SurfaceCardAlt),
                        ) { Text(g) }
                    }
                }
            }
        }
        Box(
            modifier = Modifier.fillMaxWidth().height(52.dp).clip(CircleShape)
                .background(Brush.horizontalGradient(listOf(VoxaColors.AccentGold, VoxaColors.AccentGoldBright)))
                .clickable { onComplete(nickname.ifBlank { "Player" }) },
            contentAlignment = Alignment.Center,
        ) {
            Text(if (isRtl) "إكمال واستلام +150 عملة" else "Complete & Claim +150 Coins", color = Color(0xFF0F172A), fontWeight = FontWeight.ExtraBold)
        }
    }
}
