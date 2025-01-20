import { GameConfigurationDTO } from './game-configuration.dto';
import { GameMetadataDTO } from './game-metadata.dto';

export interface GameBlueprintDTO {
    gameMetadata: GameMetadataDTO;
    gameConfiguration: GameConfigurationDTO;
    //gameData: GameDataDTO;
}
