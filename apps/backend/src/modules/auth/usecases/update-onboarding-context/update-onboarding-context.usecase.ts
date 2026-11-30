import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRepository, OrganizationRepository } from '@db/repositories';
import { DEFAULT_ATS_SETTINGS } from '@db/entities';
import { UpdateOnboardingContextCommand } from './update-onboarding-context.command';
import { regionDefaults } from './region-defaults';

@Injectable()
export class UpdateOnboardingContext {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly organizationRepository: OrganizationRepository,
  ) {}

  async execute(
    command: UpdateOnboardingContextCommand,
  ): Promise<{ success: boolean }> {
    const organization = await this.organizationRepository.findOne({
      where: { id: command.organizationId },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    if (command.agencySize) {
      organization.metadata = {
        ...(organization.metadata ?? {}),
        agencySize: command.agencySize,
      };
    }
    if (!organization.atsSettings && (command.country || command.timezone)) {
      organization.atsSettings = {
        ...DEFAULT_ATS_SETTINGS,
        ...regionDefaults(command.country),
        ...(command.timezone ? { timezone: command.timezone } : {}),
      };
    }
    if (!organization.email) {
      const user = await this.userRepository.findOne({
        where: { id: command.userId },
        select: { id: true, email: true },
      });
      if (user?.email) organization.email = user.email;
    }
    const website = command.website?.trim();
    if (website && !organization.website) {
      organization.website = /^https?:\/\//.test(website)
        ? website
        : `https://${website}`;
    }
    const organizationName = command.organizationName?.trim();
    if (organizationName) {
      organization.name = organizationName;
    }
    await this.organizationRepository.save(organization);

    await this.userRepository.update(command.userId, {
      onboarded: true,
      ...(command.phone
        ? {
            phone: command.phone,
            phoneCountryCode: command.phoneCountryCode || 'GB',
          }
        : {}),
    });

    return { success: true };
  }
}
