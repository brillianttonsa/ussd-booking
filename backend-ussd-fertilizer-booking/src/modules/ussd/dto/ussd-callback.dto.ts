import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, MaxLength } from 'class-validator';

/** Request format used by Africa's Talking (form fields). */
export class UssdCallbackDto {
  @ApiProperty({ example: 'demo-session-1' })
  @IsString()
  @Length(1, 160)
  sessionId: string;

  @ApiProperty({ example: '+255754000111' })
  @IsString()
  @MaxLength(30)
  phoneNumber: string;

  @ApiProperty({
    example: '',
    description:
      'All answers so far joined with "*". Empty on the first request.',
  })
  @IsString()
  @MaxLength(2000)
  text: string;
}
