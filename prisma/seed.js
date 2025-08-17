
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
const prisma = new PrismaClient()

async function main() {
  const password = await bcrypt.hash('supersecret', 10)
  const admin = await prisma.superAdminUser.upsert({
    where: { email: 'admin@system.local' },
    update: {},
    create: { email: 'admin@system.local', name: 'Super Admin', password },
  })

  // Seed some global modules
  const modules = [
    { name: 'Dashboard', description: 'Global dashboard', level: 1, isDefault: true, actions: ['view'] },
    { name: 'Patients', description: 'Patient records', level: 1, isDefault: true, actions: ['view','create','edit','delete','export'] },
    { name: 'Appointments', description: 'Manage appointments', level: 1, isDefault: true, actions: ['view','create','edit','delete'] },
    { name: 'Billing', description: 'Billing and payments', level: 1, isDefault: false, actions: ['view','create','edit','delete','export'] },
  ]

  for (const m of modules) {
    await prisma.module.upsert({
      where: { name: m.name },
      update: {},
      create: m,
    })
  }

  console.log('Seeded:', { admin: admin.email, modules: modules.map(m=>m.name) })
}

main().finally(() => prisma.$disconnect())