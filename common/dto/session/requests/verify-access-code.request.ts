/**
 * @interface VerifyAccessCodeRequestDto
 * @description Request to verify if an access code is valid and if the room has capacity
 */
export interface VerifyAccessCodeRequestDto {
    /**
     * @property Access code to verify
     */
    readonly accessCode: string;
}
