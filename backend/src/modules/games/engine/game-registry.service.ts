import { Injectable, NotFoundException } from '@nestjs/common';
import { GamePlugin } from './game-plugin.interface';
import { GameMetadata, GameType } from './game-session.types';

export const V1_GAME_CATALOG: GameMetadata[] = [
  {
    gameType: 'tic_tac_toe',
    nameEn: 'Tic-Tac-Toe',
    nameAr: 'إكس أو',
    minPlayers: 2,
    maxPlayers: 2,
    defaultTurnTimeoutSec: 15,
    isEnabled: true,
  },
  {
    gameType: 'quiz_battle',
    nameEn: 'Quiz Battle',
    nameAr: 'تحدي المعلومات',
    minPlayers: 2,
    maxPlayers: 8,
    defaultTurnTimeoutSec: 15,
    isEnabled: true,
  },
  {
    gameType: 'word_guess',
    nameEn: 'Word Guess',
    nameAr: 'تخمين الكلمة',
    minPlayers: 2,
    maxPlayers: 6,
    defaultTurnTimeoutSec: 30,
    isEnabled: true,
  },
  {
    gameType: 'rps',
    nameEn: 'Rock Paper Scissors',
    nameAr: 'حجر ورقة مقص',
    minPlayers: 2,
    maxPlayers: 2,
    defaultTurnTimeoutSec: 10,
    isEnabled: true,
  },
  {
    gameType: 'chess',
    nameEn: 'Chess',
    nameAr: 'شطرنج',
    minPlayers: 2,
    maxPlayers: 2,
    defaultTurnTimeoutSec: 60,
    isEnabled: true,
  },
  {
    gameType: 'ludo',
    nameEn: 'Ludo',
    nameAr: 'لودو',
    minPlayers: 2,
    maxPlayers: 4,
    defaultTurnTimeoutSec: 20,
    isEnabled: true,
  },
];

@Injectable()
export class GameRegistryService {
  private readonly plugins = new Map<GameType, GamePlugin>();

  register(plugin: GamePlugin): void {
    this.plugins.set(plugin.gameType, plugin);
  }

  getPlugin(gameType: GameType): GamePlugin {
    const plugin = this.plugins.get(gameType);
    if (!plugin) {
      throw new NotFoundException(`Game plugin not registered: ${gameType}`);
    }
    return plugin;
  }

  listCatalog(): GameMetadata[] {
    return V1_GAME_CATALOG.map((item) => ({
      ...item,
      isEnabled: item.isEnabled,
    }));
  }
}
