package com.socialgaming.app.model

enum class GameType(val labelEn: String, val labelAr: String, val playersHint: String) {
    TIC_TAC_TOE("Tic-Tac-Toe", "إكس أو", "2P"),
    QUIZ_BATTLE("Quiz Battle", "تحدي المعلومات", "2–8P"),
    WORD_GUESS("Word Guess", "تخمين الكلمة", "2–6P"),
    RPS("Rock Paper Scissors", "حجر ورقة مقص", "2P"),
    CHESS("Chess", "شطرنج", "1v1"),
    LUDO("Ludo", "لودو", "2–4P"),
}

data class MicSeatUi(
    val index: Int,
    val occupantName: String? = null,
    val isLocked: Boolean = false,
    val isMuted: Boolean = false,
    val isSpeaking: Boolean = false,
)

data class ChatMessageUi(
    val sender: String,
    val text: String,
)
