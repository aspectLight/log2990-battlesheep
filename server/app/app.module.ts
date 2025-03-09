import { SessionService } from '@app/services/session/session.service';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { GameController } from './controllers/game/game.controller';
import { GameStateGateway } from './gateways/game/game-state.gateway';
import { PlayerGateway } from './gateways/game/player.gateway';
import { SessionGateway } from './gateways/session/session.gateway';
import { Game, gameSchema } from './model/database/game.schema';
import { GameStateService } from './services/game/game-state.service';
import { GameService } from './services/game/game.service';
import { ImageService } from './services/image/image.service';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
        }),
        ServeStaticModule.forRoot({
            rootPath: join(__dirname, '..', '..', 'uploads', 'images'),
            serveRoot: '/uploads/images',
            serveStaticOptions: {
                index: false,
                fallthrough: true,
            },
        }),
        MongooseModule.forRoot(process.env.DATABASE_CONNECTION_STRING),
        MongooseModule.forFeature([{ name: Game.name, schema: gameSchema }]),
    ],
    controllers: [GameController],
    providers: [Logger, GameService, GameStateService, ImageService, SessionService, SessionGateway, GameStateGateway, PlayerGateway],
})
export class AppModule {}
