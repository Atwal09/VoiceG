package com.socialgaming.app.ui.theme

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/**
 * VoxaPlay design tokens derived from the uploaded reference UI.
 * Dark-only midnight obsidian palette with ambient violet/gold depth (no harsh neon).
 */
object VoxaColors {
    val BgTop = Color(0xFF0A0D18)
    val BgMid = Color(0xFF101526)
    val BgBottom = Color(0xFF090C15)
    val SurfaceCard = Color(0xFF151C2E)
    val SurfaceCardAlt = Color(0xFF1B2338)
    val BorderSubtle = Color(0xFF283452)
    val PrimaryViolet = Color(0xFF6366F1)
    val PrimaryIndigo = Color(0xFF8B5CF6)
    val AccentEmerald = Color(0xFF10B981)
    val AccentGold = Color(0xFFF59E0B)
    val AccentGoldBright = Color(0xFFFBBF24)
    val AccentDanger = Color(0xFFF43F5E)
    val TextPrimary = Color(0xFFF8FAFC)
    val TextSecondary = Color(0xFF94A3B8)
    val TextMuted = Color(0xFF64748B)
}

private val SgpColors = darkColorScheme(
    primary = VoxaColors.PrimaryViolet,
    secondary = VoxaColors.AccentEmerald,
    tertiary = VoxaColors.AccentGold,
    background = VoxaColors.BgTop,
    surface = VoxaColors.SurfaceCard,
    surfaceVariant = VoxaColors.SurfaceCardAlt,
    error = VoxaColors.AccentDanger,
    onPrimary = Color.White,
    onBackground = VoxaColors.TextPrimary,
    onSurface = VoxaColors.TextPrimary,
)

@Composable
fun SgpTheme(
    isRtl: Boolean = false,
    content: @Composable () -> Unit,
) {
    CompositionLocalProvider(
        LocalLayoutDirection provides if (isRtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
    ) {
        MaterialTheme(
            colorScheme = SgpColors,
            content = content,
        )
    }
}

/**
 * Ambient midnight starry sky background with soft radial violet/gold glow and subtle waves.
 * Lightweight single Canvas pass — zero GPU blur bloat or FPS impact on budget phones.
 */
@Composable
fun AmbientStarryBackground(
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit,
) {
    val stars = remember {
        listOf(
            Triple(0.12f, 0.08f, 2.2f), Triple(0.28f, 0.14f, 1.4f), Triple(0.55f, 0.06f, 2.0f),
            Triple(0.82f, 0.11f, 2.6f), Triple(0.91f, 0.24f, 1.5f), Triple(0.18f, 0.32f, 1.8f),
            Triple(0.42f, 0.28f, 1.2f), Triple(0.68f, 0.36f, 2.2f), Triple(0.08f, 0.54f, 1.6f),
            Triple(0.76f, 0.58f, 1.4f), Triple(0.31f, 0.72f, 2.0f), Triple(0.88f, 0.76f, 1.8f),
            Triple(0.52f, 0.84f, 1.5f), Triple(0.15f, 0.88f, 2.1f), Triple(0.64f, 0.19f, 1.6f),
        )
    }
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(VoxaColors.BgTop, VoxaColors.BgMid, VoxaColors.BgBottom),
                ),
            ),
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            // Soft ambient radial lighting behind top stage
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color(0x286366F1), Color.Transparent),
                    center = Offset(size.width * 0.5f, size.height * 0.14f),
                    radius = size.width * 0.9f,
                ),
                center = Offset(size.width * 0.5f, size.height * 0.14f),
                radius = size.width * 0.9f,
            )
            // Subtle warm gold ambient accent near bottom horizon
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color(0x16F59E0B), Color.Transparent),
                    center = Offset(size.width * 0.82f, size.height * 0.88f),
                    radius = size.width * 0.7f,
                ),
                center = Offset(size.width * 0.82f, size.height * 0.88f),
                radius = size.width * 0.7f,
            )
            // Twinkling stars
            stars.forEachIndexed { i, (fx, fy, r) ->
                val color = if (i % 3 == 0) Color(0x88FBBF24) else Color(0x66CBD5E1)
                drawCircle(color = color, radius = r, center = Offset(size.width * fx, size.height * fy))
            }
            // Subtle dark horizon wave at bottom
            val wave = Path().apply {
                moveTo(0f, size.height * 0.93f)
                cubicTo(
                    size.width * 0.3f, size.height * 0.89f,
                    size.width * 0.7f, size.height * 0.96f,
                    size.width, size.height * 0.91f,
                )
                lineTo(size.width, size.height)
                lineTo(0f, size.height)
                close()
            }
            drawPath(wave, Color(0x55172038))
        }
        content()
    }
}

/** Smooth glass-layered card used consistently across every screen. */
@Composable
fun VoxaCard(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 16.dp,
    borderColor: Color = VoxaColors.BorderSubtle,
    backgroundColor: Color = VoxaColors.SurfaceCard,
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(cornerRadius))
            .background(backgroundColor)
            .border(1.dp, borderColor, RoundedCornerShape(cornerRadius))
            .padding(14.dp),
        content = content,
    )
}

/** Animated pulsing emerald halo for active microphone speakers. */
@Composable
fun rememberSpeakingPulse(): Float {
    val inf = rememberInfiniteTransition(label = "speaking_pulse")
    val pulse by inf.animateFloat(
        initialValue = 0.45f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(
            animation = tween(750, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "pulse_alpha",
    )
    return pulse
}

/** Smooth animated XP / Level progress bar with violet → emerald gradient. */
@Composable
fun AnimatedXpBar(progress: Float, modifier: Modifier = Modifier) {
    val animated by animateFloatAsState(
        targetValue = progress.coerceIn(0f, 1f),
        animationSpec = tween(durationMillis = 600, easing = FastOutSlowInEasing),
        label = "xp_fill",
    )
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(8.dp)
            .clip(CircleShape)
            .background(Color(0xFF0E1422)),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth(animated)
                .fillMaxHeight()
                .clip(CircleShape)
                .background(
                    Brush.horizontalGradient(
                        listOf(VoxaColors.PrimaryViolet, VoxaColors.AccentEmerald),
                    ),
                ),
        )
    }
}
