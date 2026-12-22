import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CmsService } from './cms.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { QuizQuestionItem } from '../games/plugins/quiz-battle.plugin';
import { WordBankEntry } from '../games/plugins/word-guess.plugin';

@Controller('cms')
export class CmsController {
  constructor(private readonly cms: CmsService) {}

  @Get('bootstrap')
  bootstrap() {
    return {
      roomCategories: this.cms.roomCategories,
      announcements: this.cms.announcements,
      translations: this.cms.translations,
    };
  }

  @Get('games/quiz-bank')
  listQuizBank() {
    return { questions: this.cms.quizBank };
  }

  @Post('admin/games/quiz-bank')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'moderator')
  addQuiz(@Body() body: Omit<QuizQuestionItem, 'id'>) {
    return this.cms.addQuizQuestion(body);
  }

  @Get('games/word-bank')
  listWordBank() {
    return { words: this.cms.wordBank };
  }

  @Post('admin/games/word-bank')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'moderator')
  addWord(@Body() body: WordBankEntry) {
    return this.cms.addWordEntry(body);
  }
}
