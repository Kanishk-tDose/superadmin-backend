
import { prisma } from '../prisma.js'
import { hashPassword } from '../utils/password.js'

export const SuperAdminService = {
  async log(actorId, action, target, metadata = {}) {
    return prisma.auditLog.create({ data: { actorType: 'SUPERADMIN', actorId, action, target, metadata } })
  },

  // Auth
  async findAdminByEmail(email) {
    return prisma.superAdminUser.findUnique({ where: { email } })
  },

  // Clinics
  async createClinic(adminId, data) {
    const { name, country, contactEmail, contactPhone, createDefaultClinicAdmin } = data

    const clinic = await prisma.clinic.create({ data: { name, country, contactEmail, contactPhone } })

    // Assign default modules where Module.isDefault = true
    const defaults = await prisma.module.findMany({ where: { isDefault: true, status: 'active' } })
    if (defaults.length) {
      await prisma.clinicModule.createMany({
        data: defaults.map(m => ({ clinicId: clinic.id, moduleId: m.id })),
        skipDuplicates: true,
      })
    }

    // Create default role: Clinic Admin
    const clinicAdminRole = await prisma.clinicRole.create({
      data: { clinicId: clinic.id, name: 'Clinic Admin' },
    })

    // Optional: default clinic admin user
    let clinicAdminUser = null
    if (createDefaultClinicAdmin?.email && createDefaultClinicAdmin?.password) {
      clinicAdminUser = await prisma.clinicUser.create({
        data: {
          clinicId: clinic.id,
          email: createDefaultClinicAdmin.email,
          password: await hashPassword(createDefaultClinicAdmin.password),
          name: createDefaultClinicAdmin.name || 'Clinic Admin',
          roleId: clinicAdminRole.id,
        },
      })
    }

    await this.log(adminId, 'CLINIC_CREATE', clinic.id, { name })

    return { clinic, clinicAdminRole, clinicAdminUser }
  },

  async listClinics(filter = {}) {
    const { status, q } = filter
    return prisma.clinic.findMany({
      where: {
        status: status || undefined,
        OR: q
          ? [
              { name: { contains: q, mode: 'insensitive' } },
              { country: { contains: q, mode: 'insensitive' } },
              { contactEmail: { contains: q, mode: 'insensitive' } },
            ]
          : undefined,
      },
      orderBy: { createdAt: 'desc' },
    })
  },

  async getClinic(id) {
    return prisma.clinic.findUnique({
      where: { id },
      include: {
        modules: { include: { module: true } },
        roles: true,
        users: { select: { id: true, email: true, name: true, roleId: true, createdAt: true } },
      },
    })
  },

  async updateClinic(adminId, id, data) {
    const clinic = await prisma.clinic.update({ where: { id }, data })
    await this.log(adminId, 'CLINIC_UPDATE', id, data)
    return clinic
  },

  async setClinicStatus(adminId, id, status) {
    const clinic = await prisma.clinic.update({ where: { id }, data: { status } })
    await this.log(adminId, 'CLINIC_STATUS', id, { status })
    return clinic
  },

  // Modules
  async createModule(adminId, data) {
    const mod = await prisma.module.create({ data })
    await this.log(adminId, 'MODULE_CREATE', mod.id, { name: mod.name })
    return mod
  },

  async listModules() {
    return prisma.module.findMany({ orderBy: { name: 'asc' } })
  },

  async getModule(id) {
    return prisma.module.findUnique({ where: { id } })
  },

  async updateModule(adminId, id, data) {
    const mod = await prisma.module.update({ where: { id }, data })
    await this.log(adminId, 'MODULE_UPDATE', id, data)
    return mod
  },

  async softDeleteModule(adminId, id) {
    const mod = await prisma.module.update({ where: { id }, data: { status: 'inactive' } })
    await this.log(adminId, 'MODULE_DELETE', id, {})
    return mod
  },

  // Assignments
  async assignModulesToClinic(adminId, clinicId, moduleIds = []) {
    const payload = moduleIds.map(mId => ({ clinicId, moduleId: mId }))
    await prisma.clinicModule.createMany({ data: payload, skipDuplicates: true })
    await this.log(adminId, 'CLINIC_MODULE_ASSIGN', clinicId, { moduleIds })
    return prisma.clinic.findUnique({ where: { id: clinicId }, include: { modules: { include: { module: true } } } })
  },

  async removeModuleFromClinic(adminId, clinicId, moduleId) {
    await prisma.clinicModule.delete({ where: { clinicId_moduleId: { clinicId, moduleId } } })
    await this.log(adminId, 'CLINIC_MODULE_REMOVE', clinicId, { moduleId })
    return { ok: true }
  },

  // Audit
  async listAuditLogs(limit = 50) {
    return prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: limit })
  },
}
