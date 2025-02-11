import { AccessCode, AccessCodeDocument } from '@app/model/database/access-code.schema';
import { ACCESS_CODE_CONFIG } from '@common/constants/access-code-config';
import { TIME_CONFIG } from '@common/constants/time-config';
import { AccessCodeDto } from '@common/dto/session/access-code.dto';
import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron } from '@nestjs/schedule';
import { Model } from 'mongoose';

@Injectable()
export class SessionService implements OnModuleInit {
    constructor(
        @InjectModel(AccessCode.name) private accessCodeModel: Model<AccessCodeDocument>,
        private readonly logger: Logger,
    ) {}

    @Cron(TIME_CONFIG.CRON_EVERY_10_MIN)
    async resetExpiredAccessCodes() {
        const result = await this.accessCodeModel.updateMany(
            { isUsed: true, usedAt: { $lte: new Date(Date.now() - TIME_CONFIG.HOUR_IN_MS) } },
            { isUsed: false, usedAt: null },
        );

        if (result.modifiedCount > 0) {
            this.logger.log(`${result.modifiedCount} expired access codes reset.`);
        }
    }

    async onModuleInit() {
        await this.seedAccessCodes();
    }

    async getAccessCode(): Promise<AccessCodeDto> {
        const accessCodes = await this.accessCodeModel.aggregate([{ $match: { isUsed: false } }, { $sample: { size: 1 } }]).exec();

        if (!accessCodes.length) throw new NotFoundException('No available access-codes');

        const selectedCode = accessCodes[0].code;

        const accessCode: AccessCodeDto = await this.accessCodeModel
            .findOneAndUpdate({ code: selectedCode }, { isUsed: true, usedAt: new Date() }, { new: true, projection: { code: 1, _id: 0 } })
            .lean();

        return accessCode;
    }

    private async seedAccessCodes() {
        const existingCodesCount = await this.accessCodeModel.countDocuments();

        if (existingCodesCount !== ACCESS_CODE_CONFIG.TOTAL_CODES) {
            await this.accessCodeModel.deleteMany({});
            this.logger.warn(`⚠️ Collection reset: Incorrect number of access codes (${existingCodesCount}).`);

            const newCodes = Array.from({ length: ACCESS_CODE_CONFIG.TOTAL_CODES }, (_, i) => ({
                code: ACCESS_CODE_CONFIG.MIN_VALUE + i,
            }));

            await this.accessCodeModel.insertMany(newCodes);
            this.logger.log(`Inserted ${ACCESS_CODE_CONFIG.TOTAL_CODES} new access codes.`);
        }
    }
}
