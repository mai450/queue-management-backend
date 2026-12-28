
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const services = [
  {
    name: 'Dermatology Consultation',
    description: 'General dermatology consultation and skin assessment.',
    averageDuration: 20,
  },
  {
    name: 'Skin Condition Follow-up',
    description: 'Follow-up appointment for existing skin conditions.',
    averageDuration: 15,
  },
  {
    name: 'Botox Consultation',
    description: 'Consultation for aesthetic botulinum toxin treatments.',
    averageDuration: 20,
  },
  {
    name: 'Filler Consultation',
    description: 'Consultation for aesthetic dermal filler treatments.',
    averageDuration: 25,
  },
  {
    name: 'Skin Rejuvenation',
    description: 'Consultation and session for skin rejuvenation.',
    averageDuration: 30,
  },
  {
    name: 'Laser Hair Removal',
    description: 'Laser hair removal appointment.',
    averageDuration: 30,
  },
  {
    name: 'Laser Follow-up',
    description: 'Follow-up appointment after laser treatment.',
    averageDuration: 15,
  },
  {
    name: 'Deep Skin Cleansing',
    description: 'Professional deep facial cleansing session.',
    averageDuration: 45,
  },
  {
    name: 'Chemical Peeling',
    description: 'Professional chemical peeling appointment.',
    averageDuration: 30,
  },
  {
    name: 'Nutrition Consultation',
    description: 'Personal nutrition and wellness consultation.',
    averageDuration: 30,
  },
];

const branches = [
  {
    name: 'MedAxis - New Cairo',
    address: 'Fifth Settlement, New Cairo, Cairo, Egypt',
  },
  {
    name: 'MedAxis - Alexandria',
    address: 'Smouha, Alexandria, Egypt',
  },
];

async function main() {
  console.log('Starting MedAxis database seeding...');

  for (const branchData of branches) {
    // Find an existing branch to avoid duplicates.
    let branch = await prisma.branch.findFirst({
      where: {
        name: branchData.name,
      },
    });

    if (branch) {
      branch = await prisma.branch.update({
        where: { id: branch.id },
        data: {
          address: branchData.address,
          isActive: true,
        },
      });
    } else {
      branch = await prisma.branch.create({
        data: {
          name: branchData.name,
          address: branchData.address,
          isActive: true,
        },
      });
    }

    console.log(`Branch ready: ${branch.name}`);

    // Create or update services for this branch.
    for (const serviceData of services) {
      const existingService = await prisma.service.findFirst({
        where: {
          name: serviceData.name,
          branchId: branch.id,
        },
      });

      if (existingService) {
        await prisma.service.update({
          where: { id: existingService.id },
          data: {
            description: serviceData.description,
            averageDuration: serviceData.averageDuration,
            isActive: true,
          },
        });
      } else {
        await prisma.service.create({
          data: {
            ...serviceData,
            branchId: branch.id,
            isActive: true,
          },
        });
      }
    }

    console.log(
      `${services.length} services ready for ${branch.name}`,
    );
  }

  console.log('MedAxis seeding completed successfully!');
}

main()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
