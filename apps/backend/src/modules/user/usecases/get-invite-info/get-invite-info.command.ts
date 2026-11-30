import { BaseCommand } from '@boilerplate/core';
import { IsNotEmpty, IsString } from 'class-validator';

export class GetInviteInfoCommand extends BaseCommand {
  @IsString()
  @IsNotEmpty()
  inviteToken!: string;
}
