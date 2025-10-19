const { MongoClient } = require('mongodb')
const bcrypt = require('bcrypt')
require('dotenv').config()

const uri = process.env.MONGOS_URI || 'mongodb://localhost:27017'

// Helper function to generate random date
function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
}

async function seedData() {
  const client = new MongoClient(uri)

  try {
    await client.connect()
    console.log('✅ Connected to MongoDB')

    const db = client.db('enterprise')

    // Clear existing data
    console.log('\n🗑️  Clearing existing data...')
    await db.collection('organizations').deleteMany({})
    await db.collection('users').deleteMany({})
    await db.collection('projects').deleteMany({})
    await db.collection('tasks').deleteMany({})
    await db.collection('auditLogs').deleteMany({})
    console.log('✅ Existing data cleared')

    // 1. Create Organizations
    console.log('\n🏢 Creating organizations...')
    const organizations = []
    const plans = ['free', 'pro', 'enterprise']
    const statuses = ['active', 'trial', 'suspended']

    for (let i = 1; i <= 100; i++) {
      organizations.push({
        orgId: `org_${String(i).padStart(3, '0')}`,
        name: `Organization ${i}`,
        plan: plans[i % 3],
        status: i % 20 === 0 ? 'suspended' : (i % 10 === 0 ? 'trial' : 'active'),
        settings: {
          maxUsers: plans[i % 3] === 'free' ? 10 : (plans[i % 3] === 'pro' ? 100 : 1000),
          features: plans[i % 3] === 'enterprise' ? ['analytics', 'api', 'sso'] : ['analytics']
        },
        stats: {
          userCount: 0,
          projectCount: 0,
          taskCount: 0,
          storageUsed: 0
        },
        createdAt: randomDate(new Date(2023, 0, 1), new Date()),
        updatedAt: new Date()
      })
    }

    await db.collection('organizations').insertMany(organizations)
    console.log(`✅ Created ${organizations.length} organizations`)

    // 2. Create Users
    console.log('\n👥 Creating users...')
    const users = []
    const roles = ['admin', 'manager', 'member', 'viewer']
    const passwordHash = await bcrypt.hash('password123', 10)

    for (const org of organizations) {
      const userCount = Math.floor(Math.random() * 20) + 5  // 5-25 users per org

      for (let i = 1; i <= userCount; i++) {
        users.push({
          orgId: org.orgId,
          userId: `${org.orgId}_user_${i}`,
          email: `user${i}@${org.orgId}.com`,
          passwordHash: passwordHash,
          role: i === 1 ? 'admin' : roles[Math.floor(Math.random() * roles.length)],
          permissions: [],
          profile: {
            firstName: `User${i}`,
            lastName: `${org.name}`,
            avatar: `https://i.pravatar.cc/150?u=${org.orgId}_${i}`
          },
          status: 'active',
          lastLogin: randomDate(new Date(2024, 0, 1), new Date()),
          createdAt: randomDate(org.createdAt, new Date())
        })
      }

      // Update org user count
      await db.collection('organizations').updateOne(
        { orgId: org.orgId },
        { $set: { 'stats.userCount': userCount } }
      )
    }

    await db.collection('users').insertMany(users)
    console.log(`✅ Created ${users.length} users`)

    // 3. Create Projects
    console.log('\n📁 Creating projects...')
    const projects = []
    const projectStatuses = ['planning', 'active', 'on_hold', 'completed', 'cancelled']

    for (const org of organizations) {
      const orgUsers = users.filter(u => u.orgId === org.orgId)
      const projectCount = Math.floor(Math.random() * 10) + 2  // 2-12 projects per org

      for (let i = 1; i <= projectCount; i++) {
        const team = orgUsers
          .sort(() => 0.5 - Math.random())
          .slice(0, Math.floor(Math.random() * 5) + 2)
          .map(u => u.userId)

        const startDate = randomDate(org.createdAt, new Date())
        const endDate = new Date(startDate.getTime() + (90 * 24 * 60 * 60 * 1000))  // 90 days later

        projects.push({
          orgId: org.orgId,
          projectId: `${org.orgId}_proj_${i}`,
          name: `Project ${i}`,
          description: `Description for project ${i}`,
          status: projectStatuses[Math.floor(Math.random() * projectStatuses.length)],
          team: team,
          budget: {
            allocated: Math.floor(Math.random() * 100000) + 10000,
            spent: Math.floor(Math.random() * 50000)
          },
          timeline: {
            startDate: startDate,
            endDate: endDate
          },
          createdBy: orgUsers[0].userId,
          createdAt: startDate,
          updatedAt: new Date()
        })
      }

      // Update org project count
      await db.collection('organizations').updateOne(
        { orgId: org.orgId },
        { $set: { 'stats.projectCount': projectCount } }
      )
    }

    await db.collection('projects').insertMany(projects)
    console.log(`✅ Created ${projects.length} projects`)

    // 4. Create Tasks
    console.log('\n✅ Creating tasks...')
    const tasks = []
    const taskStatuses = ['todo', 'in_progress', 'review', 'done', 'blocked']
    const priorities = ['low', 'medium', 'high', 'critical']

    for (const project of projects) {
      const taskCount = Math.floor(Math.random() * 20) + 5  // 5-25 tasks per project

      for (let i = 1; i <= taskCount; i++) {
        const assignedTo = project.team[Math.floor(Math.random() * project.team.length)]
        const status = taskStatuses[Math.floor(Math.random() * taskStatuses.length)]
        const createdAt = randomDate(project.createdAt, new Date())

        tasks.push({
          orgId: project.orgId,
          projectId: project.projectId,
          taskId: `${project.projectId}_task_${i}`,
          title: `Task ${i} for ${project.name}`,
          description: `Description for task ${i}`,
          assignedTo: assignedTo,
          status: status,
          priority: priorities[Math.floor(Math.random() * priorities.length)],
          dependencies: [],
          dueDate: randomDate(createdAt, project.timeline.endDate),
          completedAt: status === 'done' ? randomDate(createdAt, new Date()) : null,
          createdAt: createdAt,
          updatedAt: new Date()
        })
      }

      // Update org task count
      await db.collection('organizations').updateOne(
        { orgId: project.orgId },
        { $inc: { 'stats.taskCount': taskCount } }
      )
    }

    await db.collection('tasks').insertMany(tasks)
    console.log(`✅ Created ${tasks.length} tasks`)

    // 5. Create Audit Logs
    console.log('\n📝 Creating audit logs...')
    const auditLogs = []
    const actions = [
      'user.create', 'user.update', 'user.delete',
      'project.create', 'project.update', 'project.delete',
      'task.create', 'task.update', 'task.delete'
    ]

    // Sample audit logs (100 per org)
    for (const org of organizations.slice(0, 10)) {  // Only first 10 orgs for demo
      const orgUsers = users.filter(u => u.orgId === org.orgId)

      for (let i = 0; i < 100; i++) {
        const user = orgUsers[Math.floor(Math.random() * orgUsers.length)]
        const action = actions[Math.floor(Math.random() * actions.length)]

        auditLogs.push({
          orgId: org.orgId,
          userId: user.userId,
          action: action,
          resource: action.split('.')[0],
          resourceId: `${org.orgId}_${action.split('.')[0]}_${i}`,
          details: {
            action: action.split('.')[1],
            timestamp: new Date()
          },
          ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          timestamp: randomDate(new Date(2024, 0, 1), new Date())
        })
      }
    }

    if (auditLogs.length > 0) {
      await db.collection('auditLogs').insertMany(auditLogs)
      console.log(`✅ Created ${auditLogs.length} audit logs`)
    }

    // 6. Summary
    console.log('\n' + '='.repeat(60))
    console.log('📊 Data Seeding Summary')
    console.log('='.repeat(60))
    console.log(`Organizations: ${organizations.length}`)
    console.log(`Users:         ${users.length}`)
    console.log(`Projects:      ${projects.length}`)
    console.log(`Tasks:         ${tasks.length}`)
    console.log(`Audit Logs:    ${auditLogs.length}`)
    console.log('='.repeat(60))

    // 7. Sample credentials
    console.log('\n🔑 Sample Login Credentials:')
    console.log('Organization: org_001')
    console.log('Email:        user1@org_001.com')
    console.log('Password:     password123')
    console.log('Role:         admin')

    console.log('\n✅ Data seeding complete!')
    console.log('\nNext step: npm start')

  } catch (error) {
    console.error('❌ Error seeding data:', error)
    process.exit(1)
  } finally {
    await client.close()
  }
}

// Run seeding
seedData()

