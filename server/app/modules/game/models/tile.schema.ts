import { TileDto } from '@common/dtos/game.dto';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { PositionSchema, positionSchema } from './position.schema';

@Schema({ _id: false })
export class Tile implements TileDto {
    @Prop({ required: true, type: positionSchema })
    position: PositionSchema;

    @Prop({ required: true, enum: TileType })
    type: TileType;

    @Prop({ enum: DoorState })
    doorState?: DoorState;
}

export const tileSchema = SchemaFactory.createForClass(Tile);
