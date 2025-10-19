const { ObjectId } = require('mongodb');
const { getCollection } = require('../config/database');
const User = require('../models/User');

class UserService {
  /**
   * Create a new user
   */
  async createUser(userData) {
    // Validate
    const validation = User.validate(userData);
    if (!validation.valid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    const collection = getCollection('users');

    // Check if user exists
    const existing = await collection.findOne({
      $or: [
        { username: userData.username },
        { email: userData.email }
      ]
    });

    if (existing) {
      throw new Error('Username or email already exists');
    }

    // Create user
    const user = new User(userData);
    const result = await collection.insertOne(user);

    return { _id: result.insertedId, ...user };
  }

  /**
   * Get user by ID
   */
  async getUserById(id) {
    if (!ObjectId.isValid(id)) {
      throw new Error('Invalid user ID');
    }

    const collection = getCollection('users');
    const user = await collection.findOne({ _id: new ObjectId(id) });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email) {
    const collection = getCollection('users');
    const user = await collection.findOne({ email });

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  }

  /**
   * Update user
   */
  async updateUser(id, updateData) {
    if (!ObjectId.isValid(id)) {
      throw new Error('Invalid user ID');
    }

    const collection = getCollection('users');

    // Check if user exists
    const user = await collection.findOne({ _id: new ObjectId(id) });
    if (!user) {
      throw new Error('User not found');
    }

    // Update
    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...updateData,
          updatedAt: new Date()
        }
      }
    );

    if (result.modifiedCount === 0) {
      throw new Error('Failed to update user');
    }

    return await this.getUserById(id);
  }

  /**
   * Delete user
   */
  async deleteUser(id) {
    if (!ObjectId.isValid(id)) {
      throw new Error('Invalid user ID');
    }

    const collection = getCollection('users');

    const result = await collection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new Error('User not found');
    }

    return { message: 'User deleted successfully' };
  }

  /**
   * List users with pagination
   */
  async listUsers(filters = {}, pagination = {}) {
    const collection = getCollection('users');
    const page = pagination.page || 1;
    const limit = pagination.limit || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = {};
    if (filters.status) {
      query.status = filters.status;
    }
    if (filters.role) {
      query.role = filters.role;
    }

    // Get total count
    const total = await collection.countDocuments(query);

    // Get users
    const users = await collection
      .find(query)
      .project({ password: 0 })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .toArray();

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get user statistics
   */
  async getUserStats(userId) {
    if (!ObjectId.isValid(userId)) {
      throw new Error('Invalid user ID');
    }

    const postsCollection = getCollection('posts');
    const commentsCollection = getCollection('comments');

    const stats = await postsCollection.aggregate([
      { $match: { author: new ObjectId(userId) } },
      {
        $group: {
          _id: null,
          totalPosts: { $sum: 1 },
          totalViews: { $sum: '$views' },
          totalLikes: { $sum: '$likes' }
        }
      }
    ]).toArray();

    const commentStats = await commentsCollection.countDocuments({
      author: new ObjectId(userId)
    });

    return {
      totalPosts: stats[0]?.totalPosts || 0,
      totalViews: stats[0]?.totalViews || 0,
      totalLikes: stats[0]?.totalLikes || 0,
      totalComments: commentStats
    };
  }
}

module.exports = new UserService();

