import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { UserRepository, UserSessionRepository } from '@db/repositories';
import { UserStatus } from '@db/enums';
import { EventName, UserInviteAcceptedEvent } from '@boilerplate/core';
import { AppEventEmitter } from '@modules/events/services/event-emitter.service';
import { AcceptInviteCommand } from './accept-invite.command';
import { AuthService } from '@modules/auth/services/auth.service';

@Injectable()
export class AcceptInvite {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly authService: AuthService,
    private readonly eventEmitter: AppEventEmitter,
    private readonly userSessionRepository: UserSessionRepository,
  ) {}

  async execute(command: AcceptInviteCommand) {
    // Find user by invite token
    const user = await this.userRepository.findByInviteToken(
      command.inviteToken,
    );

    if (!user) {
      throw new NotFoundException('Invalid invitation token');
    }

    // Check if invitation has expired
    if (user.inviteExpires && user.inviteExpires < new Date()) {
      throw new BadRequestException('Invitation has expired');
    }

    // Check if already onboarded
    if (user.onboarded) {
      throw new BadRequestException('User has already completed onboarding');
    }

    // Hash password
    const hashedPassword = await this.authService.hashPassword(
      command.password,
    );

    // Update user - complete onboarding
    user.password = hashedPassword;
    user.firstName = command.firstName || user.firstName;
    user.lastName = command.lastName || user.lastName;
    user.status = UserStatus.ACTIVE;
    user.isActive = true;
    user.onboarded = true;
    user.inviteToken = null;
    user.inviteExpires = null;

    await this.userRepository.save(user);

    this.eventEmitter.emit<UserInviteAcceptedEvent>({
      eventName: EventName.USER_INVITE_ACCEPTED,
      timestamp: new Date(),
      userId: user.id,
      organizationId: user.organizationId,
      triggeredBy: user.id,
    });

    const signedIn = await this.userRepository.findOne({
      where: { id: user.id },
      relations: { role: true, organization: true },
    });
    if (!signedIn) {
      throw new NotFoundException('User not found');
    }

    const accessToken = this.authService.generateAccessToken(
      signedIn,
      signedIn.role?.permissions ?? [],
    );
    const { token: refreshToken, jti } =
      this.authService.generateRefreshToken(signedIn);

    await this.userSessionRepository.createSession({
      userId: signedIn.id,
      organizationId: signedIn.organizationId,
      jti,
      expiresAt: this.authService.getRefreshTokenExpiry(),
      userAgent: command.userAgent ?? null,
      ipAddress: command.ipAddress ?? null,
    });

    return {
      accessToken,
      refreshToken,
      isSystemOrg: signedIn.organization?.isSystemOrg ?? false,
    };
  }
}
