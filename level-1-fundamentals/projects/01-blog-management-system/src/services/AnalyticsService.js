const { ObjectId } = require('mongodb');
const { getCollection } = require('../config/database');

class AnalyticsService {
  /**
   * Get posts by category
   */
  async getPostsByCategory() {
    const collection = getCollection('posts');

    const stats = await collection.aggregate([
      { $match: { status: 'published' } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalViews: { $sum: '$views' },
          totalLikes: { $sum: '$likes' },
          avgViews: { $avg: '$views' }
        }
      },
      { $sort: { count: -1 } }
    ]).toArray();

    return stats;
  }

  /**
   * Get top posts
   */
  async getTopPosts(limit = 5) {
    const collection = getCollection('posts');

    const posts = await collection.aggregate([
      { $match: { status: 'published' } },
      {
        $project: {
          title: 1,
          views: 1,
          likes: 1,
          category: 1,
          author: 1,
          createdAt: 1
        }
      },
      { $sort: { views: -1 } },
      { $limit: limit }
    ]).toArray();

    return posts;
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

    // Post stats
    const postStats = await postsCollection.aggregate([
      { $match: { author: new ObjectId(userId) } },
      {
        $group: {
          _id: null,
          totalPosts: { $sum: 1 },
          totalViews: { $sum: '$views' },
          totalLikes: { $sum: '$likes' },
          avgViews: { $avg: '$views' }
        }
      }
    ]).toArray();

    // Comment stats
    const commentCount = await commentsCollection.countDocuments({
      author: new ObjectId(userId)
    });

    return {
      totalPosts: postStats[0]?.totalPosts || 0,
      totalViews: postStats[0]?.totalViews || 0,
      totalLikes: postStats[0]?.totalLikes || 0,
      avgViews: postStats[0]?.avgViews || 0,
      totalComments: commentCount
    };
  }

  /**
   * Get post statistics
   */
  async getPostStats(postId) {
    if (!ObjectId.isValid(postId)) {
      throw new Error('Invalid post ID');
    }

    const postsCollection = getCollection('posts');
    const commentsCollection = getCollection('comments');

    const post = await postsCollection.findOne({ _id: new ObjectId(postId) });

    if (!post) {
      throw new Error('Post not found');
    }

    const commentCount = await commentsCollection.countDocuments({
      post: new ObjectId(postId)
    });

    return {
      title: post.title,
      views: post.views,
      likes: post.likes,
      comments: commentCount,
      category: post.category,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt
    };
  }

  /**
   * Get engagement metrics
   */
  async getEngagementMetrics() {
    const postsCollection = getCollection('posts');
    const commentsCollection = getCollection('comments');

    // Total posts
    const totalPosts = await postsCollection.countDocuments({ status: 'published' });

    // Total comments
    const totalComments = await commentsCollection.countDocuments();

    // Average engagement
    const engagement = await postsCollection.aggregate([
      { $match: { status: 'published' } },
      {
        $group: {
          _id: null,
          avgViews: { $avg: '$views' },
          avgLikes: { $avg: '$likes' },
          totalViews: { $sum: '$views' },
          totalLikes: { $sum: '$likes' }
        }
      }
    ]).toArray();

    return {
      totalPosts,
      totalComments,
      avgViews: engagement[0]?.avgViews || 0,
      avgLikes: engagement[0]?.avgLikes || 0,
      totalViews: engagement[0]?.totalViews || 0,
      totalLikes: engagement[0]?.totalLikes || 0
    };
  }

  /**
   * Get trending tags
   */
  async getTrendingTags(limit = 10) {
    const collection = getCollection('posts');

    const tags = await collection.aggregate([
      { $match: { status: 'published' } },
      { $unwind: '$tags' },
      {
        $group: {
          _id: '$tags',
          count: { $sum: 1 },
          totalViews: { $sum: '$views' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: limit }
    ]).toArray();

    return tags;
  }
}

module.exports = new AnalyticsService();

