import { ItemDto } from '@common/dtos/game.dto';
import { ItemType } from '@common/enums/item.enum';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { PositionSchema, positionSchema } from './position.schema';

@Schema({ _id: false })
export class Item implements ItemDto {
    @Prop({ required: true, type: positionSchema })
    position: PositionSchema;

    @Prop({ required: true, enum: ItemType })
    type: ItemType;
}

export const itemSchema = SchemaFactory.createForClass(Item);
