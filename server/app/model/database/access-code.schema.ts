import { ACCESS_CODE_CONFIG } from '@common/constants/access-code-config';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type AccessCodeDocument = AccessCode & Document;

@Schema()
export class AccessCode {
    @Prop({
        required: true,
        unique: true,
        min: ACCESS_CODE_CONFIG.MIN_VALUE,
        max: ACCESS_CODE_CONFIG.MAX_VALUE,
    })
    code: number;

    @Prop({ default: false })
    isUsed: boolean;

    @Prop({ default: null })
    usedAt: Date | null;
}

export const accessCodeSchema = SchemaFactory.createForClass(AccessCode);
