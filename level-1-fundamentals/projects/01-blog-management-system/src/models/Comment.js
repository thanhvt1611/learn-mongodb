const { ObjectId } = require('mongodb');

class Comment {
  constructor(data) {
    this.content = data.content;
    this.author = new ObjectId(data.author);
    this.post = new ObjectId(data.post);
    this.likes = 0;
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * Validate comment data
   */
  static validate(data) {
    const errors = [];

    // Content validation
    if (!data.content || typeof data.content !== 'string') {
      errors.push('Content is required');
    } else if (data.content.trim().length === 0) {
      errors.push('Content cannot be empty');
    } else if (data.content.length > 500) {
      errors.push('Content must be less than 500 characters');
    }

    // Author validation
    if (!data.author) {
      errors.push('Author is required');
    } else if (!ObjectId.isValid(data.author)) {
      errors.push('Invalid author ID');
    }

    // Post validation
    if (!data.post) {
      errors.push('Post ID is required');
    } else if (!ObjectId.isValid(data.post)) {
      errors.push('Invalid post ID');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

module.exports = Comment;

