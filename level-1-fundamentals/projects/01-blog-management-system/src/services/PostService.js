const { ObjectId } = require('mongodb');
const { getCollection } = require('../config/database');
const Post = require('../models/Post');

class PostService {
  /**
   * Create a new post
   */
  async createPost(postData) {
    // Validate
    const validation = Post.validate(postData);
    if (!validation.valid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    const collection = getCollection('posts');

    // Create post
    const post = new Post(postData);
    const result = await collection.insertOne(post);

    return { _id: result.insertedId, ...post };
  }

  /**
   * Get post by ID
   */
  async getPostById(id) {
    if (!ObjectId.isValid(id)) {
      throw new Error('Invalid post ID');
    }

    const collection = getCollection('posts');
    const post = await collection.findOne({ _id: new ObjectId(id) });

    if (!post) {
      throw new Error('Post not found');
    }

    return post;
  }

  /**
   * Update post
   */
  async updatePost(id, updateData) {
    if (!ObjectId.isValid(id)) {
      throw new Error('Invalid post ID');
    }

    const collection = getCollection('posts');

    // Check if post exists
    const post = await collection.findOne({ _id: new ObjectId(id) });
    if (!post) {
      throw new Error('Post not found');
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
      throw new Error('Failed to update post');
    }

    return await this.getPostById(id);
  }

  /**
   * Delete post
   */
  async deletePost(id) {
    if (!ObjectId.isValid(id)) {
      throw new Error('Invalid post ID');
    }

    const collection = getCollection('posts');

    const result = await collection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new Error('Post not found');
    }

    return { message: 'Post deleted successfully' };
  }

  /**
   * List posts with filters
   */
  async listPosts(filters = {}, pagination = {}) {
    const collection = getCollection('posts');
    const page = pagination.page || 1;
    const limit = pagination.limit || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = { status: 'published' };
    if (filters.category) {
      query.category = filters.category;
    }
    if (filters.author) {
      query.author = new ObjectId(filters.author);
    }

    // Get total count
    const total = await collection.countDocuments(query);

    // Get posts
    const posts = await collection
      .find(query)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .toArray();

    return {
      posts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Search posts
   */
  async searchPosts(query, pagination = {}) {
    const collection = getCollection('posts');
    const page = pagination.page || 1;
    const limit = pagination.limit || 10;
    const skip = (page - 1) * limit;

    const searchQuery = {
      status: 'published',
      $or: [
        { title: { $regex: query, $options: 'i' } },
        { content: { $regex: query, $options: 'i' } },
        { tags: { $in: [new RegExp(query, 'i')] } }
      ]
    };

    const total = await collection.countDocuments(searchQuery);

    const posts = await collection
      .find(searchQuery)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .toArray();

    return {
      posts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get top posts by views
   */
  async getTopPosts(limit = 5) {
    const collection = getCollection('posts');

    const posts = await collection
      .find({ status: 'published' })
      .sort({ views: -1 })
      .limit(limit)
      .toArray();

    return posts;
  }

  /**
   * Increment post views
   */
  async incrementViews(id) {
    if (!ObjectId.isValid(id)) {
      throw new Error('Invalid post ID');
    }

    const collection = getCollection('posts');

    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $inc: { views: 1 } }
    );

    if (result.modifiedCount === 0) {
      throw new Error('Post not found');
    }

    return await this.getPostById(id);
  }

  /**
   * Add comment to post
   */
  async addComment(postId, commentId) {
    if (!ObjectId.isValid(postId)) {
      throw new Error('Invalid post ID');
    }

    const collection = getCollection('posts');

    const result = await collection.updateOne(
      { _id: new ObjectId(postId) },
      { $push: { comments: new ObjectId(commentId) } }
    );

    if (result.modifiedCount === 0) {
      throw new Error('Post not found');
    }

    return await this.getPostById(postId);
  }
}

module.exports = new PostService();

