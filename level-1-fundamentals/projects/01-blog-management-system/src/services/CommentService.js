const { ObjectId } = require('mongodb');
const { getCollection } = require('../config/database');
const Comment = require('../models/Comment');
const PostService = require('./PostService');

class CommentService {
  /**
   * Add comment to post
   */
  async addComment(commentData) {
    // Validate
    const validation = Comment.validate(commentData);
    if (!validation.valid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    const collection = getCollection('comments');

    // Create comment
    const comment = new Comment(commentData);
    const result = await collection.insertOne(comment);

    // Add comment to post
    await PostService.addComment(commentData.post, result.insertedId);

    return { _id: result.insertedId, ...comment };
  }

  /**
   * Get comments for a post
   */
  async getComments(postId, pagination = {}) {
    if (!ObjectId.isValid(postId)) {
      throw new Error('Invalid post ID');
    }

    const collection = getCollection('comments');
    const page = pagination.page || 1;
    const limit = pagination.limit || 10;
    const skip = (page - 1) * limit;

    const total = await collection.countDocuments({ post: new ObjectId(postId) });

    const comments = await collection
      .find({ post: new ObjectId(postId) })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .toArray();

    return {
      comments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get comment by ID
   */
  async getCommentById(id) {
    if (!ObjectId.isValid(id)) {
      throw new Error('Invalid comment ID');
    }

    const collection = getCollection('comments');
    const comment = await collection.findOne({ _id: new ObjectId(id) });

    if (!comment) {
      throw new Error('Comment not found');
    }

    return comment;
  }

  /**
   * Delete comment
   */
  async deleteComment(id) {
    if (!ObjectId.isValid(id)) {
      throw new Error('Invalid comment ID');
    }

    const collection = getCollection('comments');

    const comment = await this.getCommentById(id);

    const result = await collection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new Error('Comment not found');
    }

    // Remove comment from post
    const postsCollection = getCollection('posts');
    await postsCollection.updateOne(
      { _id: comment.post },
      { $pull: { comments: new ObjectId(id) } }
    );

    return { message: 'Comment deleted successfully' };
  }

  /**
   * Get comments by user
   */
  async getCommentsByUser(userId, pagination = {}) {
    if (!ObjectId.isValid(userId)) {
      throw new Error('Invalid user ID');
    }

    const collection = getCollection('comments');
    const page = pagination.page || 1;
    const limit = pagination.limit || 10;
    const skip = (page - 1) * limit;

    const total = await collection.countDocuments({ author: new ObjectId(userId) });

    const comments = await collection
      .find({ author: new ObjectId(userId) })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .toArray();

    return {
      comments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Like comment
   */
  async likeComment(id) {
    if (!ObjectId.isValid(id)) {
      throw new Error('Invalid comment ID');
    }

    const collection = getCollection('comments');

    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      { $inc: { likes: 1 } }
    );

    if (result.modifiedCount === 0) {
      throw new Error('Comment not found');
    }

    return await this.getCommentById(id);
  }
}

module.exports = new CommentService();

