const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'realtime_chat';

async function seed() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');
    
    const db = client.db(dbName);
    
    // Clear existing data
    console.log('\n🗑️  Clearing existing data...');
    await db.collection('users').deleteMany({});
    await db.collection('rooms').deleteMany({});
    await db.collection('messages').deleteMany({});
    await db.collection('roomMembers').deleteMany({});
    
    // Create users
    console.log('\n👥 Creating users...');
    const passwordHash = await bcrypt.hash('password123', 10);
    
    const users = [
      {
        _id: new ObjectId(),
        username: 'alice',
        email: 'alice@example.com',
        passwordHash,
        profile: {
          displayName: 'Alice Johnson',
          avatar: 'https://i.pravatar.cc/150?img=1',
          status: 'online'
        },
        lastSeen: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new ObjectId(),
        username: 'bob',
        email: 'bob@example.com',
        passwordHash,
        profile: {
          displayName: 'Bob Smith',
          avatar: 'https://i.pravatar.cc/150?img=2',
          status: 'online'
        },
        lastSeen: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new ObjectId(),
        username: 'charlie',
        email: 'charlie@example.com',
        passwordHash,
        profile: {
          displayName: 'Charlie Brown',
          avatar: 'https://i.pravatar.cc/150?img=3',
          status: 'offline'
        },
        lastSeen: new Date(Date.now() - 3600000),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    await db.collection('users').insertMany(users);
    console.log(`   ✅ Created ${users.length} users`);
    
    // Create rooms
    console.log('\n🏠 Creating rooms...');
    const rooms = [
      {
        _id: new ObjectId(),
        name: 'General',
        type: 'group',
        memberIds: [users[0]._id, users[1]._id, users[2]._id],
        adminIds: [users[0]._id],
        settings: {
          isPrivate: false,
          maxMembers: 100
        },
        stats: {
          messagesCount: 0,
          membersCount: 3
        },
        lastMessageAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: new ObjectId(),
        name: 'Alice & Bob',
        type: 'direct',
        memberIds: [users[0]._id, users[1]._id],
        adminIds: [],
        settings: {
          isPrivate: true,
          maxMembers: 2
        },
        stats: {
          messagesCount: 0,
          membersCount: 2
        },
        lastMessageAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
    
    await db.collection('rooms').insertMany(rooms);
    console.log(`   ✅ Created ${rooms.length} rooms`);
    
    // Create room members
    console.log('\n👤 Creating room members...');
    const roomMembers = [
      // General room members
      {
        _id: new ObjectId(),
        roomId: rooms[0]._id,
        userId: users[0]._id,
        role: 'admin',
        joinedAt: new Date(),
        lastReadAt: new Date(),
        unreadCount: 0
      },
      {
        _id: new ObjectId(),
        roomId: rooms[0]._id,
        userId: users[1]._id,
        role: 'member',
        joinedAt: new Date(),
        lastReadAt: new Date(Date.now() - 3600000),
        unreadCount: 2
      },
      {
        _id: new ObjectId(),
        roomId: rooms[0]._id,
        userId: users[2]._id,
        role: 'member',
        joinedAt: new Date(),
        lastReadAt: new Date(Date.now() - 7200000),
        unreadCount: 3
      },
      // Direct room members
      {
        _id: new ObjectId(),
        roomId: rooms[1]._id,
        userId: users[0]._id,
        role: 'member',
        joinedAt: new Date(),
        lastReadAt: new Date(),
        unreadCount: 0
      },
      {
        _id: new ObjectId(),
        roomId: rooms[1]._id,
        userId: users[1]._id,
        role: 'member',
        joinedAt: new Date(),
        lastReadAt: new Date(Date.now() - 1800000),
        unreadCount: 1
      }
    ];
    
    await db.collection('roomMembers').insertMany(roomMembers);
    console.log(`   ✅ Created ${roomMembers.length} room members`);
    
    // Create messages
    console.log('\n💬 Creating messages...');
    const messages = [
      {
        _id: new ObjectId(),
        roomId: rooms[0]._id,
        userId: users[0]._id,
        content: 'Welcome to the General chat room!',
        type: 'text',
        attachments: [],
        replyTo: null,
        isEdited: false,
        isDeleted: false,
        readBy: [
          {
            userId: users[0]._id,
            readAt: new Date()
          }
        ],
        createdAt: new Date(Date.now() - 7200000),
        updatedAt: new Date(Date.now() - 7200000)
      },
      {
        _id: new ObjectId(),
        roomId: rooms[0]._id,
        userId: users[1]._id,
        content: 'Thanks! Happy to be here 😊',
        type: 'text',
        attachments: [],
        replyTo: null,
        isEdited: false,
        isDeleted: false,
        readBy: [
          {
            userId: users[0]._id,
            readAt: new Date()
          },
          {
            userId: users[1]._id,
            readAt: new Date(Date.now() - 3600000)
          }
        ],
        createdAt: new Date(Date.now() - 5400000),
        updatedAt: new Date(Date.now() - 5400000)
      },
      {
        _id: new ObjectId(),
        roomId: rooms[0]._id,
        userId: users[2]._id,
        content: 'Hello everyone! 👋',
        type: 'text',
        attachments: [],
        replyTo: null,
        isEdited: false,
        isDeleted: false,
        readBy: [
          {
            userId: users[0]._id,
            readAt: new Date()
          }
        ],
        createdAt: new Date(Date.now() - 3600000),
        updatedAt: new Date(Date.now() - 3600000)
      },
      {
        _id: new ObjectId(),
        roomId: rooms[1]._id,
        userId: users[0]._id,
        content: 'Hey Bob, how are you?',
        type: 'text',
        attachments: [],
        replyTo: null,
        isEdited: false,
        isDeleted: false,
        readBy: [
          {
            userId: users[0]._id,
            readAt: new Date()
          },
          {
            userId: users[1]._id,
            readAt: new Date(Date.now() - 1800000)
          }
        ],
        createdAt: new Date(Date.now() - 3600000),
        updatedAt: new Date(Date.now() - 3600000)
      },
      {
        _id: new ObjectId(),
        roomId: rooms[1]._id,
        userId: users[1]._id,
        content: "I'm good! Working on the chat app 💻",
        type: 'text',
        attachments: [],
        replyTo: null,
        isEdited: false,
        isDeleted: false,
        readBy: [
          {
            userId: users[0]._id,
            readAt: new Date()
          }
        ],
        createdAt: new Date(Date.now() - 1800000),
        updatedAt: new Date(Date.now() - 1800000)
      }
    ];
    
    await db.collection('messages').insertMany(messages);
    console.log(`   ✅ Created ${messages.length} messages`);
    
    // Update room stats
    console.log('\n📊 Updating room stats...');
    for (const room of rooms) {
      const messagesCount = await db.collection('messages').countDocuments({ roomId: room._id });
      await db.collection('rooms').updateOne(
        { _id: room._id },
        { $set: { 'stats.messagesCount': messagesCount } }
      );
    }
    console.log('   ✅ Room stats updated');
    
    console.log('\n✅ Seed completed successfully!');
    console.log('\n📝 Sample data:');
    console.log(`   Users: ${users.length}`);
    console.log(`   Rooms: ${rooms.length}`);
    console.log(`   Messages: ${messages.length}`);
    console.log(`   Room Members: ${roomMembers.length}`);
    console.log('\n🔐 Login credentials:');
    console.log('   Username: alice | Password: password123');
    console.log('   Username: bob   | Password: password123');
    console.log('   Username: charlie | Password: password123');
    
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seed();

