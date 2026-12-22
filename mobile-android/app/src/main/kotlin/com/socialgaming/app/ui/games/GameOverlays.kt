package com.socialgaming.app.ui.games

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.socialgaming.app.model.GameType
import kotlin.random.Random

@Composable
fun ActiveGameOverlay(
    gameType: GameType,
    isRtl: Boolean,
    onMinimize: () -> Unit,
    onLeaveGame: () -> Unit,
    onSendAction: (payloadJson: String) -> Unit,
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 8.dp, vertical = 4.dp),
        shape = RoundedCornerShape(20.dp),
        color = Color(0xFF141A29),
        tonalElevation = 8.dp,
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = if (isRtl) gameType.labelAr else gameType.labelEn,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                )
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    TextButton(onClick = onMinimize) {
                        Text(if (isRtl) "تصغير" else "Minimize", fontSize = 12.sp)
                    }
                    TextButton(onClick = onLeaveGame) {
                        Text(if (isRtl) "خروج" else "Leave", fontSize = 12.sp, color = Color(0xFFF87171))
                    }
                }
            }
            Spacer(Modifier.height(6.dp))
            when (gameType) {
                GameType.TIC_TAC_TOE -> TicTacToeBoard(isRtl, onSendAction)
                GameType.QUIZ_BATTLE -> QuizBattleOverlay(isRtl, onSendAction)
                GameType.WORD_GUESS -> WordGuessOverlay(isRtl, onSendAction)
                GameType.RPS -> RpsOverlay(isRtl, onSendAction)
                GameType.CHESS -> ChessBoard(isRtl, onSendAction)
                GameType.LUDO -> LudoBoard(isRtl, onSendAction)
            }
        }
    }
}

@Composable
fun TicTacToeBoard(isRtl: Boolean, onSendAction: (String) -> Unit) {
    val cells = remember { mutableStateListOf("", "", "", "", "", "", "", "", "") }
    var turnX by remember { mutableStateOf(true) }
    var result by remember { mutableStateOf<String?>(null) }

    fun checkWinner(): String? {
        val wins = listOf(
            listOf(0, 1, 2), listOf(3, 4, 5), listOf(6, 7, 8),
            listOf(0, 3, 6), listOf(1, 4, 7), listOf(2, 5, 8),
            listOf(0, 4, 8), listOf(2, 4, 6),
        )
        for (l in wins) {
            val a = cells[l[0]]
            if (a.isNotEmpty() && a == cells[l[1]] && a == cells[l[2]]) return "$a wins!"
        }
        return if (cells.none { it.isEmpty() }) "Draw!" else null
    }

    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        Text(
            text = result ?: if (turnX) "Turn: X" else "Turn: O",
            color = if (result != null) Color(0xFF34D399) else Color(0xFF94A3B8),
            fontWeight = FontWeight.SemiBold,
        )
        Spacer(Modifier.height(8.dp))
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            for (r in 0..2) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    for (c in 0..2) {
                        val idx = r * 3 + c
                        Box(
                            modifier = Modifier
                                .size(66.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(Color(0xFF1E263B))
                                .clickable(enabled = result == null && cells[idx].isEmpty()) {
                                    cells[idx] = if (turnX) "X" else "O"
                                    onSendAction("""{"cellIndex":$idx}""")
                                    result = checkWinner()
                                    if (result == null) turnX = !turnX
                                },
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = cells[idx],
                                fontSize = 28.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (cells[idx] == "X") Color(0xFF818CF8) else Color(0xFF34D399),
                            )
                        }
                    }
                }
            }
        }
        if (result != null) {
            Spacer(Modifier.height(8.dp))
            Button(onClick = {
                for (i in 0..8) cells[i] = ""
                turnX = true
                result = null
            }) { Text(if (isRtl) "إعادة اللعب" else "Rematch") }
        }
    }
}

private data class QuizQ(val en: String, val ar: String, val optsEn: List<String>, val optsAr: List<String>, val ans: Int)

@Composable
fun QuizBattleOverlay(isRtl: Boolean, onSendAction: (String) -> Unit) {
    val bank = remember {
        listOf(
            QuizQ("Which planet is known as the Red Planet?", "أي كوكب يُعرف بالكوكب الأحمر؟", listOf("Venus", "Mars", "Jupiter", "Mercury"), listOf("الزهرة", "المريخ", "المشتري", "عطارد"), 1),
            QuizQ("How many squares are on a chessboard?", "كم عدد مربعات الشطرنج؟", listOf("32", "48", "64", "81"), listOf("32", "48", "64", "81"), 2),
            QuizQ("Capital city of Saudi Arabia?", "عاصمة المملكة العربية السعودية؟", listOf("Jeddah", "Dammam", "Riyadh", "Medina"), listOf("جدة", "الدمام", "الرياض", "المدينة"), 2),
            QuizQ("Largest ocean on Earth?", "أكبر محيط على الأرض؟", listOf("Atlantic", "Indian", "Arctic", "Pacific"), listOf("الأطلسي", "الهندي", "المتجمد", "الهادئ"), 3),
        )
    }
    var idx by remember { mutableStateOf(0) }
    var score by remember { mutableStateOf(0) }
    var feedback by remember { mutableStateOf<String?>(null) }

    if (idx >= bank.size) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
            Text(if (isRtl) "النتيجة النهائية: $score" else "Final Score: $score / ${bank.size * 100}", fontWeight = FontWeight.Bold, color = Color(0xFF34D399), fontSize = 18.sp)
            Spacer(Modifier.height(8.dp))
            Button(onClick = { idx = 0; score = 0; feedback = null }) {
                Text(if (isRtl) "العب مرة أخرى" else "Play Again")
            }
        }
        return
    }

    val q = bank[idx]
    val opts = if (isRtl) q.optsAr else q.optsEn
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("Q ${idx + 1}/${bank.size}", color = Color(0xFF94A3B8), fontSize = 12.sp)
            Text("Score: $score", color = Color(0xFFFBBF24), fontWeight = FontWeight.Bold, fontSize = 12.sp)
        }
        Text(if (isRtl) q.ar else q.en, fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
        opts.forEachIndexed { optIdx, label ->
            Button(
                onClick = {
                    onSendAction("""{"roundIndex":$idx,"optionIndex":$optIdx}""")
                    if (optIdx == q.ans) {
                        score += 100
                        feedback = if (isRtl) "إجابة صحيحة! +100" else "Correct! +100"
                    } else {
                        feedback = if (isRtl) "خطأ!" else "Wrong! Answer: ${opts[q.ans]}"
                    }
                    idx += 1
                },
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E263B)),
            ) { Text(label) }
        }
        feedback?.let { Text(it, color = Color(0xFF34D399), fontSize = 12.sp) }
    }
}

@Composable
fun WordGuessOverlay(isRtl: Boolean, onSendAction: (String) -> Unit) {
    val words = remember { listOf("VOICE" to "Used to speak in rooms", "CHESS" to "64-square strategy game", "PLANET" to "Orbits a star") }
    var round by remember { mutableStateOf(0) }
    val (secret, hint) = words[round % words.size]
    val guessed = remember(round) { mutableStateListOf<Char>() }
    var wrong by remember(round) { mutableStateOf(0) }
    var input by remember { mutableStateOf("") }
    val masked = secret.map { if (guessed.contains(it)) it else '_' }.joinToString(" ")
    val solved = !masked.contains('_')
    val failed = wrong >= 6

    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        Text(masked, fontSize = 24.sp, fontWeight = FontWeight.Bold, letterSpacing = 4.sp)
        Text("Hint: $hint  •  Attempts left: ${6 - wrong}", fontSize = 12.sp, color = Color(0xFF94A3B8))
        Spacer(Modifier.height(8.dp))
        if (solved || failed) {
            Text(
                text = if (solved) "Solved: $secret!" else "Out of tries! Word: $secret",
                color = if (solved) Color(0xFF34D399) else Color(0xFFF87171),
                fontWeight = FontWeight.Bold,
            )
            Spacer(Modifier.height(8.dp))
            Button(onClick = { round += 1 }) { Text(if (isRtl) "كلمة جديدة" else "Next Word") }
        } else {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = input,
                    onValueChange = { input = it.uppercase().take(10) },
                    placeholder = { Text(if (isRtl) "حرف أو كلمة" else "Letter or word") },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
                Button(onClick = {
                    val v = input.trim().uppercase()
                    if (v.length == 1) {
                        val ch = v[0]
                        if (!guessed.contains(ch)) {
                            guessed.add(ch)
                            if (!secret.contains(ch)) wrong += 1
                            onSendAction("""{"type":"letter","value":"$ch"}""")
                        }
                    } else if (v.isNotEmpty()) {
                        if (v == secret) {
                            secret.forEach { if (!guessed.contains(it)) guessed.add(it) }
                        } else wrong += 1
                        onSendAction("""{"type":"word","value":"$v"}""")
                    }
                    input = ""
                }) { Text(if (isRtl) "تخمين" else "Guess") }
            }
        }
    }
}

@Composable
fun RpsOverlay(isRtl: Boolean, onSendAction: (String) -> Unit) {
    var myWins by remember { mutableStateOf(0) }
    var oppWins by remember { mutableStateOf(0) }
    var lastText by remember { mutableStateOf("Best of 3 — Pick your move!") }
    val keys = listOf("rock" to "Rock ✊", "paper" to "Paper ✋", "scissors" to "Scissors ✌")

    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        Text("You $myWins  —  $oppWins Opponent", fontWeight = FontWeight.Bold, color = Color(0xFFFBBF24))
        Text(lastText, fontSize = 12.sp, color = Color(0xFF94A3B8), textAlign = TextAlign.Center)
        Spacer(Modifier.height(10.dp))
        if (myWins >= 2 || oppWins >= 2) {
            Text(
                if (myWins >= 2) "You won the match!" else "Opponent won the match!",
                color = if (myWins >= 2) Color(0xFF34D399) else Color(0xFFF87171),
                fontWeight = FontWeight.Bold,
            )
            Spacer(Modifier.height(6.dp))
            Button(onClick = { myWins = 0; oppWins = 0; lastText = "Rematch started!" }) {
                Text(if (isRtl) "إعادة اللعب" else "Rematch")
            }
        } else {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                keys.forEach { (k, label) ->
                    Button(
                        onClick = {
                            onSendAction("""{"round":${myWins + oppWins + 1},"choice":"$k"}""")
                            val opp = listOf("rock", "paper", "scissors").random()
                            if (k == opp) {
                                lastText = "Draw! Both picked $k"
                            } else if ((k == "rock" && opp == "scissors") || (k == "paper" && opp == "rock") || (k == "scissors" && opp == "paper")) {
                                myWins += 1
                                lastText = "You win round! $k beats $opp"
                            } else {
                                oppWins += 1
                                lastText = "Opponent wins round! $opp beats $k"
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E263B)),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                    ) { Text(label, fontSize = 12.sp) }
                }
            }
        }
    }
}

private fun initialChessBoard(): Map<String, String> = mapOf(
    "a8" to "♜", "b8" to "♞", "c8" to "♝", "d8" to "♛", "e8" to "♚", "f8" to "♝", "g8" to "♞", "h8" to "♜",
    "a7" to "♟", "b7" to "♟", "c7" to "♟", "d7" to "♟", "e7" to "♟", "f7" to "♟", "g7" to "♟", "h7" to "♟",
    "a2" to "♙", "b2" to "♙", "c2" to "♙", "d2" to "♙", "e2" to "♙", "f2" to "♙", "g2" to "♙", "h2" to "♙",
    "a1" to "♖", "b1" to "♘", "c1" to "♗", "d1" to "♕", "e1" to "♔", "f1" to "♗", "g1" to "♘", "h1" to "♖",
)

@Composable
fun ChessBoard(isRtl: Boolean, onSendAction: (String) -> Unit) {
    val board = remember { mutableStateMapOf<String, String>().apply { putAll(initialChessBoard()) } }
    var selected by remember { mutableStateOf<String?>(null) }
    var whiteTurn by remember { mutableStateOf(true) }
    var status by remember { mutableStateOf("White to move • 1v1") }

    val whitePieces = setOf("♙", "♖", "♘", "♗", "♕", "♔")

    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        Text(status, fontSize = 12.sp, color = Color(0xFF94A3B8), fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.height(6.dp))
        Column(modifier = Modifier.border(1.dp, Color(0xFF334155))) {
            for (rank in 8 downTo 1) {
                Row {
                    for (fileIdx in 0..7) {
                        val sq = "${'a' + fileIdx}$rank"
                        val isLight = (rank + fileIdx) % 2 == 0
                        val piece = board[sq]
                        Box(
                            modifier = Modifier
                                .size(37.dp)
                                .background(
                                    when {
                                        selected == sq -> Color(0xFFF59E0B)
                                        isLight -> Color(0xFFE2E8F0)
                                        else -> Color(0xFF475569)
                                    },
                                )
                                .clickable {
                                    if (selected == null) {
                                        if (piece != null) {
                                            val isW = piece in whitePieces
                                            if (isW == whiteTurn) selected = sq
                                        }
                                    } else if (selected == sq) {
                                        selected = null
                                    } else {
                                        val moving = board[selected!!]
                                        val target = board[sq]
                                        val sameSide = target != null && ((moving in whitePieces) == (target in whitePieces))
                                        if (!sameSide && moving != null) {
                                            board.remove(selected!!)
                                            board[sq] = moving
                                            onSendAction("""{"from":"$selected","to":"$sq"}""")
                                            if (target == "♚" || target == "♔") {
                                                status = if (whiteTurn) "Checkmate! White wins" else "Checkmate! Black wins"
                                            } else {
                                                whiteTurn = !whiteTurn
                                                status = if (whiteTurn) "White to move • $selected→$sq" else "Black to move • $selected→$sq"
                                            }
                                        }
                                        selected = null
                                    }
                                },
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(piece ?: "", fontSize = 22.sp, color = Color(0xFF0F172A))
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = {
                onSendAction("""{"type":"draw_offer"}""")
                status = "Draw offered"
            }) { Text(if (isRtl) "تعادل" else "Offer Draw", fontSize = 11.sp) }
            OutlinedButton(onClick = {
                onSendAction("""{"type":"resign"}""")
                status = if (whiteTurn) "White resigned • Black wins" else "Black resigned • White wins"
            }) { Text(if (isRtl) "استسلام" else "Resign", fontSize = 11.sp, color = Color(0xFFF87171)) }
            OutlinedButton(onClick = {
                board.clear(); board.putAll(initialChessBoard())
                selected = null; whiteTurn = true; status = "White to move • 1v1"
            }) { Text(if (isRtl) "إعادة" else "Reset", fontSize = 11.sp) }
        }
    }
}

@Composable
fun LudoBoard(isRtl: Boolean, onSendAction: (String) -> Unit) {
    var dice by remember { mutableStateOf<Int?>(null) }
    var turnRed by remember { mutableStateOf(true) }
    var redPos by remember { mutableStateOf(-1) }
    var yellowPos by remember { mutableStateOf(-1) }
    var status by remember { mutableStateOf("Red's turn — Roll dice!") }

    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
        Text(status, fontSize = 12.sp, color = Color(0xFF94A3B8), fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.height(6.dp))
        Canvas(
            modifier = Modifier
                .size(200.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(Color(0xFFF8FAFC)),
        ) {
            val cell = size.width / 15f
            val base = cell * 6f
            drawRect(Color(0xFFEF4444), Offset(0f, 0f), Size(base, base))
            drawRect(Color(0xFF22C55E), Offset(size.width - base, 0f), Size(base, base))
            drawRect(Color(0xFF3B82F6), Offset(0f, size.height - base), Size(base, base))
            drawRect(Color(0xFFEAB308), Offset(size.width - base, size.height - base), Size(base, base))
            drawRect(Color(0xFF1E293B), Offset(cell * 6f, cell * 6f), Size(cell * 3f, cell * 3f))

            for (i in 0..15) {
                val p = i * cell
                drawLine(Color(0x330F172A), Offset(p, 0f), Offset(p, size.height), strokeWidth = 1f)
                drawLine(Color(0x330F172A), Offset(0f, p), Offset(size.width, p), strokeWidth = 1f)
            }

            // Moving Red & Yellow 2D tokens along simplified outer ring
            val rCenter = if (redPos < 0) Offset(3f * cell, 3f * cell)
            else Offset(((1 + (redPos % 13)) * cell), (6.5f * cell))
            val yCenter = if (yellowPos < 0) Offset(12f * cell, 12f * cell)
            else Offset(((13 - (yellowPos % 13)) * cell), (8.5f * cell))
            drawCircle(Color(0xFF991B1B), cell * 0.65f, rCenter)
            drawCircle(Color.White, cell * 0.35f, rCenter)
            drawCircle(Color(0xFF854D0E), cell * 0.65f, yCenter)
            drawCircle(Color.White, cell * 0.35f, yCenter)
        }
        Spacer(Modifier.height(8.dp))
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Button(onClick = {
                val rolled = Random.nextInt(1, 7)
                dice = rolled
                onSendAction("""{"type":"roll"}""")
                if (turnRed) {
                    if (redPos == -1 && rolled == 6) {
                        redPos = 0
                        status = "Red rolled 6! Token exited base (bonus turn)"
                    } else if (redPos >= 0) {
                        redPos = (redPos + rolled).coerceAtMost(56)
                        status = if (redPos >= 56) "Red WINS!" else "Red rolled $rolled → step $redPos"
                        if (rolled != 6) turnRed = false
                    } else {
                        status = "Red rolled $rolled (need 6 to exit)"
                        turnRed = false
                    }
                } else {
                    if (yellowPos == -1 && rolled == 6) {
                        yellowPos = 0
                        status = "Yellow rolled 6! Token exited base (bonus turn)"
                    } else if (yellowPos >= 0) {
                        yellowPos = (yellowPos + rolled).coerceAtMost(56)
                        status = if (yellowPos >= 56) "Yellow WINS!" else "Yellow rolled $rolled → step $yellowPos"
                        if (rolled != 6) turnRed = true
                    } else {
                        status = "Yellow rolled $rolled (need 6 to exit)"
                        turnRed = true
                    }
                }
            }) { Text(if (isRtl) "رمي النرد" else "Roll Dice") }
            Text("🎲 ${dice ?: "—"}", fontSize = 18.sp, fontWeight = FontWeight.Bold)
        }
    }
}
