import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { STARTER_QUIZ_BANK, QuizQuestionItem } from '../games/plugins/quiz-battle.plugin';
import { STARTER_WORD_BANK, WordBankEntry } from '../games/plugins/word-guess.plugin';

@Injectable()
export class CmsService {
  readonly roomCategories = [
    { id: 'chat', nameEn: 'Chat', nameAr: 'دردشة' },
    { id: 'games', nameEn: 'Games', nameAr: 'ألعاب' },
    { id: 'music', nameEn: 'Music', nameAr: 'موسيقى' },
    { id: 'vip', nameEn: 'VIP Lounge', nameAr: 'صالة كبار الشخصيات' },
  ];
  readonly announcements = [
    { id: 'ann-1', textEn: 'Welcome! All 6 voice-room games are live.', textAr: 'مرحباً! جميع الألعاب الست متاحة داخل الغرف.' },
  ];
  readonly translations: Record<string, { en: string; ar: string }> = {
    app_name: { en: 'Social Voice & Games', ar: 'منصة الصوت والألعاب' },
    enter_room: { en: 'Enter Voice Room', ar: 'دخول الغرفة الصوتية' },
    games_button: { en: 'Games (6)', ar: 'الألعاب (6)' },
    payments_notice: { en: 'Test coins only (payments enabled at launch)', ar: 'عملات تجريبية فقط' },
  };
  readonly quizBank: QuizQuestionItem[] = [...STARTER_QUIZ_BANK];
  readonly wordBank: WordBankEntry[] = [...STARTER_WORD_BANK];

  addQuizQuestion(item: Omit<QuizQuestionItem, 'id'>) {
    const q: QuizQuestionItem = { id: randomUUID(), ...item };
    this.quizBank.push(q);
    return q;
  }

  addWordEntry(entry: WordBankEntry) {
    const w: WordBankEntry = { ...entry, word: entry.word.trim().toUpperCase() };
    this.wordBank.push(w);
    return w;
  }
}
