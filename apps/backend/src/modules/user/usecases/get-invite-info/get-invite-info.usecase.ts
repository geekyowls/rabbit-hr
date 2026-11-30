import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRepository } from '@db/repositories';
import { GetInviteInfoCommand } from './get-invite-info.command';

@Injectable()
export class GetInviteInfo {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(command: GetInviteInfoCommand) {
    const user = await this.userRepository.findByInviteToken(
      command.inviteToken,
    );
    if (!user || user.onboarded) {
      throw new NotFoundException('This invitation is no longer valid');
    }
    return {
      email: user.email,
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      organizationName: user.organization?.name ?? '',
      expired: !!user.inviteExpires && user.inviteExpires < new Date(),
    };
  }
}
